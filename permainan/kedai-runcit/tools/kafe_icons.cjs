// Draws the cafe's dish and ingredient icons from the 3D models into stickers/kafe/*.webp.
// Usage: serve the game folder, then: node tools/kafe_icons.cjs http://localhost:8765/kafe.html
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const out = path.join(__dirname, '..', 'stickers', 'kafe'); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  await p.goto(process.argv[2]);
  await p.evaluate(() => KR.kafeScene.load());
  const ids = await p.evaluate(() => { const C = KR.kafeConfig; return [].concat(C.dishes, C.ingredients, C.staff, C.regulars, C.gear).map((x) => x.id).concat('meja', 'aisbox'); });
  for (const id of ids) fs.writeFileSync(path.join(out, id + '.webp'), Buffer.from((await p.evaluate((i) => KR.kafeScene.icon(i), id)).split(',')[1], 'base64'));
  console.log('wrote', ids.length, 'icons'); await b.close();
})();
