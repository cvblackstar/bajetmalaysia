// The cafe in 3D. Draws what kafeSim says is happening; it never changes the rules.
// Room: x from -8 to 8, z from -4.6 (kitchen wall) to 4.6 (street side), 1 unit = about a step.
window.KR = window.KR || {};

KR.kafeScene = (function () {
  var S = KR.kafeSim, T = null, renderer, scene, camera, root, tablesG, hemi, sun, lamp, rain, sign;
  var ready = false, kit = {}, tauke, staff = {}, extras = {}, people = {}, plates = {}, host, overlay, opts, view = { zoom: 1, x: 0, z: 0 };
  var TILL = 2.4, FACE = { back: Math.PI, front: 0, left: -Math.PI / 2, right: Math.PI / 2 };
  var CUSTOMERS = ['casual_male', 'casual_female', 'casual2_male', 'casual2_female', 'casual3_male', 'casual3_female', 'worker_male', 'worker_female', 'suit_male', 'suit_female'];
  var TABLES = [[-3.8, -0.1], [-3.8, 2.7], [-6.4, -0.1], [-1.2, 2.7], [-6.4, 2.7], [-1.2, -0.1], [-3.8, -2.9], [-6.4, -2.9], [-1.2, -2.9], [5.6, 2.5]];
  var SKY = { panas: 0xffe2a6, cerah: 0xbfe4f5, mendung: 0xc9d2d8, hujan: 0x9aa9b5, ribut: 0x74818d };

  function mat(c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85 }, o || {})); }
  function add(geo, m, x, y, z, parent) {
    var o = new T.Mesh(geo, typeof m === 'number' ? mat(m) : m);
    o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; (parent || root).add(o); return o;
  }
  function box(w, h, d, c, x, y, z, parent) { return add(new T.BoxGeometry(w, h, d), c, x, y, z, parent); }
  function cyl(r1, r2, h, c, x, y, z, parent, seg) { return add(new T.CylinderGeometry(r1, r2, h, seg || 12), c, x, y, z, parent); }
  function dome(r, sy, c, x, y, z, parent) { var o = add(new T.SphereGeometry(r, 10, 6, 0, 7, 0, Math.PI / 2), c, x, y, z, parent); o.scale.y = sy; return o; }

  // A copy of a kit model, standing on y with its middle at x, z. size = its width (or height with dim 'y').
  function put(name, x, y, z, size, rot, parent, dim) {
    var g = new T.Group(), m = kit[name].clone(true), b = new T.Box3().setFromObject(m), q = b.getSize(new T.Vector3());
    var k = size / q[dim || 'x'], c = b.getCenter(new T.Vector3());
    m.scale.multiplyScalar(k);
    m.position.set((m.position.x - c.x) * k, (m.position.y - b.min.y) * k, (m.position.z - c.z) * k);
    g.add(m); g.position.set(x, y, z); g.rotation.y = rot || 0;
    g.traverse(function (o) { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    (parent || root).add(g); return g;
  }

  // ---------- Dishes ----------
  // Local food isn't in the kits, so it's put together from simple shapes and a few kit parts.
  var DISH = {
    kopio: function (g) {
      cyl(0.17, 0.12, 0.025, 0xffffff, 0, 0.013, 0, g, 16); cyl(0.115, 0.075, 0.13, 0xffffff, 0, 0.09, 0, g, 16); cyl(0.098, 0.098, 0.008, 0x2a1509, 0, 0.156, 0, g, 16);
      cyl(0.118, 0.116, 0.02, 0x2f7f5f, 0, 0.125, 0, g, 16); add(new T.TorusGeometry(0.04, 0.014, 6, 12), 0xffffff, 0.125, 0.09, 0, g);
    },
    tehtarik: function (g) {                         // glass mug, teh and froth
      cyl(0.1, 0.085, 0.24, 0xc77a3a, 0, 0.13, 0, g); cyl(0.105, 0.102, 0.07, 0xf6e3c4, 0, 0.27, 0, g);
      var h = add(new T.TorusGeometry(0.065, 0.018, 6, 12), 0xdfeaf0, 0.13, 0.15, 0, g); h.scale.y = 1.2;
    },
    rotibakar: function (g) {
      put('plate', 0, 0, 0, 0.52, 0, g);
      [-0.08, 0.05].forEach(function (z, i) { box(0.2, 0.05, 0.13, 0xc98a45, -0.07, 0.07 + i * 0.045, z, g); box(0.18, 0.02, 0.11, 0xf5d27a, -0.07, 0.105 + i * 0.045, z, g); });
      put('egg-cup', 0.14, 0.04, 0.02, 0.14, 0, g); put('egg', 0.14, 0.09, 0.02, 0.085, 0, g);
    },
    nasilemak: function (g) {
      put('plate', 0, 0, 0, 0.56, 0, g);
      cyl(0.21, 0.21, 0.015, 0x3f8f45, 0, 0.05, 0, g, 7);                       // daun pisang
      dome(0.12, 0.95, 0xfffdf4, -0.02, 0.055, -0.04, g);
      dome(0.06, 0.6, 0xb3261a, 0.1, 0.055, 0.06, g);                          // sambal
      put('egg-half', -0.1, 0.055, 0.12, 0.09, 0, g);
      [0, 1, 2].forEach(function (i) { cyl(0.035, 0.035, 0.014, 0xa8d86f, 0.02 + i * 0.04, 0.07 + i * 0.006, 0.14, g); });
      [0, 1, 2, 3].forEach(function (i) { add(new T.SphereGeometry(0.018, 6, 4), 0x9a5a2a, 0.13 - i * 0.02, 0.07, -0.08 - (i % 2) * 0.035, g); });
    },
    nasigoreng: function (g) {
      put('plate', 0, 0, 0, 0.56, 0, g);
      dome(0.17, 0.6, 0xe08a35, 0, 0.045, 0, g);
      [[0.08, 0.06], [-0.09, 0.05], [0.02, -0.1], [-0.05, 0.11]].forEach(function (p, i) { box(0.035, 0.03, 0.035, i % 2 ? 0x5fa845 : 0xc0392b, p[0], 0.13, p[1], g); });
      put('egg-cooked', 0, 0.135, 0, 0.19, 0.4, g);
    },
    latte: function (g) {                            // a wide cup with a heart in the foam
      cyl(0.2, 0.15, 0.025, 0xe9dcc6, 0, 0.013, 0, g, 18); cyl(0.15, 0.09, 0.13, 0xfffaf0, 0, 0.09, 0, g, 18); cyl(0.13, 0.13, 0.01, 0xb9794a, 0, 0.156, 0, g, 18);
      [[-0.028, -0.02], [0.028, -0.02]].forEach(function (p) { cyl(0.036, 0.036, 0.008, 0xfff3dc, p[0], 0.164, p[1], g); });
      var tip = cyl(0.058, 0.058, 0.008, 0xfff3dc, 0, 0.164, 0.022, g, 3); tip.scale.z = 0.8;
      add(new T.TorusGeometry(0.05, 0.016, 6, 12), 0xfffaf0, 0.16, 0.09, 0, g);
    },
    aiskopi: function (g) {
      cyl(0.1, 0.075, 0.2, 0x8a5430, 0, 0.1, 0, g); cyl(0.106, 0.1, 0.07, 0xe9c79c, 0, 0.235, 0, g);
      [[-0.03, 0.02, 0.3], [0.04, -0.02, 0.9], [0.01, 0.05, 0.1]].forEach(function (p) { var c = box(0.055, 0.055, 0.055, 0xdff3fb, p[0], 0.285, p[1], g); c.rotation.set(p[2], p[2], 0.3); });
      var s = cyl(0.013, 0.013, 0.24, 0xe0503a, 0.05, 0.36, -0.02, g, 8); s.rotation.z = -0.2;
    },
    burger: function (g) { put('plate', 0, 0, 0, 0.52, 0, g); put('burger', 0, 0.04, 0, 0.3, 0, g); [0, 1, 2, 3, 4].forEach(function (i) { var f = box(0.03, 0.03, 0.15, 0xf3c13f, 0.16 + (i % 2) * 0.035, 0.06 + i * 0.013, 0.06 - i * 0.02, g); f.rotation.y = i * 0.7; }); },
    pancake: function (g) { put('plate', 0, 0, 0, 0.52, 0, g); put('pancakes', 0, 0.03, 0, 0.36, 0, g); },
    croissant: function (g) { put('plate', 0, 0, 0, 0.5, 0, g); put('croissant', 0, 0.04, 0, 0.36, 0.5, g); },
    kek: function (g) {                              // a slice: two layers of sponge, cream and a cherry
      put('plate', 0, 0, 0, 0.46, 0, g);
      function wedge(h, y, c) { add(new T.CylinderGeometry(0.3, 0.3, h, 8, 1, false, -0.42, 0.84), c, 0, y, -0.14, g); }
      function sides(h, y, c) { [-0.42, 0.42].forEach(function (a) { var s = box(0.012, h, 0.3, c, Math.sin(a) * 0.15, y, -0.14 + Math.cos(a) * 0.15, g); s.rotation.y = a; }); }
      [[0.07, 0.075, 0x7a4427], [0.025, 0.122, 0xfff3e0], [0.07, 0.17, 0x7a4427], [0.03, 0.22, 0xffd7dc]].forEach(function (w) { wedge(w[0], w[1], w[2]); sides(w[0], w[1], w[2]); });
      add(new T.SphereGeometry(0.035, 8, 6), 0xd3303a, 0, 0.255, 0.06, g);
    },
    set: function (g) {                              // a tray: rice, chicken, vegetables and soup
      box(0.66, 0.03, 0.46, 0x8a5a34, 0, 0.015, 0, g); box(0.6, 0.012, 0.4, 0xd8a46a, 0, 0.034, 0, g);
      put('plate', -0.1, 0.035, 0.01, 0.38, 0, g); dome(0.09, 0.9, 0xfffdf4, -0.16, 0.07, 0, g); put('turkey', -0.02, 0.065, -0.05, 0.18, 0.5, g); dome(0.05, 0.6, 0x5fa845, -0.05, 0.07, 0.1, g);
      cyl(0.09, 0.055, 0.08, 0xf7f3ea, 0.2, 0.075, 0.08, g); cyl(0.078, 0.078, 0.01, 0xe0a13a, 0.2, 0.113, 0.08, g);
      dome(0.055, 0.7, 0xe0503a, 0.2, 0.04, -0.11, g);
    }
  };
  function dishModel(id) { var g = new T.Group(); (DISH[id] || DISH.kopio)(g); return g; }
  var RAW = {                                        // ingredients, used for the icons
    kopi: function (g) { box(0.3, 0.4, 0.18, 0x6b3f22, 0, 0.2, 0, g); box(0.31, 0.12, 0.19, 0xf1e2c4, 0, 0.2, 0, g); box(0.3, 0.05, 0.05, 0x4d2c17, 0, 0.42, 0, g); },
    teh: function (g) { box(0.32, 0.3, 0.2, 0xd9502e, 0, 0.15, 0, g); box(0.33, 0.1, 0.21, 0xffe9a8, 0, 0.15, 0, g); dome(0.06, 0.4, 0x3d7a35, 0, 0.3, 0, g); },
    susu: function (g) { put('carton', 0, 0, 0, 0.42, 0.4, g, 'y'); },
    roti: function (g) { put('loaf', 0, 0, 0, 0.44, 0.5, g); },
    telur: function (g) { [[-0.09, 0], [0.09, 0.02], [0, 0.13]].forEach(function (p) { put('egg', p[0], 0, p[1], 0.15, 0, g); }); },
    beras: function (g) { put('bag', 0, 0, 0, 0.42, 0.4, g, 'y'); dome(0.1, 0.6, 0xfffdf4, 0.02, 0.4, 0, g); },
    sambal: function (g) { cyl(0.18, 0.12, 0.13, 0xf7f3ea, 0, 0.065, 0, g); dome(0.165, 0.5, 0xb3261a, 0, 0.125, 0, g); },
    meja: function (g) { put('tableRound', 0, 0, 0, 0.72, 0, g, 'y'); put('chairCushion', -0.9, 0, 0, 1.1, FACE.left, g, 'y'); put('chairCushion', 0.9, 0, 0, 1.1, FACE.right, g, 'y'); },
    ayam: function (g) { put('turkey', 0, 0, 0, 0.44, 0.5, g); },
    ais: function (g) { [[-0.12, 0, 0.05, 0.3], [0.13, 0, 0.02, 0.9], [0, 0, -0.17, 0.1], [0.01, 0.2, -0.02, 0.6]].forEach(function (p) { var c = box(0.2, 0.2, 0.2, 0xbfe9fa, p[0], p[1] + 0.1, p[2], g); c.rotation.y = p[3]; box(0.12, 0.012, 0.12, 0xffffff, p[0], p[1] + 0.203, p[2], g).rotation.y = p[3]; }); },
    sayur: function (g) { put('cabbage', 0, 0, 0, 0.42, 0.4, g); },
    tepung: function (g) { put('bag-flat', 0, 0, 0, 0.42, 0.4, g, 'y'); dome(0.13, 0.5, 0xfffaf0, 0.24, 0, 0.18, g); },
    mentega: function (g) { box(0.5, 0.03, 0.32, 0xf3f7f8, 0, 0.015, 0, g); box(0.36, 0.14, 0.18, 0xf7d451, 0, 0.1, 0, g); box(0.035, 0.145, 0.185, 0xfff0a8, 0.09, 0.1, 0, g); },
    // Equipment, on the same scale as in the room
    papan: function (g) { box(1.5, 0.75, 0.1, 0x1f7a55, 0, 0.6, 0, g); box(1.62, 0.87, 0.06, 0xffc94a, 0, 0.6, -0.03, g); box(0.9, 0.12, 0.04, 0xffe9b0, 0, 0.72, 0.06, g); box(0.6, 0.1, 0.04, 0xff8fa3, 0, 0.5, 0.06, g); box(0.08, 0.3, 0.08, 0x5a4632, -0.5, 0.05, 0, g); box(0.08, 0.3, 0.08, 0x5a4632, 0.5, 0.05, 0, g); },
    espresso: espresso,
    aisbox: icebox, gril: grill,
    ketuhar: function (g) { put('kitchenStoveElectric', 0, 0, 0, 1, 0.3, g); },
    wifi: function (g) { put('laptop', 0, 0, 0.1, 0.9, 2.7, g); [0.12, 0.24, 0.36].forEach(function (r, i) { var a = add(new T.TorusGeometry(r, 0.035, 6, 18, Math.PI / 2), 0x2f7fd1, 0, 0.78, -0.1, g); a.rotation.z = Math.PI / 4; }); add(new T.SphereGeometry(0.05, 8, 6), 0x2f7fd1, 0, 0.8, -0.1, g); },
    aircond: aircond,
    hiasan: function (g) { put('pottedPlant', 0, 0, 0, 1.1, 0, g, 'y'); [[-0.42, 0xf1b530], [0.42, 0xd9734c]].forEach(function (p) { box(0.34, 0.44, 0.05, 0x8a6a3f, p[0], 0.75, -0.1, g); box(0.26, 0.36, 0.06, p[1], p[0], 0.75, -0.09, g); }); }
  };
  function espresso(g) {
    box(0.95, 0.12, 0.5, 0x3b3f44, 0, 0.06, 0, g); box(0.95, 0.34, 0.3, 0xc0392b, 0, 0.29, -0.1, g); box(0.99, 0.16, 0.5, 0xd9dee2, 0, 0.53, 0, g);
    [-0.25, 0.25].forEach(function (x) { cyl(0.05, 0.05, 0.08, 0x3b3f44, x, 0.42, 0.13, g); box(0.04, 0.03, 0.18, 0x3b2a1c, x, 0.4, 0.22, g); cyl(0.055, 0.04, 0.09, 0xffffff, x, 0.165, 0.13, g); });
    [-0.3, -0.1, 0.1, 0.3].forEach(function (x) { cyl(0.055, 0.045, 0.09, 0xfffaf0, x, 0.655, 0, g); });
  }
  function icebox(g) { box(0.9, 0.85, 0.65, 0xe6eef2, 0, 0.43, 0, g); box(0.94, 0.08, 0.69, 0x5aa9d6, 0, 0.9, 0, g); box(0.6, 0.4, 0.03, 0x9fd6f2, 0, 0.5, 0.33, g); [[-0.15, 0.4], [0.1, 0.42], [0, 0.55]].forEach(function (p) { box(0.14, 0.14, 0.03, 0xffffff, p[0], p[1], 0.35, g); }); }
  function grill(g) { box(1.1, 0.85, 0.75, 0x7d868c, 0, 0.43, 0, g); box(1, 0.06, 0.65, 0x2b2e31, 0, 0.88, 0, g); for (var i = 0; i < 6; i++) box(0.04, 0.03, 0.62, 0x5a6066, -0.4 + i * 0.16, 0.92, 0, g); box(1.1, 0.1, 0.03, 0xe0503a, 0, 0.7, 0.38, g); put('burger', -0.2, 0.93, 0, 0.26, 0, g); cyl(0.12, 0.12, 0.05, 0x7a4427, 0.22, 0.95, 0.05, g); }
  function aircond(g) { box(1.6, 0.46, 0.32, 0xfbfdfe, 0, 0.23, 0, g); box(1.4, 0.07, 0.04, 0x9fb3bf, 0, 0.08, 0.16, g); box(0.12, 0.05, 0.03, 0x4fc98a, 0.62, 0.32, 0.165, g); [-0.4, 0, 0.4].forEach(function (x) { var w = box(0.05, 0.22, 0.02, 0x9fd6f2, x, -0.14, 0.2, g); w.rotation.z = 0.25; }); }

  // ---------- Building ----------
  function load() {
    if (ready) return Promise.resolve(true);
    try { var c = document.createElement('canvas'); if (!(c.getContext('webgl2') || c.getContext('webgl'))) return Promise.resolve(false); } catch (e) { return Promise.resolve(false); }
    return Promise.all([import('../../vendor/three.module.min.js'), import('../../vendor/GLTFLoader.js')]).then(function (m) {
      T = m[0]; KR.chars.init(T);
      var L = new m[1].GLTFLoader();
      return Promise.all([
        KR.models.load(T, CUSTOMERS.concat(['tauke_male', 'doctor_male_young', 'doctor_female_young'])),
        L.loadAsync('models/env/kafe_furniture.glb'), L.loadAsync('models/env/kafe_food.glb'), L.loadAsync('models/env/tree_a.glb'), L.loadAsync('models/env/palm_a.glb')
      ]);
    }).then(function (r) {
      if (!KR.models.isReady()) return false;
      [r[1], r[2]].forEach(function (g) { g.scene.updateMatrixWorld(true); g.scene.children.slice().forEach(function (o) { kit[o.name] = o; }); });
      kit.tree = r[3].scene; kit.palm = r[4].scene;
      build(); ready = true;
      return true;
    }).catch(function (e) { if (window.console) console.warn('Cafe scene not loaded', e); return false; });
  }

  function build() {
    renderer = new T.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.domElement.className = 'scene3d';
    scene = new T.Scene(); scene.background = new T.Color(SKY.cerah);
    camera = new T.OrthographicCamera(-10, 10, 7, -7, 0.1, 300);
    hemi = new T.HemisphereLight(0xffffff, 0xe0c4a0, 1.7); scene.add(hemi);
    sun = new T.DirectionalLight(0xfff4e0, 1.5); sun.position.set(6, 16, 12); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 14, bottom: -14, near: 1, far: 60 }); scene.add(sun);
    lamp = new T.PointLight(0xffc98a, 0, 24, 1.2); lamp.position.set(-1, 4.5, 0.5); scene.add(lamp);
    root = new T.Group(); scene.add(root);

    // Outside: grass, pavement and the road
    box(160, 0.1, 160, 0x86c06a, 0, -0.2, 0); box(160, 0.1, 3.2, 0xd8cfbd, 0, -0.14, 6.4);
    box(160, 0.1, 5, 0x5c5f63, 0, -0.16, 10.5);
    for (var i = -38; i < 40; i += 2.6) box(1.3, 0.02, 0.14, 0xf2efe6, i, -0.1, 10.5);
    [[-11, -5], [-12.5, 0.5], [11, -4.5], [12.5, 1]].forEach(function (p, n) { put(n % 2 ? 'palm' : 'tree', p[0], -0.15, p[1], 4.6, n, null, 'y'); });

    // The room: wooden floor, tiled kitchen, back and left walls full height, low walls in front
    box(16.4, 0.14, 9.6, 0xd9ab78, 0, -0.07, 0);
    for (var pz = -4.2; pz < 4.8; pz += 0.8) box(16.4, 0.004, 0.03, 0xc4955f, 0, 0.003, pz).castShadow = false;
    for (var tx = 0; tx < 9; tx++) for (var tz = 0; tz < 4; tz++) box(0.78, 0.01, 0.78, (tx + tz) % 2 ? 0xf6f1e6 : 0xbfd8cf, 1.3 + tx * 0.8, 0.006, -4.2 + tz * 0.8).castShadow = false;
    var wall = 0xfbf1dc, green = 0x1f7a55;
    box(16.6, 3.4, 0.2, wall, 0, 1.7, -4.8); box(0.2, 3.4, 9.6, wall, -8.2, 1.7, 0);
    box(16.4, 1.1, 0.06, green, 0, 0.55, -4.68); box(0.06, 1.1, 9.5, green, -8.08, 0.55, 0);
    box(16.4, 0.08, 0.1, 0xf1b530, 0, 1.13, -4.67); box(0.1, 0.08, 9.5, 0xf1b530, -8.07, 1.13, 0);
    [-2.2, 1.6].forEach(function (z) {                 // windows on the left wall
      box(0.08, 1.4, 2.2, 0x8a6a3f, -8.08, 2.2, z); box(0.1, 1.2, 0.95, 0xbfe4f5, -8.05, 2.2, z - 0.52); box(0.1, 1.2, 0.95, 0xbfe4f5, -8.05, 2.2, z + 0.52);
    });
    [[-3.6, 9.2], [5.8, 4.8]].forEach(function (w) { box(w[1], 0.5, 0.18, wall, w[0], 0.25, 4.75); box(w[1], 0.06, 0.24, green, w[0], 0.52, 4.75); });
    box(0.18, 0.5, 9.4, wall, 8.2, 0.25, 0); box(0.24, 0.06, 9.4, green, 8.2, 0.52, 0);
    box(1.6, 0.03, 0.9, 0xb0563f, TILL, 0.02, 4.3);

    // Counter, till, coffee and the kitchen behind it
    for (var c = 0; c < 5; c++) put('kitchenBar', 1.9 + c * 1.18, 0, -1.4, 1.19, 0, null);
    box(6.1, 0.07, 0.95, 0xf7ead0, 4.26, 1.02, -1.4);
    box(0.62, 0.3, 0.42, 0x3b4a54, TILL, 1.2, -1.4); box(0.46, 0.3, 0.06, 0x9fd6f2, TILL, 1.48, -1.5);
    put('kitchenCoffeeMachine', 5.5, 1.05, -1.5, 0.62, Math.PI, null, 'y');
    put('cake', 3.5, 1.05, -1.35, 0.5); put('muffin', 4.05, 1.05, -1.25, 0.24); put('croissant', 4.4, 1.05, -1.4, 0.36);
    put('kitchenStove', 4.6, 0, -4.1, 1.15); put('frying-pan', 4.4, 1.0, -3.95, 0.4, 0.6); put('pan-stew', 4.95, 1.0, -4.2, 0.4);
    put('kitchenCabinet', 3.4, 0, -4.1, 1.15); put('kitchenSink', 5.8, 0, -4.1, 1.15); put('kitchenFridge', 7.3, 0, -4.05, 2.1, 0, null, 'y');
    [3.4, 4.6, 5.8].forEach(function (x) { put('kitchenCabinetUpper', x, 2.1, -4.4, 1.1); });
    put('pottedPlant', -7.5, 0, 4.1, 1.5, 0, null, 'y'); put('pottedPlant', 7.6, 0, 4.1, 1.3, 1, null, 'y'); put('plantSmall1', 6.6, 1.05, -1.35, 0.4, 0, null, 'y');
    [[-6, 0x4f9e8f], [-3.7, 0xd9734c], [-1.4, 0xf1b530]].forEach(function (p) { box(1.1, 0.85, 0.06, 0x8a6a3f, p[0], 2.3, -4.67); box(0.94, 0.7, 0.07, p[1], p[0], 2.3, -4.66); dome(0.2, 1, 0xfff6e2, p[0], 2.15, -4.64); });
    sign = add(new T.PlaneGeometry(4.4, 0.62), new T.MeshBasicMaterial(), 1.6, 2.95, -4.66); sign.castShadow = false;

    // Fans of drizzle for wet days
    var g = new T.BufferGeometry(), v = [];
    for (var n = 0; n < 500; n++) { var x = (Math.random() - 0.5) * 60, y = Math.random() * 16, z = 5.6 + Math.random() * 16; v.push(x, y, z, x - 0.08, y - 0.5, z); }
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    rain = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xe6f1f8, transparent: true, opacity: 0.55 })); scene.add(rain);

    tablesG = new T.Group(); root.add(tablesG);
    tauke = KR.models.make(3, 'common', 'tauke_male'); tauke.position.set(TILL, 0, -2.3); root.add(tauke);
    worker('tukang', 8, 'doctor_male_young', [4.6, -3.15]); chefHat(staff.tukang);
    worker('tukang2', 11, 'doctor_female_young', [6.1, -3.0]); chefHat(staff.tukang2);
    worker('barista', 5, 'casual3_female', [5.4, -2.45]); uniform(staff.barista, 0x1f7a55, 0x3b2a1c);
    worker('pelayan', 7, 'casual2_male', [0.6, -1.6]); uniform(staff.pelayan, 0xd9734c, 0x3b3f44);

    // Equipment appears in the room once it's bought
    function extra(id, x, y, z, rot, fill) { var g = extras[id] = new T.Group(); g.position.set(x, y, z); g.rotation.y = rot || 0; root.add(g); fill(g); g.visible = false; }
    extra('espresso', 6.35, 1.05, -1.45, Math.PI, espresso);
    extra('ais', 7.55, 0, -2.6, -Math.PI / 2, icebox);
    extra('gril', 2.25, 0, -4.15, 0, grill);
    extra('ketuhar', 3.4, 0, -4.08, 0, function (g) { put('kitchenStoveElectric', 0, 0, 0, 1.17, 0, g); });
    extra('aircond', -3.7, 2.85, -4.55, 0, aircond);
    extra('wifi', 0, 0, 0, 0, function (g) { [[-6.4, -0.1], [-1.2, 2.7]].forEach(function (p) { put('laptop', p[0], 0.73, p[1] - 0.1, 0.34, 0.3, g); }); box(0.62, 0.62, 0.05, 0x2f7fd1, 0.6, 2.2, -4.67, g); [0.09, 0.17, 0.25].forEach(function (r) { var a = add(new T.TorusGeometry(r, 0.024, 6, 16, Math.PI / 2), 0xffffff, 0.6, 2.08, -4.63, g); a.rotation.z = Math.PI / 4; }); });
    extra('hiasan', 0, 0, 0, 0, function (g) {
      put('rugRound', -3.8, 0.012, 1.3, 3.6, 0, g); put('lampRoundFloor', -7.5, 0, -4.1, 1.9, 0, g, 'y'); put('pottedPlant', 0.5, 0, -4.2, 1.4, 0, g, 'y');
      for (var i = 0; i < 26; i++) { var b = add(new T.SphereGeometry(0.075, 8, 6), new T.MeshBasicMaterial({ color: [0xffd970, 0xff9f7a, 0xfff2c4][i % 3] }), -8 + i * 0.64, 3.28 - Math.abs(Math.sin(i * 0.785)) * 0.2, -4.6, g); b.castShadow = false; }
    });
    extra('papan', 0, 0, 0, 0, function (g) { [[2.95 + 0.36, 4.7, 0.07], [2.95 - 0.36, 4.7, 0.07]].forEach(function (p) { var b = add(new T.BoxGeometry(p[1], p[2], 0.06), new T.MeshBasicMaterial({ color: 0xffd23f }), 1.6, p[0], -4.62, g); b.castShadow = false; }); [-0.77, 3.97].forEach(function (x) { add(new T.BoxGeometry(0.07, 0.79, 0.06), new T.MeshBasicMaterial({ color: 0xffd23f }), x, 2.95, -4.62, g); }); });
  }
  function worker(id, seed, model, at) { var g = staff[id] = KR.models.make(seed, 'common', model); g.position.set(at[0], 0, at[1]); g.userData.home = at; root.add(g); }
  function uniform(g, shirt, pants) {                // shop colours instead of the model's own clothes, and a cap to match
    g.traverse(function (o) {
      var c = o.isMesh && { Shirt: shirt, Pants: pants }[o.material.name];
      if (c) { o.material = o.material.clone(); o.material.color.set(c); }
    });
    var cap = hat(g, 0.0), m = mat(shirt); dome(0.4, 0.72, m, 0, -0.06, 0, cap); box(0.5, 0.05, 0.34, m, 0, -0.02, 0.4, cap);
  }
  function chefHat(g) {
    var h = hat(g, -0.1), white = mat(0xffffff);
    cyl(0.33, 0.33, 0.24, white, 0, 0, 0, h, 16); add(new T.SphereGeometry(0.42, 14, 10), white, 0, 0.24, 0, h).scale.y = 0.62;
  }
  function hat(g, lift) {                            // an empty group on top of the head, moving with it
    var head = g.getObjectByName('Head'), h = new T.Group(), top = new T.Box3(), v = new T.Vector3();
    g.updateMatrixWorld(true);
    g.traverse(function (o) { if (o.isSkinnedMesh) { o.skeleton.update(); for (var i = 0; i < o.geometry.attributes.position.count; i += 3) top.expandByPoint(o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld)); } });
    var hp = head.getWorldPosition(new T.Vector3());
    h.position.set(hp.x, top.max.y + lift, hp.z); root.add(h); h.updateMatrixWorld(true); head.attach(h);
    return h;
  }
  function drawSign(name) {
    var c = document.createElement('canvas'); c.width = 1024; c.height = 144;
    var g = c.getContext('2d'); g.fillStyle = '#1f7a55'; g.fillRect(0, 0, 1024, 144);
    g.fillStyle = '#ffe9b0'; g.font = '600 84px Fredoka, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name.toUpperCase(), 512, 78, 960);
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    if (sign.material.map) sign.material.map.dispose();
    sign.material.map = t; sign.material.needsUpdate = true;
  }
  var built = 0;
  function tables(n) {
    if (built === n) return;
    built = n;
    tablesG.clear();
    TABLES.slice(0, n).forEach(function (p) {
      put('tableRound', p[0], 0, p[1], 0.72, 0, tablesG, 'y');
      put('chairCushion', p[0] - 0.95, 0, p[1], 1.1, FACE.left, tablesG, 'y');
      put('chairCushion', p[0] + 0.95, 0, p[1], 1.1, FACE.right, tablesG, 'y');
    });
  }

  // ---------- People ----------
  function seatPos(i) { var p = TABLES[i >> 1]; return [p[0] + (i & 1 ? 0.86 : -0.86), p[1]]; }
  function slot(i) { return [TILL, -0.35 + i * 0.85]; }
  function toSeat(from, i) { var s = seatPos(i), z = TABLES[i >> 1][1] + 1.35, x = s[0] > TILL ? 3.9 : 0.8; return [from, [x, from[1]], [x, z], [s[0], z], s]; }
  function street(p) { return p.seed % 2 ? 24 : -24; }

  // Sitting: the model pack has no sitting clip here, so bend the legs once and hold still.
  function sit(m, on) {
    if (m.sitting === on) return;
    m.sitting = on;
    var o = m.g, B = function (n) { return o.getObjectByName(n); };
    if (!on) { m.feet.forEach(function (f) { f[0].position.copy(f[1]); }); o.position.y = 0; return; }
    o.updateMatrixWorld(true);
    var side = new T.Vector3(1, 0, 0).applyQuaternion(o.quaternion), ahead = new T.Vector3(0, 0, 1).applyQuaternion(o.quaternion);
    function turn(b, a) {
      var q = b.parent.getWorldQuaternion(new T.Quaternion()).invert();
      b.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(side.clone().applyQuaternion(q), a)); o.updateMatrixWorld(true);
    }
    m.feet = ['L', 'R'].map(function (s) {
      var foot = B('Foot' + s), was = foot.position.clone();
      turn(B('UpperLeg' + s), -1.35); turn(B('LowerLeg' + s), 1.35); turn(B('UpperArm' + s), -0.55);
      var knee = B('LowerLeg' + s).getWorldPosition(new T.Vector3());
      knee.y = foot.getWorldPosition(new T.Vector3()).y; knee.addScaledVector(ahead, 0.05);
      foot.position.copy(foot.parent.worldToLocal(knee));
      return [foot, was];
    });
    o.position.y = 0.16;
  }

  function along(path, k) {                          // point at share k of a path, and the way it's heading
    var len = [], sum = 0;
    for (var i = 1; i < path.length; i++) { var d = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); len.push(d); sum += d; }
    var at = k * sum;
    for (i = 0; i < len.length; i++) {
      if (at <= len[i] || i === len.length - 1) {
        var f = len[i] ? Math.min(1, at / len[i]) : 1, a = path[i], b = path[i + 1];
        return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, face: len[i] > 0.01 ? Math.atan2(b[0] - a[0], b[1] - a[1]) : null };
      }
      at -= len[i];
    }
    return { x: path[0][0], z: path[0][1], face: null };
  }
  function turnTo(g, a, dt) { var d = Math.atan2(Math.sin(a - g.rotation.y), Math.cos(a - g.rotation.y)); g.rotation.y += d * Math.min(1, dt * 10); }

  function person(p) {
    var who = p.reg && S.regular(p.reg), g = KR.models.make(who ? who.seed : p.seed, p.critic ? 'rare' : 'common', p.critic ? 'doctor_female_young' : who ? who.look : CUSTOMERS[p.seed % CUSTOMERS.length]);
    g.position.set(street(p), 0, 6.2 + (p.seed % 5) * 0.2); root.add(g);
    return (people[p.id] = { g: g, key: '', bubble: null });
  }
  function drop(id) {
    var m = people[id]; if (!m) return;
    root.remove(m.g); KR.models.dispose(m.g); if (m.bubble) m.bubble.remove(); clearPlate(id); delete people[id];
  }
  function clearPlate(id) { if (plates[id]) { root.remove(plates[id]); delete plates[id]; } }
  function say(m, html, bad, secs) {
    if (m.bubble) m.bubble.remove();
    m.bubble = document.createElement('div'); m.bubble.className = 'bubble' + (bad ? ' bad' : ''); m.bubble.innerHTML = html;
    m.until = secs; overlay.appendChild(m.bubble);
  }

  // Called every frame: run = the simulated day, now = minutes since opening, dt = real seconds.
  var pickups = 0;
  function draw(run, now, dt, speed) {
    var seen = {}; pickups = 0;
    var walkDt = dt * Math.min(3, 0.9 + speed * 0.35);
    run.people.forEach(function (p) {
      var m = people[p.id] || person(p), g = m.g, here = [g.position.x, g.position.z], key = p.state + p.t0;
      seen[p.id] = true;
      if (m.key !== key) {                           // a new state: plan the walk from where they stand
        var was = m.key; m.key = key; m.path = null;
        if (p.state === 'enter') m.path = [here, [TILL, here[1]], slot(Math.max(0, run.line.indexOf(p)))];
        else if (p.state === 'toseat') m.path = toSeat(here, p.seat);
        else if (p.state === 'leave') {
          var out = [[3.7, 3.4], [3, 4.6], [3, 6.6], [p.seed % 2 ? -16 : 16, 6.6]];
          m.path = p.from != null ? toSeat([0.8, 3.9], p.from).reverse().slice(0, 3).concat(p.from > 17 ? [] : [[0.8, 3.9], [1.7, 4.4]], out.slice(p.from > 17 ? 0 : 1)) : [here].concat(out);
          if (m.sitting) { sit(m, false); clearPlate(p.id); }
          if (p.takeaway && p.paid) g.userData.bag.visible = true;
        } else if (p.state === 'away') m.path = [here, [-here[0], here[1]]];
        if (p.state === 'eat' && !plates[p.id]) {
          var s = seatPos(p.seat), t = new T.Group(), dir = p.seat & 1 ? 1 : -1;
          p.items.forEach(function (id, i) { var d = dishModel(id); d.position.set(dir * 0.36, 0.73, i ? 0.32 : (p.items.length > 1 ? -0.1 : 0)); t.add(d); });
          t.position.set(TABLES[p.seat >> 1][0], 0, s[1]); root.add(t); plates[p.id] = t;
        }
      }
      var walking = false, face = null;
      if (m.path) {
        var k = Math.min(1, (now - p.t0) / (p.t1 - p.t0)), at = along(m.path, k);
        g.position.x = at.x; g.position.z = at.z; face = at.face; walking = k < 1;
      } else if (p.state === 'queue' || p.state === 'order' || p.state === 'pickup') {
        var to = p.state === 'pickup' ? [3.5 + (pickups % 4) * 0.8, -0.3 + Math.floor(pickups++ / 4) * 0.8] : slot(Math.max(0, run.line.indexOf(p)));
        var dx = to[0] - here[0], dz = to[1] - here[1], far = Math.hypot(dx, dz), stepBy = Math.min(1, dt * speed * 2.4 / Math.max(far, 0.001));
        walking = far > 0.06; g.position.x += dx * stepBy; g.position.z += dz * stepBy; face = walking ? Math.atan2(dx, dz) : FACE.back;
      } else if (p.seat != null) {
        var sp = seatPos(p.seat); g.position.x = sp[0]; g.position.z = sp[1];
        if (!m.sitting) { g.rotation.y = p.seat & 1 ? FACE.left : FACE.right; KR.models.animate(g, false, 1); g.updateMatrixWorld(true); sit(m, true); }
      }
      if (face != null && !m.sitting) turnTo(g, face, dt * Math.max(1, speed * 0.6));
      if (!m.sitting) KR.models.animate(g, walking, walking ? walkDt : dt);
      if (p.say && m.said !== p.say) { m.said = p.say; say(m, opts.bubble(p), p.say.bad, now + 9 + speed * 2); }
      if (m.bubble && now > m.until) { m.bubble.remove(); m.bubble = null; }
    });
    Object.keys(people).forEach(function (id) { if (!seen[id]) drop(id); });

    // Staff: everyone walks to where their job is
    var help = run.cooks.find(function (c) { return c.tauke; });
    move(tauke, help && run.t < run.helpUntil ? [3.5, -3.1] : [TILL, -2.3], help && run.t < run.helpUntil ? FACE.back : FACE.front, 1, dt, speed);
    run.cooks.forEach(function (c, i) {
      if (c.tauke) return;
      var id = c.kind === 'drink' ? 'barista' : i ? 'tukang2' : 'tukang', job = c.job && S.dish(c.job.id), drink = job && job.kind === 'drink';
      var spot = id === 'tukang' && drink ? [5.4, -2.45] : id === 'barista' ? (drink && c.job.id === 'latte' ? [6.35, -2.45] : drink && c.job.id === 'aiskopi' ? [6.7, -2.6] : [5.4, -2.45])
        : job && (c.job.id === 'burger' || c.job.id === 'pancake') ? [id === 'tukang' ? 2 : 2.6, -3.15] : staff[id].userData.home;
      move(staff[id], spot, drink || id === 'barista' ? FACE.front : FACE.back, job ? 2.2 : 0.8, dt, speed);
    });
    if (staff.pelayan.visible) {                     // the waiter goes to whoever was served last
      var last = null; run.people.forEach(function (p) { if (p.state === 'eat' && p.seat != null && (!last || p.t0 > last.t0)) last = p; });
      var at = last && now - last.t0 < 12 ? [TABLES[last.seat >> 1][0], TABLES[last.seat >> 1][1] - 0.95] : staff.pelayan.userData.home;
      move(staff.pelayan, at, FACE.front, 1, dt, speed * 1.4);
    }

    if (rain.visible) { rain.position.y -= dt * 14; if (rain.position.y < -4) rain.position.y = 0; }
    renderer.render(scene, camera);
    var v = new T.Vector3();
    Object.keys(people).forEach(function (id) {
      var m = people[id]; if (!m.bubble) return;
      v.copy(m.g.position); v.y += 2.15; v.project(camera);
      m.bubble.style.left = ((v.x + 1) / 2 * host.clientWidth) + 'px'; m.bubble.style.top = ((1 - v.y) / 2 * host.clientHeight) + 'px';
    });
  }

  function move(g, to, face, busy, dt, speed) {
    var x = to[0] - g.position.x, z = to[1] - g.position.z, d = Math.hypot(x, z), on = d > 0.06;
    if (on) { var k = Math.min(1, dt * speed * 1.8 / d); g.position.x += x * k; g.position.z += z * k; }
    KR.models.animate(g, on, on ? dt * Math.min(3, 0.9 + speed * 0.35) : dt * busy);
    turnTo(g, on ? Math.atan2(x, z) : face, dt * Math.max(1, speed));
  }

  function setHour(h) {
    var t = Math.max(0, Math.min(1, (h - 18.5) / 1.5));
    scene.background.set(SKY[opts.weather] || SKY.cerah).lerp(new T.Color(0x232b48), t);
    var wet = opts.weather === 'hujan' || opts.weather === 'ribut' ? 0.7 : 1;
    sun.intensity = 1.9 * wet * (1 - 0.8 * t); hemi.intensity = 1.7 * (1 - 0.5 * t); lamp.intensity = t * 40;
  }

  // ---------- View ----------
  function applyView() {
    view.zoom = Math.max(0.7, Math.min(3, view.zoom)); view.x = Math.max(-9, Math.min(9, view.x)); view.z = Math.max(-6, Math.min(8, view.z));
    camera.zoom = view.zoom;
    camera.position.set(view.x + 16, 32, view.z + 32); camera.lookAt(view.x - 0.2, 0.4, view.z + 0.4); camera.updateProjectionMatrix();
  }
  function resize() {
    if (!ready || !host || !host.clientWidth) return;
    var w = host.clientWidth, h = host.clientHeight, H = 14.5, W = H * w / h;
    if (W < 18.5) { W = 18.5; H = W * h / w; }
    renderer.setSize(w, h, false);
    Object.assign(camera, { left: -W / 2, right: W / 2, top: H / 2, bottom: -H / 2 }); applyView();
  }
  function controls() {
    var bar = document.createElement('div'), el = renderer.domElement, pts = {}, pinch = 0; bar.className = 'zoombar';
    bar.innerHTML = '<button type="button" data-z="1.25" aria-label="' + KR.i18n.t('Zum masuk') + '">+</button><button type="button" data-z="0.8" aria-label="' + KR.i18n.t('Zum keluar') + '">−</button>';
    bar.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { view.zoom *= +b.dataset.z; applyView(); } });
    host.appendChild(bar);
    el.style.touchAction = 'none';
    el.addEventListener('wheel', function (e) { e.preventDefault(); view.zoom *= e.deltaY < 0 ? 1.1 : 1 / 1.1; applyView(); }, { passive: false });
    el.addEventListener('pointerdown', function (e) { el.setPointerCapture(e.pointerId); pts[e.pointerId] = [e.clientX, e.clientY]; pinch = 0; });
    el.addEventListener('pointermove', function (e) {
      var prev = pts[e.pointerId], ids = Object.keys(pts); if (!prev) return;
      pts[e.pointerId] = [e.clientX, e.clientY];
      if (ids.length === 2) {
        var d = Math.hypot(pts[ids[0]][0] - pts[ids[1]][0], pts[ids[0]][1] - pts[ids[1]][1]);
        if (pinch) { view.zoom *= d / pinch; applyView(); }
        pinch = d; return;
      }
      var u = (camera.right - camera.left) / camera.zoom / el.clientWidth, dx = (e.clientX - prev[0]) * u, dy = (e.clientY - prev[1]) * u * 1.5;
      view.x -= dx * 0.89 + dy * 0.45; view.z -= dy * 0.89 - dx * 0.45; applyView();
    });
    function end(e) { delete pts[e.pointerId]; pinch = 0; }
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }

  function start(o) {
    opts = o; overlay = o.overlay; clear();
    if (host !== o.host) { host = o.host; host.insertBefore(renderer.domElement, host.firstChild); controls(); window.addEventListener('resize', resize); }
    tables(o.tables); drawSign(o.name);
    Object.keys(extras).forEach(function (id) { extras[id].visible = !!o.gear[id]; });
    ['barista', 'tukang2', 'pelayan'].forEach(function (id) { staff[id].visible = !!o.staff[id]; });
    rain.visible = o.weather === 'hujan' || o.weather === 'ribut';
    setHour(8); resize();
  }
  function clear() { Object.keys(people).forEach(drop); }

  function portrait(id, g) {                         // head and shoulders of a worker or a regular
    var p = staff[id], who = id.look ? id : S.regular(id);
    if (who) p = KR.models.make(who.seed, 'common', who.look);
    p.position.set(0, 0, 0); p.rotation.y = 0.12; p.visible = true; g.add(p); KR.models.animate(p, false, 0.01); g.updateMatrixWorld(true);
  }
  // One model on a clear background, as a data URL (used by tools/kafe_icons.cjs and
  // bandar_icons.cjs). id = a dish, ingredient, equipment, worker or regular, or { look, seed } for anyone else.
  function icon(id) {
    var r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), s = new T.Scene(), g = new T.Group(), c = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 50);
    r.setSize(256, 256); s.add(new T.HemisphereLight(0xffffff, 0xd9b48a, 1.9)); var d = new T.DirectionalLight(0xffffff, 1.9); d.position.set(-2, 5, 4); s.add(d);
    s.add(g);
    if (DISH[id] || RAW[id]) (DISH[id] || RAW[id])(g);
    else { portrait(id, g); }
    var b = staff[id] || id.look || S.regular(id) ? new T.Box3(new T.Vector3(-0.66, 0.84, -0.4), new T.Vector3(0.66, 2.16, 0.4)) : new T.Box3().setFromObject(g), m = b.getCenter(new T.Vector3()), q = b.getSize(new T.Vector3()), R = Math.max(q.x, q.z * 0.8 + q.y * 0.55, q.y) * 0.56;
    Object.assign(c, { left: -R, right: R, top: R, bottom: -R }); c.position.set(m.x + 1, m.y + 3.4, m.z + 4); c.lookAt(m); c.updateProjectionMatrix();
    r.render(s, c); var url = r.domElement.toDataURL('image/webp', 0.9); r.dispose(); return url;
  }

  return { load: load, isReady: function () { return ready; }, start: start, draw: draw, setHour: setHour, clear: clear, icon: icon };
})();
