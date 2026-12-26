"""Tests the cloth part of the model on three field trials it was never fitted to, and the thermometer
correction on the 31 Rushikulya nests. Adds both to results/results.json. Run after run_all.py."""
import csv, itertools, json, math, sys, datetime as dt
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import ridley as R

ROOT = Path(__file__).resolve().parent.parent
day = dt.date.fromisoformat
rmse = lambda e: math.sqrt(sum(x * x for x in e) / len(e))

def reach(x0, x1, y0, y1, d):
    """Share of the full cooling that reaches depth d (m) under a finite rectangle of shade.
    Steady heat flow in deep sand: the solid angle of the shaded patch divided by 2 pi. Nothing is fitted."""
    f = lambda a, b: math.atan(a * b / (d * math.sqrt(a * a + b * b + d * d)))
    return (f(x1, y1) - f(x0, y1) - f(x1, y0) + f(x0, y0)) / (2 * math.pi)

def cover(w, l, d, margin=None, n=9):
    """Middle of the cloth, or the average over spots at least `margin` metres inside its edge."""
    if margin is None: return reach(-w / 2, w / 2, -l / 2, l / 2, d)
    g = lambda a: [margin + (a - 2 * margin) * i / (n - 1) for i in range(n)]
    return sum(reach(-x, w - x, -y, l - y, d) for x in g(w) for y in g(l)) / n ** 2

def cooling(site, blocked, start, end, depth, p, sun=1.0):
    """Average cooling at `depth` if the cloth covered the whole beach from `start`."""
    W = [(a, b, c * sun, u, r) for a, b, c, u, r in R.load_weather(site) if start - dt.timedelta(75) <= a <= end]
    A, B = R.sand(W, p=p), R.sand(W, shade=blocked, shade_from=start, p=p)
    q = [R.at_depth(x[1], depth) - R.at_depth(y[1], depth) for x, y in zip(A, B) if x[0] >= start]
    return sum(q) / len(q)

def trials(p):
    out = []
    for r in csv.DictReader(open(R.DATA / "cloth_trials.csv")):
        s, w, l, z = float(r["sun_blocked"]), float(r["cover_w_m"]), float(r["cover_l_m"]), float(r["depth_m"])
        # Mon Repos: trees cut the sun on open sand to 22.9 of 26.9 MJ/m2 a day (Wood and others 2014)
        full = cooling(r["site"], s, day(r["start"]), day(r["end"]), z, p, 22.9 / 26.9 if r["site"] == "mon_repos" else 1.0)
        g = cover(w, l, z, float(r["edge_margin_m"]) if r["edge_margin_m"] else None)
        out.append(dict(site=r["site"], season=r["season"], blocked=s, depth=z, measured=float(r["cooling_c"]), predicted=round(full * g, 3), full_cover=round(full, 3), size_factor=round(g, 3)))
    return out

def spots(nests):
    """If the average gap of m nests corrects the others laid that year, how far off are the others?"""
    Y, out = {}, []
    for n in nests: Y.setdefault(n["year"], []).append(n["measured"] - n["predicted"])
    within = math.sqrt(sum(sum((x - sum(v) / len(v)) ** 2 for x in v) for v in Y.values()) / sum(len(v) - 1 for v in Y.values()))
    for m in (1, 2, 3, 4):
        a, b = [], []
        for v in Y.values():
            for i in range(len(v)):
                for c in itertools.combinations([x for j, x in enumerate(v) if j != i], m):
                    a.append(v[i]); b.append(v[i] - sum(c) / m)
        out.append(dict(spots=m, uncorrected=rmse(a), corrected=rmse(b)))
    return dict(scatter_within_year=within, by_spots=out)

if __name__ == "__main__":
    f = ROOT / "results/results.json"; o = json.loads(f.read_text())
    p = dict(R.P, **{k: tuple(v) if isinstance(v, list) else v for k, v in o["params"].items()})
    T = trials(p); e = lambda k: [t["predicted"] - t["measured"] for t in T if k(t)]
    o["cloth_trials"] = dict(rows=T, rmse_all=rmse(e(lambda t: True)), rmse_costa_rica=rmse(e(lambda t: t["site"] == "playa_grande")),
        rmse_costa_rica_ascension=rmse(e(lambda t: t["site"] != "mon_repos")), bias_costa_rica=sum(e(lambda t: t["site"] == "playa_grande")) / 12,
        edge={str(m): .5 + math.atan(m / .45) / math.pi for m in (0, .5, 1, 2)})
    o["thermometer_spots"] = spots(o["sand"]["nests"])
    f.write_text(json.dumps(o, indent=1, default=float))
    for t in T: print(t)
    print({k: v for k, v in o["cloth_trials"].items() if k != "rows"}); print(o["thermometer_spots"])
