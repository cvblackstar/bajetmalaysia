// Region 2 rules. Pure logic, no DOM: the day runs minute by minute and scene.js only draws it,
// so a skipped day and a watched day give the same result.
window.KR = window.KR || {};

KR.kafeSim = (function () {
  var C = KR.kafeConfig, G = KR.config;
  function round2(n) { return Math.round(n * 100) / 100; }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function dish(id) { return C.dishes.find(function (d) { return d.id === id; }); }
  function staffer(id) { return C.staff.find(function (x) { return x.id === id; }); }
  function gear(id) { return C.gear.find(function (x) { return x.id === id; }); }
  function regular(id) { return C.regulars.find(function (x) { return x.id === id; }); }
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
      staff: {}, gear: {}, combo: null, regs: {}, events: [], offer: null, deal: null, challenge: null, won: false,
      menu: {}, prices: {}, order: {}, stock: {}, history: [], lastDish: null, lastReport: null,
      today: null, forecast: null, seenIntro: false };
    return fill(s);
  }
  function fill(s) {                                 // new dishes and ingredients never break an old save
    C.dishes.forEach(function (d) {
      if (s.menu[d.id] == null) s.menu[d.id] = !d.needs;
      if (s.prices[d.id] == null) s.prices[d.id] = d.ref;
    });
    C.ingredients.forEach(function (i) {
      if (!s.stock[i.id]) s.stock[i.id] = [];
      if (s.order[i.id] == null) s.order[i.id] = 0;
    });
    C.regulars.forEach(function (x) { if (s.regs[x.id] == null) s.regs[x.id] = C.regular.start; });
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
  // ---------- What is unlocked, and what it does ----------
  function has(s, id) { return !!(s.staff[id] || s.gear[id]); }
  function unlocked(s, d) { return !d.needs || has(s, d.needs); }
  function owned(s) { return C.gear.filter(function (g) { return s.gear[g.id]; }); }
  function activeEvents(s) { return s.events.filter(function (e) { return e.from <= s.day && s.day <= e.to && C.events[e.id]; }); }
  function price(s, id) {                            // an ingredient's price today
    return round2(activeEvents(s).reduce(function (n, e) { var c = C.events[e.id].cost; return n * (c && c[id] || 1); }, ingredient(id).cost));
  }
  function orderCost(s) { return round2(C.ingredients.reduce(function (n, i) { return n + s.order[i.id] * price(s, i.id); }, 0)); }
  function changeOrder(s, id, n) {
    if (n > 0) n = Math.min(n, Math.floor((s.cash - orderCost(s) + 1e-6) / price(s, id)));
    s.order[id] = Math.max(0, s.order[id] + Math.max(n, -s.order[id]));
  }
  function menuOn(s) { return C.dishes.filter(function (d) { return s.menu[d.id] && unlocked(s, d); }); }
  function toggleMenu(s, id) {                       // false = the menu is full
    if (s.menu[id]) s.menu[id] = false;
    else if (menuOn(s).length >= C.menuMax) return false;
    else s.menu[id] = true;
    if (!comboOn(s)) s.combo = null;
    return true;
  }
  function comboOn(s) { return s.combo && s.menu[s.combo.food] && s.menu[s.combo.drink] ? s.combo : null; }
  function dishCost(d, s) { return round2(d.uses.reduce(function (n, id) { return n + (s ? price(s, id) : ingredient(id).cost); }, 0)); }
  function portions(s, d) {                          // how many could be made with stock + today's order
    return Math.min.apply(null, d.uses.map(function (id) { return stock(s, id) + s.order[id]; }));
  }
  function hire(s, id) {
    var x = staffer(id);
    if (s.staff[id] || s.cash - orderCost(s) < x.hire) return false;
    s.cash = round2(s.cash - x.hire); s.staff[id] = true; offerNew(s, id);
    return true;
  }
  function letGo(s, id) { s.staff[id] = false; C.dishes.forEach(function (d) { if (d.needs === id) s.menu[d.id] = false; }); if (!comboOn(s)) s.combo = null; }
  function buyGear(s, id) {
    var x = gear(id);
    if (s.gear[id] || s.cash - orderCost(s) < x.price) return false;
    s.cash = round2(s.cash - x.price); s.gear[id] = true; offerNew(s, id);
    return true;
  }
  function offerNew(s, id) {                         // a newly unlocked dish goes on the menu if there is room
    C.dishes.forEach(function (d) { if (d.needs === id && !s.menu[d.id] && menuOn(s).length < C.menuMax) s.menu[d.id] = true; });
  }

  // "Isi ikut cadangan": enough for yesterday's use (or an average first day) plus a little.
  function suggest(s) {
    var need = {}, on = menuOn(s);
    C.ingredients.forEach(function (i) { need[i.id] = 0; s.order[i.id] = 0; });
    on.forEach(function (d) {
      var n = s.lastDish && s.lastDish[d.id] != null ? Math.ceil(s.lastDish[d.id] * 1.12) + 1 : d.needs ? 12 : d.kind === 'drink' ? 20 : 15;
      if (s.challenge && s.challenge.dish === d.id) n = Math.max(n, s.challenge.n + 2);
      d.uses.forEach(function (id) { need[id] += n; });
    });
    if (s.deal && s.deal.id === 'katering') dish(s.deal.dish).uses.forEach(function (id) { need[id] += s.deal.n; });
    C.ingredients.forEach(function (i) { if (need[i.id] > stock(s, i.id)) changeOrder(s, i.id, need[i.id] - stock(s, i.id)); });
  }

  // ---------- Morning ----------
  function weekday(day) { return (day - 1) % 7; }
  function pickWeather(r) {
    var ids = G.weatherOrder;
    for (var i = 0; i < ids.length; i++) { r -= G.weathers[ids[i]].chance; if (r < 0) return ids[i]; }
    return 'cerah';
  }
  function between(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  function startDay(s) {
    if (s.forecast) return;
    s.forecast = pickWeather(Math.random());
    s.deal = null; s.offer = null;
    if (s.day >= 2 && !activeEvents(s).length && Math.random() < C.eventChance) {
      var last = s.events.length ? s.events[s.events.length - 1].id : null;
      var id = pick(Object.keys(C.events).filter(function (k) { return k !== last; }));
      s.events = s.events.concat([{ id: id, from: s.day, to: s.day + C.events[id].days - 1 }]).slice(-12);
    }
    if (s.day >= 3 && Math.random() < C.offerChance) s.offer = makeOffer(s);
    s.challenge = makeChallenge(s);
  }
  function makeOffer(s) {
    var ids = Object.keys(C.offers), total = ids.reduce(function (n, k) { return n + C.offers[k].weight; }, 0), r = Math.random() * total, id = ids[0];
    for (var i = 0; i < ids.length; i++) { r -= C.offers[ids[i]].weight; if (r < 0) { id = ids[i]; break; } }
    var O = C.offers[id], foods = menuOn(s).filter(function (d) { return d.kind === 'food'; });
    if (id === 'katering') {
      if (!foods.length) return null;
      var d = pick(foods), n = between(O.portions[0], O.portions[1]);
      return { id: id, dish: d.id, n: n, pay: Math.round(n * d.ref * O.price) };
    }
    if (id === 'kelas' && s.tables * 2 <= O.seats) return null;
    if (id === 'pembekal') {
      var used = {}; menuOn(s).forEach(function (x) { x.uses.forEach(function (u) { if (!ingredient(u).keeps || ingredient(u).keeps > 2) used[u] = 1; }); });
      var ing = pick(Object.keys(used).concat('kopi'));
      return { id: id, item: ing, n: O.portions, cost: round2(O.portions * ingredient(ing).cost * O.price) };
    }
    return { id: id, cost: O.cost || 0, pay: O.pay || 0 };
  }
  function answer(s, yes) {                          // the offer on the table: true = take it
    var o = s.offer; s.offer = null;
    if (!o || !yes) return false;
    if (o.cost && s.cash - orderCost(s) < o.cost) { s.offer = o; return false; }
    if (o.cost) s.cash = round2(s.cash - o.cost);
    if (o.id === 'pembekal') s.stock[o.item].push({ q: o.n, day: s.day });
    else s.deal = o;
    return true;
  }
  // One small target a day, sized from what the cafe did yesterday.
  function makeChallenge(s) {
    var kinds = ['jual', 'laju', 'cukup', 'bersih'], R = C.challengeReward, k = pick(kinds), d = pick(menuOn(s)), reward = between(R[0] / 5, R[1] / 5) * 5;
    if (k === 'jual' || s.day < 2) {
      if (!d) return null;
      var y = s.lastDish && s.lastDish[d.id] || 0;
      return { id: 'jual', dish: d.id, n: Math.max(d.needs ? 8 : 12, Math.min(45, Math.ceil(y * 1.15))), reward: reward };
    }
    return { id: k, n: k === 'laju' ? 9 : 25, reward: reward };
  }
  function challengeMet(c, r) {
    if (!c) return false;
    if (c.id === 'jual') return r.per[c.dish].sold >= c.n;
    if (r.served < 25) return false;
    if (c.id === 'laju') return r.wait <= c.n;
    if (c.id === 'cukup') return C.dishes.every(function (d) { return !r.per[d.id].out; });
    return !r.spoiledValue;
  }

  function repMult(rep) { var R = C.repTraffic; return R.min + R.scale * Math.pow(rep / 100, R.power); }
  function menuMult(s) { return Math.min(1.05, 0.5 + 0.1 * menuOn(s).length); }     // a short menu draws fewer people
  function wages(s) { return C.staff.reduce(function (n, x) { return n + (s.staff[x.id] ? x.wage : 0); }, C.wage); }
  function fixedCosts(s) { return C.rent + C.bills + wages(s); }
  // Everything that changes how many people come, for one part of the day
  function traffic(s, band, weather) {
    var n = repMult(s.rep) * C.dayTraffic[weekday(s.day)] * C.weatherTraffic[weather] * menuMult(s);
    owned(s).forEach(function (g) { n *= (g.traffic || 1) * (g.bands && g.bands[band] || 1) * (weather === 'panas' && g.hot || 1); });
    activeEvents(s).forEach(function (e) { var E = C.events[e.id]; n *= (E.traffic || 1) * (E.bands && E.bands[band] || 1); });
    if (s.deal && C.offers[s.deal.id].bands) n *= C.offers[s.deal.id].bands[band] || 1;
    return n;
  }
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
    s.today = { seed: seed == null ? Math.floor(Math.random() * 4294967296) : seed, weather: s.forecast, spend: spend, actions: [] };
    return s.today;
  }

  // ---------- The day ----------
  // run.t = minutes since opening. Customer states:
  //   enter > queue > order > (toseat > wait | pickup) > eat > leave, or away (walked past, line too long)
  function begin(s) {
    var T = s.today, r = rng(T.seed), list = [];
    T.actions = T.actions || [];
    C.bands.forEach(function (b) {
      var n = b.rate * (b.to - b.from) * traffic(s, b.id, T.weather), count = Math.floor(n) + (r() < n % 1 ? 1 : 0);
      for (var i = 0; i < count; i++) list.push({ at: (b.from + r() * (b.to - b.from) - C.openHour) * 60, band: b.id });
    });
    C.regulars.forEach(function (x) {
      if (r() > C.regular.visit || !unlocked(s, dish(x.item)) || !s.menu[x.item]) return;
      var at = (x.hour + r() * 0.5 - C.openHour) * 60, b = C.bands.find(function (k) { return x.hour >= k.from && x.hour < k.to; }) || C.bands[0];
      list.push({ at: at, band: b.id, reg: x.id });
      if (s.regs[x.id] >= C.regular.max) list.push({ at: at + 0.5, band: b.id });        // brings a friend
    });
    if (s.rep >= C.critic.rep && r() < C.critic.chance) list.push({ at: (11 + r() * 7 - C.openHour) * 60, band: 'tengah', critic: true });
    list.sort(function (a, b) { return a.at - b.at; });
    var seats = [];
    for (var i = 0; i < s.tables * 2; i++) seats.push(null);
    var per = {};
    C.dishes.forEach(function (d) { per[d.id] = { sold: 0, revenue: 0, cost: 0, out: 0, pricey: 0 }; });
    var want = {};
    C.dishes.forEach(function (x) { want[x.id] = 0; });
    var cooks = [{ kind: s.staff.barista ? 'food' : 'all' }];
    if (s.staff.barista) cooks.push({ kind: 'drink' });
    if (s.staff.tukang2) cooks.push({ kind: 'food' });
    var run = { s: s, r: r, t: 0, arrivals: list, next: 0, people: [], line: [], seats: seats, jobs: [], cooks: cooks, helpUntil: 0, nextAct: 0,
      left: { bantu: C.help.bantu.uses, kuih: C.help.kuih.uses }, notes: [], busy: null, per: per, want: want, repDelta: 0, served: 0, lost: { queue: 0, out: 0, pricey: 0, seat: 0 }, waits: [],
      revenue: 0, extra: 0, extraCost: 0, combos: 0, hearts: {}, critic: null, visitors: list.length, done: false };
    startDeal(run);
    return run;
  }
  // An accepted offer that plays out during the day
  function startDeal(run) {
    var s = run.s, d = s.deal; if (!d) return;
    if (d.id === 'kelas') run.extra += d.pay;
    if (d.id !== 'katering') return;
    var x = dish(d.dish), n = d.n;
    if (x.uses.some(function (id) { return stock(s, id) < n; })) { run.deal = 'gagal'; rep(run, C.offers.katering.failRep); return; }
    for (var i = 0; i < n; i++) x.uses.forEach(function (id) { take(s, id); });
    run.extraCost += round2(n * dishCost(x, s));
    run.deal = 'masak'; run.batches = Math.ceil(n / 4);
    for (i = 0; i < run.batches; i++) run.jobs.push({ cater: true, id: d.dish, need: x.cook * 1.7 });
  }
  function caterDone(run) {
    if (--run.batches > 0) return;
    var O = C.offers.katering, ok = run.t <= O.by;
    run.deal = ok ? 'siap' : 'lewat'; run.extra += round2(run.s.deal.pay * (ok ? 1 : O.late)); if (ok) rep(run, O.okRep);
    run.notes.push({ t: run.t, id: run.deal });
  }
  function canHelp(run, k) { return !run.done && run.left[k] > 0 && !(k === 'bantu' && run.t < run.helpUntil); }
  // Buttons are saved with the day, so replaying the day after a reload gives the same result.
  function help(run, k) {
    var queued = run.s.today.actions.slice(run.nextAct).some(function (a) { return a.k === k; });
    if (!canHelp(run, k) || queued) return false;
    run.s.today.actions.push({ t: run.t, k: k });
    return true;
  }
  function applyHelp(run, k) {
    var H = C.help[k];
    run.left[k]--;
    if (k === 'bantu') { run.helpUntil = run.t + H.minutes; if (!run.cooks.some(function (c) { return c.tauke; })) run.cooks.push({ kind: 'all', tauke: true }); return; }
    run.extraCost += H.cost;
    run.people.forEach(function (p) {
      if (p.since != null && (p.state === 'queue' || p.state === 'enter')) p.since = run.t;
      if (p.ordered != null && p.left > 0) { p.ordered += Math.min(H.minutes, run.t - p.ordered); p.say = { kuih: true }; }
    });
  }
  function go(run, p, state, dur) { p.state = state; p.t0 = run.t; p.t1 = dur == null ? null : run.t + dur; }
  function rep(run, n) {
    if (n > 0) n *= (1 - run.s.rep / C.rep.ceiling) * 1.3 * owned(run.s).reduce(function (m, g) { return m * (g.good || 1); }, 1);
    run.repDelta += n;
  }
  function lose(run, p, why, d) {
    run.lost[why]++;
    rep(run, why === 'out' ? C.rep.out : why === 'pricey' ? C.rep.pricey : C.rep.queue);
    p.say = { bad: true, why: why, dish: d && d.id };
    if (p.reg) run.hearts[p.reg] = -1;
    if (p.critic) { run.critic = 'kecewa'; run.repDelta += C.critic.bad; }
    leave(run, p);
  }
  function leave(run, p) {
    if (p.seat != null) { p.from = p.seat; run.seats[p.seat] = null; p.seat = null; }
    go(run, p, 'leave', C.time.leave);
  }
  function freeSeat(run) {                           // spread out: an empty table first
    var open = [];
    var D = run.s.deal, O = C.offers.kelas, held = D && D.id === 'kelas' && run.t > O.from - 30 && run.t < O.to ? O.seats : 0;
    run.seats.forEach(function (x, i) { if (!x && i >= held) open.push(i); });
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
  // One dish at `off` discount: true if they buy it, else the reason
  function buy(run, p, d, off) {
    var s = run.s, W = C.willing, cost = s.prices[d.id] * (1 - (off || 0)), st = run.per[d.id];
    if (cost > d.ref * (W.from + run.r() * W.spread + W.repBonus * s.rep / 100) + 1e-9) { st.pricey++; return 'pricey'; }
    run.want[d.id]++;
    if (d.uses.some(function (id) { return !stock(s, id); })) { st.out++; return 'out'; }
    d.uses.forEach(function (id) { take(s, id); });
    st.sold++; st.revenue += cost; st.cost += dishCost(d, s);
    run.revenue += cost; p.items.push(d.id); p.paid += cost; p.usual += d.ref;
    return true;
  }
  // Tries up to two dishes; returns the dish bought, or null with the reason in `why`.
  function tryBuy(run, p, kind, tries) {
    var skip = [], why = null;
    for (var n = 0; n < tries; n++) {
      var d = !n && p.reg && !kind ? dish(regular(p.reg).item) : choose(run, p, kind, skip);
      if (!d) break;
      skip.push(d.id);
      var got = buy(run, p, d, 0);
      if (got === true) return { dish: d };
      why = why || { why: got, dish: d };
      if (p.reg) break;
    }
    return why || { why: 'out', dish: null };
  }
  function takeOrder(run, p) {
    p.items = []; p.paid = 0; p.usual = 0;
    var first = tryBuy(run, p, null, 2), cb = comboOn(run.s);
    if (first.why) return lose(run, p, first.why, first.dish);
    if (first.dish.kind === 'food') {
      if (cb && cb.food === first.dish.id && run.r() < C.combo.take[cb.off]) {
        if (buy(run, p, dish(cb.drink), cb.off) === true) {                      // the dish gets the discount too
          var cut = run.s.prices[cb.food] * cb.off;
          run.per[cb.food].revenue -= cut; run.revenue -= cut; p.paid -= cut; run.combos++;
        }
      } else if (run.r() < C.drinkWithFood) tryBuy(run, p, 'drink', 1);
    }
    p.say = { items: p.items.slice() };
    p.ordered = run.t; p.left = p.items.length;
    p.items.forEach(function (id) { run.jobs.push({ p: p, id: id, need: dish(id).cook }); });
    if (p.takeaway) go(run, p, 'pickup', null);
    else go(run, p, 'toseat', C.time.toSeat);
  }
  function serve(run, p) {                           // everything they ordered is ready
    var wait = run.t - p.ordered, R = C.rep;
    run.waits.push(wait); run.served++; p.wait = wait;
    rep(run, (wait <= R.goodWait ? R.good : wait <= R.okWait ? R.ok : R.slow) + clamp((1 - p.paid / p.usual) * R.value, -0.15, 0.06));
    if (p.reg) run.hearts[p.reg] = wait <= C.regular.wait ? 1 : 0;
    if (p.critic) { var fast = wait <= C.critic.wait; run.critic = fast ? 'suka' : 'kecewa'; run.repDelta += fast ? C.critic.good : C.critic.bad; }
    if (p.takeaway) { p.say = { items: p.items, done: true }; return leave(run, p); }
    var E = C.time.eat;
    p.ready = true; p.eat = (E[0] + run.r() * (E[1] - E[0])) * (run.s.staff.pelayan ? C.waiter.eat : 1) * owned(run.s).reduce(function (m, g) { return m * (g.eat || 1); }, 1);
  }

  function minute(run, dt) {
    var T = C.time, s = run.s, acts = s.today.actions;
    run.t += dt;
    while (run.nextAct < acts.length && acts[run.nextAct].t < run.t) applyHelp(run, acts[run.nextAct++].k);
    var helping = run.t < run.helpUntil;
    while (run.next < run.arrivals.length && run.arrivals[run.next].at <= run.t) {
      var a = run.arrivals[run.next++];
      var p = { id: run.next, seed: Math.floor(run.r() * 1000), band: a.band, takeaway: run.r() < C.takeaway && !a.reg && !a.critic, seat: null, reg: a.reg, critic: a.critic };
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
      if (head && (head.takeaway || head.seat != null)) { go(run, head, 'order', (s.staff.pelayan ? C.waiter.order : T.order) * (helping ? C.help.bantu.tillSlower : 1)); run.busy = head; }
    }
    // Each cook makes one thing at a time, oldest order first. Catering waits for a quiet moment until 10am.
    var patience = T.patience + owned(s).reduce(function (n, g) { return n + (g.patience || 0); }, 0);
    run.cooks.forEach(function (c) {
      if (c.tauke && !helping && !c.job) return;
      if (!c.job) {
        var fits = function (j) { return c.kind === 'all' || dish(j.id).kind === c.kind; }, i = -1, k;
        for (k = 0; k < run.jobs.length; k++) if (!run.jobs[k].cater && fits(run.jobs[k])) { i = k; break; }
        if (i < 0 || run.t > 120) for (k = 0; k < run.jobs.length; k++) if (run.jobs[k].cater && fits(run.jobs[k])) { i = k; break; }
        if (i >= 0) c.job = run.jobs.splice(i, 1)[0];
      }
      if (c.job && (c.job.need -= dt) <= 0) {
        var j = c.job; c.job = null;
        if (j.cater) caterDone(run); else if (--j.p.left === 0) serve(run, j.p);
      }
    });
    run.people.forEach(function (p) {
      if (p.state === 'enter' && p.t1 <= run.t) go(run, p, 'queue', null);
      else if (p.state === 'queue' && p !== head && run.t - p.since > patience) { run.line.splice(run.line.indexOf(p), 1); lose(run, p, 'queue'); }
      else if (p.state === 'toseat' && p.t1 <= run.t) go(run, p, 'wait', null);
      if (p.state === 'wait' && p.ready) go(run, p, 'eat', p.eat);
      else if (p.state === 'eat' && p.t1 <= run.t) { p.say = null; leave(run, p); }
      else if ((p.state === 'leave' || p.state === 'away') && p.t1 <= run.t) p.gone = true;
    });
    run.people = run.people.filter(function (p) { return !p.gone; });
    if (run.next >= run.arrivals.length && !run.people.length && !run.batches) run.done = true;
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
    var used = C.dishes.reduce(function (n, d) { return n + run.per[d.id].cost; }, 0), fixed = fixedCosts(s), deal = s.deal;
    var musician = deal && deal.cost ? deal.cost : 0;
    var profit = round2(run.revenue + run.extra - used - run.extraCost - musician - spoiledValue - fixed);
    var before = Math.round(s.rep), avg = run.waits.length ? run.waits.reduce(function (a, b) { return a + b; }, 0) / run.waits.length : 0;
    activeEvents(s).forEach(function (e) { run.repDelta += C.events[e.id].rep || 0; });
    s.rep = clamp(s.rep + clamp(run.repDelta, -C.rep.dayMax, C.rep.dayMax), 0, 100);
    s.cash = round2(s.cash + run.revenue + run.extra - (run.extraCost - (deal && deal.id === 'katering' && run.deal !== 'gagal' ? round2(deal.n * dishCost(dish(deal.dish), s)) : 0)) - fixed + C.shopAllowance);
    s.earned = round2(s.earned + profit);
    s.streak = profit >= C.goals.profit ? s.streak + 1 : 0;
    s.best = Math.max(s.best, profit); s.served += run.served;
    s.history = s.history.concat([profit]).slice(-14);
    s.lastDish = run.want;
    // Regulars: hearts up or down, and a gift the first time someone reaches five
    var regs = [];
    Object.keys(run.hearts).forEach(function (id) {
      var h = run.hearts[id], was = s.regs[id];
      s.regs[id] = clamp(was + h, 0, C.regular.max);
      var gift = s.regs[id] === C.regular.max && !(s.gifts = s.gifts || {})[id];
      if (gift) { s.gifts[id] = true; s.cash = round2(s.cash + C.regular.gift); }
      regs.push({ id: id, h: h, now: s.regs[id], gift: gift });
    });
    var help = 0;
    if (s.cash < C.rescue.below) { help = C.rescue.amount; s.cash = round2(s.cash + help); s.invested += help; }
    s.lastReport = { day: s.day, weather: s.today.weather, per: run.per, revenue: round2(run.revenue), used: round2(used),
      spoiled: spoiled, spoiledValue: round2(spoiledValue), fixed: fixed, extra: round2(run.extra), extraCost: round2(run.extraCost + musician), deal: deal, dealState: run.deal || null,
      combos: run.combos, regs: regs, critic: run.critic, allowance: C.shopAllowance, help: help, profit: profit,
      served: run.served, visitors: run.visitors, lost: run.lost, wait: Math.round(avg), repBefore: before, repAfter: Math.round(s.rep) };
    var c = s.challenge, met = challengeMet(c, s.lastReport);
    s.lastReport.challenge = c; s.lastReport.met = met;
    if (met) { s.cash = round2(s.cash + c.reward); s.met = (s.met || 0) + 1; }
    var g = goals(s);
    if (!s.won && g.paid && g.rep && g.streak) { s.won = true; s.lastReport.won = true; }
    s.today = null;
    return s.lastReport;
  }
  function nextDay(s) { s.day++; s.lastReport = null; s.forecast = null; startDay(s); }
  function goals(s) {
    return { paid: s.earned >= s.invested, rep: s.rep >= C.goals.rep, streak: s.streak >= C.goals.days };
  }

  return { staffer: staffer, gear: gear, regular: regular, has: has, unlocked: unlocked, activeEvents: activeEvents, price: price, toggleMenu: toggleMenu, comboOn: comboOn,
    hire: hire, letGo: letGo, buyGear: buyGear, answer: answer, canHelp: canHelp, help: help, wages: wages, fresh: fresh, load: load, save: save, round2: round2, dish: dish, ingredient: ingredient, stock: stock, daysLeft: daysLeft,
    orderCost: orderCost, changeOrder: changeOrder, menuOn: menuOn, dishCost: dishCost, portions: portions, suggest: suggest,
    weekday: weekday, startDay: startDay, fixedCosts: fixedCosts, tablePrice: tablePrice, buyTable: buyTable, openDay: openDay,
    begin: begin, advance: advance, finish: finish, closeDay: closeDay, nextDay: nextDay, goals: goals };
})();
