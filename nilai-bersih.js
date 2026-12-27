// Kalkulator Nilai Bersih. Jumlah RM kekal dalam pelayar pengguna: tiada pautan kongsi dan tiada jumlah dihantar ke analitik.
(() => {
"use strict";
const KEY = "bajetmy:nilai-bersih:v1", MAX = 1e11;
const $ = id => document.getElementById(id);
const BULAN = ["Januari","Februari","Mac","April","Mei","Jun","Julai","Ogos","September","Oktober","November","Disember"];
const BLN = ["Jan","Feb","Mac","Apr","Mei","Jun","Jul","Ogos","Sep","Okt","Nov","Dis"];

// Warna ikut kategori (bukan ikut saiz) dan sudah disemak untuk buta warna: [cerah, gelap]
const HUE = [["#257de0","#338ced"],["#f47230","#e76624"],["#00b894","#00a888"],["#f2a600","#d28e05"],["#ee7fac","#e24d8b"],["#008a17","#0aac23"],["#6a4ce2","#9887ef"],["#8a8a8a","#a7a2b8"]];
const GROUPS = {
  a: [["tunai","Tunai & FD"],["asb","ASB & Tabung Haji"],["saham","Saham & dana"],["emas","Emas"],["kwsp","KWSP"],["rumah","Rumah & tanah"],["kereta","Kereta & motor"],["lain","Harta lain"]],
  d: [["kad","Kad kredit"],["bnpl","BNPL"],["ptptn","PTPTN"],["peribadi","Pinjaman peribadi"],["keluarga","Keluarga & kawan"],["rumah","Pinjaman rumah"],["kereta","Pinjaman kereta"],["lain","Hutang lain"]]
};
// id, label, kumpulan, nota
const FIELDS = {
  a: [["tunai","Tunai dan akaun bank","tunai"],["fd","Simpanan tetap (FD)","tunai"],["asb","ASB / ASNB","asb"],["th","Tabung Haji","asb"],["saham","Saham dan dana","saham","ETF, unit amanah, kripto"],["emas","Emas","emas","Harga kedai beli balik"],
      ["kwsp","KWSP","kwsp","Jumlah semua akaun"],["kwspCair","Berapa boleh dikeluarkan sekarang?","","Bawah 55 tahun: baki Akaun Fleksibel"],["rumah","Rumah dan tanah","rumah","Harga pasaran sekarang"],["kereta","Kereta dan motor","kereta","Harga kalau dijual hari ini"],["lain","Harta lain","lain","PRS, ASB yang dicagar, duit orang hutang"]],
  d: [["dKad","Kad kredit","kad"],["dBnpl","BNPL","bnpl","SPayLater, Atome dan lain-lain"],["dPtptn","PTPTN","ptptn"],["dPeribadi","Pinjaman peribadi","peribadi","Termasuk pembiayaan ASB"],["dKeluarga","Hutang keluarga atau kawan","keluarga"],["dRumah","Pinjaman rumah","rumah"],["dKereta","Pinjaman kereta dan motor","kereta"],["dLain","Hutang lain","lain"]]
};
const IDS = [...FIELDS.a, ...FIELDS.d].map(f => f[0]);
const LIQUID = ["tunai","fd","asb","th","saham","emas"];
const GOALS = [5000, 10000, 25000, 50000, 100000, 250000];

const rm = n => (n < 0 ? "-" : "") + "RM" + Math.abs(Math.round(n)).toLocaleString("en-US");
const short = n => { const a = Math.abs(n), s = n < 0 ? "-" : ""; return a >= 1e6 ? s + +(a / 1e6).toFixed(2) + " juta" : a >= 1e3 ? s + +(a / 1e3).toFixed(1) + "k" : s + a; };
const parse = text => { let s = String(text).replace(/[^\d.]/g, ""); if ((s.match(/\./g) || []).length > 1) s = s.replace(/\./g, ""); const n = Math.round(parseFloat(s)); return Number.isFinite(n) ? Math.min(n, MAX) : 0; };
const thisMonth = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); };
const idx = m => +m.slice(0, 4) * 12 + +m.slice(5) - 1;
const fromIdx = i => Math.floor(i / 12) + "-" + String(i % 12 + 1).padStart(2, "0");
const long = m => BULAN[+m.slice(5) - 1] + " " + m.slice(0, 4);
const brief = m => BLN[+m.slice(5) - 1] + " " + m.slice(0, 4);
const inkOn = hex => { const l = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); const y = .2126 * l[0] + .7152 * l[1] + .0722 * l[2]; return 1.05 / (y + .05) > (y + .05) / .0603 ? "#ffffff" : "#1a1a1a"; };
const colour = i => `--l:${HUE[i][0]};--d:${HUE[i][1]};--lt:${inkOn(HUE[i][0])};--dt:${inkOn(HUE[i][1])}`;

