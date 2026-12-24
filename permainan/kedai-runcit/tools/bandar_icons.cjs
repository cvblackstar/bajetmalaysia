// Draws the city's icons (districts, shops, offices) and the managers' portraits from the 3D models into stickers/bandar/*.webp.
// Usage: serve the game folder, then: node tools/bandar_icons.cjs http://localhost:8765/
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const out = path.join(__dirname, '..', 'stickers', 'bandar'); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  const write = (id, url) => fs.writeFileSync(path.join(out, id + '.webp'), Buffer.from(url.split(',')[1], 'base64'));
  await p.goto(process.argv[2] + 'bandar.html'); await p.evaluate(() => KR.bandarScene.load());
  const ids = await p.evaluate(() => KR.bandarConfig.districts.map((d) => d.id).concat('kedai', 'kafe', 'tapak', 'hq0', 'hq1', 'hq2', 'kempen'));
  for (const id of ids) write(id, await p.evaluate((i) => KR.bandarScene.icon(i), id));
  const people = await p.evaluate(() => KR.bandarConfig.managers);
  await p.goto(process.argv[2] + 'kafe.html'); await p.evaluate(() => KR.kafeScene.load());
  await p.evaluate(async (looks) => KR.models.load(await import('./vendor/three.module.min.js'), looks), [...new Set(people.map((m) => m.look))]);
  for (const m of people) write(m.id, await p.evaluate((x) => KR.kafeScene.icon(x), m));
  console.log('wrote', ids.length + people.length, 'icons'); await b.close();
})();
