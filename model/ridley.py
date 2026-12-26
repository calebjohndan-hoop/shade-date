"""Sand-to-sex model for olive ridley nests (reference implementation).

daily weather -> sand temperature at nest depth -> nest temperature
-> development -> temperature while sex is being set -> share of females
"""
import csv, math, datetime as dt
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"

# Fixed physical constants (not fitted). Sources are in docs/METHOD.md
P = dict(
    absorb=0.5896,    # fitted to 31 Rushikulya nests
    longwave=60.0,    # W/m2 net heat lost to the sky
    h0=8.0, h1=3.0,   # W/m2/K, heat lost to air = h0 + h1 * wind(m/s)
    kappa=0.6e-6,     # m2/s thermal diffusivity of beach sand
    heatcap=1.4e6,    # J/m3/K
    wet_cap=20.0, evap_max=4.0,  # mm, mm/day
    met=3.5,          # C of egg-made heat at hatching, grows as progress^2
    k_dev=0.0009737, t0=11.162,  # fitted to 15 incubation times
    tsp=(1/3, 2/3),   # part of development when sex is set
    pivot=29.991, slope=1.3099,  # fitted to 9 sexed years at Rushikulya
    offset=0.0,       # C, correction from a thermometer reading at the site
)
DZ, NZ, DAY = 0.05, 60, 86400.0


def load_weather(site, cell="sea"):
    rows = []
    with open(DATA / f"era5_{cell}_cell_{site}.csv") as f:
        for r in csv.DictReader(f):
            rows.append((dt.date.fromisoformat(r["date"]), float(r["air_temp_c"]),
                         float(r["shortwave_mj_m2"]) / 0.0864, float(r["wind_10m_kmh"]) / 3.6,
                         float(r["rain_mm"])))
    return rows


def season(rows, year):
    """Weather from 15 Nov of the year before to 30 Jun of `year`."""
    a, b = dt.date(year - 1, 11, 15), dt.date(year, 6, 30)
    return [r for r in rows if a <= r[0] <= b]


def sand(rows, shade=0.0, shade_from=None, shade_to=None, p=P):
    """Daily sand temperature profile. shade = share of sunlight blocked."""
    k = p["kappa"] * p["heatcap"]
    T = [sum(r[1] for r in rows[:30]) / 30 + 2.0] * NZ
    wet, out = p["wet_cap"] / 2, []
    lam = p["kappa"] * DAY / DZ ** 2
    for day, ta, sw, u, rain in rows:
        on = shade > 0 and (shade_from is None or day >= shade_from) and (shade_to is None or day <= shade_to)
        s = shade if on else 0.0
        evap = p["evap_max"] * wet / p["wet_cap"]
        evap = min(evap, wet)
        wet = min(p["wet_cap"], max(0.0, wet + rain - evap))
        h = p["h0"] + p["h1"] * u
        te = ta + (p["absorb"] * (1 - s) * sw - p["longwave"] * (1 - s) - 28.4 * evap * (1 - 0.5 * s)) / h
        # half cell between surface and first node, in series with the air film
        g = 1 / (1 / h + (DZ / 2) / k)
        b0 = g * DAY / (p["heatcap"] * DZ)
        a = [0.0] * NZ; b = [0.0] * NZ; c = [0.0] * NZ; d = T[:]
        for i in range(NZ):
            up = lam if i else 0.0
            dn = lam if i < NZ - 1 else 0.0
            a[i], c[i], b[i] = -up, -dn, 1 + up + dn
        b[0] += b0; d[0] += b0 * te
        for i in range(1, NZ):
            m = a[i] / b[i - 1]; b[i] -= m * c[i - 1]; d[i] -= m * d[i - 1]
        T[-1] = d[-1] / b[-1]
        for i in range(NZ - 2, -1, -1):
            T[i] = (d[i] - c[i] * T[i + 1]) / b[i]
        out.append((day, T[:]))
    return out


def at_depth(profile, depth):
    x = depth / DZ - 0.5
    i = max(0, min(NZ - 2, int(x)))
    f = x - i
    return profile[i] * (1 - f) + profile[i + 1] * f


def nest(sand_days, lay, depth=0.45, p=P, stop=None):
    """Follow one nest from laying to hatching."""
    prog, temps, tsp_sum, tsp_w, log = 0.0, [], 0.0, 0.0, []
    for day, prof in sand_days:
        if day < lay:
            continue
        ts = at_depth(prof, depth) + p["offset"]
        tn = ts + p["met"] * prog ** 2
        r = max(0.0, p["k_dev"] * (min(tn, 33.5) - p["t0"]))
        lo, hi = p["tsp"]
        ov = max(0.0, min(prog + r, hi) - max(prog, lo))
        tsp_sum += ov * tn; tsp_w += ov
        temps.append(tn); log.append((day, ts, tn, prog))
        prog += r
        if stop is not None:
            if day >= stop: break
        elif prog >= 1: break
    done = prog >= 1
    tsp = tsp_sum / tsp_w if tsp_w > 0 else float("nan")
    return dict(mean=sum(temps) / len(temps), tsp=tsp, days=len(temps), done=done,
                female=female(tsp, p), late=max(temps), log=log)


def female(t, p=P):
    return 1 / (1 + math.exp(-p["slope"] * (t - p["pivot"])))