/* ---------- Data ---------- */
// Tapis apa sahaja yang datang dari simpanan atau fail sandaran sebelum digunakan.
function clean(raw) {
  const s = { v: 1, in: {}, goal: 100000, hist: [], backup: "" };
  if (!raw || typeof raw !== "object") return s;
  const amount = v => { const n = Math.round(Number(v)); return Number.isFinite(n) && n > 0 ? Math.min(n, MAX) : 0; };
  for (const id of IDS) { const n = amount(raw.in && raw.in[id]); if (n) s.in[id] = n; }
  if (raw.goal !== undefined) s.goal = amount(raw.goal);
  if (/^\d{4}-\d\d-\d\d$/.test(raw.backup)) s.backup = raw.backup;
  const now = thisMonth(), seen = {};
  for (const h of Array.isArray(raw.hist) ? raw.hist.slice(0, 2400) : []) {
    if (!h || !/^(19[5-9]\d|20\d\d)-(0[1-9]|1[0-2])$/.test(h.m) || h.m > now) continue;
    const r = { m: h.m };
    if (h.a && h.d) {
      for (const k of ["a", "d"]) { r[k] = {}; for (const [g] of GROUPS[k]) { const n = amount(h[k][g]); if (n) r[k][g] = n; } }
      r.net = sum(r.a) - sum(r.d);
    } else {
      const n = Math.round(Number(h.net));
      if (h.net === null || !Number.isFinite(n) || Math.abs(n) > MAX * 20) continue;
      r.net = n;
    }
    seen[r.m] = r;
  }
  s.hist = Object.values(seen).sort((x, y) => x.m < y.m ? -1 : 1);
  return s;
}
const sum = o => Object.values(o).reduce((t, v) => t + v, 0);
const grouped = k => { const o = {}; for (const [id, , g] of FIELDS[k]) if (g && state.in[id]) o[g] = (o[g] || 0) + state.in[id]; return o; };

let canStore = true;
function load() { try { return clean(JSON.parse(localStorage.getItem(KEY))); } catch { return clean(null); } }
function save() {
  if (demo) return;
  try { localStorage.setItem(KEY, JSON.stringify(state)); canStore = true; } catch { canStore = false; }
}
let demo = false, mine = null, state = load();

// Contoh rekaan: kerja tiga tahun, tinggal dengan keluarga, ada motor dan PTPTN. Nombor yang sama dalam jadual di nilai-bersih.html.
function example() {
  const now = idx(thisMonth());
  return clean({ goal: 25000,
    in: { tunai: 3200, asb: 6500, th: 1800, emas: 900, kwsp: 21000, kwspCair: 1900, kereta: 4500, dKad: 650, dBnpl: 240, dPtptn: 16800, dKereta: 2900 },
    hist: [...[[5, 10900], [4, 12350], [3, 12300], [2, 13900]].map(([back, net]) => ({ m: fromIdx(now - back), net })),
      { m: fromIdx(now - 1), a: { tunai: 2900, asb: 8000, emas: 900, kwsp: 20400, kereta: 4550 }, d: { kad: 800, bnpl: 360, ptptn: 16900, kereta: 3050 } }] });
}

/* ---------- Kiraan ---------- */
function calc() {
  const a = grouped("a"), d = grouped("d"), A = sum(a), D = sum(d), net = A - D;
  const cair = Math.min(state.in.kwspCair || 0, state.in.kwsp || 0);
  const liquid = LIQUID.reduce((t, id) => t + (state.in[id] || 0), 0) + cair;
  const now = thisMonth(), before = state.hist.filter(h => h.m < now), prev = before[before.length - 1] || null;
  return { a, d, A, D, net, liquid, locked: A - liquid, now, prev, saved: state.hist.find(h => h.m === now) || null };
}
// Rekod yang disimpan, ditambah nombor semasa untuk bulan ini supaya graf sepadan dengan borang
function series() {
  const r = calc(), past = state.hist.filter(h => h.m < r.now);
  return r.A || r.D ? [...past, { m: r.now, net: r.net, live: !r.saved || r.saved.net !== r.net }] : state.hist;
}
// Peratus bulat yang jumlahnya tepat 100
function shares(values, total) {
  const raw = values.map(v => total ? v / total * 100 : 0), out = raw.map(Math.floor);
  let left = total ? 100 - out.reduce((t, v) => t + v, 0) : 0;
  raw.map((v, i) => [v - out[i], i]).sort((x, y) => y[0] - x[0]).forEach(([, i]) => { if (left > 0 && values[i]) { out[i]++; left--; } });
  return out.map((v, i) => values[i] && !v ? "<1%" : v + "%");
}
function rows(k, r) {
  const now = r[k], old = r.prev && r.prev[k], total = k === "a" ? r.A : r.D;
  const list = GROUPS[k].map(([g, name], i) => ({ g, name, i, v: now[g] || 0, diff: old ? (now[g] || 0) - (old[g] || 0) : null })).filter(x => x.v || x.diff);
  shares(list.map(x => x.v), total).forEach((p, i) => { list[i].pct = p; });
  return list;
}
const pctOf = (net, goal) => goal ? Math.max(0, Math.min(100, Math.floor(net / goal * 100))) : 0;
// Anggaran tarikh sampai sasaran ikut purata rekod 12 bulan terakhir (sekurang-kurangnya 3 bulan)
function projection(r) {
  const h = series(); if (!state.goal || r.net >= state.goal || !h.length) return null;
  const last = h[h.length - 1], win = h.filter(x => idx(last.m) - idx(x.m) <= 12), first = win[0], span = idx(last.m) - idx(first.m);
  if (span < 3) return null;
  const avg = (last.net - first.net) / span;
  if (avg <= 0) return { avg, first };
  const need = Math.ceil((state.goal - last.net) / avg), at = Math.max(idx(r.now) + 1, idx(last.m) + need);
  return { avg, first, at: need <= 600 ? fromIdx(at) : null };
}

