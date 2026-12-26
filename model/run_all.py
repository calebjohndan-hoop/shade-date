"""Fits the model, tests it, and writes every number quoted in the docs to results/results.json.
Run: python model/run_all.py   (needs numpy and scipy, takes about a minute)"""
import csv, json, sys, datetime as dt
from pathlib import Path
import numpy as np
from scipy.optimize import minimize, minimize_scalar
from scipy.special import expit
sys.path.insert(0, str(Path(__file__).resolve().parent))
import ridley as R

D = R.DATA
read = lambda f: list(csv.DictReader(open(D / f)))
rmse = lambda x: float(np.sqrt(np.mean(np.square(x))))
day = dt.date.fromisoformat
out = {}

# 1. How fast eggs develop: 1/days = k (T - t0)
inc = read("incubation_days.csv")
T = np.array([float(r["mean_nest_temp_c"]) for r in inc]); d = np.array([float(r["days"]) for r in inc])
k, b = np.polyfit(T, 1 / d, 1)
base = dict(R.P, k_dev=k, t0=-b / k)
out["development"] = dict(k=k, t0=-b / k, n=len(d), rmse_days=rmse(1 / (k * T + b) - d))

# 2. Sand model: one fitted number (how much sunlight becomes heat), 31 nests, 9 years
N = read("rushikulya_nest_temps.csv")
for r in N:
    r["s"], r["e"], r["y"], r["T"] = day(r["start"]), day(r["end"]), int(r["year"]), float(r["mean_nest_temp_c"])
yrs = np.array([r["y"] for r in N]); obs = np.array([r["T"] for r in N])
alt = np.array([float(r["alt_reading_c"] or r["T"]) for r in N])
def predict(p, nests, W):
    S = {y: R.sand(R.season(W, y), p=p) for y in {r["y"] for r in nests}}
    return np.array([R.nest(S[r["y"]], r["s"], .45, p, stop=r["e"])["mean"] for r in nests])
def fit(p, mask, o, W):
    sub = [r for r, m in zip(N, mask) if m]
    return minimize_scalar(lambda a: np.sum((predict(dict(p, absorb=a), sub, W) - o[mask]) ** 2),
                           bounds=(.3, .9), method="bounded", options=dict(xatol=1e-4)).x
def held_out(p, o, W):
    cv = np.zeros(len(N))
    for y in np.unique(yrs):
        m = yrs != y
        cv[~m] = predict(dict(p, absorb=fit(p, m, o, W)), [r for r in N if r["y"] == y], W)
    return cv
doy = np.array([(r["s"] - dt.date(r["y"], 1, 1)).days + (r["e"] - r["s"]).days / 2 for r in N])
def held_out_date(o):
    cv = np.zeros(len(N))
    for y in np.unique(yrs):
        m = yrs != y; cv[~m] = np.polyval(np.polyfit(doy[m], o[m], 1), doy[~m])
    return cv
WR, WC = R.load_weather("rushikulya"), R.load_weather("chennai")
WRL, WCL = R.load_weather("rushikulya", "land"), R.load_weather("chennai", "land")
everyone = np.ones(len(N), bool)
a = fit(base, everyone, obs, WR); PP = dict(base, absorb=a)
fitted, cv = predict(PP, N, WR), held_out(base, obs, WR)
cv_alt, cv_land = held_out(base, alt, WR), held_out(base, obs, WRL)
out["sand"] = dict(absorb=a, n=len(N), years=len(set(yrs)), rmse_fit=rmse(fitted - obs), rmse_held_out=rmse(cv - obs),
    bias_held_out=float(np.mean(cv - obs)), r=float(np.corrcoef(fitted, obs)[0, 1]),
    rmse_date_only=rmse(held_out_date(obs) - obs), rmse_mean_only=rmse(np.array([obs[yrs != y].mean() for y in yrs]) - obs),
    rmse_held_out_alt_reading=rmse(cv_alt - alt), rmse_date_only_alt=rmse(held_out_date(alt) - alt),
    rmse_held_out_land_cell=rmse(cv_land - obs),
    nests=[dict(year=int(y), lay=str(r["s"]), measured=float(o), predicted=round(float(c), 2)) for y, r, o, c in zip(yrs, N, obs, cv)])

