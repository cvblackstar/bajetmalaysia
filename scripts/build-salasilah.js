#!/usr/bin/env node
// Jana salasilah.html (BM) dan salasilah-en.html (EN) daripada scripts/salasilah.html.tmpl.
// Ubah templat sahaja, kemudian jalankan: node scripts/build-salasilah.js
//
// Dalam templat:
//   <p data-l="ms">...</p><p data-l="en">...</p>  setiap halaman simpan bahasanya sendiri sahaja
//   {{BM|EN}}                                      teks pendek atau nilai atribut
//   {{JSONLD}}                                     data berstruktur untuk enjin carian

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const TEMPLATE = path.join(__dirname, 'salasilah.html.tmpl');
const PAGES = [{ lang: 'ms', file: 'salasilah.html' }, { lang: 'en', file: 'salasilah-en.html' }];

// Buang elemen bahasa lain, termasuk elemen dengan tag sama di dalamnya.
function keepLanguage(html, lang) {
  let out = '';
  let pos = 0;
  const open = /<([a-z0-9]+)\b[^>]*\sdata-l="(ms|en)"[^>]*>/g;
  let match;
  while ((match = open.exec(html))) {
    if (match[2] === lang) continue;
    const tag = new RegExp(`<(/?)${match[1]}\\b[^>]*>`, 'g');
    tag.lastIndex = open.lastIndex;
    let depth = 1;
    let next;
    while (depth && (next = tag.exec(html))) depth += next[1] ? -1 : 1;
    if (depth) throw new Error(`salasilah.html.tmpl: <${match[1]} data-l="${match[2]}"> is not closed`);
    out += html.slice(pos, match.index);
    pos = open.lastIndex = tag.lastIndex;
  }
  out += html.slice(pos);
  return out.replace(/\sdata-l="(?:ms|en)"/g, '').replace(/^[ \t]+\n/gm, '');
}

function plainText(html) {
  return html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
}

function structuredData(html, { lang, file }) {
  const url = `https://bajetmy.my/${file.replace(/\.html$/, '')}`;
  const faq = [...html.matchAll(/<details class="glass"><summary>(.*?)<\/summary>\s*<p>(.*?)<\/p>\s*<\/details>/gs)];
  if (!faq.length) throw new Error('salasilah.html.tmpl: no FAQ found');
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: 'Salasilah: Family Tree',
        url: 'https://salasilah.bajetmy.my',
        mainEntityOfPage: url,
        description: plainText(html.match(/<meta name="description" content="([^"]+)"/)[1]),
        applicationCategory: 'LifestyleApplication',
        operatingSystem: 'Android, iOS, Windows, macOS',
        inLanguage: ['ms', 'en', 'zh', 'ta', 'id'],
        image: 'https://bajetmy.my/assets/salasilah/icon-256.png',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'MYR' },
        publisher: { '@type': 'Organization', name: 'Bajet MY', url: 'https://bajetmy.my/' }
      },
      {
        '@type': 'FAQPage',
        url,
        inLanguage: lang,
        mainEntity: faq.map(([, question, answer]) => ({
          '@type': 'Question',
          name: plainText(question),
          acceptedAnswer: { '@type': 'Answer', text: plainText(answer) }
        }))
      }
    ]
  };
  return `<script type="application/ld+json">\n${JSON.stringify(data, null, 2).replace(/</g, '\\u003c')}\n</script>`;
}

function buildSalasilahPages() {
  const template = fs.readFileSync(TEMPLATE, 'utf8');
  return PAGES.map(page => {
    let html = keepLanguage(template, page.lang)
      .replace(/\{\{([^{}|]*)\|([^{}|]*)\}\}/g, (_, ms, en) => (page.lang === 'ms' ? ms : en));
    html = html.replace('{{JSONLD}}', () => structuredData(html, page));
    html = html.replace('<!DOCTYPE html>', '<!DOCTYPE html>\n<!-- Dijana oleh scripts/build-salasilah.js. Ubah scripts/salasilah.html.tmpl, bukan fail ini. -->');
    if (html.includes('{{')) throw new Error(`${page.file}: unfilled {{ }} in template`);
    return { file: page.file, html };
  });
}

module.exports = { buildSalasilahPages };

if (require.main === module) {
  for (const page of buildSalasilahPages()) {
    fs.writeFileSync(path.join(root, page.file), page.html);
    console.log(`${page.file}: written`);
  }
}