/* ---------- Borang ---------- */
for (const k of ["a", "d"]) $(k === "a" ? "fieldsA" : "fieldsD").innerHTML = FIELDS[k].map(([id, label, , note]) =>
  `<div class="nw-f${id === "kwspCair" ? " sub" : ""}" data-f="${id}"><label for="f-${id}"${note ? "" : ' class="solo"'}>${label}</label>${note ? `<small id="n-${id}">${note}</small>` : ""}<div class="input-wrapper"><span>RM</span><input type="text" inputmode="decimal" autocomplete="off" placeholder="0" id="f-${id}"${note ? ` aria-describedby="n-${id}"` : ""}></div></div>`).join("");
$("goalChips").innerHTML = GOALS.map(g => `<button type="button" data-goal="${g}">${rm(g)}</button>`).join("");
$("oldM").innerHTML = BULAN.map((b, i) => `<option value="${String(i + 1).padStart(2, "0")}">${b}</option>`).join("");
{ const y = new Date().getFullYear(); $("oldY").innerHTML = Array.from({ length: 40 }, (_, i) => `<option>${y - i}</option>`).join(""); $("oldM").value = "01"; }

const comma = n => n ? n.toLocaleString("en-US") : "";
function fill() { for (const id of IDS) $("f-" + id).value = comma(state.in[id]); $("goal").value = comma(state.goal); }
function status(where, text, undo) {
  for (const id of ["saveStatus", "recStatus", "shareStatus"]) $(id).textContent = "";
  $(where).textContent = text;
  if (undo) { const b = document.createElement("button"); b.type = "button"; b.textContent = "Batalkan"; b.addEventListener("click", () => { state = clean(JSON.parse(undo)); save(); fill(); render(); status(where, "Dah dikembalikan."); }); $(where).append(b); }
}

/* ---------- Paparan ---------- */
const arrow = n => n > 0 ? "▲" : "▼";
function box(k, r) {
  const total = k === "a" ? r.A : r.D, list = rows(k, r), host = $(k === "a" ? "boxA" : "boxD");
  const old = r.prev && r.prev[k] ? total - sum(r.prev[k]) : 0, good = v => (k === "a" ? v > 0 : v < 0) ? "up" : "down";
  if (!list.length) { host.innerHTML = `<p class="nw-total">RM0</p><div class="nw-bar empty"></div><p class="nw-empty">${k === "a" ? "Isi harta korang di borang atas untuk nampak pecahannya." : "Belum ada hutang diisi."}</p>`; return; }
  host.innerHTML = `<p class="nw-total">${rm(total)} ${old ? `<small class="${good(old)}">${arrow(old)} ${rm(Math.abs(old))} sejak ${brief(r.prev.m)}</small>` : ""}</p>` +
    `<div class="nw-bar${total ? "" : " empty"}" aria-hidden="true">${list.filter(x => x.v).map(x => `<i class="c" data-g="${x.g}" style="${colour(x.i)};flex:${x.v} 1 0" title="${x.name}: ${rm(x.v)} (${x.pct})">${x.v / total >= .1 ? x.pct : ""}</i>`).join("")}</div>` +
    list.map(x => `<div class="nw-row" data-g="${x.g}"><i class="c" style="${colour(x.i)}" aria-hidden="true"></i><b>${x.name}<small>${x.pct}</small></b><strong>${rm(x.v)}</strong>${x.diff ? `<em class="${good(x.diff)}">${arrow(x.diff)} ${rm(Math.abs(x.diff))}</em>` : ""}</div>`).join("");
}
for (const id of ["boxA", "boxD"]) for (const ev of ["pointerover", "pointerout"]) $(id).addEventListener(ev, e => {
  const g = e.target.closest("[data-g]"); $(id).querySelectorAll(".nw-row").forEach(el => el.classList.toggle("hot", ev === "pointerover" && !!g && el.dataset.g === g.dataset.g));
});

function tips(r) {
  const out = [], v = state.in;
  if (r.net < 0) out.push("Nilai bersih negatif biasa berlaku pada orang yang baru mula kerja dan masih ada PTPTN atau pinjaman besar. Yang penting, nombor ini naik dari bulan ke bulan.");
  if (v.dKad) out.push(`Baki kad kredit korang ${rm(v.dKad)}. Kalau tak dibayar penuh, faedahnya biasanya 15% hingga 18% setahun. <a href="bayar-hutang.html">Kira bila boleh habis</a>.`);
  if (v.kereta && v.dKereta > v.kereta) out.push(`Baki pinjaman kereta lebih tinggi ${rm(v.dKereta - v.kereta)} daripada harga jualnya. Kalau jual sekarang, korang masih perlu tambah duit.`);
  if (r.A && r.liquid < r.A * .1) out.push(`Cuma ${rm(r.liquid)} daripada ${rm(r.A)} harta korang boleh guna sekarang. <a href="emergency.html">Semak dana kecemasan</a>.`);
  $("tips").innerHTML = out.slice(0, 3).map(t => `<li>${t}</li>`).join("");
}

