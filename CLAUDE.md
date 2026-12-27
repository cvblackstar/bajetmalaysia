# Bajet MY — content & social media guidelines

## Publishing a new topic
1. Article on the website (`articles/<category>/<slug>.md` + entry at top of `data/articles.json`, run `node scripts/build-articles.js` (writes the static page `artikel/<slug>.html`), `node scripts/build-sitemap.js`, then `node scripts/validate-site.js`), deploy via `main`. Share article links as `https://bajetmy.my/artikel/<slug>.html` so Facebook/WhatsApp previews show the article's own title and infographic. New root HTML pages also need `python3 scripts/inject-analytics.py` (adds GA4 + policy footer) plus a canonical link and og:/twitter: title/description tags in `<head>`.
   - To publish later: put `<slug>.json` (`publishAt` in +08:00, `assets`, `article`), `<slug>.md` and the infographic in `.scheduled/` instead. `.github/workflows/publish-scheduled.yml` publishes them at about 9 AM and 5 PM Malaysia time. Fetch `main` before editing, because that workflow commits to it.
2. Facebook Page post: **story-led**. Tell a short story (believable RM amounts, usually under RM1,000 for everyday characters), no advice list. Say it is "kisah rekaan" when the character is invented. Story graphic, then first comment with the article link (and relevant calculator link).
   - No hashtags, and no "Bajet MY" in the caption or story graphic. Keep it natural.
   - Spouses speak to each other as saya/awak, never aku.
   - Money must add up from a realistic salary: show rent, food and other commitments, not just the one problem expense. Recalculate every figure.
   - The article carries the same story first, then the financial or scam advice, linked back to moments in the story.
   - Schedule: one post a day, at night (8:00 to 10:15 PM), at a different minute each day. Check what is already scheduled first, so no day gets two.
3. Instagram: **always carousel format** (multiple 1080×1080 slides), link-in-bio in caption.
4. Threads: **multi-post thread (main post + chained replies)**, text-first — no infographic, no single long infodump.

## Website infographics
- One shared sticker style (cream background, bold black outlines, yellow highlight). Content lives in `scripts/build-infographics.js`; add an entry there and run `node scripts/build-infographics.js <name>` to write `assets/<name>-infographic.png`.
- Keep it to the few numbers that matter, one source line, no emoji. Every number must match the article.

## Tone
- Casual Bahasa Malaysia ("korang", "senang je"), plain and practical.
- Minimal emoji — avoid emoji-bullet lists; use numbers/dashes instead.
- Cite official sources (DOSM, BNM, SC, KWSP, LHDN) where figures are used.

## Threads writing style (the "phone price" thread is the reference)
- Open with a curious, relatable question, not a headline ("Harga phone makin mahal, tapi kenapa queue tetap panjang? Ini adalah bebenang.").
- One idea per post, short and conversational, like talking to a friend. No lists of facts, no infodump.
- Use real, sourced numbers (prices, dates, percentages) but keep them light, and say who they come from when it matters.
- Be honest and balanced: if the popular take is only half true, say so instead of just agreeing with it.
- Include one small calculation or concrete example the reader can picture (e.g. RM5,499 over 24 months is about RM229 a month).
- Finish with a reflective question or a genuine engagement prompt ("Korang upgrade phone setiap berapa tahun?"), not a sales line.
- Casual one-off threads: no links unless asked. Keep each post under 500 characters. No emoji. Do not use the thread emoji; end the opener with the words "Ini adalah bebenang." instead, so it sounds natural.
