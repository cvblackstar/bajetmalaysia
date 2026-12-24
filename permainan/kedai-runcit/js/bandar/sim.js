// Region 3 rules. Pure logic, no DOM. One day = a few decisions, then every branch trades at once;
// the whole day's result is worked out and saved straight away, and the screen plays it back.
window.KR = window.KR || {};

KR.bandarSim = (function () {
  var C = KR.bandarConfig;
  function round(n) { return Math.round(n); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  function find(list, id) { return list.find(function (x) { return x.id === id; }); }
  function district(id) { return find(C.districts, id); }
  function manager(id) { return find(C.managers, id); }
  function event(id) { return find(C.events, id); }

  // ---------- Save data ----------
  // names = the player's own shop and cafe, which become the first two branches
  function fresh(names) {
    names = names || {};
    var s = { version: C.version, name: names.company || 'Kumpulan Bajet', day: 1, cash: C.startCash, fame: C.startFame, hq: 0, moves: C.hq[0].moves,
      branches: [], nextId: 1, morale: {}, raises: {}, pool: [], events: [], letter: null, loans: [], supplier: 0, city: null,
      history: [], lastReport: null, won: null, rescues: 0, earned: 0, seenIntro: false };
    var a = add(s, 'taman', 0, 'kedai', names.kedai), b = add(s, 'uni', 0, 'kafe', names.kafe);
    [a, b].forEach(function (x) { x.known = 0.92; x.opens = 1; });
    newDay(s);
    return s;
  }
  function load() {
    var saved = KR.platform.storage.load(C.saveKey);
    return saved && typeof saved === 'object' && saved.branches ? Object.assign(fresh(), saved) : null;
  }
  function save(s) { return KR.platform.storage.save(C.saveKey, s); }
  function add(s, d, site, type, name) {
    var b = { id: s.nextId++, d: d, site: site, type: type, name: name || '', price: 'biasa', man: null, known: C.known.start, cond: 100, reno: 0,
      shut: 0, promo: 0, leak: 0, streak: 0, opens: s.day + 1, last: null, total: 0 };
    s.branches.push(b); return b;
  }

  // ---------- Looking things up ----------
  function weekday(day) { return (day - 1) % 7; }
  function branch(s, id) { return find(s.branches, id); }
  function at(s, d, site) { return s.branches.find(function (b) { return b.d === d && b.site === site; }) || null; }
  function isOpen(s, b) { return s.day >= b.opens && s.day > b.shut; }
  function active(s) { return s.events.filter(function (e) { return e.from <= s.day && s.day <= e.to; }); }
  function office(s) { return C.hq[s.hq]; }
  function hired(s) { return s.branches.map(function (b) { return b.man; }).filter(Boolean); }
  function salary(s, id) { return C.salary[manager(id).stars] + (s.raises[id] || 0); }
  function morale(s, id) { return s.morale[id] == null ? C.morale.start : s.morale[id]; }

  // Everything that moves one branch's takings today, as named multipliers, so the report can say why.
  function factors(s, b) {
    var D = district(b.d), S = D.sites[b.site], M = b.man && manager(b.man), k = M && C.skills[M.skill], F = C.fame.mult, f = {};
    f.hari = D.week[weekday(s.day)];
    f.jenis = D.fit[b.type];
    f.tapak = S.crowd;
    f.harga = D.price[b.price];
    f.pengurus = M ? (1 + k.crowd * M.stars * (D.likes === M.skill ? C.match : 1)) * (morale(s, b.man) < C.morale.low ? C.morale.lowMult : 1) : C.noManager;
    f.keadaan = C.condition.floor + (1 - C.condition.floor) * b.cond / 100;
    f.baru = b.known;
    f.nama = F[0] + (F[1] - F[0]) * s.fame / 100;
    f.ubahsuai = 1 + C.renovate.crowd * b.reno;
    f.kempen = 1 + (b.promo >= s.day ? C.campaigns.kecil.crowd : 0) + (s.city >= s.day ? C.campaigns.besar.crowd : 0);
    f.acara = active(s).reduce(function (n, e) { var E = event(e.id); return !E.d || E.d === b.d ? n * E.crowd : n; }, 1) * (b.leak >= s.day ? C.letters.paip.crowd : 1);
    var mate = s.branches.find(function (x) { return x !== b && x.d === b.d && isOpen(s, x); });
    f.jiran = mate ? (mate.type === b.type ? C.pair.same : C.pair.mixed) : 1;
    return f;
  }
  function costs(s, b) {
    var D = district(b.d), M = b.man && manager(b.man), k = M && C.skills[M.skill];
    var save = M && k.wage ? k.wage * M.stars * (D.likes === M.skill ? C.match : 1) : 0;
    return { rent: round(D.rent * D.sites[b.site].rent), wage: round(C.types[b.type].wage * (1 - save)), salary: M ? salary(s, b.man) : 0 };
  }
  // Expected result today, before luck: { sales (after goods), rent, wage, salary, profit, low, high, factors }
  function forecast(s, b) {
    var c = costs(s, b), f = factors(s, b), open = isOpen(s, b), started = s.day >= b.opens;
    var sales = open ? Object.keys(f).reduce(function (n, k) { return n * f[k]; }, district(b.d).base) * (1 + (s.supplier >= s.day ? C.letters.pembekal.margin : 0)) : 0;
    var fixed = started ? c.rent + c.wage + c.salary : c.salary;
    return { sales: round(sales), rent: started ? c.rent : 0, wage: started ? c.wage : 0, salary: c.salary, fixed: fixed, profit: round(sales - fixed),
      low: round(sales * (1 - C.noise) - fixed), high: round(sales * (1 + C.noise) - fixed), factors: f, open: open };
  }
  // The biggest thing holding a branch back that the player can do something about (or at least understand)
  function reason(s, b, f) {
    f = f || factors(s, b);
    if (s.day < b.opens) return 'bina';
    if (s.day <= b.shut) return 'tutup';
    var best = Math.max.apply(null, Object.keys(district(b.d).price).map(function (p) { return district(b.d).price[p]; }));
    var gap = { hari: f.hari, jenis: f.jenis / 1.1, harga: f.harga / best, pengurus: b.man ? f.pengurus / 1.05 : 0.8, keadaan: f.keadaan, baru: f.baru, acara: f.acara, jiran: f.jiran };
    var worst = Object.keys(gap).sort(function (x, y) { return gap[x] - gap[y]; })[0];
    return gap[worst] < 0.97 ? worst : 'nasib';
  }

  // ---------- Decisions ----------
  function spend(s, cost) { if (s.moves < 1 || s.cash < cost) return false; s.moves--; s.cash -= cost; return true; }
  function canOpen(s, d) { return s.fame >= district(d).fame; }
  function openCost(d) { return district(d).open; }
  function open(s, d, site, type) {
    if (at(s, d, site) || !canOpen(s, d) || !spend(s, openCost(d))) return null;
    return add(s, d, site, type);
  }
  function setManager(s, id, man) {                  // hire from the applicants, or move someone over (they swap places)
    var b = branch(s, id), from = s.branches.find(function (x) { return x.man === man; });
    if (!b || b.man === man || (!from && s.pool.indexOf(man) < 0) || !spend(s, 0)) return false;
    var old = b.man;
    b.man = man;
    if (from) from.man = old; else { s.pool = s.pool.filter(function (x) { return x !== man; }); if (s.morale[man] == null) s.morale[man] = C.morale.start; if (old) leave(s, old); }
    return true;
  }
  function dismiss(s, id) { var b = branch(s, id); if (!b.man || !spend(s, 0)) return false; leave(s, b.man); b.man = null; return true; }
  function leave(s, man) { delete s.morale[man]; delete s.raises[man]; }
  function setPrice(s, id, p) { var b = branch(s, id); if (b.price === p || !C.prices[p] || !spend(s, 0)) return false; b.price = p; return true; }
  function renovate(s, id) {
    var b = branch(s, id);
    if (b.reno >= C.renovate.max || !isOpen(s, b) || !spend(s, C.renovate.price)) return false;
    b.reno++; b.shut = s.day + C.renovate.days - 1; b.cond = 100; return true;
  }
  function visit(s, id) {
    var b = branch(s, id); if (s.day < b.opens || !spend(s, 0)) return false;
    b.cond = 100; if (b.man) s.morale[b.man] = clamp(morale(s, b.man) + C.morale.visit, 0, 100);
    return true;
  }
  function campaign(s, id) {                         // id = a branch, or null for the whole city
    var K = id == null ? C.campaigns.besar : C.campaigns.kecil, b = id != null && branch(s, id);
    if ((b ? b.promo : s.city) >= s.day || !spend(s, K.price)) return false;
    if (b) b.promo = s.day + K.days - 1; else { s.city = s.day + K.days - 1; s.fame = clamp(s.fame + K.fame, 0, 100); }
    return true;
  }
  function close(s, id) {
    var b = branch(s, id); if (s.branches.length < 2 || !spend(s, 0)) return false;
    if (b.man) leave(s, b.man);
    s.cash += round(openCost(b.d) * C.closeBack);
    s.branches = s.branches.filter(function (x) { return x !== b; });
    if (s.letter && s.letter.b === id) s.letter = null;
    return true;
  }
  function upgradeHq(s) {                            // doesn't use a decision; the extra one counts from today
    var n = C.hq[s.hq + 1]; if (!n || s.cash < n.price) return false;
    s.cash -= n.price; s.hq++; s.moves += n.moves - C.hq[s.hq - 1].moves; return true;
  }

  // ---------- Letters ----------
  function makeLetter(s) {
    var L = C.letters, open = s.branches.filter(function (b) { return isOpen(s, b); }), staffed = open.filter(function (b) { return b.man; }), can = ['tv', 'amal'];
    if (open.length > 1) can.push('paip');
    if (staffed.length) can.push('gaji', 'latihan');
    if (s.supplier < s.day) can.push('pembekal');
    if (!s.loans.length && s.cash < 20000) can.push('pinjaman');
    can = can.filter(function (id) { return id !== s.lastLetter; });
    var id = pick(can), out = { id: id };
    if (id === 'paip') out.b = pick(open).id;
    if (id === 'gaji') { out.b = pick(staffed).id; out.man = branch(s, out.b).man; }
    s.lastLetter = id;
    return out;
  }
  function letterCost(s, l) { return C.letters[l.id].cost || 0; }
  function answer(s, yes) {                          // yes = the first choice. Returns false if it can't be paid for.
    var l = s.letter, L = l && C.letters[l.id]; if (!l) return false;
    if (yes && L.cost) { if (s.cash < L.cost) return false; s.cash -= L.cost; }
    if (l.id === 'paip' && !yes) branch(s, l.b).leak = s.day + L.days - 1;
    if (l.id === 'gaji' && s.morale[l.man] != null) {
      if (yes) { s.raises[l.man] = (s.raises[l.man] || 0) + L.raise; s.morale[l.man] = clamp(s.morale[l.man] + L.up, 0, 100); }
      else s.morale[l.man] = clamp(s.morale[l.man] + L.morale, 0, 100);
    }
    if (yes && L.fame) s.fame = clamp(s.fame + L.fame, 0, 100);
    if (yes && l.id === 'pembekal') s.supplier = s.day + L.days - 1;
    if (yes && l.id === 'pinjaman') { s.cash += L.cash; s.loans.push({ pay: L.pay, left: L.days }); }
    if (yes && l.id === 'latihan') Object.keys(s.morale).forEach(function (m) { s.morale[m] = clamp(s.morale[m] + L.morale, 0, 100); });
    s.letter = null;
    return true;
  }

  // ---------- The day ----------
  function runDay(s) {
    if (s.letter) answer(s, false);                  // unanswered letters count as a no
    var R = { day: s.day, rows: [], total: 0, office: office(s).cost, loan: 0, quits: [], fame0: s.fame }, K = C.known, Q = C.condition, H = C.morale;
    s.branches.forEach(function (b) {
      var f = forecast(s, b), sales = round(f.sales * (1 + (Math.random() * 2 - 1) * C.noise)), profit = sales - f.fixed, M = b.man && manager(b.man);
      if (s.day < b.opens) { R.rows.push({ id: b.id, sales: 0, fixed: f.fixed, profit: -f.fixed, building: true, why: 'bina', streak: 0 }); R.total -= f.fixed; return; }
      b.last = profit; b.total += profit; b.streak = profit > 0 ? b.streak + 1 : 0;
      s.fame = clamp(s.fame + (profit > 0 ? C.fame.win : C.fame.loss), 0, 100);
      R.rows.push({ id: b.id, sales: sales, rent: f.rent, wage: f.wage, salary: f.salary, fixed: f.fixed, profit: profit, streak: b.streak, why: profit > 0 ? null : reason(s, b, f.factors), closed: !f.open });
      R.total += profit;
      if (f.open) b.known = Math.min(1, b.known + K.step);
      b.cond = clamp(b.cond - (M ? Q.decay - (M.skill === 'servis' ? C.skills.servis.decay * M.stars : 0) : Q.alone), 0, 100);
      if (M) s.morale[b.man] = clamp(morale(s, b.man) + H.day + (profit > 0 ? H.win : H.loss), 0, 100);
    });
    s.branches.forEach(function (b) {                // someone unhappy for too long resigns
      if (b.man && morale(s, b.man) <= H.quit) { R.quits.push({ man: b.man, b: b.id }); leave(s, b.man); b.man = null; }
    });
    s.loans.forEach(function (l) { R.loan += l.pay; l.left--; });
    s.loans = s.loans.filter(function (l) { return l.left > 0; });
    R.net = R.total - R.office - R.loan;
    s.cash += R.net; s.earned += R.net;
    if (s.cash < C.rescue.below) { R.rescue = C.rescue.amount + Math.ceil(-s.cash / 1000) * 1000; s.cash += R.rescue; s.fame = clamp(s.fame - 5, 0, 100); s.rescues++; }
    s.history = s.history.concat([R.net]).slice(-21);
    R.fame1 = s.fame;
    var g = goal(s);
    if (g.done && !s.won) { s.won = s.day; R.won = true; }
    s.lastReport = R;
    return R;
  }
  function goal(s) {
    var G = C.goal, n = s.branches.length, ok = s.branches.filter(function (b) { return b.streak >= G.days; }).length;
    return { branches: n, ready: ok, done: n >= G.branches && ok === n };
  }
  function nextDay(s) { s.day++; s.lastReport = null; newDay(s); }
  function newDay(s) {
    s.moves = office(s).moves;
    if (C.poolDays.indexOf(weekday(s.day)) >= 0 || s.day === 1) {
      var free = C.managers.filter(function (m) { return hired(s).indexOf(m.id) < 0 && (s.day > 3 || m.stars < 3); });
      s.pool = [];
      while (s.pool.length < C.pool && free.length) s.pool.push(free.splice(Math.floor(Math.random() * free.length), 1)[0].id);
    }
    s.events = s.events.filter(function (e) { return e.to >= s.day; });
    if (s.day > 2 && s.events.length < 2 && Math.random() < C.eventChance) {
      var mine = {}; s.branches.forEach(function (b) { mine[b.d] = 1; });
      var can = C.events.filter(function (e) { return (!e.d || mine[e.d]) && e.id !== s.lastEvent && !s.events.some(function (x) { return (event(x.id).d || '') === (e.d || ''); }); });
      if (can.length) { var e = pick(can); s.lastEvent = e.id; s.events.push({ id: e.id, from: s.day, to: s.day + e.days - 1 }); }
    }
    s.letter = s.day > 1 && Math.random() < C.letterChance ? makeLetter(s) : null;
  }

  return { fresh: fresh, load: load, save: save, district: district, manager: manager, event: event, weekday: weekday, branch: branch, at: at, isOpen: isOpen, active: active,
    office: office, salary: salary, morale: morale, factors: factors, costs: costs, forecast: forecast, reason: reason, canOpen: canOpen, openCost: openCost, open: open,
    setManager: setManager, dismiss: dismiss, setPrice: setPrice, renovate: renovate, visit: visit, campaign: campaign, close: close, upgradeHq: upgradeHq,
    letterCost: letterCost, answer: answer, runDay: runDay, goal: goal, nextDay: nextDay, hired: hired };
})();