function render() {
  const r = calc();
  $("sumA").textContent = rm(r.A); $("sumD").textContent = rm(r.D);
  $("net").textContent = $("liveNet").textContent = rm(r.net);
  $("hero").classList.toggle("loss", r.net < 0); $("live").classList.toggle("neg", r.net < 0);
  const diff = r.prev && (r.A || r.D) ? r.net - r.prev.net : null;
  $("delta").hidden = diff === null;
  if (diff !== null) $("delta").textContent = diff ? `${arrow(diff)} ${rm(Math.abs(diff))} sejak ${brief(r.prev.m)}` : `Sama macam ${brief(r.prev.m)}`;
  $("liquid").textContent = rm(r.liquid); $("locked").textContent = rm(r.locked);

  const over = (state.in.kwspCair || 0) > (state.in.kwsp || 0), f = document.querySelector('[data-f="kwspCair"]');
  f.classList.toggle("bad", over); f.querySelector(".nw-err")?.remove();
  if (over) f.insertAdjacentHTML("beforeend", '<span class="nw-err" role="alert">Lebih besar daripada jumlah KWSP. Semak semula.</span>');

  const pct = pctOf(r.net, state.goal), p = projection(r);
  $("goalBox").hidden = !state.goal;
  $("goalText").textContent = "Ke " + rm(state.goal); $("goalPct").textContent = pct + "%";
  $("goalFill").style.width = pct + "%"; $("goalTrack").setAttribute("aria-valuenow", pct);
  $("goalNote").textContent = r.net >= state.goal ? "Sasaran dicapai. Boleh letak sasaran baharu." : `Lagi ${rm(state.goal - r.net)}.` +
    (p ? p.at ? ` Kalau naik macam sekarang (purata ${rm(p.avg)} sebulan sejak ${brief(p.first.m)}), korang sampai sekitar ${long(p.at)}.` : p.avg <= 0 ? ` Rekod korang belum naik sejak ${brief(p.first.m)}.` : "" : "");
  document.querySelectorAll("[data-goal]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.goal === state.goal));

  const changed = r.saved && r.saved.net !== r.net;
  $("saveMonth").textContent = (r.saved ? "Kemas kini rekod " : "Simpan rekod ") + long(r.now);
  $("saveMonth").disabled = !(r.A || r.D) || over;
  if (changed && !$("saveStatus").textContent) $("saveStatus").textContent = "Nombor dah berubah sejak rekod disimpan.";
  $("demoBar").hidden = !demo; $("formTools").hidden = demo;
  $("backup").disabled = demo || !(state.hist.length || IDS.some(id => state.in[id]));
  $("backupInfo").textContent = !canStore ? "Pelayar ini tak benarkan simpanan. Rekod akan hilang bila laman ditutup, jadi muat turun sandaran dulu." : demo ? "Sandaran ditutup untuk nombor contoh." : state.backup ? "Sandaran terakhir: " + +state.backup.slice(8) + " " + brief(state.backup.slice(0, 7)) + "." : "Belum ada sandaran.";
  box("a", r); box("d", r); tips(r); chart(); history(); queueSlides();
}

function history() {
  const h = state.hist;
  $("histBox").innerHTML = !h.length ? "" : `<div class="nw-tbl" tabindex="0" role="region" aria-label="Senarai rekod"><table><thead><tr><th>Bulan</th><th>Nilai bersih</th><th>Perubahan</th><th aria-label="Padam"></th></tr></thead><tbody>${h.map((x, i) => {
    const c = i ? x.net - h[i - 1].net : null;
    return `<tr><td>${brief(x.m)}</td><td><strong>${rm(x.net)}</strong></td><td class="${c > 0 ? "up" : c < 0 ? "down" : ""}">${c === null ? "-" : c ? arrow(c) + " " + rm(Math.abs(c)) : "Sama"}</td><td><button type="button" data-del="${x.m}" aria-label="Padam rekod ${long(x.m)}" title="Padam">&times;</button></td></tr>`;
  }).reverse().join("")}</tbody></table></div>`;
}

/* ---------- Graf tiang ---------- */
// Ikut bulan: satu ruang bagi setiap bulan (paling banyak 12), bulan tanpa rekod dibiar kosong. Ikut tahun: rekod terakhir setiap tahun.
let view = "m";
function columns() {
  const h = series(); if (!h.length) return { slots: [], wide: false };
  const end = h[h.length - 1], years = [...new Set(h.map(x => x.m.slice(0, 4)))], wide = years.length > 1 && idx(end.m) - idx(h[0].m) > 11, slots = [];
  if (wide && view === "y") for (let y = Math.max(+years[0], +end.m.slice(0, 4) - 11); y <= +end.m.slice(0, 4); y++) slots.push({ label: String(y), rec: h.filter(x => +x.m.slice(0, 4) === y).pop() || null });
  else for (let i = Math.max(idx(h[0].m), idx(end.m) - 11); i <= idx(end.m); i++) slots.push({ label: BLN[i % 12], year: i % 12 === 0 || !slots.length ? String(Math.floor(i / 12)) : "", rec: h.find(x => x.m === fromIdx(i)) || null });
  return { slots, wide };
}
function scale(list) {
  const lo = Math.min(0, ...list.map(x => x.net)), hi = Math.max(0, ...list.map(x => x.net)) || (lo ? 0 : 1000);
  const rough = (hi - lo) / 3, mag = 10 ** Math.floor(Math.log10(rough)), step = [1, 2, 2.5, 5, 10].map(s => s * mag).find(s => s >= rough), ticks = [];
  for (let t = Math.floor(lo / step) * step; t < hi + step * .999; t += step) ticks.push(Math.round(t));
  return { lo: ticks[0], hi: ticks[ticks.length - 1], ticks };
}
let hover = null;
function chart() {
  const host = $("chart"), { slots, wide } = columns(), recs = slots.filter(s => s.rec);
  $("viewBox").hidden = !wide; $("viewBox").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.view === view));
  if (!recs.length) { host.innerHTML = '<p class="nw-empty">Isi borang dan tekan "Simpan rekod". Setiap bulan yang disimpan jadi satu tiang di sini.</p>'; hover = null; return; }
  const W = Math.max(260, host.clientWidth || 600), H = W < 520 ? 250 : 300, L = 50, R = 6, T = 26, B = 42, s = scale(recs.map(x => x.rec));
  const slot = (W - L - R) / Math.max(slots.length, 4), bw = Math.min(64, slot * .64), X = i => L + slot * (i + .5), Y = v => T + (s.hi - v) / (s.hi - s.lo) * (H - T - B), all = recs.length <= 6, lastRec = recs[recs.length - 1];
  host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" tabindex="0" role="img" aria-label="Graf tiang nilai bersih, ${long(recs[0].rec.m)} (${rm(recs[0].rec.net)}) hingga ${long(lastRec.rec.m)} (${rm(lastRec.rec.net)}). Guna anak panah kiri dan kanan untuk baca setiap rekod.">` +
    s.ticks.map(t => `<line x1="${L}" x2="${W - R}" y1="${Y(t)}" y2="${Y(t)}" stroke="currentColor" stroke-opacity="${t ? .13 : .6}"/><text x="${L - 8}" y="${Y(t) + 4}" text-anchor="end">${short(t)}</text>`).join("") +
    slots.map((c, i) => {
      const lab = `<text x="${X(i)}" y="${H - 22}" text-anchor="middle">${slot < 36 && c.label.length === 4 && +c.label ? "'" + c.label.slice(2) : c.label}</text>${c.year ? `<text x="${X(i)}" y="${H - 6}" text-anchor="middle">${c.year}</text>` : ""}`;
      if (!c.rec) return lab;
      const n = c.rec.net, y = Math.min(Y(n), Y(0)), hgt = Math.max(2, Math.abs(Y(n) - Y(0)));
      return lab + `<rect class="bar${n < 0 ? " neg" : ""}${c.rec.live ? " live" : ""}" x="${X(i) - bw / 2}" y="${y}" width="${bw}" height="${hgt}" rx="4"/>` + (all || c === lastRec ? `<text class="k" x="${Math.min(X(i), W - 24)}" y="${n < 0 ? y + hgt + 16 : y - 8}" text-anchor="middle">${short(n)}</text>` : "");
    }).join("") + `</svg><div class="nw-tip" hidden></div>${lastRec.rec.live ? '<p class="nw-note">Tiang bergaris putus-putus ialah nombor bulan ini yang belum disimpan.</p>' : ""}`;
  const svg = host.firstChild, tip = host.children[1], bars = [...svg.querySelectorAll(".bar")], at = recs.map(c => slots.indexOf(c));
  const show = i => {
    hover = i; bars.forEach((b, j) => b.classList.toggle("on", j === i)); tip.hidden = i === null; if (i === null) return;
    const r = recs[i].rec; tip.innerHTML = `<b>${rm(r.net)}</b>${long(r.m)}${r.live ? " (belum disimpan)" : ""}`;
    tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, X(at[i]) - tip.offsetWidth / 2)) + "px"; tip.style.top = Math.max(0, Math.min(Y(r.net), Y(0)) - tip.offsetHeight - (all || i === recs.length - 1 ? 26 : 8)) + "px";
  };
  const near = e => { const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W; let best = 0; at.forEach((a, i) => { if (Math.abs(X(a) - x) < Math.abs(X(at[best]) - x)) best = i; }); show(best); };
  svg.addEventListener("pointermove", near); svg.addEventListener("pointerdown", near);
  svg.addEventListener("pointerleave", () => show(null)); svg.addEventListener("blur", () => show(null));
  svg.addEventListener("keydown", e => { const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!step) return; e.preventDefault(); show(hover === null ? recs.length - 1 : Math.max(0, Math.min(recs.length - 1, hover + step))); });
}
$("viewBox").addEventListener("click", e => { const v = e.target.dataset.view; if (!v) return; view = v; chart(); queueSlides(); });

