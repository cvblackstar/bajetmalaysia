// Region 2 rules. Pure logic, no DOM: the day runs minute by minute and scene.js only draws it,
// so a skipped day and a watched day give the same result.
window.KR = window.KR || {};

KR.kafeSim = (function () {
  var C = KR.kafeConfig, G = KR.config;
  function round2(n) { return Math.round(n * 100) / 100; }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function dish(id) { return C.dishes.find(function (d) { return d.id === id; }); }
  function ingredient(id) { return C.ingredients.find(function (i) { return i.id === id; }); }
  function rng(seed) {                               // small seeded generator, so a reload replays the same day
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- Save data ----------
  function fresh() {
    var s = { version: C.version, name: 'Kafe Bajet', day: 1, cash: C.startCash, rep: C.startRep,
      tables: C.startTables, invested: C.openCost, earned: 0, streak: 0, best: 0, served: 0,
      menu: {}, prices: {}, order: {}, stock: {}, history: [], lastUse: null, lastReport: null,
      today: null, forecast: null, seenIntro: false };
    return fill(s);
  }
  function fill(s) {                                 // new dishes and ingredients never break an old save
    C.dishes.forEach(function (d) {
      if (s.menu[d.id] == null) s.menu[d.id] = true;
      if (s.prices[d.id] == null) s.prices[d.id] = d.ref;
    });
    C.ingredients.forEach(function (i) {
      if (!s.stock[i.id]) s.stock[i.id] = [];
      if (s.order[i.id] == null) s.order[i.id] = 0;
    });
    return s;
  }
  function load() {
    var saved = KR.platform.storage.load(C.saveKey);
    return saved && typeof saved === 'object' ? fill(Object.assign(fresh(), saved)) : null;
  }
  function save(s) { return KR.platform.storage.save(C.saveKey, s); }

  // ---------- Stock: batches of { q, day }, oldest first ----------
  function stock(s, id) { return s.stock[id].reduce(function (n, b) { return n + b.q; }, 0); }
  function take(s, id) {
    var b = s.stock[id][0];
    if (!b) return false;
    if (--b.q <= 0) s.stock[id].shift();
    return true;
  }
  function daysLeft(s, id) {                         // of the oldest batch; null = nothing, or it keeps
    var k = ingredient(id).keeps, b = s.stock[id][0];
    return k && b ? b.day + k - s.day : null;
  }
  function orderCost(s) { return round2(C.ingredients.reduce(function (n, i) { return n + s.order[i.id] * i.cost; }, 0)); }
  function changeOrder(s, id, n) {
    var i = ingredient(id);
    if (n > 0) n = Math.min(n, Math.floor((s.cash - orderCost(s) + 1e-6) / i.cost));
    s.order[id] = Math.max(0, s.order[id] + Math.max(n, -s.order[id]));
  }
  function menuOn(s) { return C.dishes.filter(function (d) { return s.menu[d.id]; }); }
  function dishCost(d) { return round2(d.uses.reduce(function (n, id) { return n + ingredient(id).cost; }, 0)); }
  function portions(s, d) {                          // how many could be made with stock + today's order
    return Math.min.apply(null, d.uses.map(function (id) { return stock(s, id) + s.order[id]; }));
  }
  // "Isi ikut cadangan": enough for yesterday's use (or an average first day) plus a little.
  function suggest(s) {
    C.ingredients.forEach(function (i) {
      s.order[i.id] = 0;
      var need = 0;
      if (s.lastUse) need = Math.ceil((s.lastUse[i.id] || 0) * 1.15);
      else menuOn(s).forEach(function (d) { if (d.uses.indexOf(i.id) >= 0) need += d.kind === 'drink' ? 20 : 15; });
      var used = menuOn(s).some(function (d) { return d.uses.indexOf(i.id) >= 0; });
      if (used && need > stock(s, i.id)) changeOrder(s, i.id, need - stock(s, i.id));
    });
  }

  // ---------- Morning ----------
  function weekday(day) { return (day - 1) % 7; }
  function pickWeather(r) {
    var ids = G.weatherOrder;
    for (var i = 0; i < ids.length; i++) { r -= G.weathers[ids[i]].chance; if (r < 0) return ids[i]; }
    return 'cerah';
  }
  function startDay(s) { if (!s.forecast) s.forecast = pickWeather(Math.random()); }
  function repMult(rep) { var R = C.repTraffic; return R.min + R.scale * Math.pow(rep / 100, R.power); }
  function menuMult(s) { return Math.min(1, 0.5 + 0.1 * menuOn(s).length); }     // a short menu draws fewer people
  function fixedCosts() { return C.rent + C.wage + C.bills; }
  function tablePrice(s) { return s.tables < C.maxTables ? C.tablePrice : null; }
  function buyTable(s) {
    var p = tablePrice(s);
    if (!p || s.cash - orderCost(s) < p) return false;
    s.cash = round2(s.cash - p); s.tables++;
    return true;
  }

  function openDay(s, seed) {
    var spend = orderCost(s);
    s.cash = round2(s.cash - spend);
    C.ingredients.forEach(function (i) {
      if (s.order[i.id]) s.stock[i.id].push({ q: s.order[i.id], day: s.day });
      s.order[i.id] = 0;
    });
    s.today = { seed: seed == null ? Math.floor(Math.random() * 4294967296) : seed, weather: s.forecast, spend: spend };
    return s.today;
  }

  // ---------- The day ----------
  // run.t = minutes since opening. Customer states:
  //   enter > queue > order > (toseat > wait | pickup) > eat > leave, or away (walked past, line too long)
  function begin(s) {
    var T = s.today, r = rng(T.seed), list = [];
    var mult = repMult(s.rep) * C.dayTraffic[weekday(s.day)] * C.weatherTraffic[T.weather] * menuMult(s);
    C.bands.forEach(function (b) {
      var n = b.rate * (b.to - b.from) * mult, count = Math.floor(n) + (r() < n % 1 ? 1 : 0);
      for (var i = 0; i < count; i++) list.push({ at: (b.from + r() * (b.to - b.from) - C.openHour) * 60, band: b.id });
    });
    list.sort(function (a, b) { return a.at - b.at; });
    var seats = [];
    for (var i = 0; i < s.tables * 2; i++) seats.push(null);
    var per = {};
    C.dishes.forEach(function (d) { per[d.id] = { sold: 0, revenue: 0, cost: 0, out: 0, pricey: 0 }; });
    var want = {};
    C.ingredients.forEach(function (x) { want[x.id] = 0; });
    return { s: s, r: r, t: 0, arrivals: list, next: 0, people: [], line: [], seats: seats, jobs: [], cooking: null,
      busy: null, per: per, want: want, repDelta: 0, served: 0, lost: { queue: 0, out: 0, pricey: 0, seat: 0 }, waits: [], revenue: 0, visitors: list.length, done: false };
  }
  function go(run, p, state, dur) { p.state = state; p.t0 = run.t; p.t1 = dur == null ? null : run.t + dur; }
  function rep(run, n) { run.repDelta += n > 0 ? n * (1 - run.s.rep / C.rep.ceiling) * 1.8 : n; }
  function lose(run, p, why, d) {
    run.lost[why]++;
    rep(run, why === 'out' ? C.rep.out : why === 'pricey' ? C.rep.pricey : C.rep.queue);
    p.say = { bad: true, why: why, dish: d && d.id };
    leave(run, p);
  }
  function leave(run, p) {
    if (p.seat != null) { p.from = p.seat; run.seats[p.seat] = null; p.seat = null; }
    go(run, p, 'leave', C.time.leave);
  }
  function freeSeat(run) {                           // spread out: an empty table first
    var open = [];
    run.seats.forEach(function (x, i) { if (!x) open.push(i); });
    if (!open.length) return null;
    var empty = open.filter(function (i) { return !run.seats[i ^ 1]; });
    var pool = empty.length ? empty : open;
    return pool[Math.floor(run.r() * pool.length)];
  }

  function choose(run, p, kind, skip) {
    var s = run.s, w = s.today.weather;
    var list = menuOn(s).filter(function (d) { return (!kind || d.kind === kind) && skip.indexOf(d.id) < 0; });
    var total = 0, ws = list.map(function (d) { var x = d.bands[p.band] * (d.weather[w] || 1) * (kind || d.kind === 'food' ? 1 : 0.4); total += x; return x; });
    var r = run.r() * total;
    for (var i = 0; i < list.length; i++) { r -= ws[i]; if (r < 0) return list[i]; }
    return list[list.length - 1] || null;
  }
  // Tries up to two dishes; returns the dish bought, or null with the reason in `why`.
  function tryBuy(run, p, kind, tries) {
    var s = run.s, skip = [], why = null;
    for (var n = 0; n < tries; n++) {
      var d = choose(run, p, kind, skip);
      if (!d) break;
      skip.push(d.id);
      var W = C.willing, max = d.ref * (W.from + run.r() * W.spread + W.repBonus * s.rep / 100);
      if (s.prices[d.id] > max + 1e-9) { run.per[d.id].pricey++; why = why || { why: 'pricey', dish: d }; continue; }
      d.uses.forEach(function (id) { run.want[id]++; });
      if (d.uses.some(function (id) { return !stock(s, id); })) { run.per[d.id].out++; why = why || { why: 'out', dish: d }; continue; }
      d.uses.forEach(function (id) { take(s, id); });
      var st = run.per[d.id];
      st.sold++; st.revenue += s.prices[d.id]; st.cost += dishCost(d);
      run.revenue += s.prices[d.id];
      return { dish: d };
    }
    return why || { why: 'out', dish: null };
  }
  function takeOrder(run, p) {
    var first = tryBuy(run, p, null, 2);
    if (first.why) return lose(run, p, first.why, first.dish);
    p.items = [first.dish.id];
    if (first.dish.kind === 'food' && run.r() < C.drinkWithFood) {
      var extra = tryBuy(run, p, 'drink', 1);
      if (!extra.why) p.items.push(extra.dish.id);
    }
    p.paid = p.items.reduce(function (n, id) { return n + run.s.prices[id]; }, 0);
    p.say = { items: p.items.slice() };
    p.ordered = run.t; p.left = p.items.length;
    p.items.forEach(function (id) { run.jobs.push({ p: p, id: id, need: dish(id).cook }); });
    if (p.takeaway) go(run, p, 'pickup', null);
    else go(run, p, 'toseat', C.time.toSeat);
  }
  function serve(run, p) {                           // everything they ordered is ready
    var wait = run.t - p.ordered, R = C.rep;
    run.waits.push(wait); run.served++; p.wait = wait;
    var usual = p.items.reduce(function (n, id) { return n + dish(id).ref; }, 0);
    rep(run, (wait <= R.goodWait ? R.good : wait <= R.okWait ? R.ok : R.slow) + clamp((1 - p.paid / usual) * R.value, -0.15, 0.06));
    if (p.takeaway) { p.say = { items: p.items, done: true }; return leave(run, p); }
    var E = C.time.eat;
    p.ready = true; p.eat = E[0] + run.r() * (E[1] - E[0]);
  }

  function minute(run, dt) {
    var T = C.time;
    run.t += dt;
    while (run.next < run.arrivals.length && run.arrivals[run.next].at <= run.t) {
      var a = run.arrivals[run.next++];
      var p = { id: run.next, seed: Math.floor(run.r() * 1000), band: a.band, takeaway: run.r() < C.takeaway, seat: null };
      run.people.push(p);
      if (run.line.length >= C.lineMax) {
        run.lost.queue++; rep(run, C.rep.queue / 2);
        p.say = { bad: true, why: 'queue' }; go(run, p, 'away', T.enter * 2);
      } else { p.since = run.t; run.line.push(p); go(run, p, 'enter', T.enter); }
    }
    // The till: one order at a time, first in line first
    if (run.busy && run.busy.t1 <= run.t) { var b = run.busy; run.busy = null; run.line.splice(run.line.indexOf(b), 1); takeOrder(run, b); }
    var head = run.line[0];
    if (!run.busy && head && head.state === 'queue') {
      if (!head.takeaway) {
        var seat = freeSeat(run);
        if (seat != null) { head.seat = seat; run.seats[seat] = head; }
        else if (head.noSeat == null) head.noSeat = run.t;
        else if (run.t - head.noSeat > T.seatWait) {
          if (run.r() < 0.5) head.takeaway = true;
          else { run.line.shift(); lose(run, head, 'seat'); head = null; }
        }
      }
      if (head && (head.takeaway || head.seat != null)) { go(run, head, 'order', T.order); run.busy = head; }
    }
    // The cook: one dish at a time, in order
    if (!run.cooking && run.jobs.length) run.cooking = run.jobs.shift();
    if (run.cooking && (run.cooking.need -= dt) <= 0) {
      var j = run.cooking; run.cooking = null;
      if (--j.p.left === 0) serve(run, j.p);
    }
    run.people.forEach(function (p) {
      if (p.state === 'enter' && p.t1 <= run.t) go(run, p, 'queue', null);
      else if (p.state === 'queue' && p !== head && run.t - p.since > T.patience) { run.line.splice(run.line.indexOf(p), 1); lose(run, p, 'queue'); }
      else if (p.state === 'toseat' && p.t1 <= run.t) go(run, p, 'wait', null);
      if (p.state === 'wait' && p.ready) go(run, p, 'eat', p.eat);
      else if (p.state === 'eat' && p.t1 <= run.t) { p.say = null; leave(run, p); }
      else if ((p.state === 'leave' || p.state === 'away') && p.t1 <= run.t) p.gone = true;
    });
    run.people = run.people.filter(function (p) { return !p.gone; });
    if (run.next >= run.arrivals.length && !run.people.length) run.done = true;
  }
  var STEP = 0.25;
  function advance(run, to) {                        // `to` = minutes since opening
    while (!run.done && run.t + STEP <= to) minute(run, STEP);
    return run;
  }
  function finish(run) { while (!run.done) minute(run, STEP); return run; }

  // ---------- Night ----------
  function closeDay(s, run) {
    finish(run);
    var spoiled = {}, spoiledValue = 0;
    C.ingredients.forEach(function (i) {
      if (!i.keeps) return;
      s.stock[i.id] = s.stock[i.id].filter(function (b) {
        if (b.day + i.keeps > s.day + 1 - 1e-9) return true;       // still fine tomorrow morning
        spoiled[i.id] = (spoiled[i.id] || 0) + b.q; spoiledValue += b.q * i.cost;
        return false;
      });
    });
    // Profit counts the ingredients used and thrown away, not what is still in the kitchen.
    var used = C.dishes.reduce(function (n, d) { return n + run.per[d.id].cost; }, 0);
    var profit = round2(run.revenue - used - spoiledValue - fixedCosts());
    var before = Math.round(s.rep), avg = run.waits.length ? run.waits.reduce(function (a, b) { return a + b; }, 0) / run.waits.length : 0;
    s.rep = clamp(s.rep + clamp(run.repDelta, -C.rep.dayMax, C.rep.dayMax), 0, 100);
    s.cash = round2(s.cash + run.revenue - fixedCosts() + C.shopAllowance);
    s.earned = round2(s.earned + profit);
    s.streak = profit >= C.goals.profit ? s.streak + 1 : 0;
    s.best = Math.max(s.best, profit); s.served += run.served;
    s.history = s.history.concat([profit]).slice(-14);
    s.lastUse = run.want;
    var help = 0;
    if (s.cash < C.rescue.below) { help = C.rescue.amount; s.cash = round2(s.cash + help); s.invested += help; }
    s.lastReport = { day: s.day, weather: s.today.weather, per: run.per, revenue: round2(run.revenue), used: round2(used),
      spoiled: spoiled, spoiledValue: round2(spoiledValue), fixed: fixedCosts(), allowance: C.shopAllowance, help: help, profit: profit,
      served: run.served, visitors: run.visitors, lost: run.lost, wait: Math.round(avg), repBefore: before, repAfter: Math.round(s.rep) };
    s.today = null;
    return s.lastReport;
  }
  function nextDay(s) { s.day++; s.lastReport = null; s.forecast = null; startDay(s); }
  function goals(s) {
    return { paid: s.earned >= s.invested, rep: s.rep >= C.goals.rep, streak: s.streak >= C.goals.days };
  }

  return { fresh: fresh, load: load, save: save, round2: round2, dish: dish, ingredient: ingredient, stock: stock, daysLeft: daysLeft,
    orderCost: orderCost, changeOrder: changeOrder, menuOn: menuOn, dishCost: dishCost, portions: portions, suggest: suggest,
    weekday: weekday, startDay: startDay, fixedCosts: fixedCosts, tablePrice: tablePrice, buyTable: buyTable, openDay: openDay,
    begin: begin, advance: advance, finish: finish, closeDay: closeDay, nextDay: nextDay, goals: goals };
})();
