// Packs chosen Kenney OBJ models (older CC0 kits without GLB files) into one flat-coloured .glb.
// Each model becomes a node named after its file, like pack_kenney.mjs. Colours come from the .mtl files.
// Usage: node pack_obj.mjs <folder with .obj/.mtl> <out.glb> name1 name2 ...
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, quantize } from '@gltf-transform/functions';
import fs from 'node:fs';
import path from 'node:path';

const [dir, out, ...names] = process.argv.slice(2);
const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene('kenney'), mats = {};
const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lines = (f) => fs.readFileSync(path.join(dir, f), 'utf8').split('\n').map((l) => l.trim().split(/\s+/));

for (const n of names) {
  const colours = {}; let cur;
  for (const a of lines(n + '.mtl')) {
    if (a[0] === 'newmtl') cur = a[1];
    if (a[0] === 'Kd') colours[cur] = a.slice(1, 4).map(Number);
  }
  const V = [], tris = {}; cur = null;
  for (const a of lines(n + '.obj')) {
    if (a[0] === 'v') V.push(a.slice(1, 4).map(Number));
    if (a[0] === 'usemtl') tris[(cur = a[1])] ??= [];
    if (a[0] === 'f') {
      const f = a.slice(1).map((x) => V[parseInt(x, 10) - 1]);
      for (let i = 1; i < f.length - 1; i++) tris[cur].push(f[0], f[i], f[i + 1]);
    }
  }
  const mesh = doc.createMesh(n);
  for (const [m, list] of Object.entries(tris)) {
    const pos = new Float32Array(list.flat()), nor = new Float32Array(pos.length);
    for (let i = 0; i < list.length; i += 3) {                 // flat shading: one normal per triangle
      const [p, q, r] = list.slice(i, i + 3), u = q.map((x, k) => x - p[k]), v = r.map((x, k) => x - p[k]);
      const c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...c) || 1;
      for (let j = 0; j < 3; j++) nor.set(c.map((x) => x / l), (i + j) * 3);
    }
    const rgb = colours[m] || [0.8, 0.8, 0.8], key = rgb.join();
    mats[key] ??= doc.createMaterial(m).setBaseColorFactor([...rgb.map(linear), 1]).setRoughnessFactor(0.85).setMetallicFactor(0).setDoubleSided(true);
    mesh.addPrimitive(doc.createPrimitive().setMaterial(mats[key])
      .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(pos).setBuffer(buf))
      .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(nor).setBuffer(buf)));
  }
  scene.addChild(doc.createNode(n).setMesh(mesh));
}
await doc.transform(dedup(), prune(), weld(), quantize());
await new NodeIO().registerExtensions(ALL_EXTENSIONS).write(out, doc);
console.log('wrote', out, names.length, 'models');