# 3. Sex curve: nine years of sexed hatchlings at Rushikulya
sr = read("rushikulya_sex_ratio.csv")
F = np.array([float(r["pct_female"]) / 100 for r in sr]); TF = np.array([float(r["nest_temp_c_read_from_figure"]) for r in sr])
curve = lambda t, f, x0=(30, 1.5): minimize(lambda q: np.sum((expit(q[1] * (t - q[0])) - f) ** 2), x0, method="Nelder-Mead").x
pv, sl = curve(TF, F); rng = np.random.default_rng(1); boot = []
while len(boot) < 400:
    i = rng.integers(0, 9, 9)
    if np.ptp(TF[i]) >= .8: boot.append(curve(TF[i], F[i], (pv, sl)))
boot = np.array(boot); PP.update(pivot=pv, slope=sl)
out["sex_curve"] = dict(pivot=pv, slope=sl, pivot_95=list(np.percentile(boot[:, 0], [2.5, 97.5])),
    slope_95=list(np.percentile(boot[:, 1], [2.5, 97.5])), rmse=rmse(expit(sl * (TF - pv)) - F), r=float(np.corrcoef(TF, F)[0, 1]),
    mean_female=float(F.mean()), points=[[float(t), float(f)] for t, f in zip(TF, F)], years=[int(r["year"]) for r in sr])

# 4. Harder test: weather and nesting dates alone against the sexed years
H = []
for r in read("arribada_dates.csv"):
    y = int(r["year"]); S = R.sand(R.season(WR, y), p=PP)
    H.append((y, float(np.mean([R.nest(S, day(x), .45, PP)["female"] for x in r["lay_dates"].split(";")])), float(F[[int(q["year"]) for q in sr].index(y)])))
h = np.array(H)
loo = np.array([np.delete(h[:, 2], i).mean() for i in range(len(h))])
out["weather_only_sex_test"] = dict(years=len(h), r=float(np.corrcoef(h[:, 1], h[:, 2])[0, 1]), rmse=rmse(h[:, 1] - h[:, 2]),
    rmse_guess_average=rmse(loo - h[:, 2]), rows=[[int(q[0]), round(q[1], 3), q[2]] for q in H])

# 5. 2019 check at two hatcheries nobody fitted
lays = [dt.date(2019, 1, 15) + dt.timedelta(7 * i) for i in range(11)]
def site(W, **kw):
    S = R.sand(R.season(W, 2019), p=PP, **kw); m = [R.nest(S, L, .32, PP)["mean"] for L in lays]
    return dict(mean=float(np.mean(m)), lo=float(min(m)), hi=float(max(m)))
cloth = dict(shade_from=dt.date(2019, 2, 15), shade_to=dt.date(2019, 5, 31))
out["check_2019"] = dict(rushikulya=dict(measured=30.52, nests=9, model=site(WR)),
    chennai=dict(measured=33.06, nests=7, model_no_cloth=site(WC), model_cloth_20=site(WC, shade=.2, **cloth), model_cloth_50=site(WC, shade=.5, **cloth)))

# 6. Chennai: what a shade-up date does over 19 past seasons
YEARS = list(range(2008, 2027)); LAYS = list(range(0, 91, 7)); AGE = 40
hot = lambda z: max(min(q[2] for q in z["log"][i:i + 3]) for i in range(len(z["log"]) - 2)) >= 34
def plan(p, shade, start, off=0., W=WC, years=YEARS, lays=LAYS, age=AGE, depth=.45, cache={}):
    """start: (month, day), 'none', or None for age rule only. Cloth goes on at start or at nest day `age`, whichever is first."""
    q = dict(p, offset=off); f, h = [], []
    for y in years:
        for j in lays:
            L = dt.date(y, 1, 1) + dt.timedelta(j)
            s = None if start == "none" else min([dt.date(y, *start)] + ([L + dt.timedelta(age)] if age else []))
            key = (id(W), y, shade if s else 0, s, p["absorb"], p["h1"], p["kappa"], p["longwave"], p["evap_max"])
            if key not in cache:
                cache[key] = R.sand(R.season(W, y), shade=shade if s else 0, shade_from=s, p=p)
            z = R.nest(cache[key], L, depth, q); f.append(z["female"]); h.append(hot(z))
    f = np.array(f)
    return dict(female=float(100 * f.mean()), too_hot=float(100 * np.mean(h)), one_sex=float(100 * np.mean((f > .95) | (f < .05))))
