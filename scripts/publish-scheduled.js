#!/usr/bin/env node
// Publishes the articles waiting in .scheduled/ once their publishAt time has passed.
// Each waiting article is .scheduled/<slug>.json ({ publishAt, assets, article }) + .scheduled/<slug>.md + its images.
// This moves the files into place and adds the entry to the top of data/articles.json; run the build scripts afterwards.
// Usage: node scripts/publish-scheduled.js [--now=<ISO time>]   (--now is for testing; it also skips the live site check)
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const QUEUE = path.join(root, '.scheduled');
const INDEX = path.join(root, 'data', 'articles.json');
const SITE = 'https://bajetmy.my/';

function readQueue() {
  if (!fs.existsSync(QUEUE)) return [];
  return fs.readdirSync(QUEUE).filter(name => name.endsWith('.json')).map(name => {
    const item = JSON.parse(fs.readFileSync(path.join(QUEUE, name), 'utf8'));
    const { publishAt, article, assets = [] } = item;
    const problem = text => { throw new Error(`.scheduled/${name}: ${text}`); };
    if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+08:00$/.test(publishAt) || isNaN(new Date(publishAt))) problem('publishAt must look like 2026-12-31T09:00:00+08:00');
    if (!article || `${article.slug}.json` !== name) problem('article.slug must match the file name');
    if (article.status !== 'published') problem('article.status must be "published"');
    if (article.published !== publishAt.slice(0, 10)) problem('article.published must be the publishAt date');
    if (!/^articles\/[a-z-]+\/[a-z0-9-]+\.md$/.test(article.path || '')) problem('article.path is not valid');
    for (const file of [`${article.slug}.md`, ...assets]) {
      if (path.basename(file) !== file || !fs.existsSync(path.join(QUEUE, file))) problem(`missing file ${file}`);
    }
    return { publishAt: new Date(publishAt), article, assets, name };
  }).sort((a, b) => a.publishAt - b.publishAt);
}

function publish(item) {
  const { article, assets, name } = item;
  const raw = fs.readFileSync(INDEX, 'utf8');
  if (JSON.parse(raw).some(other => other.slug === article.slug)) throw new Error(`${article.slug}: already in data/articles.json`);
  const target = path.join(root, article.path);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.renameSync(path.join(QUEUE, `${article.slug}.md`), target);
  for (const file of assets) fs.renameSync(path.join(QUEUE, file), path.join(root, 'assets', file));
  // Insert at the top as text so the existing entries keep their formatting.
  const entry = JSON.stringify(article, null, 2).split('\n').map(line => `  ${line}`).join('\n');
  const next = raw.replace(/^\s*\[\s*/, () => `[\n${entry},\n  `);
  JSON.parse(next);
  fs.writeFileSync(INDEX, next);
  fs.unlinkSync(path.join(QUEUE, name));
}

// If an earlier deploy failed, the repo has articles the live site does not. Report that so the workflow deploys again.
async function liveSiteIsBehind() {
  try {
    const response = await fetch(`${SITE}data/articles.json?t=${Date.now()}`, { signal: AbortSignal.timeout(20000) });
    if (!response.ok) return false;
    const live = new Set((await response.json()).map(article => article.slug));
    return JSON.parse(fs.readFileSync(INDEX, 'utf8')).some(article => article.status === 'published' && !live.has(article.slug));
  } catch {
    return false;
  }
}

async function main() {
  const flag = process.argv.find(arg => arg.startsWith('--now='));
  const now = flag ? new Date(flag.slice(6)) : new Date();
  if (isNaN(now)) throw new Error('--now is not a valid time');
  const queue = readQueue();
  const due = queue.filter(item => item.publishAt <= now);
  due.forEach(publish);
  for (const item of queue) console.log(`${due.includes(item) ? 'published' : 'waiting  '} ${item.publishAt.toISOString()} ${item.article.slug}`);
  if (!queue.length) console.log('No scheduled articles.');
  const deploy = due.length > 0 || (!flag && await liveSiteIsBehind());
  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `published=${due.map(item => item.article.slug).join(' ')}\ndeploy=${deploy}\n`);
  }
  console.log(`deploy needed: ${deploy}`);
}

main().catch(error => { console.error(error.message); process.exit(1); });
