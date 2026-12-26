"""Packs the Chennai weather and the results the page needs into docs/data.js."""
import json, sys, datetime as dt
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import ridley as R
root = Path(__file__).resolve().parent.parent
rows = R.load_weather("chennai")
S = {}
for y in range(2008, 2027):
    v = []
    for d, ta, sw, u, rain in R.season(rows, y):
        if (d.month, d.day) == (2, 29): continue   # keep every season the same length
        v += [round(ta * 10), round(sw), round(u * 10), round(rain * 10)]
    S[y] = v
o = json.loads((root / "results/results.json").read_text())
keep = {k: o[k] for k in ("sand", "sex_curve", "weather_only_sex_test", "check_2019", "plans", "by_lay_week", "right_day", "target", "cloth_trials", "thermometer_spots")}
(root / "docs/data.js").write_text("window.SEASONS=" + json.dumps(S, separators=(",", ":")) + ";\nwindow.RESULTS=" + json.dumps(keep, separators=(",", ":")) + ";\n")
