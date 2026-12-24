// The cafe page: draws the screens, plays the day and saves progress.
(function () {
  var C = KR.kafeConfig, G = KR.config, S = KR.kafeSim, V = KR.kafeScene, A = KR.art, SFX = KR.audio, I = KR.i18n, t = I.t;
  var $ = function (id) { return document.getElementById(id); }, esc = KR.regions.esc;
  var s = S.load(), day = null, speed = 2;
  // Test builds only: kafe.html#uji opens the cafe without playing region 1 first. Off on the live site.
  if (!s && window.location.hash === '#uji' && !/(^|\.)bajetmy\.my$/.test(window.location.hostname)) s = S.fresh();

  function rm(n) { return (n < 0 ? '-RM' : 'RM') + Math.abs(n).toFixed(2); }
  function rm0(n) { return (n < 0 ? '-RM' : 'RM') + Math.abs(Math.round(n)).toLocaleString('en-MY'); }
  function icon(id) { return '<img class="sprite sticker" alt="" src="stickers/kafe/' + id + '.webp">'; }
  function save() { S.save(s); }
  function dayName(d) { return t(G.dayNames[S.weekday(d)]); }

  // ---------- Morning screens ----------
  function header() {
    $('dayLabel').textContent = t('Hari {d} · {name}', { d: s.day, name: dayName(s.day) });
    $('shopName').textContent = s.name;
    $('cash').textContent = rm(s.cash); $('rep').textContent = Math.round(s.rep); $('repBar').style.width = s.rep + '%';
    $('cap').textContent = s.tables + '/' + C.maxTables;
  }
  function goals() {
    var g = S.goals(s), done = s.won;
    if (done) g = { paid: true, rep: true, streak: true };
    function row(ok, text, share) { return '<div class="kgoal' + (ok ? ' done' : '') + '"><span>' + (ok ? '✓ ' : '') + text + '</span><i style="width:' + Math.max(0, Math.min(100, share * 100)) + '%"></i></div>'; }
    $('goal').innerHTML = '<strong>' + t('Sasaran kafe') + '</strong><div class="kgoals">' +
      row(g.paid, t('Balik modal {a} / {b}', { a: rm0(s.earned), b: rm0(s.invested) }), done ? 1 : s.earned / s.invested) +
      row(g.rep, t('Reputasi {a} / {b}', { a: Math.round(s.rep), b: C.goals.rep }), done ? 1 : s.rep / C.goals.rep) +
      row(g.streak, t('Untung {p} sehari, {a} / {b} hari berturut-turut', { p: rm0(C.goals.profit), a: Math.min(s.streak, C.goals.days), b: C.goals.days }), done ? 1 : s.streak / C.goals.days) + '</div>' +
      '<p class="hint">' + t(done ? 'Sasaran kafe tercapai! Bandar dah terbuka di Peta.' : 'Capai ketiga-tiga sasaran untuk buka Bandar.') + '</p>';
  }
  function today() {
    var w = s.forecast;
    $('weather').innerHTML = '<div class="wicon">' + A.weather(w) + '</div><div><span class="eyebrow">' + t('Ramalan cuaca') + '</span><h3>' + t(G.weathers[w].name) + '</h3></div>';
    $('forecast').innerHTML = '<div><h3>' + t('Hari ini di kafe') + '</h3><p>' + t('Kos tetap {c} sehari: sewa, gaji dan bil. Kedai runcit hantar {a} setiap malam.', { c: rm0(S.fixedCosts(s)), a: rm0(C.shopAllowance) }) + '</p>' +
      '<p class="week-note">' + t('Waktu sibuk: sarapan, makan tengah hari dan minum petang.') + '</p></div>';
  }
  function name(id) { return esc(t(S.dish(id).name)); }
  function challengeText(c) {
    return c.id === 'jual' ? t('Jual {n} {p} hari ini.', { n: c.n, p: name(c.dish) }) : c.id === 'laju' ? t('Purata menunggu {n} minit atau kurang.', { n: c.n })
      : c.id === 'cukup' ? t('Tiada hidangan yang habis bahan.') : t('Tiada bahan rosak malam ini.');
  }
  // Morning news: today's events, an offer that needs an answer, and the small daily target
  function news() {
    var o = s.offer, d = s.deal, c = s.challenge, out = '';
    S.activeEvents(s).forEach(function (e) {
      var E = C.events[e.id], left = e.to - s.day;
      out += '<div class="letter' + (E.days > 1 ? ' week' : '') + '"><div class="lhead"><span>' + t('Berita') + '</span><span>' + (left ? t('{n} hari lagi', { n: left }) : t('Hari ini')) + '</span></div><strong>' + t(E.name) + '</strong><p>' + t(E.desc) + '</p></div>';
    });
    if (o || d) {
      var x = o || d, say = { dish: x.dish && name(x.dish), n: x.n, pay: rm0(x.pay || 0), cost: rm0(x.cost || 0), item: x.item && t(S.ingredient(x.item).name), seats: C.offers.kelas.seats };
      out += '<div class="letter offer"><div class="lhead"><span>' + t(o ? 'Tawaran' : 'Diterima') + '</span><span>' + t('Hari ini') + '</span></div><strong>' + t(C.offers[x.id].name) + '</strong><p>' + t({
        katering: 'Pejabat sebelah mahu {n} {dish} sebelum pukul 12 tengah hari. Bayaran {pay}. Lambat dapat separuh, tak cukup bahan reputasi turun.',
        muzik: 'Pemuzik jalanan nak main malam ini dengan bayaran {cost}. Lebih ramai orang akan datang waktu malam.',
        kelas: 'Kelas melukis nak sewa {seats} tempat duduk dari pukul 2 hingga 4 petang. Bayaran {pay}.',
        pembekal: 'Pembekal jual {n} bahagian {item} dengan separuh harga, {cost}.' }[x.id], say) + '</p>' +
        (o ? '<div class="row"><button class="btn small primary" data-offer="1"' + (o.cost && s.cash - S.orderCost(s) < o.cost ? ' disabled' : '') + '>' + t('Terima') + '</button><button class="btn small" data-offer="0">' + t('Tolak') + '</button></div>' : '') + '</div>';
    }
    if (c) out += '<div class="letter goalcard"><div class="lhead"><span>' + t('Cabaran hari ini') + '</span><span>+' + rm0(c.reward) + '</span></div><strong>' + challengeText(c) + '</strong></div>';
    $('news').innerHTML = out;
  }
  function combo() {
    var on = S.menuOn(s), F = on.filter(function (d) { return d.kind === 'food'; }), D = on.filter(function (d) { return d.kind === 'drink'; }), c = S.comboOn(s);
    function pick(id, list, val) { return '<select id="' + id + '" aria-label="' + t(id === 'comboFood' ? 'Makanan' : 'Minuman') + '">' + list.map(function (d) { return '<option value="' + d.id + '"' + (d.id === val ? ' selected' : '') + '>' + name(d.id) + '</option>'; }).join('') + '</select>'; }
    if (!F.length || !D.length) { $('combo').innerHTML = ''; $('combo').classList.add('hidden'); return; }
    $('combo').classList.remove('hidden');
    var full = c ? s.prices[c.food] + s.prices[c.drink] : 0;
    $('combo').innerHTML = '<div><strong>' + t('Set Kombo') + '</strong><p>' + (c ? t('{a} dan {b}: {p} (biasa {q})', { a: name(c.food), b: name(c.drink), p: '<b>' + rm(full * (1 - c.off)) + '</b>', q: rm(full) }) : t('Satu makanan dan satu minuman dengan diskaun. Lebih ramai akan tambah minuman.')) + '</p></div>' +
      '<div class="combo-pick">' + pick('comboFood', F, c && c.food) + pick('comboDrink', D, c && c.drink) +
      [0].concat(C.combo.offs).map(function (o) { return '<button class="btn small' + ((c ? c.off : 0) === o ? ' active' : '') + '" data-combo="' + o + '">' + (o ? '−' + Math.round(o * 100) + '%' : t('Tutup set')) + '</button>'; }).join('') + '</div>';
  }
  function needName(d) { var x = S.gear(d.needs) || S.staffer(d.needs); return t(x.name); }
  function menu() {
    var n = S.menuOn(s).length, list = C.dishes.filter(function (d) { return S.unlocked(s, d); }), shut = C.dishes.filter(function (d) { return !S.unlocked(s, d); });
    $('menuCount').textContent = t('{n} daripada {m} hidangan dalam menu', { n: n, m: C.menuMax });
    combo();
    $('dishes').innerHTML = list.map(function (d) {
      var on = s.menu[d.id], cost = S.dishCost(d, s), price = s.prices[d.id], n = S.portions(s, d), gain = S.round2(price - cost), last = s.lastPer && s.lastPer[d.id];
      return '<div class="product' + (on ? '' : ' locked') + '" data-id="' + d.id + '"><div class="picon">' + icon(d.id) + '</div>' +
        '<div><div class="pname">' + name(d.id) + '</div><div class="pmeta">' + t('Bahan {c} · Harga biasa {r} · Masak {m} minit', { c: rm(cost), r: rm(d.ref), m: d.cook }) + '</div>' +
        '<div class="pmeta">' + t('Laris: {w}', { w: when(d) }) + '</div>' +
        (last ? '<div class="demand">' + t('Semalam: jual {n}', { n: '<b>' + last.sold + '</b>' }) + (last.out ? '<b class="out">' + t(' · habis {n}', { n: last.out }) + '</b>' : '') + (last.pricey ? '<b class="pricey">' + t(' · kata mahal {n}', { n: last.pricey }) + '</b>' : '') + '</div>' : '') + '</div>' +
        '<div class="margin ' + (gain > 0 ? 'good' : 'bad') + '">' + (gain >= 0 ? '+' : '') + rm(gain) + t('/hidangan') + '</div>' +
        '<div class="controls"><div class="group"><label>' + t('Harga') + '</label><button class="step" data-act="price" data-n="-0.5">−</button><span class="val">' + rm(price) + '</span><button class="step" data-act="price" data-n="0.5">+</button></div>' +
        '<span class="enough' + (n ? '' : ' none') + '">' + (!on ? '' : n ? t('Cukup untuk {n}', { n: n }) : t('Bahan habis')) + '</span>' +
        '<button class="btn small' + (on ? ' active' : '') + '" data-act="menu" aria-pressed="' + !!on + '">' + t(on ? 'Dijual' : 'Tak dijual') + '</button></div></div>';
    }).join('') + shut.map(function (d) {
      return '<div class="product locked shut"><div class="picon">' + icon(d.id) + '</div><div><div class="pname">' + name(d.id) + '</div><div class="pmeta">' + t('Harga biasa {r} · Perlu {x}', { r: rm(d.ref), x: '<b>' + needName(d) + '</b>' }) + '</div></div></div>';
    }).join('');
  }
  function when(d) {                                 // the parts of the day (and weather) this dish sells best in
    var names = { pagi: 'pagi', tengah: 'tengah hari', petang: 'petang', malam: 'malam' }, out = Object.keys(d.bands).filter(function (b) { return d.bands[b] >= 1.2; }).map(function (b) { return t(names[b]); });
    if (d.weather.panas > 1.2) out.push(t('hari panas'));
    if (d.weather.hujan > 1.2) out.push(t('hari hujan'));
    return out.join(', ') || t('sepanjang hari');
  }
  function ingredients() {
    var need = {}; C.dishes.forEach(function (d) { if (S.unlocked(s, d)) d.uses.forEach(function (id) { need[id] = 1; }); });
    $('ingredients').innerHTML = C.ingredients.filter(function (i) { return need[i.id] || S.stock(s, i.id); }).map(function (i) {
      var have = S.stock(s, i.id), o = s.order[i.id], left = S.daysLeft(s, i.id), cost = S.price(s, i.id);
      var used = C.dishes.filter(function (d) { return d.uses.indexOf(i.id) >= 0 && S.unlocked(s, d); }), on = used.some(function (d) { return s.menu[d.id]; });
      var last = s.lastDish ? used.reduce(function (n, d) { return n + (s.lastDish[d.id] || 0); }, 0) : null;
      return '<div class="product' + (on ? '' : ' locked') + '" data-id="' + i.id + '"><div class="picon">' + icon(i.id) + '</div>' +
        '<div><div class="pname">' + t(i.name) + (cost !== i.cost ? '<span class="mkt ' + (cost > i.cost ? 'up' : 'down') + '">' + (cost > i.cost ? '+' : '−') + Math.round(Math.abs(cost / i.cost - 1) * 100) + '%</span>' : '') + '</div><div class="pmeta">' + t('{c} sebahagian', { c: rm(cost) }) + (i.keeps ? t(' · tahan {n} hari', { n: i.keeps }) + (left != null ? t(' (stok lama rosak dalam {n} hari)', { n: left }) : '') : t(' · tahan lama')) + '</div>' +
        '<div class="pmeta">' + t('Untuk {list}', { list: used.map(function (d) { return name(d.id); }).join(', ') }) + '</div></div><div class="demand">' + (last != null ? t('Semalam perlu {n}', { n: last }) : '') + '</div>' +
        '<div class="controls"><div class="group"><label>' + t('Stok') + '</label><button class="step" data-act="order" data-n="-5"' + (o ? '' : ' disabled') + '>−5</button><span class="val">' + have + (o ? ' + ' + o : '') + '</span>' +
        '<button class="step" data-act="order" data-n="5"' + (s.cash - S.orderCost(s) >= cost ? '' : ' disabled') + '>+5</button></div><strong class="cost">' + (o ? rm(o * cost) : '') + '</strong></div></div>';
    }).join('');
    $('orderCost').textContent = rm(S.orderCost(s));
  }
  function upgrades() {
    var free = s.cash - S.orderCost(s), p = S.tablePrice(s);
    function card(pic, title, text, foot, owned) { return '<div class="upgrade' + (owned ? ' owned' : '') + '"><div class="uicon">' + icon(pic) + '</div><h4>' + title + '</h4><p>' + text + '</p>' + foot + '</div>'; }
    function buy(attr, price, label) { return '<button class="btn primary" ' + attr + (free >= price ? '' : ' disabled') + '>' + label + '</button>'; }
    $('staffPanel').innerHTML = C.staff.map(function (x) {
      var on = s.staff[x.id];
      return card(x.id, t(x.name), t(x.desc) + ' ' + t('Gaji {w} sehari.', { w: rm0(x.wage) }), on ? '<button class="btn small" data-go="' + x.id + '">' + t('Berhentikan') + '</button>' : buy('data-hire="' + x.id + '"', x.hire, t('Ambil {p}', { p: rm0(x.hire) })), on);
    }).join('');
    var shut = C.gear.filter(function (g) { return !s.gear[g.id]; }), own = C.gear.filter(function (g) { return s.gear[g.id]; });
    function pic(g) { return g.id === 'ais' ? 'aisbox' : g.id; }
    $('gearPanel').innerHTML = card('meja', t('Set meja'), t('{a} daripada {b} meja, {n} tempat duduk.', { a: s.tables, b: C.maxTables, n: s.tables * 2 }) + ' ' + t('Lebih banyak meja, kurang orang balik sebab tiada tempat duduk.'),
        p ? buy('data-table="1"', p, t('Tambah meja {p}', { p: rm0(p) })) : '<span class="short">' + t('Kafe dah penuh meja') + '</span>', !p) +
      shut.map(function (g) { return card(pic(g), t(g.name), t(g.desc), buy('data-gear="' + g.id + '"', g.price, t('Beli {p}', { p: rm0(g.price) }))); }).join('') +
      own.map(function (g) { return card(pic(g), t(g.name), t(g.desc), '', true); }).join('');
  }
  function regulars() {
    $('regulars').innerHTML = '<h3>' + t('Pelanggan tetap') + '</h3><p class="hint">' + t('Layan mereka cepat untuk naikkan hati. Hati penuh, mereka bawa kawan setiap kali datang.') + '</p>' + C.regulars.map(function (x) {
      var d = S.dish(x.item), n = s.regs[x.id], open = S.unlocked(s, d), hearts = '';
      for (var i = 1; i <= C.regular.max; i++) hearts += '<i class="' + (i <= n ? 'on' : '') + '">♥</i>';
      return '<div class="regular' + (open ? '' : ' locked') + '"><div class="ic">' + icon(x.id) + '</div><div><strong>' + esc(x.name) + '</strong><span>' +
        t(open ? s.menu[x.item] ? 'Suka {p}. Datang sekitar {h}.' : 'Suka {p}, tapi ia tiada dalam menu hari ini.' : 'Akan datang bila kafe jual {p}.', { p: name(x.item), h: clock(x.hour) }) + '</span></div><div class="hearts">' + (open ? hearts : '') + '</div></div>';
    }).join('');
  }
  function clock(h) { var a = Math.round(h); return t({ pagi: '{n} pagi', petang: '{n} petang' }[a < 12 ? 'pagi' : 'petang'], { n: (a - 1) % 12 + 1 }); }
  function records() {
    var h = s.history, max = Math.max.apply(null, h.map(Math.abs).concat([1]));
    $('records').innerHTML = '<table><tr><td>' + t('Hari dibuka') + '</td><td>' + (s.day - 1) + '</td></tr><tr><td>' + t('Untung terkumpul') + '</td><td>' + rm(s.earned) + '</td></tr><tr><td>' + t('Hari paling untung') + '</td><td>' + rm(s.best) + '</td></tr><tr><td>' + t('Pelanggan dilayan') + '</td><td>' + s.served + '</td></tr></table>' +
      (h.length ? '<p class="hint">' + t('Untung 14 hari terakhir') + '</p><div class="spark">' + h.map(function (v) { return '<i class="' + (v < 0 ? 'loss' : '') + '" style="height:' + Math.max(4, Math.abs(v) / max * 100) + '%" title="' + rm(v) + '"></i>'; }).join('') + '</div>' : '');
    if (document.activeElement !== $('nameInput')) $('nameInput').value = s.name;
  }
  function plan() { $('plan').classList.remove('hidden'); $('dayView').classList.add('hidden'); header(); goals(); today(); news(); menu(); ingredients(); upgrades(); regulars(); records(); }

  $('dishes').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-act]'); if (!b) return;
    var id = b.closest('.product').dataset.id;
    SFX.click();
    if (b.dataset.act === 'menu') { if (!S.toggleMenu(s, id)) notice(t('Menu penuh. Keluarkan satu hidangan dulu.')); }
    else s.prices[id] = Math.max(0.5, Math.min(S.dish(id).ref * 3, S.round2(s.prices[id] + +b.dataset.n)));
    save(); menu(); ingredients(); regulars();
  });
  function setCombo(off) {
    var f = $('comboFood').value, d = $('comboDrink').value;
    s.combo = off ? { food: f, drink: d, off: off } : null; save(); menu();
  }
  $('combo').addEventListener('click', function (e) { var b = e.target.closest('[data-combo]'); if (b) { SFX.click(); setCombo(+b.dataset.combo); } });
  $('combo').addEventListener('change', function () { if (s.combo) setCombo(s.combo.off); });
  $('news').addEventListener('click', function (e) {
    var b = e.target.closest('[data-offer]'); if (!b) return;
    SFX.click(); if (S.answer(s, b.dataset.offer === '1')) SFX.coin();
    save(); plan();
  });
  $('ingredients').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-act]'); if (!b) return;
    SFX.click(); S.changeOrder(s, b.closest('.product').dataset.id, +b.dataset.n); save(); ingredients(); menu(); upgrades();
  });
  $('suggestBtn').addEventListener('click', function () { SFX.click(); S.suggest(s); save(); ingredients(); menu(); upgrades(); });
  $('tab-naik').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var d = b.dataset, ok = d.hire ? S.hire(s, d.hire) : d.gear ? S.buyGear(s, d.gear) : d.table ? S.buyTable(s) : false;
    if (d.go && window.confirm(t('Berhentikan {x}? Kalau ambil semula, kena bayar sekali lagi.', { x: t(S.staffer(d.go).name) }))) { S.letGo(s, d.go); ok = true; }
    if (!ok) return;
    if (d.go) SFX.click(); else SFX.kaching();
    save(); plan();
    var nu = C.dishes.filter(function (x) { return x.needs === (d.hire || d.gear); }).map(function (x) { return t(x.name); });
    if (nu.length) notice(t('Hidangan baru: {list}. Beli bahannya di tab Bahan.', { list: nu.join(', ') }));
  });
  $('nameInput').addEventListener('change', function () { s.name = this.value.trim().slice(0, 24) || 'Kafe Bajet'; save(); header(); });
  $('resetBtn').addEventListener('click', function () {
    if (!window.confirm(t('Padam kemajuan kafe dan mula semula? Kedai runcit tidak terjejas.'))) return;
    s = S.fresh(); s.seenIntro = true; S.startDay(s); save(); tab('menu'); plan();
  });
  function tab(name) {
    document.querySelectorAll('.tab').forEach(function (b) { b.classList.toggle('active', b.dataset.tab === name); });
    document.querySelectorAll('.tab-panel').forEach(function (p) { p.classList.toggle('hidden', p.id !== 'tab-' + name); });
  }
  document.querySelectorAll('.tab').forEach(function (b) { b.addEventListener('click', function () { tab(b.dataset.tab); }); });

  // ---------- The day ----------
  $('openBtn').addEventListener('click', function () {
    if (!V.isReady()) return;
    var on = S.menuOn(s);
    if (!on.length) { tab('menu'); return notice('Tiada hidangan dalam menu. Pilih sekurang-kurangnya satu.'); }
    if (!on.some(function (d) { return S.portions(s, d) > 0; })) { tab('bahan'); return notice('Tiada bahan untuk mana-mana hidangan. Beli bahan dulu.'); }
    S.openDay(s); save();                            // the day's seed is saved, so a reload ends up with the same result
    var cash0 = s.cash, run = S.begin(s);
    $('plan').classList.add('hidden'); $('dayView').classList.remove('hidden');
    $('walkers').innerHTML = ''; header();
    V.start({ host: $('scene'), overlay: $('walkers'), tables: s.tables, name: s.name, weather: s.today.weather, gear: s.gear, staff: s.staff, bubble: bubble });
    $('liveNote').textContent = ''; helpKey = '';
    day = { run: run, now: 0, last: performance.now(), cash0: cash0, sales: -1 };
    KR.platform.sdk.gameplayStart(); setSpeed(speed);
    requestAnimationFrame(frame);
  });
  var noticeTimer; function notice(text) { clearTimeout(noticeTimer); $('notice').textContent = t(text); $('notice').classList.remove('hidden'); noticeTimer = setTimeout(function () { $('notice').classList.add('hidden'); }, 4000); }
  // The tauke's own hands: help cook, or hand out free kuih
  var helpKey = '';
  function helpButtons(R) {
    var on = R.t < R.helpUntil, key = R.left.bantu + '|' + R.left.kuih + '|' + on + '|' + I.lang();
    if (key === helpKey) return;
    helpKey = key;
    $('bantuBtn').textContent = on ? t('Sedang bantu dapur...') : t('Bantu dapur ({n})', { n: R.left.bantu }); $('bantuBtn').disabled = !S.canHelp(R, 'bantu'); $('bantuBtn').classList.toggle('active', on);
    $('kuihBtn').textContent = t('Kuih percuma {p} ({n})', { p: rm0(C.help.kuih.cost), n: R.left.kuih }); $('kuihBtn').disabled = !S.canHelp(R, 'kuih');
  }
  ['bantu', 'kuih'].forEach(function (k) {
    $(k + 'Btn').addEventListener('click', function () {
      if (!day || !S.help(day.run, k)) return;
      save(); SFX.click();
      live(t(k === 'bantu' ? 'Korang masuk dapur sekejap. Kaunter jadi perlahan sikit.' : 'Orang yang menunggu dapat kuih dan senyum semula.'));
    });
  });
  function live(text) { $('liveNote').textContent = text; if (day) day.noteUntil = day.now + 45; }
  function bubble(p) {
    var y = p.say, who = p.reg ? '<b>' + esc(S.regular(p.reg).name) + '</b> ' : p.critic ? '<b>' + t('Pengkritik') + '</b> ' : '';
    if (y.kuih) return t('Terima kasih!');
    return who + line(p, y);
  }
  function line(p, y) {
    if (!y.bad) {
      if (y.done) return t('Sedap!');
      SFX.coin(); return y.items.map(icon).join('');
    }
    if (speed === 1) SFX.sad();
    return y.why === 'pricey' ? t('Mahalnya') + ' ' + icon(y.dish) : y.why === 'seat' ? t('Tiada meja!') : y.why === 'queue' ? t('Panjangnya barisan!') : y.dish ? t('{p} habis?', { p: icon(y.dish) }) : t('Bahan habis');
  }
  function frame(ts) {
    if (!day) return;
    var dt = Math.min(0.1, (ts - day.last) / 1000); day.last = ts;
    day.now += dt * speed * 60000 / C.hourMs;
    S.advance(day.run, day.now);
    V.draw(day.run, Math.max(day.run.t, Math.min(day.now, day.run.t + 0.25)), dt, speed);
    var mins = C.openHour * 60 + Math.min(day.now, (C.closeHour - C.openHour) * 60), h = Math.floor(mins / 60), m = Math.floor(mins % 60 / 15) * 15;
    V.setHour(mins / 60);
    $('clock').textContent = ((h - 1) % 12 + 1) + ':' + (m < 10 ? '0' : '') + m + ' ' + t(h < 12 ? 'pagi' : h < 19 ? 'petang' : 'malam');
    var R = day.run;
    if (R.revenue !== day.sales) { day.sales = R.revenue; $('liveSales').textContent = rm(R.revenue); $('cash').textContent = rm(day.cash0 + R.revenue); }
    $('liveCust').textContent = R.served;
    $('liveWait').textContent = R.people.filter(function (p) { return p.state === 'wait' || p.state === 'pickup' || p.state === 'toseat'; }).length;
    helpButtons(R);
    if (R.notes.length) { var note = R.notes.shift(); live(t(note.id === 'siap' ? 'Tempahan katering siap tepat masa!' : 'Tempahan katering lambat. Dapat separuh bayaran.')); }
    else if (day.noteUntil && day.now > day.noteUntil) { $('liveNote').textContent = ''; day.noteUntil = 0; }
    if (R.done) return endDay();
    requestAnimationFrame(frame);
  }
  function endDay() {
    var run = day.run; day = null; V.clear(); $('walkers').innerHTML = '';
    KR.platform.sdk.gameplayStop();
    close(run);
  }
  function close(run) {
    var r = S.closeDay(s, run); s.lastPer = r.per; save();
    header(); if (r.profit > 0) SFX.kaching();
    report(r);
    if (r.won) won();
  }
  function won() {
    $('wonBox').innerHTML = '<h2>' + t('Sasaran kafe tercapai!') + '</h2><p>' + t('Seorang pelabur makan di {n} dan suka apa yang dia nampak. Dia nak korang jadi CEO dan bina rangkaian francais di bandar.', { n: esc(s.name) }) + '</p>' +
      '<p class="hint">' + t('Bandar dah terbuka di Peta. Korang boleh terus jaga kafe ini bila-bila masa.') + '</p><button class="btn primary" id="wonMap">' + t('Buka Peta') + '</button><button class="btn wide" id="wonStay">' + t('Teruskan di kafe') + '</button>';
    $('wonModal').classList.remove('hidden');
  }
  $('wonBox').addEventListener('click', function (e) {
    if (e.target.id !== 'wonMap' && e.target.id !== 'wonStay') return;
    $('wonModal').classList.add('hidden'); if (e.target.id === 'wonMap') KR.regions.map('kafe', s);
  });
  $('skipBtn').addEventListener('click', function () { if (day) endDay(); });
  function setSpeed(n) { speed = n; document.querySelectorAll('[data-speed]').forEach(function (b) { b.classList.toggle('active', +b.dataset.speed === n); }); }
  document.querySelectorAll('[data-speed]').forEach(function (b) { b.addEventListener('click', function () { setSpeed(+b.dataset.speed); }); });

  // ---------- Night report ----------
  function tips(r) {
    var out = [], L = r.lost, bad = null, dear = null;
    C.dishes.forEach(function (d) {
      var x = r.per[d.id];
      if (x.out && (!bad || x.out > bad.n)) bad = { n: x.out, p: esc(t(d.name)) };
      if (x.pricey > 2 && (!dear || x.pricey > dear.n)) dear = { n: x.pricey, p: esc(t(d.name)) };
    });
    if (bad) out.push(t('{n} kali {p} diminta tapi bahan habis.', bad));
    if (dear) out.push(t('{n} orang kata {p} mahal.', dear));
    if (r.critic) out.push(t(r.critic === 'suka' ? 'Pengkritik makanan datang dan puji kafe ini!' : 'Pengkritik makanan datang, tapi pulang kecewa. Dia nak dilayan cepat.'));
    (r.regs || []).forEach(function (x) {
      var n = esc(S.regular(x.id).name);
      if (x.gift) out.push(t('{n} dah jadi pelanggan setia! Dia beri {v} sebagai tanda terima kasih dan akan bawa kawan.', { n: n, v: rm0(C.regular.gift) }));
      else if (x.h < 0) out.push(t('{n} pulang tanpa makan. Hati turun satu.', { n: n }));
    });
    if (r.wait >= 15) out.push(t('Orang tunggu lama. Tukang masak tak sempat waktu sibuk.'));
    if (L.queue) out.push(t('{n} orang balik sebab barisan panjang.', { n: L.queue }));
    if (L.seat) out.push(t('{n} orang balik sebab tiada meja. Tambah meja boleh membantu.', { n: L.seat }));
    var sp = Object.keys(r.spoiled).map(function (id) { return r.spoiled[id] + ' ' + t(S.ingredient(id).name); });
    if (sp.length) out.push(t('Rosak: {list}.', { list: sp.join(', ') }));
    return out.length ? out : [t('Hari yang lancar. Pelanggan kenyang dan gembira.')];
  }
  function row(a, b, cls) { return '<div class="report-row' + (cls ? ' ' + cls : '') + '"><span>' + a + '</span><span>' + b + '</span></div>'; }
  function loss(n) { return '<span class="loss">' + rm(-n) + '</span>'; }
  function report(r) {
    var diff = r.repAfter - r.repBefore;
    $('reportBox').innerHTML = '<h2>' + t('Laporan Kafe Hari {d} ({name})', { d: r.day, name: dayName(r.day) }) + '</h2>' +
      '<p class="hint">' + t('{s} pelanggan makan daripada {v} yang datang · tunggu purata {w} minit', { s: r.served, v: r.visitors, w: r.wait }) + '</p>' +
      C.dishes.filter(function (d) { return r.per[d.id].sold; }).map(function (d) {
        var x = r.per[d.id];
        return row('<i class="ic">' + icon(d.id) + '</i>' + esc(t(d.name)) + ' × ' + x.sold, rm(x.revenue) + ' <small class="muted">(' + t('untung {v}', { v: rm(x.revenue - x.cost) }) + ')</small>');
      }).join('') +
      row(t('Hasil jualan'), '<span class="pos">' + rm(r.revenue) + '</span>' + (r.combos ? ' <small class="muted">(' + t('{n} set kombo', { n: r.combos }) + ')</small>' : '')) +
      (r.extra ? row(t(C.offers[r.deal.id].name) + (r.dealState === 'lewat' ? ' <small class="muted">(' + t('lambat') + ')</small>' : ''), '<span class="pos">' + rm(r.extra) + '</span>') : r.dealState === 'gagal' ? row(t('Tempahan Katering'), '<small class="muted">' + t('tak cukup bahan') + '</small>') : '') + row(t('Bahan yang digunakan'), loss(r.used)) +
      (r.extraCost ? row(t('Kos lain') + ' <small class="muted">(' + t('katering, kuih atau pemuzik') + ')</small>', loss(r.extraCost)) : '') +
      (r.spoiledValue ? row(t('Bahan rosak'), loss(r.spoiledValue)) : '') + row(t('Sewa, gaji dan bil'), loss(r.fixed)) +
      row(t('Untung hari ini'), '<span class="' + (r.profit >= 0 ? 'pos' : 'loss') + '">' + rm(r.profit) + '</span>', 'total') +
      row(t('Duit dari kedai runcit'), '+' + rm(r.allowance) + ' <small class="muted">(' + t('tak dikira untung') + ')</small>') +
      row(t('Reputasi'), r.repBefore + ' → ' + r.repAfter + ' (' + (diff >= 0 ? '+' : '') + diff + ')') +
      (r.challenge ? row((r.met ? '✓ ' : '') + t('Cabaran hari ini') + ' <small class="muted">(' + challengeText(r.challenge) + ')</small>', r.met ? '<span class="pos">+' + rm(r.challenge.reward) + '</span>' : t('Tak dapat')) : '') +
      (r.help ? '<div class="earned"><p>' + t('Kedai runcit hulur {v} untuk bantu kafe. Ia ditambah pada modal yang perlu dibalikkan.', { v: rm0(r.help) }) + '</p></div>' : '') +
      '<div class="tips">' + tips(r).map(function (x) { return '<p>' + x + '</p>'; }).join('') + '</div><button class="btn primary" id="nextBtn">' + t('Hari seterusnya') + '</button>';
    $('reportModal').classList.remove('hidden');
  }
  $('reportBox').addEventListener('click', function (e) {
    if (e.target.id !== 'nextBtn') return;
    $('reportModal').classList.add('hidden'); S.nextDay(s); save(); plan(); window.scrollTo(0, 0);
  });

  // ---------- Page ----------
  $('mapBtn').addEventListener('click', function () { if (!day) KR.regions.map('kafe', s); });
  $('mapBox').addEventListener('click', function (e) { if (e.target.id === 'mapClose') KR.regions.close(); });
  function mute() { $('muteBtn').textContent = t(SFX.isMuted() ? 'Bunyi: tutup' : 'Bunyi: buka'); }
  $('muteBtn').addEventListener('click', function () { SFX.setMuted(!SFX.isMuted()); mute(); SFX.click(); });
  function lang() { $('langBtn').textContent = I.lang() === 'en' ? 'Language: EN' : 'Bahasa: BM'; }
  $('langBtn').addEventListener('click', function () {
    I.set(I.lang() === 'en' ? 'ms' : 'en'); lang(); mute(); intro();
    if (!s || day) return;
    var open = !$('reportModal').classList.contains('hidden'); plan(); if (open) report(s.lastReport);
    if (!$('mapModal').classList.contains('hidden')) KR.regions.map('kafe', s);
  });
  function intro() { $('introText').textContent = t('Kafe ini dibuka dengan duit kedai runcit. Balikkan modal {v}, naikkan reputasi dan buat untung setiap hari.', { v: rm0(C.openCost) }); }
  $('introBtn').addEventListener('click', function () { s.seenIntro = true; save(); $('introModal').classList.add('hidden'); });
  $('noGfxRetry').addEventListener('click', function () { window.location.reload(); });

  I.apply(); lang(); mute(); intro();
  if (!s) {                                          // came here by link before opening the cafe
    $('closedText').textContent = t('Besarkan kedai runcit dulu. Kafe boleh dibuka bila duit dan simpanan cukup RM{v}.', { v: G.expandAt.toLocaleString('en-MY') });
    $('closedModal').classList.remove('hidden');
    return;
  }
  V.load().then(function (ok) {
    if (!ok) { $('introModal').classList.add('hidden'); return $('noGfxModal').classList.remove('hidden'); }
    $('openBtn').disabled = false; $('openBtn').textContent = t($('openBtn').dataset.ms = 'Buka Kafe');
  });
  S.startDay(s);
  if (s.today) { plan(); close(S.begin(s)); }        // the page was closed mid-day: finish that day
  else { save(); plan(); if (s.lastReport) report(s.lastReport); }
  if (!s.seenIntro) $('introModal').classList.remove('hidden');
})();
