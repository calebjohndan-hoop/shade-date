(function () {
  "use strict";
  const R = window.Ridley, RES = window.RESULTS, $ = id => document.getElementById(id);
  const START = Date.UTC(2026, 10, 15), DAY = 864e5, N = 228, JAN1 = 47, SPAN = 151;
  const INK = "#10313A", SOFT = "#48646B", LINE = "#C9D6D8", COOL = "#0F6E84", HOT = "#B3245C", NET = "#2E6B41";
  const YEARS = Object.keys(window.SEASONS);
  const season = YEARS.map(y => { const v = window.SEASONS[y], o = []; for (let i = 0; i < v.length; i += 4) o.push([v[i] / 10, v[i + 1], v[i + 2] / 10, v[i + 3] / 10]); return o; });
  const M = ["January", "February", "March", "April", "May", "June"];
  const when = k => { const d = new Date(START + (JAN1 + Math.round(k)) * DAY); return d.getUTCDate() + " " + M[d.getUTCMonth()]; };
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length;

  // Sand runs are kept, because the same cloth date is asked for again and again.
  const store = new Map();
  function runs(shade, from) {
    if (!shade || from >= N) { shade = 0; from = 1e9; }
    const key = shade + "|" + from;
    if (!store.has(key)) { if (store.size > 260) store.clear(); store.set(key, season.map(s => R.sand(s, { shade, from }))); }
    return store.get(key);
  }
  const withOffset = off => Object.assign({}, R.P, { offset: off });

  /* ---------- 1. Beach ---------- */
  const st = { lay: 31, up: 45, shade: 0.5, off: 0 };
  const cv = $("beach"), g = cv.getContext("2d"), tile = document.createElement("canvas");
  tile.width = SPAN; tile.height = 24; const tg = tile.getContext("2d");
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  // Colour is centred on 30 °C, where about half the hatchlings are female.
  const RAMP = ["#0B5A72", "#56A5AC", "#F5E4B8", "#EC8F6C", "#B3245C"].map(hex);
  function heatColour(t) {
    const x = Math.max(0, Math.min(3.999, (t - 26) / 2)), i = Math.floor(x), f = x - i;
    return RAMP[i].map((c, k) => Math.round(c + (RAMP[i + 1][k] - c) * f));
  }
  let geo = {}, avg = null;
  function layout() {
    const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = r.width * dpr; cv.height = r.height * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const pad = Math.max(18, Math.min(70, r.width * 0.045)); geo = { w: r.width, h: r.height, l: pad, r: r.width - pad, sand: Math.round(r.height * 0.27), deep: 1.2, small: r.width < 640 };
  }
  const X = k => geo.l + (geo.r - geo.l) * k / SPAN, K = x => (x - geo.l) / (geo.r - geo.l) * SPAN;
  const Yd = d => geo.sand + (geo.h - geo.sand) * d / geo.deep;
  function text(s, x, y, o = {}) {
    g.font = `${o.w || 500} ${o.s || 15}px "Anek Latin",sans-serif`; g.textAlign = o.a || "left"; g.textBaseline = o.b || "alphabetic";
    if (o.halo) { g.lineWidth = 4; g.lineJoin = "round"; g.strokeStyle = o.halo; g.strokeText(s, x, y); } g.fillStyle = o.c || INK; g.fillText(s, x, y);
  }
  let one = null;
  function solve() {
    const from = JAN1 + st.up, S = runs(st.shade, from), p = withOffset(st.off);
    avg = new Float64Array(SPAN * R.NZ); for (const s of S) for (let j = 0; j < SPAN; j++) for (let i = 0; i < R.NZ; i++) avg[j * R.NZ + i] += s[(j + JAN1) * R.NZ + i] / S.length;
    const z = S.map(s => R.nest(s, N, JAN1 + st.lay, 0.45, p));
    const fs = z.map(q => q.female).sort((a, b) => a - b);
    one = { female: mean(fs), lo: fs[1], hi: fs[fs.length - 2], days: mean(z.map(q => q.days)), a: mean(z.map(q => q.sexFrom)), b: mean(z.map(q => q.sexTo)) + 1, hot: mean(z.map(q => q.hot3)), over: z.filter(q => q.hot3 >= 34).length };
  }
  function draw() {
    const { w, h, l, r, sand, small } = geo, im = tg.createImageData(SPAN, 24);
    for (let i = 0; i < 24; i++) for (let j = 0; j < SPAN; j++) { const c = heatColour(avg[j * R.NZ + i] + st.off), q = (i * SPAN + j) * 4; im.data[q] = c[0]; im.data[q + 1] = c[1]; im.data[q + 2] = c[2]; im.data[q + 3] = 255; }
    tg.putImageData(im, 0, 0);
    g.fillStyle = "#DCEAEE"; g.fillRect(0, 0, w, h);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
    g.drawImage(tile, 0, 0, 1, 24, 0, sand, l + 1, h - sand); g.drawImage(tile, SPAN - 1, 0, 1, 24, r - 1, sand, w - r + 1, h - sand); g.drawImage(tile, l, sand, r - l, h - sand);
    // months
    const mk = [0, 31, 59, 90, 120]; mk.forEach((k, i) => { g.fillStyle = "rgba(16,49,58,.28)"; g.fillRect(X(k), h - 26, 1, 26); text(small ? M[i].slice(0, 3) : M[i], X(k) + 7, h - 9, { s: 15, w: 600, halo: "rgba(255,255,255,.55)" }); });
    // cloth
    const cy = sand - 34;
    if (st.shade) {
      const x0 = X(st.up); g.fillStyle = NET; g.globalAlpha = 0.35 + st.shade * 0.75 > 1 ? 1 : 0.35 + st.shade * 0.75; g.fillRect(x0, cy, w - x0, 9); g.globalAlpha = 1;
      g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 1; g.beginPath(); const step = 13 - st.shade * 11; for (let x = x0; x < w; x += step) { g.moveTo(x, cy); g.lineTo(x + 5, cy + 9); } g.stroke();
      g.strokeStyle = INK; g.lineWidth = 2; for (let x = x0 + 1; x < w; x += Math.max(90, w / 9)) { g.beginPath(); g.moveTo(x, cy + 9); g.lineTo(x, sand); g.stroke(); }
      g.fillStyle = "#fff"; g.strokeStyle = NET; g.lineWidth = 3; g.beginPath(); g.arc(x0, cy + 4, 13, 0, 7); g.fill(); g.stroke();
      g.fillStyle = NET; g.beginPath(); g.moveTo(x0 - 8, cy + 4); g.lineTo(x0 - 3, cy - 1); g.lineTo(x0 - 3, cy + 9); g.moveTo(x0 + 8, cy + 4); g.lineTo(x0 + 3, cy - 1); g.lineTo(x0 + 3, cy + 9); g.fill();
      const right = x0 > w * 0.62; text(`Cloth up ${when(st.up)}`, x0 + (right ? -20 : 0), cy - 18, { s: small ? 16 : 18, w: 650, a: right ? "right" : "left" });
    } else text("No cloth", l, cy - 18, { s: 18, w: 650 });
    // nest
    const y = Yd(0.45), xa = X(st.lay), xb = X(st.lay + one.days), s0 = X(st.lay + one.a), s1 = X(st.lay + one.b), rr = small ? 13 : 17;
    g.fillStyle = "rgba(255,255,255,.82)"; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.roundRect(xa, y - rr, xb - xa, rr * 2, rr); g.fill(); g.stroke();
    const share = one.female, ww = s1 - s0; g.fillStyle = HOT; g.fillRect(s0, y - rr + 1, ww * share, rr * 2 - 2); g.fillStyle = COOL; g.fillRect(s0 + ww * share, y - rr + 1, ww * (1 - share), rr * 2 - 2);
    g.fillStyle = "#fff"; g.strokeStyle = INK; g.lineWidth = 2; for (const [dx, dy] of [[-5, 3], [5, 3], [0, -5]]) { g.beginPath(); g.arc(xa + rr + 4 + dx, y + dy, 5, 0, 7); g.fill(); g.stroke(); }
    const halo = "rgba(255,255,255,.7)"; text("sex is set here", (s0 + s1) / 2, y - rr - 9, { s: 15, w: 650, a: "center", halo });
    text(`laid ${when(st.lay)}`, xa + 2, y + rr + 20, { s: 15, w: 600, halo }); if (!small) text(`hatches about day ${Math.round(one.days)}`, xb, y + rr + 20, { s: 15, w: 600, a: "right", halo });
    if (!small) { // colour key
      const kx = r - 214, ky = h - 62, g2 = g.createLinearGradient(kx, 0, kx + 200, 0); for (let i = 0; i <= 10; i++) { const c = heatColour(26 + i * .8); g2.addColorStop(i / 10, `rgb(${c})`); }
      g.fillStyle = "rgba(255,255,255,.86)"; g.fillRect(kx - 14, ky - 26, 228, 56); g.fillStyle = g2; g.fillRect(kx, ky, 200, 9); text("Sand temperature", kx, ky - 8, { s: 14, w: 600 }); for (const [t, a] of [[26, "left"], [30, "center"], [34, "right"]]) text(t + " °C", kx + (t - 26) * 25, ky + 24, { s: 13, a });
    }
  }
  const TURTLE = '<svg viewBox="0 0 20 24" fill="currentColor"><ellipse cx="10" cy="13" rx="5.6" ry="7"/><circle cx="10" cy="4" r="2.6"/><path d="M5 9C2 8 .8 10 .4 13c2-1.400 3.500-1.800 4.800-1.600zM15 9c3-1 4.200 1 4.600 4-2-1.400-3.500-1.800-4.800-1.600zM5.500 18l-2.600 3.400 3.900-1.700zM14.500 18l2.600 3.400-3.900-1.700z"/></svg>';
  const brood = $("brood"); for (let i = 0; i < 100; i++) { const s = document.createElement("span"); s.innerHTML = TURTLE; brood.appendChild(s); }
  function say() {
    const f = Math.round(100 * one.female); [...brood.children].forEach((c, i) => c.className = i < f ? "is-f" : "is-m");
    $("say").innerHTML = `Of 100 hatchlings, about <span class="f">${f} are female</span> and <span class="m">${100 - f} are male</span>.`;
    $("heat").textContent = `Across 19 past seasons this nest ranged from ${Math.round(100 * one.lo)}% to ${Math.round(100 * one.hi)}% female. Its hottest three days averaged ${one.hot.toFixed(1)} °C, and it stayed at 34 °C or more for three days in ${one.over} of the 19.`;
    $("layOut").textContent = when(st.lay); $("upOut").textContent = st.shade ? when(st.up) : "no cloth"; $("offOut").textContent = Math.abs(st.off) < 0.05 ? "same as Odisha" : `${Math.abs(st.off).toFixed(1)} °C ${st.off > 0 ? "hotter" : "cooler"}`;
  }
  let q = 0; const refresh = () => { if (!q) q = requestAnimationFrame(() => { q = 0; solve(); draw(); say(); }); };
  $("lay").oninput = e => { st.lay = +e.target.value; refresh(); }; $("up").oninput = e => { st.up = +e.target.value; if (!st.shade) pickShade(0.5); refresh(); }; $("off").oninput = e => { st.off = +e.target.value; refresh(); };
  function pickShade(v) { st.shade = v; document.querySelectorAll('[name=shade]').forEach(r => r.checked = +r.value === v); }
  document.querySelectorAll('[name=shade]').forEach(r => r.onchange = () => { st.shade = +r.value; refresh(); });
  let grab = null, dx = 0;
  const pos = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.onpointerdown = e => { const [x, y] = pos(e); if (y < geo.sand + 6) { grab = "up"; if (!st.shade) pickShade(0.5); dx = Math.abs(x - X(st.up)) < 30 ? x - X(st.up) : 0; } else if (Math.abs(y - Yd(0.45)) < 60) { grab = "lay"; const a = X(st.lay), b = X(st.lay + one.days); dx = x > a - 20 && x < b + 20 ? x - a : 0; } else return; cv.setPointerCapture(e.pointerId); cv.classList.add("drag"); move(x); };
  function move(x) { const max = grab === "up" ? 120 : 90; st[grab] = Math.max(0, Math.min(max, Math.round(K(x - dx)))); $(grab).value = st[grab]; refresh(); }
  cv.onpointermove = e => { if (grab) move(pos(e)[0]); }; cv.onpointerup = cv.onpointercancel = () => { grab = null; cv.classList.remove("drag"); };
  window.addEventListener("resize", () => { layout(); draw(); later(); });

  /* ---------- 2. Date finder ---------- */
  const LAYS = Array.from({ length: 14 }, (_, i) => i * 7).filter(k => k <= 84);
  function plan(shade, start, off) { // start: days after 1 January, or null for no cloth. Any nest is covered at day 40 at the latest.
    const p = withOffset(off); let f = 0, h = 0, n = 0;
    for (const k of LAYS) { const from = start === null ? 1e9 : JAN1 + Math.min(start, k + 40), S = runs(start === null ? 0 : shade, from); for (const s of S) { const z = R.nest(s, N, JAN1 + k, 0.45, p); f += z.female; if (z.hot3 >= 34) h++; n++; } }
    return { female: 100 * f / n, hot: 100 * h / n };
  }
  function find(shade, off, goal) {
    const none = plan(0, null, off); if (none.female <= goal) return { none, start: null, kind: "late", at: plan(shade, 120, off) };
    const first = plan(shade, 0, off); if (first.female >= goal) return { none, start: 0, kind: first.female > goal + 3 ? "weak" : "ok", at: first };
    let a = 0, b = 95; const end = plan(shade, b, off); if (end.female <= goal) return { none, start: null, kind: "late", at: end };
    while (b - a > 1) { const m = (a + b) >> 1; if (plan(shade, m, off).female < goal) a = m; else b = m; }
    return { none, start: b, kind: "ok", at: plan(shade, b, off) };
  }
  const TA = ["ஜனவரி", "பிப்ரவரி", "மார்ச்", "ஏப்ரல்", "மே"];
  function finder() {
    const t = parseFloat($("temp").value), dep = parseFloat($("depth").value) / 100, d = $("when").value, big = $("big"), rule = $("rule"), gap = $("gap"), span = $("span"), edge = $("edge"), spots = Math.round(parseFloat($("spots").value)), body = document.querySelector("#cmp tbody");
    const day = d ? Math.round((Date.parse(d + "T00:00Z") - START) / DAY) - JAN1 : NaN; $("goalOut").textContent = $("goal").value + "%";
    const bad = !(t >= 20 && t <= 42) ? "Enter a sand temperature between 20 and 42 °C." : !(dep >= 0.2 && dep <= 0.8) ? "Enter a depth between 20 and 80 cm." : !(day >= 0 && day <= 150) ? "Choose a date between 1 January and 31 May 2027." : !(spots >= 1 && spots <= 20) ? "Enter how many spots you averaged, 1 to 20." : "";
    if (bad) { gap.textContent = ""; big.textContent = "Check the reading"; $("ta").textContent = ""; span.textContent = ""; edge.hidden = true; rule.textContent = bad; body.replaceChildren(); return; }
    const under = +$("under").value, S = runs(under, under ? JAN1 + Math.max(0, day - 14) : 1e9), exp = mean(S.map(s => R.atDepth(s, JAN1 + day, dep))), off = Math.max(-2, Math.min(4, t - exp));
    const shade = +$("cloth").value, goal = +$("goal").value, a = find(shade, off, goal), pc = Math.round(shade * 100);
    gap.textContent = `Your sand reads ${Math.abs(t - exp) < 0.05 ? "the same as" : Math.abs(t - exp).toFixed(1) + " °C " + (t > exp ? "hotter than" : "cooler than")} the model expects on that day (${exp.toFixed(1)} °C).`;
    let ta = "", now;
    if (a.kind === "late") { big.textContent = "Cover each nest on day 40"; rule.textContent = `Your sand is cool enough that ${pc}% cloth before a nest’s day 40 would push the season below ${goal}% female. After day 40 it only takes away heat.`; ta = "ஒவ்வொரு கூட்டையும் 40-ஆம் நாளில் நிழல் வலையால் மூடவும்."; now = "Cloth at nest day 40"; }
    else if (a.kind === "weak") { big.textContent = "1 January, and it won’t be enough"; rule.textContent = `Even from the first day, ${pc}% cloth leaves the season at about ${Math.round(a.at.female)}% female. ${shade < 0.7 ? "Try denser cloth, or" : "Ask a turtle biologist about"} watering the shaded sand: in a Costa Rican trial, shade with water cooled sand by about 4 °C at 45 cm, against about 2 °C for shade alone.`; ta = "ஜனவரி 1 முதல் நிழல் வலை போடவும். இது மட்டும் போதாது."; now = `${pc}% cloth from 1 January`; }
    else { const nm = when(a.start); big.textContent = `Cloth up on ${nm}`; rule.textContent = a.start > 40 ? "If a nest reaches its 40th day before then, cover that nest on day 40. Its sex is already set, and the cloth protects it through the hottest weeks." : "Keep it up until the last nest hatches."; const dd = new Date(START + (JAN1 + a.start) * DAY); ta = `நிழல் வலை போட வேண்டிய நாள்: ${TA[dd.getUTCMonth()]} ${dd.getUTCDate()}`; now = `${pc}% cloth from ${nm}`; }
    $("ta").textContent = ta; edge.hidden = false;
    // Spots on one beach differ by about 0.69 °C (31 Rushikulya nests), so the average of n spots is uncertain by 0.69 / sqrt(n).
    const se = RES.thermometer_spots.scatter_within_year / Math.sqrt(spots), end = o => { const x = find(shade, Math.max(-2, Math.min(4, o)), goal); return x.kind === "late" ? "day 40 of each nest" : when(x.start); }, e1 = end(off + se), e2 = end(off - se);
    span.textContent = e1 === e2 ? "" : `Likely range: ${e1} to ${e2}. Sand differs from spot to spot, and ${spots === 1 ? "one spot leaves" : spots + " spots leave"} about ${se.toFixed(1)} °C of doubt.${spots < 3 ? " Use three or more." : ""}`;
    const usual = plan(shade, 45, off), rows = [["No cloth", a.none], [`${pc}% cloth from 15 February`, usual], [now, a.at, 1]];
    body.replaceChildren(...rows.map(([n, v, c]) => { const tr = document.createElement("tr"); if (c) tr.className = "now"; const th = document.createElement("th"); th.scope = "row"; th.textContent = n; tr.append(th); for (const x of [v.female, v.hot]) { const td = document.createElement("td"); td.textContent = Math.round(x) + "%"; tr.append(td); } return tr; }));
    slide(off, shade, a.kind === "ok" && goal === 71 ? a.start : null);
  }
  let ft = 0; const later = () => { clearTimeout(ft); ft = setTimeout(finder, 60); };
  $("probe").addEventListener("input", later); $("probe").addEventListener("submit", e => e.preventDefault()); $("print").onclick = () => window.print();

  /* ---------- 3. Charts ---------- */
  const el = (n, a, t) => { const e = document.createElementNS("http://www.w3.org/2000/svg", n); for (const k in a) e.setAttribute(k, a[k]); if (t !== undefined) e.textContent = t; return e; };
  function frame(svg, W, H, x, y, xt, yt, xl, yl) {
    svg.replaceChildren(); for (const t of yt) { svg.append(el("line", { x1: x(xt[0][0]) - 6, x2: W - 12, y1: y(t[0]), y2: y(t[0]), stroke: LINE })); svg.append(el("text", { x: x(xt[0][0]) - 12, y: y(t[0]) + 5, "text-anchor": "end", "font-size": 14, fill: SOFT }, t[1])); }
    for (const t of xt) svg.append(el("text", { x: x(t[0]), y: H - 26, "text-anchor": "middle", "font-size": 14, fill: SOFT }, t[1]));
    svg.append(el("text", { x: (x(xt[0][0]) + W - 12) / 2, y: H - 5, "text-anchor": "middle", "font-size": 15, fill: INK }, xl)); svg.append(el("text", { x: 2, y: 16, "font-size": 15, fill: INK }, yl));
  }
  function slide(off, shade, start) {
    const svg = $("slide"), small = window.innerWidth < 640, W = small ? 400 : 760, H = 330, x = v => (small ? 78 : 92) + (v + 0.25) / 3 * (W - (small ? 90 : 120)), y = k => 46 + k / 92 * 226;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); frame(svg, W, H, x, y, (small ? [0, 1, 2] : [0, 0.5, 1, 1.5, 2, 2.5]).map(v => [v, v ? "+" + v + " °C" : "as Odisha"]), [[0, "1 Jan"], [31, "1 Feb"], [59, "1 Mar"], [90, "1 Apr"]], small ? "Extra heat in the hatchery’s sand" : "How much hotter the hatchery’s sand runs than the model", "Cloth goes up");
    svg.querySelectorAll("line").forEach(l => l.setAttribute("x1", small ? 58 : 74)); svg.querySelectorAll('text[text-anchor=end]').forEach(t => t.setAttribute("x", small ? 50 : 66));
    for (const [s, dash, lab] of [["50", "7 5", "50% cloth"], ["70", "", "70% cloth"]]) {
      const pts = Object.entries(RES.right_day[s]).filter(([, v]) => typeof v === "number").map(([o, v]) => [+o, v]).sort((a, b) => a[0] - b[0]);
      svg.append(el("polyline", { points: pts.map(p => x(p[0]) + "," + y(p[1])).join(" "), fill: "none", stroke: NET, "stroke-width": 4, "stroke-dasharray": dash, "stroke-linejoin": "round" }));
      const m = pts[s === "50" ? 1 : Math.floor(pts.length / 2)]; svg.append(el("text", { x: x(m[0]) + (s === "50" ? -12 : 14), y: y(m[1]) + (s === "50" ? 0 : 20), "text-anchor": s === "50" ? "end" : "start", "font-size": 17, "font-weight": 650, fill: NET }, lab));
    }
    if (start !== null && off > -0.25 && off < 2.75) { svg.append(el("circle", { cx: x(off), cy: y(start), r: 8, fill: HOT, stroke: "#fff", "stroke-width": 2 })); svg.append(el("text", { x: x(off) + 14, y: y(start) + 24, "font-size": 16, "font-weight": 650, fill: HOT }, "your reading")); }
  }
  function charts() {
    const W = 360, H = 330;
    { const x = v => 50 + (v - 26.5) / 7.5 * 298, y = v => 284 - (v - 26.5) / 7.5 * 254, s = $("f1"), t = [27, 29, 31, 33].map(v => [v, v]); frame(s, W, H, x, y, t, t, "Predicted nest average (°C)", "Measured (°C)"); s.append(el("line", { x1: x(26.7), y1: y(26.7), x2: x(33.8), y2: y(33.8), stroke: INK, "stroke-dasharray": "5 4" })); for (const n of RES.sand.nests) s.append(el("circle", { cx: x(n.predicted), cy: y(n.measured), r: 5, fill: COOL, "fill-opacity": .75, stroke: "#fff" })); }
    const pct = [0, 25, 50, 75, 100].map(v => [v / 100, v + "%"]);
    { const x = v => 56 + (v - 28.5) / 4.7 * 292, y = v => 284 - v * 250, s = $("f2"); frame(s, W, H, x, y, [29, 30, 31, 32, 33].map(v => [v, v]), pct, "Nest temperature that year (°C)", "Female"); s.querySelectorAll('text[text-anchor=end]').forEach(t => t.setAttribute("x", 44)); s.querySelectorAll("line").forEach(l => l.setAttribute("x1", 50)); let d = ""; for (let t = 28.6; t <= 33.2; t += .1) d += (d ? "L" : "M") + x(t).toFixed(1) + " " + y(R.female(t)).toFixed(1); s.append(el("path", { d, fill: "none", stroke: INK, "stroke-width": 2.5 })); RES.sex_curve.points.forEach((p, i) => { s.append(el("circle", { cx: x(p[0]), cy: y(p[1]), r: 6, fill: HOT, stroke: "#fff" })); const yr = RES.sex_curve.years[i], left = [2015, 2014, 2020].includes(yr), up = yr === 2015; s.append(el("text", { x: x(p[0]) + (yr === 2015 ? 10 : left ? -10 : 10), y: y(p[1]) + (yr === 2011 ? -5 : yr === 2015 ? 4 : yr === 2020 ? -8 : 5), "text-anchor": left && yr !== 2015 ? "end" : "start", "font-size": 13, fill: INK }, yr)); }); }
    { const x = v => 56 + v * 280, y = v => 284 - v * 250, s = $("f3"); frame(s, W, H, x, y, pct, pct, "Predicted from weather alone, female", "Sexed, female"); s.querySelectorAll('text[text-anchor=end]').forEach(t => t.setAttribute("x", 44)); s.append(el("line", { x1: x(0), y1: y(0), x2: x(1), y2: y(1), stroke: INK, "stroke-dasharray": "5 4" })); for (const r of RES.weather_only_sex_test.rows) { s.append(el("rect", { x: x(r[1]) - 5, y: y(r[2]) - 5, width: 10, height: 10, fill: SOFT, stroke: "#fff" })); const lf = [2012, 2020, 2018].includes(r[0]); s.append(el("text", { x: x(r[1]) + (lf ? -9 : 9), y: y(r[2]) + 5, "text-anchor": lf ? "end" : "start", "font-size": 13, fill: INK }, r[0])); } }
  }
  function trials() {
    const W = 470, H = 400, s = $("f4"), x = v => 52 + v / 2 * 400, y = v => 350 - v / 2 * 318, t = [0, .5, 1, 1.5, 2].map(v => [v, v]);
    frame(s, W, H, x, y, t, t, "Cooling the model predicts (°C)", "Cooling measured (°C)"); s.append(el("line", { x1: x(0), y1: y(0), x2: x(2), y2: y(2), stroke: INK, "stroke-dasharray": "5 4" }));
    for (const r of RES.cloth_trials.rows) { const X = x(r.predicted), Y = y(r.measured);
      if (r.site === "playa_grande") s.append(el("circle", { cx: X, cy: Y, r: 6, fill: COOL, "fill-opacity": .8, stroke: "#fff" }));
      else if (r.site === "ascension") s.append(el("rect", { x: X - 6, y: Y - 6, width: 12, height: 12, fill: NET, stroke: "#fff" }));
      else s.append(el("path", { d: `M${X} ${Y - 9}l9 9-9 9-9-9z`, fill: HOT, stroke: "#fff" })); }
    const lab = (X, Y, c, m, a) => s.append(el("text", { x: X, y: Y, "font-size": 15, "font-weight": 650, fill: c, "text-anchor": a || "start" }, m));
    lab(x(.53), y(1.9) + 5, HOT, "Queensland"); lab(x(1.02), y(.72), COOL, "Costa Rica"); lab(x(.9), y(.45), NET, "Ascension Island");
  }
  function boot() { layout(); solve(); draw(); say(); charts(); trials(); finder(); }
  boot(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { layout(); draw(); });
})();