/* ---------- Imej 1080 x 1080 ---------- */
const INK = "#1a1a1a", MUTE = "#4b4b4b", HEAD = '"Bricolage Grotesque","Plus Jakarta Sans",sans-serif', BODY = '"Plus Jakarta Sans",sans-serif';
const YELLOW = "#ffd23f", PINK = "#ff8fb1", GREEN = "#5fd39b", BLUE = "#7ab8ff", CREAM = "#fff6e5";
function slideList(r) {
  const out = [];
  if (r.A || r.D) out.push(["kiraan", slideSum]);
  if (r.A) out.push(["simpanan", slideWhere]);
  if (columns().slots.filter(s => s.rec).length > 1) out.push(["tiang", slideBars]);
  return out;
}
const round = (c, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const rr = (c, x, y, w, h, r, fill, line) => { round(c, x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = INK; c.lineWidth = line; c.stroke(); } };
const card = (c, x, y, w, h, fill) => { rr(c, x + 10, y + 10, w, h, 30, INK); rr(c, x, y, w, h, 30, fill, 6); };
function text(c, t, x, y, size, o = {}) {
  const font = s => `${o.w || 800} ${s}px ${o.body ? BODY : HEAD}`; c.font = font(size);
  while (o.max && size > 18 && c.measureText(t).width > o.max) c.font = font(--size);
  c.fillStyle = o.fill || INK; c.textAlign = o.align || "left"; c.textBaseline = "alphabetic"; c.fillText(t, x, y); return c.measureText(t).width;
}
function frame(c, title, tag) {
  c.fillStyle = CREAM; c.fillRect(0, 0, 1080, 1080); c.fillStyle = "rgba(26,26,26,.12)";
  for (let y = 20; y < 980; y += 40) for (let x = 20; x < 1080; x += 40) { c.beginPath(); c.arc(x, y, 2.2, 0, 7); c.fill(); }
  c.font = `800 60px ${HEAD}`; const w = c.measureText(title).width + 64;
  c.save(); c.translate(60, 52); c.rotate(-.025); rr(c, 8, 18, w, 100, 24, INK); rr(c, 0, 10, w, 100, 24, PINK, 6); text(c, title, 32, 82, 60); c.restore();
  text(c, demo ? "Contoh" : tag, 1020, 116, 36, { body: 1, align: "right", fill: MUTE });
  c.fillStyle = INK; c.fillRect(0, 984, 1080, 96); text(c, "Kira korang punya di bajetmy.my/nilai-bersih", 540, 1045, 36, { body: 1, align: "center", fill: CREAM });
}
const growth = (now, old) => old > 0 ? Math.abs((now - old) / old * 100).toFixed(1).replace(/\.0$/, "") + "%" : "";
const change = (now, old, m, hide) => now === old ? `Sama macam ${brief(m)}` : `${now > old ? "Naik" : "Turun"} ${hide ? growth(now, old) : rm(Math.abs(now - old))} sejak ${brief(m)}`.replace("  ", " ");
// 1. Susun sebagai kiraan: yang ada, tolak yang hutang, sama dengan nilai bersih
function slideSum(c, { r, hide }) {
  const part = v => r.A ? Math.round(v / r.A * 100) + "%" : "-", show = v => hide ? part(v) : rm(v);
  frame(c, "Harta tolak hutang", long(r.now));
  const line = (y, h, fill, name, v, size) => { card(c, 130, y, 880, h, fill); text(c, name, 170, y + h / 2 + 14, 40, { body: 1, max: 330 }); text(c, v, 970, y + h / 2 + size * .34, size, { align: "right", max: 460 }); };
  const sign = (t, y) => { c.beginPath(); c.arc(110, y, 48, 0, 7); c.fillStyle = "#fff"; c.fill(); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(); c.fillStyle = INK; c.fillRect(86, y - (t === "=" ? 15 : 5), 48, 10); if (t === "=") c.fillRect(86, y + 5, 48, 10); };
  line(220, 150, GREEN, "Yang saya ada", show(r.A), 76); line(414, 150, BLUE, "Yang saya hutang", show(r.D), 76); sign("-", 392);
  line(640, 210, YELLOW, "Nilai bersih", show(r.net), 108); sign("=", 602);
  text(c, r.prev ? change(r.net, r.prev.net, r.prev.m, hide) : hide ? "Peratus daripada semua harta" : "Bulan pertama saya kira", 540, 932, 40, { body: 1, align: "center", max: 940 });
}
// 2. Berapa boleh guna sekarang, berapa yang terkunci
function slideWhere(c, { r, hide }) {
  frame(c, "Duit saya di mana?", long(r.now));
  const cair = Math.min(state.in.kwspCair || 0, state.in.kwsp || 0), names = Object.fromEntries(GROUPS.a), list = (o, last) => Object.entries(o).filter(([, v]) => v).map(([g, v]) => [g === "kwsp" ? last : names[g], v]).sort((x, y) => y[1] - x[1]);
  const p = r.A ? Math.round(r.liquid / r.A * 100) : 0, take = g => r.a[g] || 0;
  const cols = [["Boleh guna sekarang", r.liquid, p, GREEN, list({ tunai: take("tunai"), asb: take("asb"), saham: take("saham"), emas: take("emas"), kwsp: cair }, "KWSP boleh keluar")], ["Terkunci atau perlu dijual", r.locked, 100 - p, BLUE, list({ kwsp: take("kwsp") - cair, rumah: take("rumah"), kereta: take("kereta"), lain: take("lain") }, "KWSP terkunci")]];
  const fits = z => cols.every(k => k[4].every(([n, v]) => { c.font = `700 ${z}px ${BODY}`; const w = c.measureText(n).width; c.font = `800 ${z}px ${BODY}`; return w + c.measureText(rm(v)).width <= 384; }));
  let size = 34; while (size > 18 && !fits(size)) size--;
  cols.forEach(([name, total, pct, fill, items], i) => {
    const x = 60 + i * 490; card(c, x, 210, 460, 716, "#fff"); c.save(); round(c, x + 3, 213, 454, 710, 27); c.clip(); c.fillStyle = fill; c.fillRect(x, 210, 460, 270); c.fillStyle = INK; c.fillRect(x, 477, 460, 6); c.restore();
    text(c, name, x + 230, 272, 33, { body: 1, align: "center", max: 410 }); text(c, pct + "%", x + 230, 386, 112, { align: "center" }); if (!hide) text(c, rm(total), x + 230, 448, 46, { align: "center", max: 400 });
    if (!items.length) text(c, "Tiada", x + 230, 560, 36, { body: 1, w: 700, align: "center", fill: MUTE });
    items.forEach(([n, v], j) => { const y = 548 + j * 78; if (hide) text(c, n, x + 230, y, 36, { body: 1, w: 700, align: "center", max: 400 }); else { text(c, n, x + 30, y, size, { body: 1, w: 700 }); text(c, rm(v), x + 430, y, size, { body: 1, align: "right" }); } });
  });
}
// 3. Satu tiang untuk setiap bulan atau tahun
function slideBars(c, { hide }) {
  const { slots, wide } = columns(), recs = slots.filter(x => x.rec), first = recs[0].rec, last = recs[recs.length - 1].rec, nets = recs.map(x => x.rec.net), s = { lo: Math.min(0, ...nets), hi: Math.max(0, ...nets) || 1 };
  frame(c, wide && view === "y" ? "Tahun demi tahun" : "Bulan demi bulan", last.m.slice(0, 4)); card(c, 60, 210, 960, 640, "#fff");
  const L = 100, R = 980, T = 290, B = s.lo < 0 ? 716 : 760, slot = (R - L) / slots.length, bw = Math.min(130, slot * .7), Y = v => T + (s.hi - v) / (s.hi - s.lo) * (B - T), all = recs.length <= 7;
  slots.forEach((k, i) => {
    const x = L + slot * (i + .5); text(c, k.label, x, 818, 32, { body: 1, w: 700, align: "center", fill: MUTE, max: slot - 4 }); if (!k.rec) return;
    const n = k.rec.net, y = Math.min(Y(n), Y(0)), h = Math.max(6, Math.abs(Y(n) - Y(0))), end = k.rec === last;
    rr(c, x - bw / 2, y, bw, h, 12, n < 0 ? PINK : end ? YELLOW : GREEN, 5); if (!hide && (all || end || k.rec === first)) text(c, short(n), x, n < 0 ? y + h + 38 : y - 16, 34, { align: "center", max: Math.max(slot * 1.5, 90) });
  });
  c.fillStyle = INK; c.fillRect(L, Y(0) - 3, R - L, 6);
  text(c, change(last.net, first.net, first.m, hide), 540, 932, 40, { body: 1, align: "center", max: 940 });
}

let timer = 0, visible = false, dirty = true;
function queueSlides() { dirty = true; clearTimeout(timer); if (visible) timer = setTimeout(drawSlides, 250); }
async function drawSlides() {
  try { await Promise.all([document.fonts.load(`800 40px ${HEAD}`), document.fonts.load(`800 40px ${BODY}`)]); } catch {}
  dirty = false; const r = calc(), list = slideList(r), host = $("slides"), names = { kiraan: "Kiraan", simpanan: "Duit saya", tiang: "Graf" };
  if (host.dataset.k !== list.map(v => v[0]).join()) {
    host.dataset.k = list.map(v => v[0]).join();
    host.innerHTML = list.length ? list.map(([k]) => `<figure><canvas width="1080" height="1080" data-k="${k}" role="img" aria-label="Imej ${names[k]}"></canvas><button type="button" class="nw-btn" data-dl="${k}">Muat turun ${names[k]}</button></figure>`).join("") : '<p class="nw-empty">Isi borang dulu. Imej untuk Instagram, Threads atau WhatsApp akan muncul di sini.</p>';
  }
  host.querySelectorAll("canvas").forEach((cv, i) => { const c = cv.getContext("2d"); c.clearRect(0, 0, 1080, 1080); list[i][1](c, { r, hide: $("hideRM").checked }); });
  $("shareAll").disabled = $("dlAll").disabled = !list.length;
}
new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible && dirty) drawSlides(); }, { rootMargin: "500px" }).observe($("kongsi"));

