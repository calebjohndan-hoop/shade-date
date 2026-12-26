# Shade Date

**When should a turtle hatchery put up its shade cloth?**

After the sex of the nest is set. In sand like Odisha's, that means 15 March, or a nest's 40th day if that comes first. Compared with 50% cloth from 15 February, the season goes from 46% to 63% female, and overheated nests only rise from 6% to 9%. Each extra degree in the sand moves the date about a month earlier, so measure your own sand first.

Live tool: https://calebjohndan-hoop.github.io/shade-date/

![Dragging the cloth: the sand cools under it and the share of females changes](images/demo.gif)

## The problem

Chennai's hatcheries move olive ridley eggs to fenced pens and cover them with shade cloth, because nests that stay above about 34 °C lose more embryos. But a sea turtle's sex is set by nest temperature during the middle third of incubation. Cloth that saves the eggs can also turn a season male, and leaving it off turns the season female. I found no published date for a hatchery to follow.

## What it found

| Plan (50% cloth, sand like Odisha's) | Female | Nests overheated |
|---|---|---|
| No cloth | 72% | 67% |
| Cloth from 15 February | 46% | 6% |
| Cloth from 15 March, or on a nest's 40th day if sooner | 63% | 9% |

Averages over 19 past Chennai seasons, with nests laid evenly from 1 January to 26 March. The first two rows apply to every nest, with no day 40 rule.

1. **Late cloth keeps nearly all the cooling.** The hottest weeks come after sex is set, so cloth on day 40 protects the eggs and leaves the sex alone. A [2020 trial in Costa Rica](https://doi.org/10.1007/s11027-020-09932-3) reached the same advice from field data: shade only in the last third.
2. **One degree moves the date by about a month.** To land on 71% female (the wild average at Rushikulya), each extra degree of sand brings the date forward by 31 to 34 days with 70% cloth and about 42 days with 50% cloth.
3. **Chennai may be hotter than the model.** The one published study there (7 nests, 2019) ran 1 to 3 °C above the prediction. So the tool asks for a reading instead of giving everyone the same date.

## How it works

```
daily weather -> sand temperature at every depth -> nest temperature -> egg development
              -> temperature while sex is set -> share of females
```

- **Sand:** heat flow through 3 m of sand, driven by air temperature, sunlight, wind and rain. One number is fitted to data.
- **Eggs:** development speeds up with heat, fitted to 15 incubation times. Eggs add their own heat as they grow.
- **Sex:** a curve fitted to nine years of sexed hatchlings from Rushikulya, Odisha.
- **Your reading:** the gap between your thermometers and the model shifts every nest by the same amount. Average three spots: with 31 logged nests standing in for thermometers, correcting from one made the others slightly worse (0.89 to 0.94 °C) and correcting from three made them better (0.81 to 0.68 °C).

The page runs the whole model in the browser, about 0.4 ms per season. `model/ridley.py` is the reference version and the tests check that both agree. The equations and constants are in [METHOD.md](METHOD.md).

## How well it does

| Test | Result |
|---|---|
| 31 nest temperatures, each year predicted without its own data | misses by 0.90 °C. A plain calendar trend misses by 0.88 °C |
| Rushikulya hatchery 2019, kept out of the sand fit | 30.5 °C measured, 30.5 °C predicted |
| Elliot's Beach, Chennai 2019, kept out of the sand fit | 33.1 °C measured under cloth, 30.4 °C predicted with 50% cloth, 31.9 °C with none |
| Cooling under shade cloth, Costa Rica, 12 comparisons, nothing refitted | misses by 0.11 °C |
| Same, Ascension Island, two beaches | 0.8 °C predicted, 0.9 and 0.5 °C measured |
| Same, Queensland, Australia | 0.5 °C predicted, 1.9 °C measured. A clear miss |
| Sex curve on its nine years | misses by 12 points |
| Sex ratio from weather and nesting dates alone, 8 years | misses by 22 points. Guessing the average misses by 27 |

The 2019 laying dates weren't published, so those two predictions average weekly dates from 15 January to 26 March.

On an open beach in Odisha the physics is no better than a calendar. It is needed because a calendar can't say what cloth does or use a thermometer reading.

The Chennai miss isn't solved. Weak cloth alone doesn't explain it, because the model averages 1.1 °C too low there even with no cloth at all. Hotter sand or late laying dates could cover the rest, and the study doesn't give those dates. That is what the thermometers are for.

## Run it

```bash
# the page
python3 -m http.server --directory docs 8000    # then open http://localhost:8000

# the science
pip install -r requirements.txt
python model/run_all.py          # writes every number above to results/results.json
python model/cloth_test.py       # tests the cloth on three field trials
python model/make_site_data.py   # repacks the data for the page

# the tests
python -m pytest -q
node --test tests/parity.test.mjs
```

No keys, no accounts and no build step.

## Files

| Path | What it holds |
|---|---|
| `docs/` | The web page (GitHub Pages serves this folder) |
| `model/` | Reference model, analysis script, data packer |
| `data/` | Weather, shade trials, nest temperatures, sex ratios, incubation times. Sources in [data/README.md](data/README.md) |
| `results/results.json` | Every number quoted here |
| `tests/` | 8 Python tests and 9 page tests |
| `METHOD.md` | Equations, choices, robustness, limits |
| `shade-date-brief.pdf` | Four-page research brief |

## Limits

- No hatchery has tried these dates. Decisions belong to the Forest Department and turtle biologists.
- Lab data for Indian olive ridleys (31 embryos) turns female at a lower temperature than the field curve. Using it acts like sand 1 to 1.5 °C hotter, so dates move earlier.
- A thermometer that is off by 0.5 °C moves the date by about two weeks.
- The overheated count depends on how much heat the eggs make, which nobody has measured in Chennai.
- The cloth part was right in tropical Costa Rica, close on one of two Ascension beaches and wrong in Queensland. No trial has been run in India.
- Spots on one beach differ by about 0.7 °C, so the tool gives a range of dates as well as one date.

## Built for BioDiscovery 2026

Made by Caleb John Daniel Balakumar, 26 December 2026. **AI disclosure:** I wrote the project brief: public data only, every claim sourced, limits stated. Claude (Anthropic) did much of the work under it. It searched the literature, proposed the question, wrote the model, the page and the tests, and drafted the text. The Tamil line on the plan was also written by Claude.

Code: MIT. Weather: ERA5 through Open-Meteo (CC BY 4.0). Typeface: Anek by Ek Type (OFL).
