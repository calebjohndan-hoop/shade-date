import datetime as dt, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "model"))
import ridley as R

W = R.load_weather("chennai"); S = R.season(W, 2020)
LAY = dt.date(2020, 2, 15)

def flat(t, sun=0, wind=3, n=200):
    d = dt.date(2020, 1, 1); return [(d + dt.timedelta(i), t, sun, wind, 0.0) for i in range(n)]

def test_no_gaps_in_weather():
    for y in range(2008, 2027):
        days = [r[0] for r in R.season(W, y)]
        assert all((b - a).days == 1 for a, b in zip(days, days[1:]))

def test_steady_air_gives_steady_sand():
    p = dict(R.P, longwave=0, evap_max=0)
    out = R.sand(flat(30.0, n=2000), p=p)[-1][1]
    assert abs(out[8] - 30) < 0.05

def test_shade_cools_sand():
    a = R.at_depth(R.sand(S)[-60][1], .45); b = R.at_depth(R.sand(S, shade=.5)[-60][1], .45)
    assert 1 < a - b < 4

def test_deeper_sand_swings_less():
    swing = lambda z: (lambda v: max(v) - min(v))([R.at_depth(p, z) for _, p in R.sand(S)[30:]])
    assert swing(.3) > swing(1.0)

def test_hotter_nest_hatches_sooner_and_more_female():
    s = R.sand(S); a = R.nest(s, LAY); b = R.nest(s, LAY, p=dict(R.P, offset=2.0))
    assert b["days"] < a["days"] and b["female"] > a["female"]

def test_nests_finish_before_the_data_ends():
    for y in range(2008, 2027):
        assert R.nest(R.sand(R.season(W, y), shade=.7), dt.date(y, 4, 1))["done"]