const toFile = cv => new Promise((ok, no) => cv.toBlob(b => b ? ok(new File([b], `nilai-bersih-${cv.dataset.k}.png`, { type: "image/png" })) : no(new Error("imej")), "image/png"));
function download(file) { const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); }
async function files() { clearTimeout(timer); await drawSlides(); return Promise.all([...$("slides").querySelectorAll("canvas")].map(toFile)); }
const failed = () => status("shareStatus", "Imej tak dapat dibuat. Cuba sekali lagi, atau tekan lama pada imej untuk simpan.");
$("slides").addEventListener("click", async e => { const b = e.target.closest("[data-dl]"); if (!b) return; try { download((await files()).find(f => f.name.includes("-" + b.dataset.dl + "."))); status("shareStatus", "Imej dimuat turun."); } catch { failed(); } });
$("dlAll").addEventListener("click", async () => { try { const list = await files(); for (const f of list) { download(f); await new Promise(ok => setTimeout(ok, 350)); } status("shareStatus", `${list.length} imej dimuat turun.`); } catch { failed(); } });
$("shareAll").hidden = !(navigator.canShare && navigator.canShare({ files: [new File([""], "x.png", { type: "image/png" })] }));
$("shareAll").addEventListener("click", async () => { try { await navigator.share({ files: await files() }); } catch (e) { if (e.name !== "AbortError") status("shareStatus", "Tak dapat buka menu kongsi. Guna Muat turun semua."); } });
$("hideRM").addEventListener("change", queueSlides);

