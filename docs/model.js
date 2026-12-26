/* Sand-to-sex model for olive ridley nests. Browser twin of model/ridley.py.
   tests/parity.test.mjs checks that both give the same answers. */
(function (root) {
  const P = {
    absorb: 0.5896, longwave: 60, h0: 8, h1: 3, kappa: 0.6e-6, heatcap: 1.4e6,
    wetCap: 20, evapMax: 4, met: 3.5, kDev: 0.0009737, t0: 11.162,
    tspLo: 1 / 3, tspHi: 2 / 3, pivot: 29.991, slope: 1.3099, offset: 0
  };
  const DZ = 0.05, NZ = 60, DAY = 86400;

  // rows: [air C, sunlight W/m2, wind m/s, rain mm] per day, from 15 November.
  // cloth: {shade: 0..1, from: day index, to: day index}
  function sand(rows, cloth, p = P) {
    const k = p.kappa * p.heatcap, lam = p.kappa * DAY / (DZ * DZ), n = rows.length;
    let m30 = 0; for (let i = 0; i < 30; i++) m30 += rows[i][0];
    let T = new Float64Array(NZ).fill(m30 / 30 + 2);
    const out = new Float64Array(n * NZ), b = new Float64Array(NZ), d = new Float64Array(NZ);
    let wet = p.wetCap / 2;
    for (let j = 0; j < n; j++) {
      const [ta, sw, u, rain] = rows[j];
      const s = cloth && cloth.shade > 0 && j >= cloth.from && j <= (cloth.to ?? 1e9) ? cloth.shade : 0;
      const evap = Math.min(p.evapMax * wet / p.wetCap, wet);
      wet = Math.min(p.wetCap, Math.max(0, wet + rain - evap));
      const h = p.h0 + p.h1 * u;
      const te = ta + (p.absorb * (1 - s) * sw - p.longwave * (1 - s) - 28.4 * evap * (1 - 0.5 * s)) / h;
      const b0 = (1 / (1 / h + DZ / 2 / k)) * DAY / (p.heatcap * DZ);
      for (let i = 0; i < NZ; i++) { b[i] = 1 + (i ? lam : 0) + (i < NZ - 1 ? lam : 0); d[i] = T[i]; }
      b[0] += b0; d[0] += b0 * te;
      for (let i = 1; i < NZ; i++) { const m = -lam / b[i - 1]; b[i] -= m * -lam; d[i] -= m * d[i - 1]; }
      T[NZ - 1] = d[NZ - 1] / b[NZ - 1];
      for (let i = NZ - 2; i >= 0; i--) T[i] = (d[i] + lam * T[i + 1]) / b[i];
      out.set(T, j * NZ);
    }
    return out;
  }
  function atDepth(profile, j, depth) {
    const x = depth / DZ - 0.5, i = Math.max(0, Math.min(NZ - 2, Math.trunc(x))), f = x - i;
    return profile[j * NZ + i] * (1 - f) + profile[j * NZ + i + 1] * f;
  }
  const female = (t, p = P) => 1 / (1 + Math.exp(-p.slope * (t - p.pivot)));

  function nest(profile, nDays, lay, depth = 0.45, p = P) {
    let prog = 0, sum = 0, tw = 0, ts = 0, days = 0, sexFrom = null, sexTo = null, hot3 = -99, a = -99, b = -99;
    const temps = [];
    for (let j = lay; j < nDays && prog < 1; j++) {
      const tn = atDepth(profile, j, depth) + p.offset + p.met * prog * prog;
      const r = Math.max(0, p.kDev * (Math.min(tn, 33.5) - p.t0));
      const ov = Math.max(0, Math.min(prog + r, p.tspHi) - Math.max(prog, p.tspLo));
      if (ov > 0) { if (sexFrom === null) sexFrom = days; sexTo = days; }
      ts += ov * tn; tw += ov; sum += tn; temps.push(tn); days++; prog += r;
      if (days > 2) hot3 = Math.max(hot3, Math.min(a, b, tn));
      a = b; b = tn;
    }
    const tsp = ts / tw;
    return { mean: sum / days, tsp, days, female: female(tsp, p), hot3, sexFrom, sexTo, temps, done: prog >= 1 };
  }
  const api = { P, NZ, DZ, sand, atDepth, nest, female };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Ridley = api;
})(typeof window !== "undefined" ? window : globalThis);
