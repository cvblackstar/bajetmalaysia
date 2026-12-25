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
const GOALS = [10000, 50000, 100000, 250000, 500000, 1000000];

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

function example() {
  const now = idx(thisMonth());
  const past = [[36,61000],[30,72500],[24,84000],[18,97800],[12,112400],[9,119000],[6,128300],[4,126900],[3,133600],[2,139800]];
  return clean({ goal: 250000,
    in: { tunai: 8500, fd: 10000, asb: 22000, th: 4500, saham: 6000, emas: 3000, kwsp: 68000, kwspCair: 5200, rumah: 320000, kereta: 32000, dKad: 1800, dPtptn: 14200, dRumah: 281000, dKereta: 27500 },
    hist: [...past.map(([back, net]) => ({ m: fromIdx(now - back), net })),
      { m: fromIdx(now - 1), a: { tunai: 17800, asb: 26000, saham: 5700, emas: 3000, kwsp: 67000, rumah: 320000, kereta: 32500 }, d: { kad: 2300, ptptn: 14400, rumah: 281600, kereta: 28100 } }] });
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
$("goalChips").innerHTML = GOALS.map(g => `<button type="button" data-goal="${g}">${g === 1e6 ? "RM1 juta" : rm(g)}</button>`).join("");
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
  if (v.kereta && v.kereta === v.dKereta) out.push("Harga kereta sama dengan baki pinjaman. Semak semula: letak harga kalau dijual hari ini, bukan baki pinjaman.");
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

/* ---------- Graf ---------- */
function scale(h) {
  let lo = Math.min(0, ...h.map(x => x.net)), hi = Math.max(0, ...h.map(x => x.net));
  const goal = state.goal && state.goal <= hi * 1.8 ? state.goal : 0;
  hi = Math.max(hi, goal) || 1000;
  const rough = (hi - lo) / 4, mag = 10 ** Math.floor(Math.log10(rough)), step = [1, 2, 2.5, 5, 10].map(s => s * mag).find(s => s >= rough);
  const ticks = []; for (let t = Math.floor(lo / step) * step; t < hi + step * .999; t += step) ticks.push(Math.round(t));
  return { lo: ticks[0], hi: ticks[ticks.length - 1], ticks, goal, x0: idx(h[0].m), x1: idx(h[h.length - 1].m) };
}
function xLabels(s, width, gap) {
  const span = s.x1 - s.x0;
  if (!span) return [[s.x0, brief(fromIdx(s.x0))]];
  if (span <= 18) { const every = Math.max(1, Math.ceil((span + 1) / Math.max(2, Math.floor(width / gap)))), out = []; for (let i = s.x1; i >= s.x0; i -= every) out.push([i, BLN[i % 12] + " " + String(Math.floor(i / 12)).slice(2)]); return out; }
  const first = Math.ceil(s.x0 / 12), last = Math.floor(s.x1 / 12), every = Math.max(1, Math.ceil((last - first + 1) / Math.max(1, Math.floor(width / gap)))), out = [];
  for (let y = last; y >= first; y -= every) out.push([y * 12, String(y)]);
  return out;
}
let hover = null;
function chart() {
  const host = $("chart"), h = series();
  if (!h.length) { host.innerHTML = '<p class="nw-empty">Isi borang dan tekan "Simpan rekod". Setiap bulan yang disimpan jadi satu titik pada graf ini.</p>'; hover = null; return; }
  const W = Math.max(260, host.clientWidth || 600), H = W < 520 ? 250 : 320, L = 58, R = 22, T = 30, B = 30, s = scale(h);
  const X = i => s.x1 === s.x0 ? (L + W - R) / 2 : L + (i - s.x0) / (s.x1 - s.x0) * (W - L - R), Y = v => T + (s.hi - v) / (s.hi - s.lo) * (H - T - B);
  const pts = h.map(x => [X(idx(x.m)), Y(x.net)]), line = pts.map(p => p.map(v => v.toFixed(1)).join(",")).join(" L"), last = pts[pts.length - 1], base = Y(0).toFixed(1);
  const label = rm(h[h.length - 1].net), anchor = s.x1 === s.x0 ? "middle" : "end";
  host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" tabindex="0" role="img" aria-label="Graf nilai bersih dari ${long(h[0].m)} (${rm(h[0].net)}) hingga ${long(h[h.length - 1].m)} (${label}). Guna anak panah kiri dan kanan untuk baca setiap rekod.">` +
    s.ticks.map(t => `<line x1="${L}" x2="${W - R}" y1="${Y(t)}" y2="${Y(t)}" stroke="currentColor" stroke-opacity="${t ? .13 : .45}"/><text x="${L - 8}" y="${Y(t) + 4}" text-anchor="end">${short(t)}</text>`).join("") +
    xLabels(s, W - L - R, 58).map(([i, t]) => `<text x="${X(i)}" y="${H - 8}" text-anchor="middle">${t}</text>`).join("") +
    `<path d="M${pts[0][0].toFixed(1)},${base} L${line} L${last[0].toFixed(1)},${base}Z" fill="var(--ln)" fill-opacity=".12"/>` +
    (s.goal ? `<line x1="${L}" x2="${W - R}" y1="${Y(s.goal)}" y2="${Y(s.goal)}" stroke="var(--s-muted)" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${L + 4}" y="${Y(s.goal) - 7}">Sasaran ${rm(s.goal)}</text>` : "") +
    `<path d="M${line}" fill="none" stroke="var(--ln)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>` +
    (pts.length <= 40 ? pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="var(--ln)" stroke="var(--s-paper)" stroke-width="2"/>`).join("") : "") +
    `<circle cx="${last[0]}" cy="${last[1]}" r="6" ${h[h.length - 1].live ? 'fill="var(--s-paper)" stroke="var(--ln)" stroke-width="3"' : 'fill="var(--ln)" stroke="var(--s-paper)" stroke-width="2"'}/><text class="k" x="${last[0] + (anchor === "end" ? 6 : 0)}" y="${last[1] - 13}" text-anchor="${anchor}">${label}</text>` +
    `<g id="cross" visibility="hidden"><line y1="${T}" y2="${H - B}" stroke="currentColor" stroke-opacity=".5"/><circle r="7" fill="var(--ln)" stroke="var(--s-paper)" stroke-width="2"/></g></svg><div class="nw-tip" hidden></div>${h[h.length - 1].live ? '<p class="nw-note">Titik kosong ialah nombor bulan ini yang belum disimpan.</p>' : ""}`;
  const svg = host.firstChild, cross = $("cross"), tip = host.children[1];
  const show = i => {
    hover = i; if (i === null) { cross.setAttribute("visibility", "hidden"); tip.hidden = true; return; }
    const [x, y] = pts[i], ln = cross.firstChild, dot = cross.lastChild;
    ln.setAttribute("x1", x); ln.setAttribute("x2", x); dot.setAttribute("cx", x); dot.setAttribute("cy", y); cross.setAttribute("visibility", "visible");
    tip.innerHTML = `<b>${rm(h[i].net)}</b>${long(h[i].m)}${h[i].live ? " (belum disimpan)" : ""}`; tip.hidden = false;
    tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, x - tip.offsetWidth / 2)) + "px"; tip.style.top = (y > T + 70 ? y - tip.offsetHeight - 14 : y + 16) + "px";
  };
  const near = e => { const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W; let best = 0; pts.forEach((p, i) => { if (Math.abs(p[0] - x) < Math.abs(pts[best][0] - x)) best = i; }); show(best); };
  svg.addEventListener("pointermove", near); svg.addEventListener("pointerdown", near);
  svg.addEventListener("pointerleave", () => show(null)); svg.addEventListener("blur", () => show(null));
  svg.addEventListener("keydown", e => { const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!step) return; e.preventDefault(); show(hover === null ? pts.length - 1 : Math.max(0, Math.min(pts.length - 1, hover + step))); });
}

/* ---------- Imej 1080 x 1350 ---------- */
const INK = "#1a1a1a", MUTE = "#4b4b4b", HEAD = '"Bricolage Grotesque","Plus Jakarta Sans",sans-serif', BODY = '"Plus Jakarta Sans",sans-serif';
function slideList(r) {
  const out = [];
  if (r.A || r.D) out.push(["ringkas", slideNet]);
  if (r.A) out.push(["harta", (c, x) => slideParts(c, x, "a")]);
  if (r.D) out.push(["hutang", (c, x) => slideParts(c, x, "d")]);
  if (series().length > 1) out.push(["graf", slideChart]);
  return out;
}
const round = (c, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const rr = (c, x, y, w, h, r, fill, line) => { round(c, x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = INK; c.lineWidth = line; c.stroke(); } };
function text(c, t, x, y, size, o = {}) {
  const font = s => `${o.w || 800} ${s}px ${o.body ? BODY : HEAD}`; c.font = font(size);
  while (o.max && size > 18 && c.measureText(t).width > o.max) c.font = font(--size);
  c.fillStyle = o.fill || INK; c.textAlign = o.align || "left"; c.textBaseline = "alphabetic"; c.fillText(t, x, y); return c.measureText(t).width;
}
function frame(c, page, pages, title, sub) {
  c.fillStyle = "#fff6e5"; c.fillRect(0, 0, 1080, 1350); c.fillStyle = "rgba(26,26,26,.12)";
  for (let y = 20; y < 1350; y += 40) for (let x = 20; x < 1080; x += 40) { c.beginPath(); c.arc(x, y, 2.2, 0, 7); c.fill(); }
  rr(c, 72, 92, 960, 1130, 44, INK); rr(c, 60, 80, 960, 1130, 44, "#fff", 6);
  c.font = `800 34px ${BODY}`; const w = c.measureText("NILAI BERSIH").width + 56; rr(c, 110, 50, w, 64, 32, "#ff8fb1", 5); text(c, "NILAI BERSIH", 138, 94, 34, { body: 1 });
  if (demo) { rr(c, 770, 50, 200, 64, 32, "#ff9f4a", 5); text(c, "CONTOH", 870, 94, 34, { body: 1, align: "center" }); }
  text(c, title, 110, 222, 84, { max: 860 }); text(c, sub, 112, 280, 38, { body: 1, w: 700, fill: MUTE, max: 860 });
  text(c, "Kira korang punya: bajetmy.my/nilai-bersih", 72, 1296, 34, { body: 1 });
  for (let i = 0; i < pages; i++) rr(c, 1016 - (pages - i) * 30, 1274, 18, 18, 9, i === page ? INK : "rgba(26,26,26,.25)");
}
function pill(c, t, x, y, good) { c.font = `800 36px ${BODY}`; const w = c.measureText(t).width + 52; rr(c, x, y, w, 66, 33, good ? "#5fd39b" : "#ffc9d6", 5); text(c, t, x + 26, y + 46, 36, { body: 1 }); }
const growth = (now, old) => old > 0 ? Math.abs((now - old) / old * 100).toFixed(1).replace(/\.0$/, "") + "%" : "";
function slideNet(c, x) {
  const { r, hide } = x; frame(c, x.i, x.n, "Nilai bersih saya", long(r.now));
  rr(c, 118, 338, 860, 210, 30, INK); rr(c, 110, 330, 860, 210, 30, r.net < 0 ? "#ffc9d6" : "#ffd23f", 6);
  text(c, hide ? "RM ••••••" : rm(r.net), 540, 482, 136, { align: "center", max: 800 });
  const diff = r.prev ? r.net - r.prev.net : 0;
  if (diff) { const g = growth(r.net, r.prev.net); pill(c, `${arrow(diff)} ${hide ? g || (diff > 0 ? "Naik" : "Turun") : rm(Math.abs(diff))} sejak ${brief(r.prev.m)}`, 110, 588, diff > 0); }
  let y = diff ? 760 : 690;
  if (state.goal) {
    const pct = pctOf(r.net, state.goal);
    text(c, hide ? "Sasaran saya" : "Sasaran " + rm(state.goal), 110, y, 46, { max: 640 }); text(c, pct + "%", 970, y, 62, { align: "right" });
    rr(c, 110, y + 30, 860, 58, 29, "#fff", 6); if (pct) { c.save(); round(c, 113, y + 33, 854, 52, 26); c.clip(); c.fillStyle = "#5fd39b"; c.fillRect(113, y + 33, 854 * pct / 100, 52); c.restore(); }
    text(c, pct >= 100 ? "Sasaran dicapai" : hide ? `Lagi ${100 - pct}%` : `Lagi ${rm(state.goal - r.net)}`, 110, y + 146, 36, { body: 1, w: 700, fill: MUTE }); y += 200;
  }
  const cell = (cx, name, v) => { rr(c, cx, y, 420, 170, 26, "#fff6e5", 5); text(c, name, cx + 30, y + 62, 34, { body: 1, w: 700, fill: MUTE }); text(c, v, cx + 30, y + 130, 58, { max: 360 }); };
  const share = v => r.A ? Math.round(v / r.A * 100) + "%" : "0%";
  if (hide) { cell(110, "Boleh guna sekarang", share(r.liquid)); cell(550, "Hutang banding harta", r.A ? share(r.D) : "-"); } else { cell(110, "Harta", rm(r.A)); cell(550, "Hutang", rm(r.D)); }
}
function slideParts(c, x, k) {
  const { r, hide } = x, total = k === "a" ? r.A : r.D, list = rows(k, r).filter(v => v.v), old = r.prev && r.prev[k] ? total - sum(r.prev[k]) : 0;
  frame(c, x.i, x.n, k === "a" ? "Harta saya" : "Hutang saya", long(r.now));
  let y = 326;
  if (!hide) { c.font = `800 72px ${HEAD}`; const w = Math.min(600, c.measureText(rm(total)).width) + 56; rr(c, 116, y + 6, w, 104, 24, INK); rr(c, 110, y, w, 104, 24, "#ffd23f", 5); text(c, rm(total), 138, y + 78, 72, { max: 600 });
    if (old) text(c, `${arrow(old)} ${short(Math.abs(old))}`, 970, y + 70, 44, { body: 1, align: "right", fill: (k === "a") === old > 0 ? "#0b7a4f" : "#b3261e", max: 230 }); y += 150; }
  c.save(); round(c, 110, y, 860, 76, 20); c.clip(); c.fillStyle = INK; c.fillRect(110, y, 860, 76);
  const room = 860 - (list.length - 1) * 5; let px = 110;
  list.forEach((v, i) => { const w = i === list.length - 1 ? 970 - px : Math.max(4, room * v.v / total); c.fillStyle = HUE[v.i][0]; c.fillRect(px, y, w, 76); if (w > 92) text(c, v.pct, px + 16, y + 50, 34, { body: 1, fill: inkOn(HUE[v.i][0]) }); px += w + 5; });
  c.restore(); rr(c, 110, y, 860, 76, 20, null, 6); y += 104;
  const step = Math.min(126, (1190 - y) / list.length);
  list.forEach((v, i) => {
    const my = y + step * (i + .5); if (i) { c.strokeStyle = "rgba(26,26,26,.22)"; c.lineWidth = 3; c.setLineDash([10, 9]); c.beginPath(); c.moveTo(110, y + step * i); c.lineTo(970, y + step * i); c.stroke(); c.setLineDash([]); }
    rr(c, 112, my - 19, 38, 38, 11, HUE[v.i][0], 4); const w = text(c, v.name, 172, my + 14, 40, { body: 1, max: 400 }); text(c, v.pct, 172 + w + 16, my + 14, 32, { body: 1, w: 700, fill: MUTE });
    if (hide) return;
    const d = v.diff ? `${arrow(v.diff)} ${short(Math.abs(v.diff))}` : ""; text(c, rm(v.v), 970, my + (d ? 0 : 14), 38, { body: 1, align: "right", max: 290 });
    if (d) text(c, d, 970, my + 29, 25, { body: 1, align: "right", fill: (k === "a") === v.diff > 0 ? "#0b7a4f" : "#b3261e" });
  });
}
function slideChart(c, x) {
  const h = series(), s = scale(h), first = h[0], last = h[h.length - 1], { hide } = x, up = last.net - first.net, g = growth(last.net, first.net);
  frame(c, x.i, x.n, "Perjalanan saya", `${brief(first.m)} hingga ${brief(last.m)}`);
  if (up) pill(c, `${arrow(up)} ${hide ? g || (up > 0 ? "Naik" : "Turun") : rm(Math.abs(up)) + (g ? ` (${g})` : "")}`, 110, 322, up > 0);
  const L = hide ? 130 : 250, R = 940, T = 500, B = 1110, X = i => L + (i - s.x0) / (s.x1 - s.x0) * (R - L), Y = v => T + (s.hi - v) / (s.hi - s.lo) * (B - T);
  for (const t of s.ticks) { c.strokeStyle = t ? "rgba(26,26,26,.15)" : "rgba(26,26,26,.55)"; c.lineWidth = 2; c.beginPath(); c.moveTo(L, Y(t)); c.lineTo(970, Y(t)); c.stroke(); if (!hide) text(c, short(t), L - 20, Y(t) + 11, 30, { body: 1, w: 700, align: "right", fill: MUTE }); }
  for (const [i, t] of xLabels(s, R - L, 120)) text(c, t, X(i), 1160, 30, { body: 1, w: 700, align: "center", fill: MUTE });
  const path = () => { c.beginPath(); h.forEach((p, i) => c[i ? "lineTo" : "moveTo"](X(idx(p.m)), Y(p.net))); };
  path(); c.lineTo(X(s.x1), Y(0)); c.lineTo(X(s.x0), Y(0)); c.closePath(); c.fillStyle = "rgba(37,125,224,.14)"; c.fill();
  if (s.goal) { c.strokeStyle = MUTE; c.lineWidth = 3; c.setLineDash([14, 9]); c.beginPath(); c.moveTo(L, Y(s.goal)); c.lineTo(970, Y(s.goal)); c.stroke(); c.setLineDash([]); text(c, hide ? "Sasaran" : "Sasaran " + rm(s.goal), L + 6, Y(s.goal) - 16, 30, { body: 1, fill: MUTE }); }
  path(); c.strokeStyle = "#257de0"; c.lineWidth = 7; c.lineJoin = c.lineCap = "round"; c.stroke();
  const dot = (p, r) => { c.beginPath(); c.arc(X(idx(p.m)), Y(p.net), r, 0, 7); c.fillStyle = "#257de0"; c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 5; c.stroke(); };
  if (h.length <= 40) h.forEach(p => dot(p, 10)); dot(last, 17);
  if (!hide) text(c, rm(last.net), 975, Y(last.net) - 34, 46, { align: "right", max: 420 });
}

let timer = 0, visible = false, dirty = true;
function queueSlides() { dirty = true; clearTimeout(timer); if (visible) timer = setTimeout(drawSlides, 250); }
async function drawSlides() {
  try { await Promise.all([document.fonts.load(`800 40px ${HEAD}`), document.fonts.load(`800 40px ${BODY}`)]); } catch {}
  dirty = false; const r = calc(), list = slideList(r), host = $("slides"), names = { ringkas: "Ringkasan", harta: "Harta", hutang: "Hutang", graf: "Graf" };
  if (host.dataset.k !== list.map(v => v[0]).join()) {
    host.dataset.k = list.map(v => v[0]).join();
    host.innerHTML = list.length ? list.map(([k]) => `<figure><canvas width="1080" height="1350" data-k="${k}" role="img" aria-label="Imej ${names[k]}"></canvas><button type="button" class="nw-btn" data-dl="${k}">Muat turun ${names[k]}</button></figure>`).join("") : '<p class="nw-empty">Isi borang dulu. Imej untuk Instagram, Threads atau WhatsApp akan muncul di sini.</p>';
  }
  host.querySelectorAll("canvas").forEach((cv, i) => { const c = cv.getContext("2d"); c.clearRect(0, 0, 1080, 1350); list[i][1](c, { r, i, n: list.length, hide: $("hideRM").checked }); });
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