/* ---------- Tindakan ---------- */
let counted = false;
function used() { if (counted || demo) return; counted = true; if (typeof window.gtag === "function") window.gtag("event", "calculator_used", { calculator: "nilai-bersih.html" }); }
for (const id of IDS) {
  const el = $("f-" + id);
  el.addEventListener("input", () => { const n = parse(el.value); if (n) state.in[id] = n; else delete state.in[id]; $("saveStatus").textContent = ""; save(); render(); used(); });
  el.addEventListener("blur", () => { el.value = comma(state.in[id]); });
}
$("goal").addEventListener("input", () => { state.goal = parse($("goal").value); save(); render(); });
$("goal").addEventListener("blur", () => { $("goal").value = comma(state.goal); });
$("goalChips").addEventListener("click", e => { const g = e.target.dataset.goal; if (!g) return; state.goal = +g; $("goal").value = comma(state.goal); save(); render(); });
$("demoBtn").addEventListener("click", () => { mine = state; state = example(); demo = true; fill(); render(); status("saveStatus", ""); });
function leaveDemo() { if (!demo) return; state = mine; demo = false; fill(); render(); }
$("demoExit").addEventListener("click", () => { leaveDemo(); status("saveStatus", ""); });
$("clearForm").addEventListener("click", () => { const undo = JSON.stringify(state); state.in = {}; save(); fill(); render(); status("saveStatus", "Borang dikosongkan. Rekod bulanan masih ada.", undo); });

