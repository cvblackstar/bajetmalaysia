// The city page: draws the screens, plays the day and saves progress.
(function () {
  var C = KR.bandarConfig, G = KR.config, S = KR.bandarSim, V = KR.bandarScene, SFX = KR.audio, I = KR.i18n, t = I.t;
  var $ = function (id) { return document.getElementById(id); }, esc = KR.regions.esc;
  var store = KR.platform.storage, shop = store.load('kedaiRuncit.save.v1'), cafe = store.load(KR.kafeConfig.saveKey);
  var names = { kedai: shop && (shop.shopName || shop.name) || '', kafe: cafe && cafe.name || '' };
  // Test builds only: bandar.html#uji opens the city without finishing the cafe. Off on the live site.
  var test = window.location.hash === '#uji' && !/(^|\.)bajetmy\.my$/.test(window.location.hostname);
  var s = S.load(), speed = 1, sheet = null, busy = false;
  if (!s && (test || KR.regions.cityOpen(cafe))) s = S.fresh(names);

  function rm(n) { return (n < 0 ? '-RM' : 'RM') + Math.abs(Math.round(n)).toLocaleString('en-MY'); }
  function signed(n) { return '<span class="' + (n > 0 ? 'pos' : n < 0 ? 'loss' : '') + '">' + (n > 0 ? '+' : '') + rm(n) + '</span>'; }
  function img(id) { return '<img class="sprite sticker" alt="" src="stickers/bandar/' + id + '.webp">'; }
  function save() { S.save(s); }
  function dayName(d) { return t(G.dayNames[S.weekday(d)]); }
  function site(b) { return t(S.district(b.d).sites[b.site].name); }
  function title(b) { return b.name ? esc(b.name) : t('{type} {place}', { type: t(C.types[b.type].name), place: site(b) }); }
  function dots(n) { var o = ''; for (var i = 1; i <= C.goal.days; i++) o += '<i class="' + (i <= n ? 'on' : '') + '"></i>'; return '<span class="dots" role="img" aria-label="' + t('{n} daripada {m} hari untung', { n: Math.min(n, C.goal.days), m: C.goal.days }) + '">' + o + '</span>'; }
  function stars(n) { return '<span class="mstars" aria-label="' + t('{n} bintang', { n: n }) + '">' + '★'.repeat(n) + '<i>' + '★'.repeat(3 - n) + '</i></span>'; }

  // ---------- Header, goal, news ----------
  function header() {
    $('dayLabel').textContent = t('Hari {d} · {name}', { d: s.day, name: dayName(s.day) });
    $('shopName').textContent = s.name; $('cash').textContent = rm(s.cash); $('fame').textContent = Math.round(s.fame); $('fameBar').style.width = s.fame + '%';
    var max = S.office(s).moves, o = ''; for (var i = 0; i < max; i++) o += '<i class="' + (i < s.moves ? 'on' : '') + '"></i>';
    $('moves').innerHTML = o; $('moves').setAttribute('aria-label', t('{n} keputusan lagi', { n: s.moves }));
  }
  function goal() {
    var g = S.goal(s), n = C.goal.branches;
    $('goal').innerHTML = '<strong>' + t(s.won ? 'Korang dah jadi CEO berjaya!' : 'Sasaran CEO') + '</strong><p>' + (s.won ? t('Menang pada hari {d}. Teruskan besarkan syarikat.', { d: s.won }) : t('Miliki sekurang-kurangnya {n} francais, dan setiap satu untung {d} hari berturut-turut.', { n: n, d: C.goal.days })) + '</p>' +
      '<div class="kgoals two"><div class="kgoal' + (g.branches >= n ? ' done' : '') + '"><span>' + t('Francais {a} / {b}', { a: g.branches, b: n }) + '</span><i style="width:' + Math.min(100, g.branches / n * 100) + '%"></i></div>' +
      '<div class="kgoal' + (g.ready === g.branches ? ' done' : '') + '"><span>' + t('Untung 5 hari berturut-turut: {a} / {b}', { a: g.ready, b: Math.max(g.branches, n) }) + '</span><i style="width:' + Math.min(100, g.ready / Math.max(g.branches, n) * 100) + '%"></i></div></div>';
  }
  var LETTER = {
    paip: ['Paip Pecah', 'Paip pecah di {b}. Baiki sekarang dengan {c}, atau biar dan kurang pelanggan selama 3 hari?', 'Baiki {c}', 'Biarkan'],
    gaji: ['Minta Naik Gaji', '{m} di {b} rasa dia layak dapat gaji lebih: tambah {r} sehari.', 'Setuju', 'Belum masanya'],
    tv: ['Jemputan TV', 'Rancangan perniagaan nak rakam kisah korang. Kos produksi {c}, tapi nama syarikat akan naik.', 'Sertai {c}', 'Tolak'],
    pembekal: ['Kontrak Pembekal', 'Pembekal tawar harga borong untuk semua cawangan selama 12 hari. Hasil bersih jualan naik 8%.', 'Tandatangan {c}', 'Tolak'],
    pinjaman: ['Tawaran Bank', 'Bank tawar pinjaman RM15,000. Bayar balik RM1,150 sehari selama 15 hari.', 'Ambil pinjaman', 'Tolak'],
    latihan: ['Kursus Pengurus', 'Hantar semua pengurus ke kursus. Semangat mereka naik.', 'Hantar {c}', 'Lain kali'],
    amal: ['Hari Amal', 'Rumah kebajikan minta bantuan makanan. Orang bandar akan ingat kebaikan korang.', 'Bantu {c}', 'Tolak']
  };
  function news() {
    var out = '', l = s.letter;
    S.active(s).forEach(function (e) {
      var E = S.event(e.id), left = e.to - s.day, up = E.crowd > 1;
      out += '<div class="letter' + (e.to > e.from ? ' week' : '') + '"><div class="lhead"><span>' + (E.d ? t(S.district(E.d).name) : t('Seluruh bandar')) + '</span><span>' + (left ? t('{n} hari lagi', { n: left }) : t('Hari ini')) + '</span></div><strong>' + t(E.name) + ' <span class="mkt ' + (up ? 'down' : 'up') + '">' + (up ? '+' : '−') + Math.round(Math.abs(E.crowd - 1) * 100) + '% ' + t('pelanggan') + '</span></strong><p>' + t(E.desc) + '</p></div>';
    });
    if (l) {
      var L = LETTER[l.id], x = { c: rm(S.letterCost(s, l)), b: l.b ? title(S.branch(s, l.b)) : '', m: l.man ? '<b>' + esc(S.manager(l.man).name) + '</b>' : '', r: rm(C.letters.gaji.raise) };
      out += '<div class="letter offer"><div class="lhead"><span>' + t('Surat') + '</span><span>' + t('Perlu jawapan') + '</span></div><strong>' + t(L[0]) + '</strong><p>' + t(L[1], x) + '</p><div class="row"><button class="btn small primary" data-letter="1"' + (s.cash < S.letterCost(s, l) ? ' disabled' : '') + '>' + t(L[2], x) + '</button><button class="btn small" data-letter="0">' + t(L[3]) + '</button></div></div>';
    }
    if (s.supplier >= s.day) out += '<div class="letter goalcard"><div class="lhead"><span>' + t('Kontrak Pembekal') + '</span><span>' + t('{n} hari lagi', { n: s.supplier - s.day + 1 }) + '</span></div><p>' + t('Hasil bersih jualan semua cawangan naik 8%.') + '</p></div>';
    if (s.city >= s.day) out += '<div class="letter goalcard"><div class="lhead"><span>' + t('Kempen seluruh bandar') + '</span><span>' + t('{n} hari lagi', { n: s.city - s.day + 1 }) + '</span></div><p>' + t('Semua cawangan dapat lebih ramai pelanggan.') + '</p></div>';
    $('news').innerHTML = out;
  }

  // ---------- Branch list and map labels ----------
  function mood(f) { return !f.open ? 'shut' : f.low > 0 ? 'good' : f.high <= 0 ? 'bad' : 'maybe'; }
  var MOOD = { good: 'Dijangka untung', maybe: 'Mungkin rugi', bad: 'Dijangka rugi', shut: 'Tutup hari ini' };
  function branches() {
    var sum = 0;
    $('branches').innerHTML = s.branches.map(function (b) {
      var f = S.forecast(s, b), m = mood(f), M = b.man && S.manager(b.man); sum += f.profit;
      return '<button class="bcard ' + m + '" type="button" data-branch="' + b.id + '"><span class="uicon">' + img(b.type) + '</span><span class="bbody"><strong>' + title(b) + '</strong><small>' + t(S.district(b.d).name) + ' · ' + (M ? esc(M.name) : t('tiada pengurus')) + '</small>' + dots(b.streak) + '</span>' +
        '<span class="bnum"><b>' + (s.day < b.opens ? t('Dibina') : (f.profit >= 0 ? '+' : '') + rm(f.profit)) + '</b><small>' + t(s.day < b.opens ? 'Buka esok' : MOOD[m]) + '</small></span></button>';
    }).join('') + '<p class="hint">' + t('Tekan tanda + di bandar untuk buka cawangan baru.') + '</p>';
    var net = sum - S.office(s).cost - s.loans.reduce(function (n, l) { return n + l.pay; }, 0);
    $('expect').textContent = rm(net); $('expect').className = net >= 0 ? 'pos' : 'loss';
  }
  function pins() {
    var list = [{ hq: true, id: 'hq', cls: 'hq', html: '<b>' + t('Ibu pejabat') + '</b>', pick: function () { if (!busy) { tab('pejabat'); $('hqPanel').scrollIntoView({ behavior: 'smooth', block: 'center' }); } } }];
    C.districts.forEach(function (D) {
      D.sites.forEach(function (x, i) {
        var b = S.at(s, D.id, i), f = b && S.forecast(s, b);
        if (b) list.push({ d: D.id, site: i, id: b.id, cls: mood(f), title: title(b).replace(/&#\d+;/g, ''), html: s.day < b.opens ? '<b>' + t('Dibina') + '</b>' : '<b>' + (f.open ? (f.profit >= 0 ? '+' : '') + rm(f.profit) : t('Tutup')) + '</b>' + dots(b.streak), pick: function () { if (!busy) openSheet({ b: b.id }); } });
        else list.push({ d: D.id, site: i, low: true, cls: 'plus' + (S.canOpen(s, D.id) ? '' : ' far'), title: t('Tapak kosong: {p}', { p: t(x.name) }), html: '+', pick: function () { if (!busy) openSheet({ d: D.id, site: i }); } });
      });
    });
    V.setLabels(list);
  }

  // ---------- Head office ----------
  function hq() {
    var next = C.hq[s.hq + 1], K = C.campaigns.besar, on = s.city >= s.day;
    function card(pic, name, text, foot, owned) { return '<div class="upgrade' + (owned ? ' owned' : '') + '"><div class="uicon">' + img(pic) + '</div><h4>' + name + '</h4><p>' + text + '</p>' + foot + '</div>'; }
    $('hqPanel').innerHTML = card('hq' + s.hq, t(C.hq[s.hq].name), t('{n} keputusan sehari. Kos pejabat {c} sehari.', { n: C.hq[s.hq].moves, c: rm(C.hq[s.hq].cost) }), '', true) +
      (next ? card('hq' + (s.hq + 1), t(next.name), t('{n} keputusan sehari. Kos pejabat {c} sehari.', { n: next.moves, c: rm(next.cost) }), '<button class="btn primary" data-hq="1"' + (s.cash < next.price ? ' disabled' : '') + '>' + t('Pindah {p}', { p: rm(next.price) }) + '</button>') : '') +
      card('kempen', t(K.name), t(K.desc), '<button class="btn primary" data-city="1"' + (on || s.cash < K.price || !s.moves ? ' disabled' : '') + '>' + (on ? t('Sedang berjalan') : t('Lancar {p}', { p: rm(K.price) })) + '</button>');
    $('poolPanel').innerHTML = s.pool.map(function (id) { return person(id, ''); }).join('') || '<p class="hint">' + t('Tiada calon buat masa ini.') + '</p>';
  }
  function person(id, foot, note) {
    var m = S.manager(id), k = C.skills[m.skill];
    return '<div class="upgrade person"><div class="uicon">' + img(id) + '</div><h4>' + esc(m.name) + ' ' + stars(m.stars) + '</h4><p><b>' + t(k.name) + '.</b> ' + t(k.desc) + ' <i>' + t(m.bio) + '</i></p><small>' + t('Gaji {w} sehari', { w: rm(S.salary(s, id)) }) + (note ? ' · ' + note : '') + '</small>' + foot + '</div>';
  }
  function records() {
    var h = s.history, max = Math.max.apply(null, h.map(Math.abs).concat([1]));
    $('records').innerHTML = '<table><tr><td>' + t('Hari sebagai CEO') + '</td><td>' + (s.day - 1) + '</td></tr><tr><td>' + t('Untung bersih terkumpul') + '</td><td>' + rm(s.earned) + '</td></tr><tr><td>' + t('Bilangan francais') + '</td><td>' + s.branches.length + '</td></tr>' + (s.won ? '<tr><td>' + t('Hari menang') + '</td><td>' + s.won + '</td></tr>' : '') + (s.rescues ? '<tr><td>' + t('Bantuan pelabur') + '</td><td>' + s.rescues + '</td></tr>' : '') + '</table>' +
      (h.length ? '<p class="hint">' + t('Untung bersih 21 hari terakhir') + '</p><div class="spark">' + h.map(function (v) { return '<i class="' + (v < 0 ? 'loss' : '') + '" style="height:' + Math.max(4, Math.abs(v) / max * 100) + '%" title="' + rm(v) + '"></i>'; }).join('') + '</div>' : '');
    if (document.activeElement !== $('nameInput')) $('nameInput').value = s.name;
  }
  function draw() { header(); goal(); news(); branches(); hq(); records(); V.update(s); if (V.isReady()) pins(); if (sheet) drawSheet(); }

  // ---------- Sheets: one branch, or an empty site ----------
  function openSheet(x) { sheet = x; SFX.click(); drawSheet(); $('sheetModal').classList.remove('hidden'); $('sheetBox').scrollTop = 0; }
  function closeSheet() { sheet = null; $('sheetModal').classList.add('hidden'); }
  function week(D) {
    var now = S.weekday(s.day), top = Math.max.apply(null, D.week);
    return '<div class="weekbars" role="img" aria-label="' + t('Pelanggan mengikut hari') + '">' + D.week.map(function (v, i) { return '<span class="' + (i === now ? 'now' : '') + '"><i style="height:' + Math.round(v / top * 40) + 'px"></i>' + t(G.dayNames[i]).slice(0, 3) + '</span>'; }).join('') + '</div>';
  }
  var FACTOR = { hari: 'Hari dalam minggu', jenis: 'Jenis kedai', tapak: 'Tapak', harga: 'Tahap harga', pengurus: 'Pengurus', keadaan: 'Kebersihan', baru: 'Dikenali', nama: 'Nama syarikat', ubahsuai: 'Ubah suai', kempen: 'Promosi', acara: 'Acara', jiran: 'Cawangan jiran' };
  function drawSheet() {
    var no = s.moves < 1, out;
    if (sheet.d) {
      var D = S.district(sheet.d), x = D.sites[sheet.site], ok = S.canOpen(s, D.id), poor = s.cash < D.open;
      out = '<div class="shead"><div class="uicon">' + img(D.id) + '</div><div><h2>' + t(x.name) + '</h2><p class="hint">' + t(D.name) + ' · ' + t(D.who) + '</p></div></div><p>' + t(D.desc) + '</p>' + week(D) +
        row(t('Kos buka'), rm(D.open)) + row(t('Sewa sehari'), rm(D.rent * x.rent)) +
        (ok ? '' : '<p class="notice">' + t('Perlu nama syarikat {n}. Sekarang {m}. Cawangan yang untung menaikkan nama.', { n: D.fame, m: Math.round(s.fame) }) + '</p>') +
        '<div class="choice">' + Object.keys(C.types).map(function (k) { return '<button class="bcard" type="button" data-open="' + k + '"' + (ok && !poor && !no ? '' : ' disabled') + '><span class="uicon">' + img(k) + '</span><span class="bbody"><strong>' + t('Buka {x}', { x: t(C.types[k].name) }) + '</strong><small>' + t('Gaji pekerja {w} sehari', { w: rm(C.types[k].wage) }) + '</small></span></button>'; }).join('') + '</div>' +
        '<p class="hint">' + t(no ? 'Keputusan hari ini dah habis.' : poor ? 'Duit tak cukup.' : 'Siap esok. Cawangan baru ambil masa kira-kira seminggu untuk dikenali.') + '</p>';
    } else {
      var b = S.branch(s, sheet.b); if (!b) return closeSheet();
      var E = S.district(b.d), f = S.forecast(s, b), M = b.man && S.manager(b.man), mor = b.man ? S.morale(s, b.man) : 0, R = C.renovate, K = C.campaigns.kecil, promo = b.promo >= s.day;
      out = '<div class="shead"><div class="uicon">' + img(b.type) + '</div><div><h2>' + title(b) + '</h2><p class="hint">' + t(E.name) + ' · ' + site(b) + ' · ' + t(E.who) + '</p>' + dots(b.streak) + '</div></div>' +
        (s.day < b.opens ? '<p class="notice">' + t('Sedang dibina. Buka esok.') + '</p>' :
          '<div class="fbox ' + mood(f) + '"><span>' + t('Jangkaan hari ini') + '</span><strong>' + (f.open ? rm(f.low) + ' ' + t('hingga') + ' ' + rm(f.high) : rm(f.profit)) + '</strong><small>' + t('Jualan bersih {a}, sewa {b}, gaji {c}', { a: rm(f.sales), b: rm(f.rent), c: rm(f.wage + f.salary) }) + '</small></div>') +
        '<p>' + t(E.desc) + '</p>' + week(E) +
        '<div class="factors">' + Object.keys(f.factors).filter(function (k) { return Math.abs(f.factors[k] - 1) >= 0.015; }).map(function (k) { var n = Math.round((f.factors[k] - 1) * 100); return '<span class="' + (n > 0 ? 'up' : 'dn') + '">' + t(FACTOR[k]) + ' ' + (n > 0 ? '+' : '−') + Math.abs(n) + '%</span>'; }).join('') + '</div>' +
        '<h3>' + t('Tahap harga') + '</h3><div class="seg">' + Object.keys(C.prices).map(function (p) { return '<button class="btn small' + (b.price === p ? ' active' : '') + '" data-price="' + p + '"' + (b.price === p || no ? ' disabled' : '') + '>' + t(C.prices[p]) + '</button>'; }).join('') + '</div>' +
        '<h3>' + t('Pengurus') + '</h3>' + (M ? '<div class="upgrades">' + person(b.man, '<div class="morale"><i class="' + (mor < C.morale.low ? 'low' : '') + '" style="width:' + mor + '%"></i></div>', t('Semangat {n}', { n: Math.round(mor) })) + '</div>' : '<p class="hint">' + t('Tiada pengurus. Cawangan ini kurang pelanggan dan cepat bersepah.') + '</p>') +
        (sheet.pick ? pickManager(b) : '<button class="btn small" data-pick="1"' + (no ? ' disabled' : '') + '>' + t(M ? 'Tukar pengurus' : 'Lantik pengurus') + '</button>') + (M && !sheet.pick ? ' <button class="btn small" data-fire="1"' + (no ? ' disabled' : '') + '>' + t('Berhentikan') + '</button>' : '') +
        '<h3>' + t('Tindakan') + '</h3><div class="acts">' +
        act('visit', 'Lawat cawangan', t('Kebersihan {n}%. Lawatan kembalikan kebersihan dan naikkan semangat pengurus.', { n: Math.round(b.cond) }), t('Percuma'), no || s.day < b.opens) +
        act('promo', K.name, promo ? t('Sedang berjalan, {n} hari lagi.', { n: b.promo - s.day + 1 }) : t('Lebih ramai pelanggan selama 5 hari.'), rm(K.price), no || promo || s.cash < K.price) +
        act('reno', 'Ubah suai', b.reno >= R.max ? t('Dah cantik sepenuhnya.') : t('Lebih ramai pelanggan selama-lamanya. Tutup sehari, jadi kiraan hari untung bermula semula.'), rm(R.price), no || b.reno >= R.max || s.cash < R.price || !f.open) +
        act('close', 'Tutup cawangan', t('Dapat balik {v}.', { v: rm(E.open * C.closeBack) }), '', no || s.branches.length < 2) + '</div>' +
        (no ? '<p class="hint">' + t('Keputusan hari ini dah habis.') + '</p>' : '');
    }
    $('sheetBox').innerHTML = out + '<button class="btn wide" data-close="1">' + t('Tutup') + '</button>';
  }
  function act(id, name, text, price, off) { return '<button class="act" type="button" data-act="' + id + '"' + (off ? ' disabled' : '') + '><span><strong>' + t(name) + '</strong><small>' + text + '</small></span><b>' + price + '</b></button>'; }
  function pickManager(b) {
    var likes = S.district(b.d).likes, others = s.branches.filter(function (x) { return x !== b && x.man; });
    function one(id, note) { return person(id, '<button class="btn primary" data-man="' + id + '">' + t(note ? 'Pindahkan' : 'Lantik') + '</button>', note); }
    return '<p class="hint">' + t('Kawasan ini paling sesuai dengan pengurus {x}.', { x: '<b>' + t(C.skills[likes].name) + '</b>' }) + '</p><div class="upgrades">' + s.pool.map(function (id) { return one(id); }).join('') + others.map(function (x) { return one(x.man, t('di {b}', { b: title(x) })); }).join('') + '</div>' + (!s.pool.length && !others.length ? '<p class="hint">' + t('Tiada calon buat masa ini.') + '</p>' : '');
  }
  function row(a, b, cls) { return '<div class="report-row' + (cls ? ' ' + cls : '') + '"><span>' + a + '</span><span>' + b + '</span></div>'; }
  function done(ok, sound) { if (!ok) return; (SFX[sound] || SFX.click)(); save(); draw(); }

  $('sheetBox').addEventListener('click', function (e) {
    var x = e.target.closest('button'); if (!x || x.disabled || !sheet) return;
    var d = x.dataset, b = sheet.b && S.branch(s, sheet.b), made;
    if (d.close) return closeSheet();
    if (d.open) { made = S.open(s, sheet.d, sheet.site, d.open); if (made) sheet = { b: made.id }; return done(made, 'kaching'); }
    if (d.price) return done(S.setPrice(s, b.id, d.price));
    if (d.pick) { sheet.pick = true; SFX.click(); return drawSheet(); }
    if (d.man) { sheet.pick = false; return done(S.setManager(s, b.id, d.man), 'coin'); }
    if (d.fire && window.confirm(t('Berhentikan {x}?', { x: S.manager(b.man).name }))) return done(S.dismiss(s, b.id));
    if (d.act === 'visit') return done(S.visit(s, b.id), 'coin');
    if (d.act === 'promo') return done(S.campaign(s, b.id), 'kaching');
    if (d.act === 'reno') return done(S.renovate(s, b.id), 'kaching');
    if (d.act === 'close' && window.confirm(t('Tutup cawangan ini untuk selamanya?'))) { made = S.close(s, b.id); if (made) closeSheet(); return done(made); }
  });
  $('sheetModal').addEventListener('click', function (e) { if (e.target === this) closeSheet(); });
  $('branches').addEventListener('click', function (e) { var b = e.target.closest('[data-branch]'); if (b) openSheet({ b: +b.dataset.branch }); });
  $('news').addEventListener('click', function (e) { var b = e.target.closest('[data-letter]'); if (b && !b.disabled) done(S.answer(s, b.dataset.letter === '1'), b.dataset.letter === '1' ? 'coin' : 'click'); });
  $('hqPanel').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b || b.disabled) return; done(b.dataset.hq ? S.upgradeHq(s) : S.campaign(s, null), 'kaching'); });
  $('nameInput').addEventListener('change', function () { s.name = this.value.trim().slice(0, 24) || 'Kumpulan Bajet'; save(); header(); });
  $('resetBtn').addEventListener('click', function () {
    if (!window.confirm(t('Padam kemajuan bandar dan mula semula? Kedai runcit dan kafe tidak terjejas.'))) return;
    s = S.fresh(names); s.seenIntro = true; save(); tab('cawangan'); draw(); window.scrollTo(0, 0);
  });
  function tab(name) {
    document.querySelectorAll('.tab').forEach(function (b) { b.classList.toggle('active', b.dataset.tab === name); });
    document.querySelectorAll('.tab-panel').forEach(function (p) { p.classList.toggle('hidden', p.id !== 'tab-' + name); });
  }
  document.querySelectorAll('.tab').forEach(function (b) { b.addEventListener('click', function () { tab(b.dataset.tab); }); });

  // ---------- The day ----------
  // The result is worked out and saved first, so closing the page mid-day changes nothing.
  $('runBtn').addEventListener('click', function () {
    if (!V.isReady() || busy) return;
    busy = true; closeSheet();
    var R = S.runDay(s), sum = 0; save();
    var plays = []; R.rows.forEach(function (r, i) { if (!r.building) for (var n = 0; n < 4; n++) plays.push({ k: 0.1 + n * 0.21 + (i * 0.037) % 0.19, r: r, last: n === 3 }); }); plays.sort(function (a, b) { return a.k - b.k; });
    $('plan').classList.add('hidden'); $('live').classList.remove('hidden'); $('clock').classList.remove('hidden'); $('game').classList.add('running'); $('liveSum').textContent = rm(0);
    window.scrollTo({ top: Math.max(0, $('scene').offsetTop - 90), behavior: 'smooth' });
    R.rows.forEach(function (r) { if (!r.building) V.mark(r.id, rm(0), 'maybe'); });
    KR.platform.sdk.gameplayStart(); speeds();
    V.play(speed, function (k) {
      var h = Math.min(21.75, 8 + k * 14), a = Math.floor(h), m = Math.floor((h - a) * 4) * 15; $('clock').textContent = ((a - 1) % 12 + 1) + ':' + (m < 10 ? '0' : '') + m + ' ' + t(a < 12 ? 'pagi' : a < 19 ? 'petang' : 'malam');
      while (plays.length && plays[0].k <= k) {
        var p = plays.shift(), part = Math.round(p.r.sales / 4), cost = p.last ? p.r.fixed : 0;
        p.r.run = (p.r.run || 0) + part - cost; V.mark(p.r.id, (p.r.run >= 0 ? '+' : '') + rm(p.last ? p.r.profit : p.r.run), (p.last ? p.r.profit : p.r.run) > 0 ? 'good' : 'bad');
        sum += part - cost; $('liveSum').textContent = rm(sum); $('liveSum').className = sum >= 0 ? 'pos' : 'loss';
        if (part && speed < 4 && k < 1) { V.pop(p.r.id, '+' + rm(part)); if (speed === 1) SFX.coin(); }
      }
    }, function () {
      busy = false; KR.platform.sdk.gameplayStop();
      $('plan').classList.remove('hidden'); $('live').classList.add('hidden'); $('clock').classList.add('hidden'); $('game').classList.remove('running');
      header(); goal(); if (R.net > 0) SFX.kaching(); report(R);
    });
  });
  $('skipBtn').addEventListener('click', function () { V.skip(); });
  function speeds() { document.querySelectorAll('[data-speed]').forEach(function (b) { b.classList.toggle('active', +b.dataset.speed === speed); }); }
  document.querySelectorAll('[data-speed]').forEach(function (b) { b.addEventListener('click', function () { speed = +b.dataset.speed; V.setSpeed(speed); speeds(); }); });

  // ---------- Report ----------
  var WHY = {
    hari: 'Hari yang sunyi di kawasan ini. Promosi atau pengurus yang sesuai boleh bantu.', jenis: 'Jenis kedai ini kurang sesuai dengan pelanggan di sini.', harga: 'Tahap harga tak kena dengan pelanggan di sini.',
    pengurus: 'Tiada pengurus, atau semangat pengurus rendah.', keadaan: 'Cawangan dah bersepah. Lawat untuk kemaskan.', baru: 'Masih baru dan belum dikenali. Biasanya ambil masa seminggu.',
    acara: 'Acara di kawasan ini kurangkan pelanggan.', jiran: 'Berkongsi pelanggan dengan cawangan sama jenis di kawasan ini.', tutup: 'Tutup untuk ubah suai.', nasib: 'Sewa dan gaji hampir sama dengan jualan. Ubah suai atau promosi boleh bantu.'
  };
  function report(R) {
    var g = S.goal(s);
    $('reportBox').innerHTML = '<h2>' + t('Laporan Syarikat Hari {d} ({name})', { d: R.day, name: dayName(R.day) }) + '</h2>' +
      R.rows.map(function (r) {
        var b = S.branch(s, r.id); if (!b) return '';
        return '<div class="rbranch"><span class="uicon">' + img(b.type) + '</span><span><strong>' + title(b) + '</strong>' + (r.building ? '<small>' + t('Siap dibina. Buka esok.') + '</small>' : dots(r.streak) + (r.why ? '<small>' + t(WHY[r.why] || WHY.nasib) + '</small>' : '')) + '</span><b>' + signed(r.profit) + '</b></div>';
      }).join('') +
      row(t('Untung semua cawangan'), signed(R.total)) + row(t('Kos ibu pejabat'), '<span class="loss">' + rm(-R.office) + '</span>') + (R.loan ? row(t('Bayaran pinjaman'), '<span class="loss">' + rm(-R.loan) + '</span>') : '') +
      row(t('Untung bersih syarikat'), signed(R.net), 'total') + row(t('Nama syarikat'), Math.round(R.fame0) + ' → ' + Math.round(R.fame1)) +
      (R.rescue ? '<div class="earned"><p>' + t('Duit syarikat habis. Pelabur tambah {v}, tapi nama syarikat jatuh sedikit.', { v: rm(R.rescue) }) + '</p></div>' : '') +
      '<div class="tips">' + R.quits.map(function (q) { return '<p>' + t('{m} letak jawatan sebab semangat terlalu rendah.', { m: '<b>' + esc(S.manager(q.man).name) + '</b>' }) + '</p>'; }).join('') +
      '<p>' + (s.won && !R.won ? t('{a} daripada {b} francais untung 5 hari berturut-turut.', { a: g.ready, b: g.branches }) : g.branches < C.goal.branches ? t('Perlu {n} francais lagi untuk sasaran CEO.', { n: C.goal.branches - g.branches }) : t('{a} daripada {b} francais untung 5 hari berturut-turut.', { a: g.ready, b: g.branches })) + '</p></div>' +
      '<button class="btn primary" id="nextBtn">' + t(R.won ? 'Teruskan' : 'Hari seterusnya') + '</button>';
    $('reportModal').classList.remove('hidden');
  }
  $('reportBox').addEventListener('click', function (e) {
    if (e.target.id !== 'nextBtn') return;
    var won = s.lastReport && s.lastReport.won; $('reportModal').classList.add('hidden'); S.nextDay(s); save(); draw();
    if (won) victory();
  });
  function victory() {
    V.celebrate(); SFX.kaching(); KR.platform.sdk.happytime(); window.scrollTo({ top: Math.max(0, $('scene').offsetTop - 90), behavior: 'smooth' });
    setTimeout(function () {
      $('wonBox').innerHTML = '<div class="wonpic">' + img('hq2') + '</div><h2>' + t('Tahniah, CEO!') + '</h2><p>' + t('{c} kini ada {n} francais, dan setiap satu untung 5 hari berturut-turut. Dari sebuah kedai runcit di taman sampai ke bandar besar, korang berjaya!', { c: '<b>' + esc(s.name) + '</b>', n: s.branches.length }) + '</p>' +
        '<table><tr><td>' + t('Masa di bandar') + '</td><td>' + t('{n} hari', { n: s.won }) + '</td></tr><tr><td>' + t('Duit syarikat') + '</td><td>' + rm(s.cash) + '</td></tr><tr><td>' + t('Bilangan francais') + '</td><td>' + s.branches.length + '</td></tr></table><button class="btn primary" id="wonBtn">' + t('Teruskan bermain') + '</button>';
      $('wonModal').classList.remove('hidden');
    }, 4500);
  }
  $('wonBox').addEventListener('click', function (e) { if (e.target.id === 'wonBtn') $('wonModal').classList.add('hidden'); });

  // ---------- Page ----------
  $('mapBtn').addEventListener('click', function () { if (!busy) KR.regions.map('bandar', s); });
  $('mapBox').addEventListener('click', function (e) { if (e.target.id === 'mapClose') KR.regions.close(); });
  function mute() { $('muteBtn').textContent = t(SFX.isMuted() ? 'Bunyi: tutup' : 'Bunyi: buka'); }
  $('muteBtn').addEventListener('click', function () { SFX.setMuted(!SFX.isMuted()); mute(); SFX.click(); });
  function lang() { $('langBtn').textContent = I.lang() === 'en' ? 'Language: EN' : 'Bahasa: BM'; }
  $('langBtn').addEventListener('click', function () {
    if (busy) return;
    I.set(I.lang() === 'en' ? 'ms' : 'en'); lang(); mute(); if (!s) return;
    draw(); if (!$('reportModal').classList.contains('hidden')) report(s.lastReport);
    if (!$('mapModal').classList.contains('hidden')) KR.regions.map('bandar', s);
  });
  $('introBtn').addEventListener('click', function () { s.seenIntro = true; save(); $('introModal').classList.add('hidden'); });
  $('noGfxRetry').addEventListener('click', function () { window.location.reload(); });

  I.apply(); lang(); mute();
  if (!s) { $('closedModal').classList.remove('hidden'); return; }
  save(); draw();
  V.load().then(function (ok) {
    if (!ok) { $('introModal').classList.add('hidden'); return $('noGfxModal').classList.remove('hidden'); }
    V.start({ host: $('scene'), overlay: $('pins') }); V.update(s); pins();
    $('runBtn').disabled = false; $('runBtn').textContent = t($('runBtn').dataset.ms = 'Jalankan hari');
  });
  if (s.lastReport) report(s.lastReport);
  if (!s.seenIntro) $('introModal').classList.remove('hidden');
})();