STARTS = [(1, 1), (1, 15), (2, 1), (2, 15), (3, 1), (3, 15)]
out["plans"] = {str(o): dict(none=plan(PP, 0, "none", o),
    **{f"{int(100 * s)}@{m:02d}-{d_:02d}": plan(PP, s, (m, d_), o) for s in (.5, .7) for m, d_ in STARTS}) for o in (-1, -.5, 0, .5, 1, 1.5, 2, 2.5)}
out["mid_february_no_age_rule_50"] = plan(PP, .5, (2, 15), age=None)
by_lay = lambda s, st: [plan(PP, s, st, lays=[j])["female"] for j in LAYS]
out["by_lay_week"] = dict(lay=[str(dt.date(2027, 1, 1) + dt.timedelta(j)) for j in LAYS], none=by_lay(0, "none"), cloth50_all=by_lay(.5, (1, 1)), cloth50_feb15=by_lay(.5, (2, 15)), cloth50_mar15=by_lay(.5, (3, 15)))

# 7. Date that lands on the wild average (71 % female) for each degree of offset
target = 100 * float(F.mean())
def right_day(p, shade, off, **kw):
    g = list(range(0, 85, 7)); v = [plan(p, shade, ((dt.date(2027, 1, 1) + dt.timedelta(x)).month, (dt.date(2027, 1, 1) + dt.timedelta(x)).day), off, years=YEARS[::2], lays=LAYS[::2], **kw)["female"] for x in g]
    if v[0] >= target: return None if v[0] > target + 3 else 0.
    for i in range(1, len(g)):
        if v[i] >= target: return float(g[i - 1] + 7 * (target - v[i - 1]) / (v[i] - v[i - 1]))
    return "later"
out["target"] = target
out["right_day"] = {str(int(100 * s)): {str(o): right_day(PP, s, o) for o in np.arange(-.5, 3.01, .25)} for s in (.5, .7)}

# 8. Does the story survive other choices?
rob = {}
for name, ch, w in [("main", {}, 0), ("egg heat low", dict(met=2.), 0), ("egg heat high", dict(met=5.4), 0), ("wind cooling low", dict(h1=2.), 0),
                    ("wind cooling high", dict(h1=5.), 0), ("sand conducts less", dict(kappa=.4e-6), 0), ("sand conducts more", dict(kappa=.9e-6), 0),
                    ("less sky cooling", dict(longwave=40.), 0), ("more sky cooling", dict(longwave=80.), 0), ("no evaporation", dict(evap_max=0.), 0),
                    ("lab sex curve", dict(pivot=29.4, slope=3.), 0), ("land weather cell", {}, 1)]:
    wr, wc = (WRL, WCL) if w else (WR, WC)
    p = dict(PP, **ch); p["absorb"] = fit(p, everyone, obs, wr)
    kw = dict(W=wc, years=YEARS[::2], lays=LAYS[::2], cache={})
    q = {n: plan(p, s, st, age=ag, **kw) for n, s, st, ag in (("none", 0, "none", None), ("feb15", .5, (2, 15), None), ("mar15_or_day40", .5, (3, 15), 40))}
    one = plan(p, .7, (3, 1), 1.0, **kw)["female"], plan(p, .7, (1, 29), 2.0, **kw)["female"]
    rob[name] = dict(absorb=p["absorb"], plans=q, cloth70_plus1C_1Mar=one[0], cloth70_plus2C_29Jan=one[1])
out["robustness"] = rob
out["params"] = {k_: (list(v) if isinstance(v, tuple) else float(v)) for k_, v in PP.items()}
(Path(__file__).resolve().parent.parent / "results" / "results.json").write_text(json.dumps(out, indent=1, default=float))
print(json.dumps({k_: v for k_, v in out.items() if k_ not in ("robustness", "plans")}, default=float)[:200])
