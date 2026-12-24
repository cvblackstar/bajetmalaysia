// The city in 3D. Draws the company's branches on a 3 by 3 map; it never changes the rules.
// One block is 13 wide with 3 of road between blocks, x to the right and z towards the camera.
window.KR = window.KR || {};

KR.bandarScene = (function () {
  var S = KR.bandarSim, C = KR.bandarConfig, T = null, renderer, scene, camera, root, sitesG, hqG, hemi, sun, kit = {}, tint = {};
  var ready = false, host, overlay, opts, view = { zoom: 1, x: 0, z: 0 }, labels = [], cars = [], walkers = [], train, boats = [], built = '', hqBuilt = -1, last = 0, day = null, beacon, fireworks = null;
  var P = 16, BLOCK = { uni: [-1, -1], lrt: [0, -1], pusat: [1, -1], taman: [-1, 0], hq: [0, 0], pelancong: [1, 0], industri: [-1, 1], park: [0, 1], lake: [1, 1] };
  var SITE = [[-3.4, 4.1], [3.2, 4.1]];
  var TINT = { putih: 0xfff8ec, krim: 0xffe9c9, peach: 0xffd6bd, pudina: 0xd9efdf, langit: 0xd7e8f7, merah: 0xf2b09a };

  function mat(c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85 }, o || {})); }
  var mats = {};
  function flat(c) { return mats[c] = mats[c] || mat(c); }
  function add(geo, m, x, y, z, parent) {
    var o = new T.Mesh(geo, typeof m === 'number' ? flat(m) : m);
    o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; (parent || root).add(o); return o;
  }
  function box(w, h, d, c, x, y, z, parent) { return add(new T.BoxGeometry(w, h, d), c, x, y, z, parent); }
  function slab(w, d, c, x, y, z, parent) { var o = box(w, 0.1, d, c, x, y - 0.05, z, parent); o.castShadow = false; return o; }
  function cyl(r1, r2, h, c, x, y, z, parent, seg) { return add(new T.CylinderGeometry(r1, r2, h, seg || 12), c, x, y, z, parent); }

  // A copy of a kit model standing on y, its middle at x, z. size = its width (or the side named by dim).
  function put(name, x, y, z, size, rot, parent, colour, dim) {
    var g = new T.Group(), m = kit[name].clone(true), b = new T.Box3().setFromObject(m), q = b.getSize(new T.Vector3());
    var k = size / q[dim || 'x'], c = b.getCenter(new T.Vector3());
    m.scale.multiplyScalar(k); m.position.set((m.position.x - c.x) * k, (m.position.y - b.min.y) * k, (m.position.z - c.z) * k);
    g.add(m); g.position.set(x, y, z); g.rotation.y = rot || 0;
    g.traverse(function (o) { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (colour) o.material = tinted(o.material, colour); } });
    (parent || root).add(g); return g;
  }
  function tinted(m, name) {                         // the kits are white and grey, so warm them up a little
    var key = m.uuid + name;
    if (!tint[key]) { tint[key] = m.clone(); tint[key].color.set(TINT[name]); }
    return tint[key];
  }

  // ---------- Loading ----------
  function load() {
    if (ready) return Promise.resolve(true);
    try { var c = document.createElement('canvas'); if (!(c.getContext('webgl2') || c.getContext('webgl'))) return Promise.resolve(false); } catch (e) { return Promise.resolve(false); }
    return Promise.all([import('../../vendor/three.module.min.js'), import('../../vendor/GLTFLoader.js')]).then(function (m) {
      T = m[0]; KR.chars.init(T);
      var L = new m[1].GLTFLoader();
      return Promise.all(['bandar_kota', 'bandar_rumah', 'bandar_tren', 'bandar_taman', 'bandar_air', 'cars'].map(function (n) { return L.loadAsync('models/env/' + n + '.glb'); }));
    }).then(function (r) {
      r.forEach(function (g) { g.scene.updateMatrixWorld(true); g.scene.children.slice().forEach(function (o) { kit[o.name] = o; }); });
      build(); ready = true; return true;
    }).catch(function (e) { if (window.console) console.warn('City scene not loaded', e); return false; });
  }

  // ---------- The city ----------
  function build() {
    renderer = new T.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.domElement.className = 'scene3d';
    scene = new T.Scene(); scene.background = new T.Color(0xbfe4f5);
    camera = new T.OrthographicCamera(-10, 10, 7, -7, 0.1, 400);
    hemi = new T.HemisphereLight(0xffffff, 0xd9c6a4, 1.6); scene.add(hemi);
    sun = new T.DirectionalLight(0xfff1d8, 1.9); sun.position.set(-18, 40, 30); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.05;
    Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 36, bottom: -36, near: 1, far: 120 }); scene.add(sun);
    root = new T.Group(); scene.add(root);

    slab(400, 400, 0x8cc56f, 0, -0.12, 0);
    slab(P * 3 + 3, P * 3 + 3, 0x5d6166, 0, 0, 0);                               // roads, with the blocks laid on top
    [-24, -8, 8, 24].forEach(function (r) {
      for (var i = -23; i <= 23; i += 2.4) {
        if ([-24, -8, 8, 24].some(function (c) { return Math.abs(i - c) < 2; })) continue;
        slab(1.1, 0.1, 0xf4f0e2, i, 0.02, r); slab(0.1, 1.1, 0xf4f0e2, r, 0.02, i);
      }
    });
    var ground = { uni: 0x9ccb7a, lrt: 0xd8cfbd, pusat: 0xd9d3c6, taman: 0x9ccb7a, hq: 0xd8cfbd, pelancong: 0xe8d7ae, industri: 0xc9c4b6, park: 0x86c06a, lake: 0xe8d7ae };
    Object.keys(BLOCK).forEach(function (id) { var b = centre(id); slab(13, 13, 0xe4dccb, b[0], 0.12, b[1]); slab(11.4, 11.4, ground[id], b[0], 0.15, b[1]); });

    var Y = 0.15;
    function at(id, name, dx, dz, size, rot, colour, dim) { var b = centre(id); return put(name, b[0] + dx, Y, b[1] + dz, size, rot, null, colour, dim); }
    function tree(id, dx, dz, h) { at(id, (dx * 7 + dz * 3) % 2 > 0 ? 'tree-large' : 'tree-small', dx, dz, h || 1.7, dx, null, 'y'); }
    var c;

    // Homes: rows of houses with coloured walls
    [['building-type-a', -4, -4, 'krim'], ['building-type-e', 0, -4, 'putih'], ['building-type-g', 4, -4, 'peach'], ['building-type-k', -4, -0.4, 'pudina'], ['building-type-q', 0, -0.4, 'krim'], ['building-type-s', 4, -0.4, 'langit']]
      .forEach(function (h) { at('taman', h[0], h[1], h[2], 2.7, 0, h[3]); });
    [[-2, -4.2], [2, -4.4], [-2, -0.6], [2, -0.4], [0, 4.6], [-5.2, 1.8], [5.2, 1.8]].forEach(function (p) { tree('taman', p[0], p[1], 1.5); });

    // Campus: a wide hall with columns and a clock tower (built here: no kit has one), and hostels
    c = centre('uni');
    box(6.4, 2, 2.8, 0xf6ead2, c[0], Y + 1, c[1] - 3.4); box(6.8, 0.22, 3.3, 0xc4674a, c[0], Y + 2.1, c[1] - 3.4);
    for (var k = -2; k <= 2; k++) cyl(0.13, 0.15, 1.9, 0xffffff, c[0] + k * 1.2, Y + 0.95, c[1] - 1.75);
    var roof = add(new T.CylinderGeometry(0.01, 2.3, 1, 4), 0xc4674a, c[0], Y + 2.7, c[1] - 3.2); roof.rotation.y = Math.PI / 4; roof.scale.set(1.35, 1, 0.8);
    box(1.1, 4.4, 1.1, 0xf6ead2, c[0] + 4.3, Y + 2.2, c[1] - 3.6); add(new T.CylinderGeometry(0.01, 0.95, 1.1, 4), 0xc4674a, c[0] + 4.3, Y + 4.95, c[1] - 3.6).rotation.y = Math.PI / 4;
    var clockFace = cyl(0.38, 0.38, 0.06, 0xffffff, c[0] + 4.3, Y + 3.7, c[1] - 3.02, null, 20); clockFace.rotation.x = Math.PI / 2; box(0.05, 0.26, 0.04, 0x333333, c[0] + 4.3, Y + 3.8, c[1] - 2.97); box(0.2, 0.05, 0.04, 0x333333, c[0] + 4.38, Y + 3.7, c[1] - 2.97);
    at('uni', 'building-g', -4.6, -3.4, 1.9, 0, 'peach'); slab(1.6, 5, 0xe4dccb, c[0], Y + 0.02, c[1] + 0.6);
    [[-4.6, 0], [-2, 0], [2, 0], [4.6, 0], [0.2, 4.8], [-5.2, 2]].forEach(function (p) { tree('uni', p[0], p[1], 1.7); });

    // LRT: raised track along the back of the city, with a station in the block
    c = centre('lrt');
    slab(400, 2.2, 0x7fb565, 0, -0.02, -27.4);
    box(140, 0.3, 1.7, 0xcfd3d4, 0, 2.35, -21.4); [-0.35, 0.35].forEach(function (z) { box(140, 0.08, 0.08, 0x7d868c, 0, 2.54, -21.4 + z); });
    for (var px = -64; px <= 64; px += 5.33) box(0.6, 2.2, 0.9, 0xb8bdbf, px, 1.1, -21.4);
    box(7.6, 0.25, 1.4, 0xe4dccb, c[0], 2.4, -19.8); box(7.6, 0.16, 3.6, 0x2f7fd1, c[0], 4.2, -20.7);
    [-3.4, 0, 3.4].forEach(function (x) { cyl(0.09, 0.09, 1.7, 0xf4f4f0, c[0] + x, 3.4, -19.3); });
    box(3, 2.3, 1.4, 0xf4f4f0, c[0], Y + 1.1, -18.6); box(1.5, 1.4, 0.06, 0x9fd3ea, c[0], Y + 0.75, -17.87); box(2.2, 0.36, 0.08, 0x2f7fd1, c[0], Y + 1.85, -17.86);
    at('lrt', 'building-a', -4.9, -1.2, 1.8, 0, 'langit'); at('lrt', 'building-d', 4.9, -1.2, 1.9, 0, 'krim'); at('lrt', 'planter', 0, 0.6, 1.4, 0);
    [[-2.4, 0.4], [2.4, 0.4], [0, 4.6]].forEach(function (p) { tree('lrt', p[0], p[1], 1.5); });
    train = new T.Group(); ['train-electric-city-a', 'train-electric-city-b', 'train-electric-city-c'].forEach(function (n, i) { put(n, (i - 1) * 3.25, 0, 0, 1.15, Math.PI / 2, train); }); train.position.set(-60, 2.55, -21.4); root.add(train);

    // City centre: towers
    [['building-skyscraper-a', -3.8, -4, 'langit'], ['building-skyscraper-d', 0.2, -4.4, 'putih'], ['building-skyscraper-b', 4, -4, 'krim'], ['building-m', -4.6, 0, 'peach'], ['building-skyscraper-c', 4.3, 0, 'putih'], ['building-l', 0, -0.3, 'krim']]
      .forEach(function (h) { at('pusat', h[0], h[1], h[2], 2.5, 0, h[3]); });
    [[0, 4.6], [-5.2, 2.2], [5.4, 2.4]].forEach(function (p) { tree('pusat', p[0], p[1], 1.4); });

    // Tourist quarter: a gate, stalls and a Ferris wheel by the lake
    c = centre('pelancong');
    at('pelancong', 'park-entrance', -3.2, -3.9, 4.6, 0); at('pelancong', 'stall-food', -4.6, -0.2, 1.7, 0); at('pelancong', 'stall-drinks', -2, -0.2, 1.7, 0); at('pelancong', 'building-j', 1.2, -4.2, 3.2, 0, 'peach');
    wheel = new T.Group(); wheel.position.set(c[0] + 4.1, Y + 3, c[1] - 1.8); root.add(wheel);
    add(new T.TorusGeometry(2.3, 0.09, 8, 36), 0xf2f2ee, 0, 0, 0, wheel); add(new T.TorusGeometry(1.1, 0.05, 6, 24), 0xf2f2ee, 0, 0, 0, wheel);
    for (var s = 0; s < 10; s++) { var a = s / 10 * Math.PI * 2, sp = box(2.3, 0.05, 0.05, 0xd9dee2, Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0, wheel); sp.rotation.z = a; var cab = box(0.46, 0.42, 0.46, [0xe0503a, 0xf1b530, 0x2f7fd1, 0x1f9d6b, 0xb06ce0][s % 5], Math.cos(a) * 2.3, Math.sin(a) * 2.3, 0, wheel); cab.userData.cab = true; }
    [-1, 1].forEach(function (d) { var leg = box(0.16, 3.4, 0.16, 0x7d868c, c[0] + 4.1 + d * 0.8, Y + 1.5, c[1] - 1.5); leg.rotation.z = d * 0.5; });
    [[0.4, -1.2], [-5.3, 2.2], [0, 4.6], [5.4, 4]].forEach(function (p) { tree('pelancong', p[0], p[1], 1.6); }); at('pelancong', 'flowers', 0.6, 0.8, 1.2, 0);

    // Factories: sawtooth roofs, chimneys and containers
    c = centre('industri');
    [[-2.7, -3.4, 5.4], [3.3, -3.6, 4.2]].forEach(function (f, n) {
      box(f[2], 1.7, 3.4, n ? 0xcdd6db : 0xe6ddca, c[0] + f[0], Y + 0.85, c[1] + f[1]);
      for (var q = 0; q < 3; q++) { var r = add(new T.CylinderGeometry(0.72, 0.72, f[2], 3), 0x7f98a8, c[0] + f[0], Y + 1.95, c[1] + f[1] - 1.1 + q * 1.12); r.rotation.set(0, 0, Math.PI / 2); r.scale.set(0.55, 1, 1); }
      for (var w = -1; w <= 1; w++) box(0.9, 0.5, 0.05, 0x9fd3ea, c[0] + f[0] + w * f[2] * 0.3, Y + 1.1, c[1] + f[1] + 1.72);
    });
    [[-4.6, -4.4], [-3.5, -4.6]].forEach(function (p) { cyl(0.24, 0.32, 3.6, 0xb8583c, c[0] + p[0], Y + 1.8, c[1] + p[1]); cyl(0.27, 0.27, 0.3, 0xf4f0e2, c[0] + p[0], Y + 3.3, c[1] + p[1]); chimneys.push([c[0] + p[0], Y + 3.7, c[1] + p[1]]); });
    ['cargo-container-a', 'cargo-container-b', 'cargo-container-c'].forEach(function (n, i) { at('industri', n, -4.6 + i * 1.5, 0.3, 1.1, 0); }); at('industri', 'cargo-container-b', -4.6, 0.3, 1.1, 0).position.y += 0.95;
    put('truck-flat', c[0] + 3, Y, c[1] + 0.2, 1.3, Math.PI / 2, null, null, 'z'); [[0.4, 0.4], [0, 4.7], [5.4, 1.8]].forEach(function (p) { tree('industri', p[0], p[1], 1.4); });
    for (var sm = 0; sm < 6; sm++) { var puff = add(new T.SphereGeometry(0.3, 8, 6), mat(0xffffff, { transparent: true, opacity: 0.6 }), 0, 0, 0); puff.castShadow = false; puff.userData.k = sm / 6; puffs.push(puff); }

    // Park and lake fill the last two blocks
    c = centre('park'); slab(11.4, 1.5, 0xe4dccb, c[0], Y + 0.02, c[1]); slab(1.5, 11.4, 0xe4dccb, c[0], Y + 0.02, c[1]);
    cyl(1.7, 1.8, 0.4, 0xe4dccb, c[0], Y + 0.2, c[1], null, 24); cyl(1.5, 1.5, 0.06, 0x6cc4ea, c[0], Y + 0.42, c[1], null, 24); cyl(0.2, 0.3, 1, 0xe4dccb, c[0], Y + 0.6, c[1]);
    [[-4, -4], [-2.4, -4.6], [-4.6, -2], [4, -4], [2.4, -3], [4.8, -1.8], [-4, 3], [-2.2, 4.4], [4.2, 3.4], [2.4, 4.8], [-5, 5], [5, 5]].forEach(function (p, n) { tree('park', p[0], p[1], 1.7 + (n % 3) * 0.4); });
    at('park', 'flowers', -2.4, 2.2, 1.6, 0); at('park', 'flowers', 2.6, 2, 1.6, 1);
    c = centre('lake'); slab(10.8, 10.8, 0x5bb9e4, c[0], Y + 0.03, c[1]); slab(1.2, 4, 0xb98a55, c[0] - 3, Y + 0.1, c[1] - 3.6);
    ['boat-sail-a', 'boat-sail-b', 'boat-row-small', 'boat-speed-a'].forEach(function (n, i) { var b = put(n, 0, Y + 0.02, 0, [1, 1, 0.7, 0.8][i], 0); boats.push({ g: b, r: 1.8 + i * 0.85, k: i * 1.7, v: [0.12, 0.09, 0.06, 0.2][i] }); });

    sitesG = new T.Group(); root.add(sitesG); hqG = new T.Group(); root.add(hqG);
    [[-5.2, -4.8], [5.2, -4.8], [-5.2, 4.8], [5.2, 4.8]].forEach(function (p) { tree('hq', p[0], p[1], 1.6); });
    // Greenery outside the ring road
    for (var o = 0; o < 46; o++) { var an = o * 2.4, ra = 38 + (o * 7 % 11) * 2.2, tx = Math.cos(an) * ra, tz = Math.sin(an) * ra * 0.9; if (Math.max(Math.abs(tx), Math.abs(tz)) > 29 && Math.abs(tz + 21.4) > 3) put(o % 3 ? 'tree-large' : 'tree-small', tx, -0.1, tz, 2.2 + (o % 4) * 0.5, o, null, null, 'y'); }
    traffic(); people();
  }
  var wheel, chimneys = [], puffs = [];
  function centre(id) { return [BLOCK[id][0] * P, BLOCK[id][1] * P]; }
  function sitePos(d, i) { var c = centre(d); return [c[0] + SITE[i][0], c[1] + SITE[i][1]]; }

  // ---------- Branches and the head office ----------
  function shopModel(type, g, reno) {
    var k = type === 'kafe', main = k ? 0xd9734c : 0x1f7a55, wall = k ? 0xffeedb : 0xfff8e6;
    box(3.6, 0.1, 3, 0xe4dccb, 0, 0.05, 0.2, g); box(3.1, 1.7, 2.1, wall, 0, 0.95, -0.2, g); box(3.3, 0.16, 2.3, main, 0, 1.86, -0.2, g);
    box(0.7, 1.15, 0.06, 0x5a4632, k ? -0.95 : 0.95, 0.68, 0.87, g); box(1.7, 0.85, 0.06, 0x9fd6f2, k ? 0.45 : -0.45, 0.85, 0.87, g); box(1.8, 0.1, 0.14, 0xffffff, k ? 0.45 : -0.45, 0.4, 0.9, g);
    for (var i = 0; i < 8; i++) { var a = box(3.2 / 8, 0.05, 0.75, i % 2 ? 0xffffff : main, -1.4 + i * 0.4, 1.5, 1.15, g); a.rotation.x = 0.35; }
    box(1.5, 1.15, 0.16, 0xffffff, 0, 2.55, 0, g); box(1.62, 1.27, 0.1, main, 0, 2.55, -0.06, g);                              // roof sign: a cup or a basket
    if (k) { cyl(0.28, 0.2, 0.42, main, -0.06, 2.52, 0.14, g, 14); add(new T.TorusGeometry(0.13, 0.045, 6, 12), main, 0.26, 2.55, 0.14, g); [-0.14, 0.02].forEach(function (x) { box(0.045, 0.18, 0.05, main, x, 2.86, 0.14, g); }); }
    else { box(0.75, 0.36, 0.14, main, 0, 2.42, 0.12, g); add(new T.TorusGeometry(0.27, 0.045, 6, 14, Math.PI), main, 0, 2.6, 0.12, g); }
    if (k) { put('detail-parasol-a', -1.05, 0.1, 1.5, 0.85, 0, g); put('detail-parasol-a', 1.15, 0.1, 1.5, 0.85, 0, g); }
    else [[0xe0503a, 0.62], [0xf1b530, 1], [0x5fa845, 1.38]].forEach(function (c) { box(0.32, 0.3, 0.3, 0xb98a55, -c[1], 0.25, 1.35, g); add(new T.SphereGeometry(0.15, 8, 6), c[0], -c[1], 0.42, 1.35, g); });
    for (var r = 0; r < (reno || 0); r++) [-1, 1].forEach(function (d) { put('planter', d * (1.3 - r * 0.45), 1.94, 0.55, 0.42, 0, g); });
  }
  function empty(g) { slab(3.4, 2.9, 0xb7a67f, 0, 0.1, 0.1, g); [[-1.6, -1.2], [1.6, -1.2], [-1.6, 1.4], [1.6, 1.4]].forEach(function (p) { box(0.1, 0.5, 0.1, 0x8a6a3f, p[0], 0.3, p[1], g); }); box(3.2, 0.06, 0.06, 0x8a6a3f, 0, 0.42, -1.2, g); [-1.6, 1.6].forEach(function (x) { box(0.06, 0.06, 2.6, 0x8a6a3f, x, 0.42, 0.1, g); }); }
  function works(g) {
    empty(g); box(2.6, 0.9, 1.7, 0xd9c9ab, 0, 0.5, -0.2, g);
    [[-1.35, -1], [1.35, -1], [-1.35, 0.7], [1.35, 0.7]].forEach(function (p) { box(0.08, 2.4, 0.08, 0xf1b530, p[0], 1.2, p[1], g); }); [1.2, 2.3].forEach(function (y) { [-1, 0.7].forEach(function (z) { box(2.8, 0.07, 0.07, 0xf1b530, 0, y, z, g); }); });
    box(0.5, 0.5, 0.5, 0xb8583c, 0.6, 1.2, -0.2, g);
  }
  function office(level, g) {
    slab(8, 6, 0xf1ead9, 0, 0.03, 1, g);
    if (level === 0) put('building-e', 0, 0, -0.6, 5.2, 0, g, 'krim');
    if (level === 1) { put('building-n', 0, 0, -0.8, 5.2, 0, g, 'krim'); }
    if (level === 2) { put('building-skyscraper-e', 0, 0, -1.2, 2.9, 0, g, 'putih'); put('building-c', -3.1, 0, -0.6, 2.4, 0, g, 'krim'); put('building-c', 3.1, 0, -0.6, 2.4, 0, g, 'krim'); }
    var h = new T.Box3().setFromObject(g).max.y;
    beacon = new T.Group(); beacon.position.set(level === 2 ? 0 : -0.6, h, -1); g.add(beacon);
    cyl(0.05, 0.05, 1.5, 0xd9dee2, 0, 0.75, 0, beacon); box(0.95, 0.55, 0.04, 0xf1b530, 0.5, 1.2, 0, beacon);
    [-1.6, 1.6].forEach(function (x) { put('planter', x, 0.05, 3.2, 1.3, 0, g); });
  }
  function free(g) { g.traverse(function (o) { if (o.isMesh && !o.geometry.userData.kit && o.geometry.type !== 'BufferGeometry') o.geometry.dispose(); }); g.clear(); }

  // Rebuilds what changed. s = the company's save.
  function update(s) {
    if (!ready) return;
    var key = s.branches.map(function (b) { return [b.id, b.type, b.reno, S.isOpen(s, b)].join(); }).join('|');
    if (key !== built) {
      built = key; free(sitesG);
      C.districts.forEach(function (D) {
        D.sites.forEach(function (x, i) {
          var g = new T.Group(), p = sitePos(D.id, i), b = S.at(s, D.id, i);
          g.position.set(p[0], 0.15, p[1]); g.scale.setScalar(1.12); sitesG.add(g);
          if (!b) empty(g); else if (S.isOpen(s, b)) shopModel(b.type, g, b.reno); else works(g);
        });
      });
    }
    if (hqBuilt !== s.hq) { hqBuilt = s.hq; free(hqG); hqG.position.set(0, 0.15, 0); office(s.hq, hqG); }
  }
  // Labels over the map: [{ d, site, html, cls, pick }] or { hq: true }
  function setLabels(list) {
    overlay.innerHTML = '';
    labels = list.map(function (l) {
      var el = document.createElement('button'); el.type = 'button'; el.className = 'pin ' + (l.cls || ''); el.innerHTML = l.html; if (l.title) el.setAttribute('aria-label', l.title);
      el.addEventListener('click', function () { l.pick(); });
      overlay.appendChild(el);
      var p = l.hq ? [0, 0] : sitePos(l.d, l.site);
      return { el: el, at: new T.Vector3(p[0], l.hq ? [3.6, 6, 11][Math.max(0, hqBuilt)] : l.low ? 1 : 3.9, p[1]), id: l.id };
    });
  }
  function mark(id, text, cls) { var l = labels.find(function (x) { return x.id === id; }), b = l && l.el.querySelector('b'); if (b) { b.textContent = text; l.el.className = 'pin ' + cls; } }
  function pop(id, html, cls) {                      // a number floating up from a branch
    var l = labels.find(function (x) { return x.id === id; }); if (!l) return;
    var el = document.createElement('div'); el.className = 'cityfloat ' + (cls || ''); el.innerHTML = html; el.style.left = l.el.style.left; el.style.top = l.el.style.top; overlay.appendChild(el);
    setTimeout(function () { el.remove(); }, 1500);
  }

  // ---------- Traffic, trains and people ----------
  var LANES = [];
  function traffic() {                               // keeps left, like Malaysian roads
    [-8, 8].forEach(function (r) { [1, -1].forEach(function (d) { LANES.push({ along: 'x', line: r - d * 0.65, dir: d, cars: [] }); LANES.push({ along: 'z', line: r + d * 0.65, dir: d, cars: [] }); }); });
    var names = ['sedan', 'taxi', 'suv', 'delivery', 'sedan', 'truck', 'suv', 'taxi'];
    LANES.forEach(function (L, i) {
      for (var n = 0; n < 2; n++) {
        var g = put(names[(i + n * 3) % 8], 0, 0.04, 0, 1.75, 0, null, null, 'z'); g.rotation.y = L.along === 'x' ? L.dir * Math.PI / 2 : L.dir > 0 ? 0 : Math.PI;
        var c = { g: g, L: L, p: -26 + n * 26 + (i % 3) * 5, v: 0, top: 4.4 + (i % 3) * 0.5 }; L.cars.push(c); cars.push(c);
      }
    });
  }
  // p = distance along the lane, from -30 to 30. Crossings sit at -8 and 8; one direction holds a crossing at a time.
  var cross = {};
  function drive(dt) {
    cars.forEach(function (c) {
      var L = c.L, go = c.top;
      L.cars.forEach(function (o) { if (o !== c) { var gap = (o.p - c.p + 60) % 60; if (gap < 3) go = 0; else if (gap < 6) go = Math.min(go, o.v); } });
      [-8, 8].forEach(function (x) {
        var stop = x - c.p * 1, key = L.along === 'x' ? (x * L.dir) + ',' + (Math.round((L.line) / 8) * 8) : (Math.round((L.line) / 8) * 8) + ',' + (x * L.dir), J = cross[key] = cross[key] || { who: [], along: null };
        var mine = J.who.indexOf(c) >= 0;
        if (stop < 3.6 && stop > -2.6) {
          if (!mine && (!J.who.length || J.along === L.along)) { J.who.push(c); J.along = L.along; mine = true; }
          if (!mine && stop > 2.2) go = 0;
        } else if (mine) J.who.splice(J.who.indexOf(c), 1);
      });
      c.v += Math.max(-14 * dt, Math.min(6 * dt, go - c.v)); if (c.v < 0) c.v = 0;
      c.p += c.v * dt; if (c.p > 30) c.p -= 60;
      var w = c.p * L.dir; if (L.along === 'x') c.g.position.set(w, 0.04, L.line); else c.g.position.set(L.line, 0.04, w);
      c.g.visible = Math.abs(c.p) < 25.4;
    });
  }
  function people() {
    var ids = Object.keys(BLOCK);
    for (var i = 0; i < 18; i++) { var g = KR.chars.make(i * 7 + 3); g.scale.setScalar(0.62); root.add(g); walkers.push({ g: g, c: centre(ids[i % 9]), k: i * 7.3 % 48, v: (i % 2 ? 1 : -1) * (0.7 + (i % 4) * 0.12), t: i }); }
  }
  function walk(dt) {
    walkers.forEach(function (w) {                   // round the pavement of their block
      w.k = (w.k + w.v * dt + 48) % 48; w.t += dt * 1100;
      var side = Math.floor(w.k / 12), q = w.k % 12 - 6, e = 6, p = [[q, e], [e, -q], [-q, -e], [-e, q]][side], a = [Math.PI / 2, Math.PI, -Math.PI / 2, 0][side];
      w.g.position.set(w.c[0] + p[0], 0.12, w.c[1] + p[1]); w.g.rotation.y = a + (w.v < 0 ? Math.PI : 0); KR.chars.animate(w.g, true, w.t);
    });
  }

  // ---------- Every frame ----------
  var clock = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!host || !host.clientWidth || document.hidden) { last = ts; return; }
    var dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts; tick(dt); render();
  }
  function tick(dt) {
    var fast = dt * (day ? 1.6 : 1); clock += dt;
    drive(fast); walk(fast);
    train.position.x += fast * (Math.abs(train.position.x) < 9 ? Math.max(1.2, Math.abs(train.position.x) * 1.1) : 10); if (train.position.x > 62) train.position.x = -62;
    wheel.rotation.z += dt * 0.15; wheel.children.forEach(function (o) { if (o.userData.cab) o.rotation.z = -wheel.rotation.z; });
    var L = centre('lake'); boats.forEach(function (b) { b.k += dt * b.v; b.g.position.x = L[0] + 0.6 + Math.cos(b.k) * b.r; b.g.position.z = L[1] + 0.6 + Math.sin(b.k) * b.r; b.g.rotation.y = -b.k; });
    puffs.forEach(function (o, i) { var k = o.userData.k = (o.userData.k + dt * 0.12) % 1, c = chimneys[i % 2]; o.position.set(c[0] + k * 1.4, c[1] + k * 2.2, c[2]); o.scale.setScalar(0.5 + k * 1.3); o.material.opacity = 0.55 * (1 - k); });
    if (day) { day.k = Math.min(1, day.k + dt * day.speed / day.secs); setSky(day.k); day.step(day.k); if (day && day.k >= 1) { var done = day.done; day = null; setSky(0.25); done(); } }
    if (fireworks) sparkle(dt);
  }
  function render() {
    renderer.render(scene, camera);
    var v = new T.Vector3(), W = host.clientWidth, H = host.clientHeight;
    labels.forEach(function (l) { v.copy(l.at).project(camera); l.el.style.left = ((v.x + 1) / 2 * W) + 'px'; l.el.style.top = ((1 - v.y) / 2 * H) + 'px'; });
  }
  function setSky(k) {                               // k: 0 = morning, 1 = night
    var n = Math.max(0, Math.min(1, (k - 0.72) / 0.22)), g = Math.max(0, 1 - Math.abs(k - 0.7) / 0.14) * 0.5;
    scene.background.set(0xbfe4f5).lerp(new T.Color(0xffc58a), g).lerp(new T.Color(0x27325a), n);
    sun.intensity = 1.9 * (1 - 0.75 * n); sun.color.set(0xfff1d8).lerp(new T.Color(0xff9d5c), g); hemi.intensity = 1.6 * (1 - 0.45 * n); sun.position.set(-26 + k * 44, 40, 30);
  }
  // Plays one day: step(k) is called with 0 to 1, done() at the end.
  function play(speed, step, done) { day = { k: 0, secs: C.dayMs / 1000, speed: speed, step: step, done: done }; }
  function setSpeed(n) { if (day) day.speed = n; }
  function skip() { if (day) { day.k = 1; } }

  function celebrate() {
    fireworks = { t: 0, list: [] }; setSky(1); view.zoom = 1; view.x = 0; view.z = -2; applyView();
  }
  var dot = null;
  function spark() {                                 // a soft round dot for the fireworks
    if (dot) return dot;
    var c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 32;
    g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 14, 0, 7); g.fill();
    return dot = new T.CanvasTexture(c);
  }
  function sparkle(dt) {
    var F = fireworks; F.t += dt; setSky(1);
    if (F.t < 9 && Math.random() < dt * 2.6) {
      var g = new T.BufferGeometry(), n = 60, pos = new Float32Array(n * 3), vel = [];
      for (var i = 0; i < n; i++) { var u = new T.Vector3().randomDirection().multiplyScalar(3 + Math.random() * 1.5); vel.push(u); }
      g.setAttribute('position', new T.BufferAttribute(pos, 3));
      var p = new T.Points(g, new T.PointsMaterial({ color: [0xffd23f, 0xff6f61, 0x6fd3ff, 0x9dff8a, 0xffa3f0][Math.floor(Math.random() * 5)], size: 6, map: spark(), sizeAttenuation: false, transparent: true, depthTest: false }));
      p.position.set((Math.random() - 0.5) * 24, 13 + Math.random() * 5, (Math.random() - 0.5) * 10 - 4); scene.add(p); F.list.push({ p: p, vel: vel, t: 0 });
    }
    F.list = F.list.filter(function (f) {
      f.t += dt; var a = f.p.geometry.attributes.position; f.vel.forEach(function (u, i) { a.setXYZ(i, u.x * f.t, u.y * f.t - 1.6 * f.t * f.t, u.z * f.t); }); a.needsUpdate = true; f.p.material.opacity = Math.max(0, 1 - f.t / 1.8);
      if (f.t < 1.8) return true; scene.remove(f.p); f.p.geometry.dispose(); f.p.material.dispose(); return false;
    });
    if (F.t > 9 && !F.list.length) { fireworks = null; setSky(0.25); }
  }

  // ---------- View ----------
  function applyView() {
    view.zoom = Math.max(0.8, Math.min(4, view.zoom)); view.x = Math.max(-24, Math.min(24, view.x)); view.z = Math.max(-26, Math.min(24, view.z));
    camera.zoom = view.zoom; camera.position.set(view.x + 32, 64, view.z + 64); camera.lookAt(view.x, 0, view.z); camera.updateProjectionMatrix();
  }
  function resize() {
    if (!ready || !host || !host.clientWidth) return;
    var w = host.clientWidth, h = host.clientHeight, H = 42, W = H * w / h; if (W < 60) { W = 60; H = W * h / w; }
    renderer.setSize(w, h, false); Object.assign(camera, { left: -W / 2, right: W / 2, top: H / 2, bottom: -H / 2 }); applyView(); render();
  }
  function focus(d) { var c = centre(d); view.x = c[0]; view.z = c[1] + 1; view.zoom = Math.max(view.zoom, 2.1); applyView(); }
  function controls() {
    var bar = document.createElement('div'), el = renderer.domElement, pts = {}, pinch = 0; bar.className = 'zoombar';
    bar.innerHTML = '<button type="button" data-z="1.3" aria-label="' + KR.i18n.t('Zum masuk') + '">+</button><button type="button" data-z="0.77" aria-label="' + KR.i18n.t('Zum keluar') + '">−</button>';
    bar.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { view.zoom *= +b.dataset.z; applyView(); } });
    host.appendChild(bar); el.style.touchAction = 'none';
    el.addEventListener('wheel', function (e) { e.preventDefault(); view.zoom *= e.deltaY < 0 ? 1.1 : 1 / 1.1; applyView(); }, { passive: false });
    el.addEventListener('pointerdown', function (e) { el.setPointerCapture(e.pointerId); pts[e.pointerId] = [e.clientX, e.clientY]; pinch = 0; });
    el.addEventListener('pointermove', function (e) {
      var prev = pts[e.pointerId], ids = Object.keys(pts); if (!prev) return;
      pts[e.pointerId] = [e.clientX, e.clientY];
      if (ids.length === 2) { var d = Math.hypot(pts[ids[0]][0] - pts[ids[1]][0], pts[ids[0]][1] - pts[ids[1]][1]); if (pinch) { view.zoom *= d / pinch; applyView(); } pinch = d; return; }
      var u = (camera.right - camera.left) / camera.zoom / el.clientWidth, dx = (e.clientX - prev[0]) * u, dy = (e.clientY - prev[1]) * u * 1.4;
      view.x -= dx * 0.89 + dy * 0.45; view.z -= dy * 0.89 - dx * 0.45; applyView();
    });
    function end(e) { delete pts[e.pointerId]; pinch = 0; }
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }
  function start(o) {
    opts = o; host = o.host; overlay = o.overlay;
    host.insertBefore(renderer.domElement, host.firstChild); controls(); window.addEventListener('resize', resize); resize(); setSky(0.25);
    if (!o.still) requestAnimationFrame(frame);
  }

  // One model on a clear background, as a data URL (used by tools/bandar_icons.cjs).
  function icon(id) {
    var r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), s = new T.Scene(), g = new T.Group(), c = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100), old = root;
    r.setSize(256, 256); s.add(new T.HemisphereLight(0xffffff, 0xd9b48a, 1.9)); var d = new T.DirectionalLight(0xffffff, 1.9); d.position.set(-2, 5, 4); s.add(d); s.add(g);
    root = g;
    ({ kedai: function () { shopModel('kedai', g); }, kafe: function () { shopModel('kafe', g); }, tapak: function () { empty(g); },
      kempen: function () { cyl(0.2, 0.75, 1.3, 0xe0503a, 0, 1.2, 0, g, 20).rotation.z = Math.PI / 2 + 0.25; cyl(0.78, 0.78, 0.12, 0xffffff, -0.68, 1.03, 0, g, 20).rotation.z = Math.PI / 2 + 0.25; box(0.2, 0.75, 0.2, 0x3b3f44, 0.35, 0.75, 0, g); cyl(0.24, 0.24, 0.3, 0xf1b530, 0.75, 1.39, 0, g, 16).rotation.z = Math.PI / 2 + 0.25; [[-1.3, 1.7, -0.5], [-1.5, 1, 0], [-1.3, 0.35, 0.5]].forEach(function (p) { box(0.45, 0.1, 0.1, 0xf1b530, p[0], p[1], 0, g).rotation.z = p[2]; }); },
      hq0: function () { put('building-e', 0, 0, 0, 5, 0, g, 'krim'); }, hq1: function () { put('building-n', 0, 0, 0, 4, 0, g, 'krim'); }, hq2: function () { put('building-skyscraper-e', 0, 0, 0, 2.4, 0, g, 'putih'); put('building-c', -2.3, 0, 0.3, 1.9, 0, g, 'krim'); },
      taman: function () { put('building-type-a', 0, 0, 0, 3, 0, g, 'krim'); put('tree-large', 2, 0, 0.6, 1.9, 0, g, null, 'y'); },
      uni: function () { box(3.4, 1.4, 1.6, 0xf6ead2, 0, 0.7, 0, g); box(3.7, 0.16, 1.9, 0xc4674a, 0, 1.48, 0, g); [-1.2, -0.4, 0.4, 1.2].forEach(function (x) { cyl(0.11, 0.12, 1.35, 0xffffff, x, 0.68, 0.98, g); }); var a = add(new T.CylinderGeometry(0.01, 1.3, 0.8, 4), 0xc4674a, 0, 1.96, 0, g); a.rotation.y = Math.PI / 4; a.scale.set(1.35, 1, 0.75); box(3.6, 0.12, 0.6, 0xe4dccb, 0, 0.06, 1.2, g); },
      lrt: function () { put('train-electric-city-a', 0, 0, 0, 1.4, 0.5, g); }, industri: function () { box(3, 1.4, 2, 0xe6ddca, 0, 0.7, 0, g); [-0.6, 0.1, 0.8].forEach(function (z) { var q = add(new T.CylinderGeometry(0.45, 0.45, 3, 3), 0x7f98a8, 0, 1.55, z - 0.1, g); q.rotation.z = Math.PI / 2; q.scale.x = 0.55; }); cyl(0.2, 0.26, 2.8, 0xb8583c, -1.1, 1.6, -0.9, g); box(0.9, 0.9, 0.05, 0x5a6066, 0.7, 0.45, 1.02, g); },
      pelancong: function () { put('park-entrance', 0, 0, 0, 3.4, 0, g); }, pusat: function () { put('building-skyscraper-a', 0, 0, 0, 1.6, 0, g, 'langit'); put('building-skyscraper-c', 1.7, 0, 0.2, 1.4, 0, g, 'krim'); put('building-m', -1.5, 0, 0.5, 1.3, 0, g, 'peach'); } })[id]();
    root = old;
    var b = new T.Box3().setFromObject(g), m = b.getCenter(new T.Vector3()), q = b.getSize(new T.Vector3()), R = Math.max(q.x * 0.95 + q.z * 0.3, q.z * 0.6 + q.y * 0.85) * 0.56;
    Object.assign(c, { left: -R, right: R, top: R, bottom: -R }); c.position.set(m.x + 14, m.y + 22, m.z + 32); c.lookAt(m); c.updateProjectionMatrix();
    r.render(s, c); var url = r.domElement.toDataURL('image/webp', 0.9); r.dispose(); return url;
  }

  return { load: load, isReady: function () { return ready; }, start: start, update: update, setLabels: setLabels, mark: mark, pop: pop, play: play, setSpeed: setSpeed, skip: skip, playing: function () { return !!day; },
    celebrate: celebrate, focus: focus, icon: icon, tick: tick, render: render, setSky: setSky, resize: resize };
})();
