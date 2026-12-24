// The three regions and the map that switches between them. Each region has its own page and its own
// save, so they never touch each other's numbers. Region 2 opens by paying from the grocery shop.
window.KR = window.KR || {};

KR.regions = (function () {
  var t = KR.i18n.t, K = KR.kafeConfig;
  function kafeOpen() { return !!KR.platform.storage.load(K.saveKey); }
  // The city (region 3) opens once the cafe has reached its goals. It has its own save, made on the first visit.
  var CITY = 'kedaiRuncit.bandar.v1';
  function cityOpen(kafe) { var k = kafe || KR.platform.storage.load(K.saveKey); return !!(k && k.won) || !!KR.platform.storage.load(CITY); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

  // What opening the cafe costs this player: the renovation, plus a manager if the shop has none yet.
  function price(s) { return K.openCost + (KR.sim.level(s, 'pengurus') ? 0 : KR.sim.upgrade('pengurus').levels[0].price); }
  function canOpen(s) { return !kafeOpen() && s.cash - KR.sim.orderCost(s) + Math.max(0, KR.sim.bank(s).balance) >= price(s); }
  function openKafe(s) {
    if (!canOpen(s)) return false;
    var p = price(s);
    var need = p + KR.sim.orderCost(s);                             // stock already ordered still has to be paid for
    if (s.cash < need) KR.sim.withdraw(s, Math.min(KR.sim.bank(s).balance, KR.sim.round2(need - s.cash)));
    if (s.cash < p) return false;
    s.cash = KR.sim.round2(s.cash - p);
    if (!KR.sim.level(s, 'pengurus')) { s.upgrades.pengurus = 1; s.managerOn = false; }
    s.branch = K.openCost; s.celebrated = true;                     // the cafe counts in the shop's value
    if (!KR.state.save(s)) return false;
    return KR.platform.storage.save(K.saveKey, KR.kafeSim.fresh());
  }

  // here = 'kedai', 'kafe' or 'bandar'; state = that place's save
  function map(here, state) {
    var shop = here === 'kedai' ? state : null, city = cityOpen(here === 'kafe' ? state : null);
    var box = document.getElementById('mapBox'), open = kafeOpen();
    var ready = shop && !open && shop.celebrated, p = ready ? price(shop) : 0;
    function card(n, icon, name, desc, state, foot) {
      return '<div class="region ' + state + '"><div class="rnum">' + n + '</div><div class="uicon">' + icon + '</div><div class="rbody"><h4>' + t(name) + '</h4><p>' + desc + '</p></div><div class="rfoot">' + foot + '</div></div>';
    }
    function pic(p) { return '<img class="sprite sticker" alt="" src="stickers/' + p + '.webp">'; }
    var hereTag = '<strong class="pos">' + t('Korang di sini') + '</strong>';
    box.innerHTML = '<h2>' + t('Peta perniagaan') + '</h2>' +
      card(1, pic('bandar/kedai'), 'Kedai Runcit', t('Kedai pertama di taman.'), 'open',
        here === 'kedai' ? hereTag : '<a class="btn primary" href="index.html">' + t('Pergi') + '</a>') +
      card(2, pic('bandar/kafe'), 'Kafe', t('Jual makanan dan minuman. Pelanggan duduk makan.'), open || ready ? 'open' : 'locked',
        here === 'kafe' ? hereTag : open ? '<a class="btn primary" href="kafe.html">' + t('Pergi') + '</a>'
          : ready ? '<button class="btn primary" id="openKafeBtn"' + (canOpen(shop) ? '' : ' disabled') + '>' + t('Buka RM{p}', { p: p.toLocaleString('en-MY') }) + '</button>'
          : '<small>' + t('Buka bila duit dan simpanan cukup RM{v}.', { v: KR.config.expandAt.toLocaleString('en-MY') }) + '</small>') +
      card(3, pic('bandar/pusat'), 'Bandar', t('Jadi CEO dan urus banyak francais.'), city ? 'open' : 'locked',
        here === 'bandar' ? hereTag : city ? '<a class="btn primary" href="bandar.html">' + t('Pergi') + '</a>' : '<small>' + t('Buka bila semua sasaran kafe tercapai.') + '</small>') +
      (ready ? '<p class="hint">' + t('Kos ini termasuk ubah suai kafe RM{a}{m}. Kafe mula dengan modal sendiri RM{c}, dan baki duit kekal di kedai runcit.', {
        a: K.openCost.toLocaleString('en-MY'), m: p > K.openCost ? t(' dan Pengurus Kedai untuk jaga kedai runcit') : '', c: K.startCash.toLocaleString('en-MY') }) + '</p>' : '') +
      '<p class="hint">' + t('Setiap tempat ada simpanan sendiri. Hari hanya berjalan di tempat yang korang sedang main.') + '</p>' +
      '<button class="btn wide" id="mapClose">' + t('Tutup') + '</button>';
    document.getElementById('mapModal').classList.remove('hidden');
  }
  function close() { document.getElementById('mapModal').classList.add('hidden'); }

  return { kafeOpen: kafeOpen, cityOpen: cityOpen, CITY: CITY, price: price, canOpen: canOpen, openKafe: openKafe, map: map, close: close, esc: esc };
})();
