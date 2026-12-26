// The page and the Python script must give the same answers.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const R = require("../docs/model.js");
const root = new URL("..", import.meta.url);
const window = {}; new Function("window", readFileSync(new URL("docs/data.js", root), "utf8"))(window);
const results = JSON.parse(readFileSync(new URL("results/results.json", root), "utf8"));
const Y = Object.keys(window.SEASONS), START = Date.UTC(2026, 10, 15), DAY = 864e5;
const idx = (m, d) => Math.round((Date.UTC(2027, m - 1, d) - START) / DAY);
const rows = y => { const v = window.SEASONS[y], o = []; for (let i = 0; i < v.length; i += 4) o.push([v[i] / 10, v[i + 1], v[i + 2] / 10, v[i + 3] / 10]); return o; };
const season = Object.fromEntries(Y.map(y => [y, rows(y)]));
const JAN1 = idx(1, 1);
function plan(shade, start, off, age = 40) {
  let f = 0, h = 0, n = 0; const p = { ...R.P, offset: off };
  for (const y of Y) { const c = new Map();
    for (let k = 0; k <= 90; k += 7) {
      const lay = JAN1 + k, from = shade ? Math.min(start, age ? lay + age : 1e9) : 1e9;
      if (!c.has(from)) c.set(from, R.sand(season[y], { shade, from }));
      const z = R.nest(c.get(from), season[y].length, lay, 0.45, p); f += z.female; h += z.hot3 >= 34; n++;
    } }
  return { female: 100 * f / n, too_hot: 100 * h / n };
}
test("every season has the same number of days", () => { for (const y of Y) assert.equal(season[y].length, 228); });
for (const [off, key, shade, m, d] of [[0, "none", 0, 1, 1], [0, "50@02-15", .5, 2, 15], [0, "50@03-15", .5, 3, 15], [1, "70@03-01", .7, 3, 1], [2, "70@02-01", .7, 2, 1]])
  test(`page matches Python: ${key} at ${off} C`, () => {
    const js = plan(shade, idx(m, d), off), py = results.plans[off === 0 ? "0" : String(off)][key];
    assert.ok(Math.abs(js.female - py.female) < 1.0, `female ${js.female} vs ${py.female}`);
    assert.ok(Math.abs(js.too_hot - py.too_hot) < 2.5, `too hot ${js.too_hot} vs ${py.too_hot}`);
  });
test("more shade means cooler sand and more males", () => {
  const a = plan(.3, JAN1, 0), b = plan(.7, JAN1, 0); assert.ok(b.female < a.female);
});
test("cloth added after sex is set does not change sex", () => {
  const s = season["2020"], lay = JAN1 + 45, open = R.nest(R.sand(s), 228, lay);
  const late = R.nest(R.sand(s, { shade: .7, from: lay + open.sexTo + 1 }), 228, lay);
  assert.ok(Math.abs(open.female - late.female) < 1e-9); assert.ok(late.hot3 < open.hot3);
});
test("50% female exactly at the pivot", () => assert.ok(Math.abs(R.female(R.P.pivot) - .5) < 1e-12));