function put(rec) { state.hist = clean({ hist: [...state.hist.filter(h => h.m !== rec.m), rec] }).hist; save(); render(); }
$("saveMonth").addEventListener("click", () => {
  const r = calc(), undo = JSON.stringify(state), had = r.saved; put({ m: r.now, a: r.a, d: r.d });
  if (!demo && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  status("saveStatus", demo ? "Rekod contoh ditambah pada graf di bawah." : !canStore ? "Pelayar ini tak benarkan simpanan. Muat turun sandaran sebelum tutup laman." : `Rekod ${long(r.now)} ${had ? "dikemas kini" : "disimpan"}. Jumpa bulan depan.`, had ? undo : "");
});
$("oldForm").addEventListener("submit", e => {
  e.preventDefault(); const m = $("oldY").value + "-" + $("oldM").value, n = parse($("oldNet").value);
  if (m > thisMonth()) return status("recStatus", "Bulan itu belum sampai.");
  if (!$("oldNet").value.trim()) return status("recStatus", "Isi nilai bersih masa tu.");
  const undo = JSON.stringify(state), had = state.hist.some(h => h.m === m);
  put({ m, net: $("oldNeg").checked ? -n : n }); $("oldNet").value = ""; $("oldNeg").checked = false;
  status("recStatus", `Rekod ${long(m)} ${had ? "diganti" : "ditambah"}.`, undo);
});
$("oldNet").addEventListener("blur", () => { const n = parse($("oldNet").value); if (n) $("oldNet").value = comma(n); });
$("histBox").addEventListener("click", e => { const m = e.target.dataset.del; if (!m) return; const undo = JSON.stringify(state); state.hist = state.hist.filter(h => h.m !== m); save(); render(); status("recStatus", `Rekod ${long(m)} dipadam.`, undo); });
$("backup").addEventListener("click", () => {
  const d = new Date(); state.backup = thisMonth() + "-" + String(d.getDate()).padStart(2, "0"); save();
  download(new File([JSON.stringify({ app: "bajetmy-nilai-bersih", ...state }, null, 1)], `nilai-bersih-${state.backup}.json`, { type: "application/json" })); render();
  status("recStatus", "Fail sandaran dimuat turun. Simpan di tempat yang selamat.");
});
$("restoreBtn").addEventListener("click", () => $("restore").click());
$("restore").addEventListener("change", async () => {
  const file = $("restore").files[0]; $("restore").value = ""; if (!file) return;
  try {
    if (file.size > 2e6) throw 0; const raw = JSON.parse(await file.text()); if (raw.app !== "bajetmy-nilai-bersih") throw 0;
    leaveDemo(); const undo = JSON.stringify(state); state = clean(raw); save(); fill(); render();
    status("recStatus", `Sandaran dipulihkan: ${state.hist.length} rekod bulanan.`, undo);
  } catch { status("recStatus", "Fail ini bukan sandaran Nilai Bersih yang sah. Tiada apa yang berubah."); }
});
$("wipe").addEventListener("click", () => {
  leaveDemo(); const undo = JSON.stringify(state); state = clean(null); try { localStorage.removeItem(KEY); } catch {} fill(); render();
  status("recStatus", "Semua nombor dan rekod dipadam daripada pelayar ini.", undo);
});
window.addEventListener("storage", e => { if (e.key !== KEY && e.key !== null) return; if (demo) { mine = load(); return; } state = load(); fill(); render(); });
let width = 0; new ResizeObserver(e => { const w = Math.round(e[0].contentRect.width); if (w !== width) { width = w; chart(); } }).observe($("chart"));

fill(); render();
})();
