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
    var g = S.goals(s), done = g.paid && g.rep && g.streak;
    function row(ok, text, share) { return '<div class="kgoal' + (ok ? ' done' : '') + '"><span>' + (ok ? '✓ ' : '') + text + '</span><i style="width:' + Math.max(0, Math.min(100, share * 100)) + '%"></i></div>'; }
    $('goal').innerHTML = '<strong>' + t('Sasaran kafe') + '</strong><div class="kgoals">' +
      row(g.paid, t('Balik modal {a} / {b}', { a: rm0(s.earned), b: rm0(s.invested) }), s.earned / s.invested) +
      row(g.rep, t('Reputasi {a} / {b}', { a: Math.round(s.rep), b: C.goals.rep }), s.rep / C.goals.rep) +
      row(g.streak, t('Untung {p} sehari, {a} / {b} hari berturut-turut', { p: rm0(C.goals.profit), a: Math.min(s.streak, C.goals.days), b: C.goals.days }), s.streak / C.goals.days) + '</div>' +
      '<p class="hint">' + t(done ? 'Sasaran kafe tercapai! Bandar akan dibuka dalam kemas kini nanti.' : 'Hidangan dan pekerja baru akan ditambah nanti untuk capai sasaran untung.') + '</p>';
  }
  function today() {
    var w = s.forecast;
    $('weather').innerHTML = '<div class="wicon">' + A.weather(w) + '</div><div><span class="eyebrow">' + t('Ramalan cuaca') + '</span><h3>' + t(G.weathers[w].name) + '</h3></div>';
    $('forecast').innerHTML = '<div><h3>' + t('Hari ini di kafe') + '</h3><p>' + t('Kos tetap {c} sehari: sewa, tukang masak dan bil. Kedai runcit hantar {a} setiap malam.', { c: rm0(S.fixedCosts()), a: rm0(C.shopAllowance) }) + '</p>' +
      '<p class="week-note">' + t('Waktu sibuk: sarapan, makan tengah hari dan minum petang.') + '</p></div>';
  }
  function menu() {
    $('dishes').innerHTML = C.dishes.map(function (d) {
      var on = s.menu[d.id], cost = S.dishCost(d), price = s.prices[d.id], n = S.portions(s, d), gain = S.round2(price - cost), last = s.lastPer && s.lastPer[d.id];
      return '<div class="product' + (on ? '' : ' locked') + '" data-id="' + d.id + '"><div class="picon">' + icon(d.id) + '</div>' +
        '<div><div class="pname">' + esc(t(d.name)) + '</div><div class="pmeta">' + t('Bahan {c} · Harga biasa {r} · Masak {m} minit', { c: rm(cost), r: rm(d.ref), m: d.cook }) + '</div>' +
        (last ? '<div class="demand">' + t('Semalam: jual {n}', { n: '<b>' + last.sold + '</b>' }) + (last.out ? '<b class="out">' + t(' · habis {n}', { n: last.out }) + '</b>' : '') + (last.pricey ? '<b class="pricey">' + t(' · kata mahal {n}', { n: last.pricey }) + '</b>' : '') + '</div>' : '') + '</div>' +
        '<div class="margin ' + (gain > 0 ? 'good' : 'bad') + '">' + (gain >= 0 ? '+' : '') + rm(gain) + t('/hidangan') + '</div>' +
        '<div class="controls"><div class="group"><label>' + t('Harga') + '</label><button class="step" data-act="price" data-n="-0.5">−</button><span class="val">' + rm(price) + '</span><button class="step" data-act="price" data-n="0.5">+</button></div>' +
        '<span class="enough' + (n ? '' : ' none') + '">' + (n ? t('Cukup untuk {n}', { n: n }) : t('Bahan habis')) + '</span>' +
        '<button class="btn small' + (on ? ' active' : '') + '" data-act="menu" aria-pressed="' + !!on + '">' + t(on ? 'Dijual' : 'Tak dijual') + '</button></div></div>';
    }).join('');
  }
  function ingredients() {
    $('ingredients').innerHTML = C.ingredients.map(function (i) {
      var have = S.stock(s, i.id), o = s.order[i.id], left = S.daysLeft(s, i.id);
      var uses = C.dishes.filter(function (d) { return d.uses.indexOf(i.id) >= 0; }).map(function (d) { return esc(t(d.name)); }).join(', ');
      return '<div class="product" data-id="' + i.id + '"><div class="picon">' + icon(i.id) + '</div>' +
        '<div><div class="pname">' + t(i.name) + '</div><div class="pmeta">' + t('{c} sebahagian', { c: rm(i.cost) }) + (i.keeps ? t(' · tahan {n} hari', { n: i.keeps }) + (left != null ? t(' (stok lama rosak dalam {n} hari)', { n: left }) : '') : t(' · tahan lama')) + '</div>' +
        '<div class="pmeta">' + t('Untuk {list}', { list: uses }) + '</div></div><div class="demand">' + (s.lastUse ? t('Semalam perlu {n}', { n: s.lastUse[i.id] || 0 }) : '') + '</div>' +
        '<div class="controls"><div class="group"><label>' + t('Stok') + '</label><button class="step" data-act="order" data-n="-5"' + (o ? '' : ' disabled') + '>−5</button><span class="val">' + have + (o ? ' + ' + o : '') + '</span>' +
        '<button class="step" data-act="order" data-n="5"' + (s.cash - S.orderCost(s) >= i.cost ? '' : ' disabled') + '>+5</button></div><strong class="cost">' + (o ? rm(o * i.cost) : '') + '</strong></div></div>';
    }).join('');
    $('orderCost').textContent = rm(S.orderCost(s));
  }
  function tables() {
    var p = S.tablePrice(s), ok = p && s.cash - S.orderCost(s) >= p;
    $('tablePanel').innerHTML = '<div class="upgrade wide"><div class="uicon">' + icon('meja') + '</div><h4>' + t('Set meja') + '</h4><p>' + t('{a} daripada {b} meja, {n} tempat duduk.', { a: s.tables, b: C.maxTables, n: s.tables * 2 }) + ' ' +
      t('Lebih banyak meja, kurang orang balik sebab tiada tempat duduk.') + '</p>' + (p ? '<button class="btn primary" id="tableBtn"' + (ok ? '' : ' disabled') + '>' + t('Tambah meja {p}', { p: rm0(p) }) + '</button>' : '<strong class="pos">' + t('Kafe dah penuh meja') + '</strong>') + '</div>';
  }
  function records() {
    var h = s.history, max = Math.max.apply(null, h.map(Math.abs).concat([1]));
    $('records').innerHTML = '<table><tr><td>' + t('Hari dibuka') + '</td><td>' + (s.day - 1) + '</td></tr><tr><td>' + t('Untung terkumpul') + '</td><td>' + rm(s.earned) + '</td></tr><tr><td>' + t('Hari paling untung') + '</td><td>' + rm(s.best) + '</td></tr><tr><td>' + t('Pelanggan dilayan') + '</td><td>' + s.served + '</td></tr></table>' +
      (h.length ? '<p class="hint">' + t('Untung 14 hari terakhir') + '</p><div class="spark">' + h.map(function (v) { return '<i class="' + (v < 0 ? 'loss' : '') + '" style="height:' + Math.max(4, Math.abs(v) / max * 100) + '%" title="' + rm(v) + '"></i>'; }).join('') + '</div>' : '');
    if (document.activeElement !== $('nameInput')) $('nameInput').value = s.name;
  }
  function plan() { $('plan').classList.remove('hidden'); $('dayView').classList.add('hidden'); header(); goals(); today(); menu(); ingredients(); tables(); records(); }

  $('dishes').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-act]'); if (!b) return;
    var id = b.closest('.product').dataset.id;
    SFX.click();
    if (b.dataset.act === 'menu') s.menu[id] = !s.menu[id];
    else s.prices[id] = Math.max(0.5, Math.min(S.dish(id).ref * 3, S.round2(s.prices[id] + +b.dataset.n)));
    save(); menu();
  });
  $('ingredients').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-act]'); if (!b) return;
    SFX.click(); S.changeOrder(s, b.closest('.product').dataset.id, +b.dataset.n); save(); ingredients(); menu(); tables();
  });
  $('suggestBtn').addEventListener('click', function () { SFX.click(); S.suggest(s); save(); ingredients(); menu(); tables(); });
  $('tablePanel').addEventListener('click', function (e) { if (e.target.id === 'tableBtn' && S.buyTable(s)) { SFX.kaching(); save(); plan(); } });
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
    V.start({ host: $('scene'), overlay: $('walkers'), tables: s.tables, name: s.name, weather: s.today.weather, bubble: bubble });
    day = { run: run, now: 0, last: performance.now(), cash0: cash0, sales: -1 };
    KR.platform.sdk.gameplayStart(); setSpeed(speed);
    requestAnimationFrame(frame);
  });
  function notice(text) { $('notice').textContent = t(text); $('notice').classList.remove('hidden'); setTimeout(function () { $('notice').classList.add('hidden'); }, 4000); }
  function bubble(p) {
    var y = p.say;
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
  }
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
      row(t('Hasil jualan'), '<span class="pos">' + rm(r.revenue) + '</span>') + row(t('Bahan yang digunakan'), loss(r.used)) +
      (r.spoiledValue ? row(t('Bahan rosak'), loss(r.spoiledValue)) : '') + row(t('Sewa, tukang masak dan bil'), loss(r.fixed)) +
      row(t('Untung hari ini'), '<span class="' + (r.profit >= 0 ? 'pos' : 'loss') + '">' + rm(r.profit) + '</span>', 'total') +
      row(t('Duit dari kedai runcit'), '+' + rm(r.allowance) + ' <small class="muted">(' + t('tak dikira untung') + ')</small>') +
      row(t('Reputasi'), r.repBefore + ' → ' + r.repAfter + ' (' + (diff >= 0 ? '+' : '') + diff + ')') +
      (r.help ? '<div class="earned"><p>' + t('Kedai runcit hulur {v} untuk bantu kafe. Ia ditambah pada modal yang perlu dibalikkan.', { v: rm0(r.help) }) + '</p></div>' : '') +
      '<div class="tips">' + tips(r).map(function (x) { return '<p>' + x + '</p>'; }).join('') + '</div><button class="btn primary" id="nextBtn">' + t('Hari seterusnya') + '</button>';
    $('reportModal').classList.remove('hidden');
  }
  $('reportBox').addEventListener('click', function (e) {
    if (e.target.id !== 'nextBtn') return;
    $('reportModal').classList.add('hidden'); S.nextDay(s); save(); plan(); window.scrollTo(0, 0);
  });

  // ---------- Page ----------
  $('mapBtn').addEventListener('click', function () { if (!day) KR.regions.map('kafe'); });
  $('mapBox').addEventListener('click', function (e) { if (e.target.id === 'mapClose') KR.regions.close(); });
  function mute() { $('muteBtn').textContent = t(SFX.isMuted() ? 'Bunyi: tutup' : 'Bunyi: buka'); }
  $('muteBtn').addEventListener('click', function () { SFX.setMuted(!SFX.isMuted()); mute(); SFX.click(); });
  function lang() { $('langBtn').textContent = I.lang() === 'en' ? 'Language: EN' : 'Bahasa: BM'; }
  $('langBtn').addEventListener('click', function () {
    I.set(I.lang() === 'en' ? 'ms' : 'en'); lang(); mute(); intro();
    if (!s || day) return;
    var open = !$('reportModal').classList.contains('hidden'); plan(); if (open) report(s.lastReport);
    if (!$('mapModal').classList.contains('hidden')) KR.regions.map('kafe');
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
