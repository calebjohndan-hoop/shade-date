# Method

## 1. Sand temperature

Heat moves through a 3 m column of sand, 60 layers of 5 cm, one step a day, solved implicitly:

```
dT/dt = κ d²T/dz²
```

At the surface, sand trades heat with an effective temperature:

```
Te = Tair + [ a (1-s) S  -  L (1-s)  -  28.4 E (1-0.5 s) ] / h        h = 8 + 3u
```

| Symbol | Meaning | Value | From |
|---|---|---|---|
| a | share of sunlight turned into heat | **0.59** | fitted to 31 nests |
| s | share of sunlight the cloth blocks | user's choice | |
| S, Tair, u | sunlight (W/m²), air temperature, wind (m/s) | daily | ERA5 |
| L | heat lost to the sky | 60 W/m² | chosen, tested at 40 and 80 |
| h | heat lost to moving air | 8 + 3u W/m²K | chosen, tested with 2u and 5u |
| E | evaporation (mm/day) from a 20 mm rain store, 4 mm/day at most | | chosen, tested at 0 |
| κ | how fast heat spreads in sand | 0.6 × 10⁻⁶ m²/s | chosen, tested at 0.4 and 0.9 |

Each season starts on 15 November with sand 2 °C above the mean air temperature, so the start has faded by January.

**Land or sea weather.** The first version used ERA5's land cell and missed by 1.27 °C with a year held out, because inland air warms too fast in March and April. The sea cell beside each beach missed by 0.90 °C. I switched after seeing this, so part of that gain could be luck. The land version is kept in the robustness table.

## 2. Nest temperature

```
Tnest = Tsand(45 cm) + offset + 3.5 × progress²
```

Progress runs from 0 at laying to 1 at hatching. The last term is heat from the eggs. It averages about 2.5 °C over the last third, the review value cited by Morales-Mérida and others (2025) from Gammon and others (2020).

## 3. Development

`1 / days = 0.000974 × (Tnest − 11.16)`, a straight line through 15 incubation times (typical miss 2.5 days). Above 33.5 °C it stops speeding up.

## 4. Sex

Sex depends on the average nest temperature while progress goes from 1/3 to 2/3, the usual stand-in for the temperature-sensitive period.

```
female share = 1 / (1 + exp(−1.31 × (T − 29.99)))
```

This was fitted to nine years of sexed hatchlings at Rushikulya. Resampling the nine years gives a midpoint between 28.9 and 30.5 °C (95% range) and a slope between 0.6 and 4.6, so the curve is loosely known. The report plots nest temperature for each year. I treat it as the average over incubation, which in the model averages within 0.01 °C of the sex-setting average for typical Rushikulya dates, though single nests differ by up to 1.4 °C.

## 5. Overheating

A nest counts as overheated if it stays at 34 °C or more for three days in a row. That follows Maulany and others (2012), who found lower emergence past that point in Javan olive ridley nests.

## 6. Finding a date

For each cloth date the model runs 13 laying weeks (1 January to 26 March) through 19 seasons of real weather (2008 to 2026), 247 nests per plan. A nest is covered on the chosen date or on its day 40, whichever is sooner. The tool searches for the first date that reaches the chosen female share.

A thermometer reading is compared with the 19-season average for that day, depth and cover. The gap is added to every nest.

## 7. Robustness

Half the seasons and laying weeks, 50% cloth. The fitted number is refitted each time.

| Change | No cloth | From 15 Feb | From 15 Mar or day 40 |
|---|---|---|---|
| | female / overheated | female / overheated | female / overheated |
| Main model | 71 / 70 | 47 / 10 | 63 / 16 |
| Eggs make less heat (2 °C) | 71 / 44 | 44 / 0 | 62 / 0 |
| Eggs make more heat (5.4 °C) | 72 / 90 | 52 / 56 | 65 / 61 |
| Weaker wind cooling | 70 / 71 | 47 / 13 | 63 / 16 |
| Stronger wind cooling | 72 / 67 | 48 / 9 | 64 / 10 |
| Sand conducts less | 72 / 69 | 49 / 9 | 64 / 11 |
| Sand conducts more | 71 / 70 | 47 / 11 | 63 / 16 |
| Less heat lost to sky | 71 / 69 | 47 / 10 | 63 / 10 |
| More heat lost to sky | 71 / 70 | 48 / 10 | 64 / 16 |
| No evaporation | 74 / 64 | 51 / 10 | 66 / 11 |
| Lab sex curve (29.4 °C, slope 3) | 83 / 70 | 66 / 10 | 82 / 16 |
| Land weather cell | 62 / 66 | 41 / 29 | 55 / 30 |

What holds in every row: cloth from mid-February removes 17 to 27 points of females, waiting gives most of them back, and waiting costs little extra overheating. What moves: the overheated count, with egg heat, and the female share, with the sex curve.

## 8. Testing the cloth

The 31 nests had no cloth, so they can't test shade. `model/cloth_test.py` runs the model on three published trials with every constant frozen.

A small cloth cools less than a big one, because heat creeps in from the sides. For steady heat flow in deep sand, the share of the cooling that reaches depth *d* is the solid angle of the shaded patch divided by 2π. Nothing is fitted. At 45 cm a 1 m square gives 37%.

| Trial | Cloth | Depth | Predicted | Measured |
|---|---|---|---|---|
| Playa Grande, Costa Rica, 2017/18 ([Vindas-Picado 2020](https://doi.org/10.1007/s11027-020-09932-3)) | 50 / 80 / 90%, 1 × 1 m | 45 cm | 0.41 / 0.66 / 0.74 °C | 0.7 / 0.7 / 0.8 °C |
| | | 75 cm | 0.19 / 0.31 / 0.34 | 0.2 / 0.4 / 0.4 |
| Playa Grande 2018/19 | same | 45 cm | 0.51 / 0.82 / 0.93 | 0.5 / 0.7 / 0.8 |
| | | 75 cm | 0.24 / 0.38 / 0.43 | 0.2 / 0.3 / 0.4 |
| Ascension Island 2022 ([Wiggins 2023](https://doi.org/10.1002/wsb.1497)) | about 50%, 7 × 8 m | 75 cm | 0.83 | 0.9 dark sand, 0.5 pale sand |
| Mon Repos, Queensland, 2009/10 ([Wood 2014](https://doi.org/10.1016/j.jembe.2013.11.005)) | 30%, 7.5 × 4.5 m | 50 cm | 0.45 | 1.9 |

Root mean square miss: 0.11 °C in Costa Rica, 0.13 °C with Ascension, 0.40 °C for all 15. The 12 Costa Rica comparisons share two seasons of weather and one open-sand control, so they are not 12 independent tests.

Mon Repos is a clear miss. The model also reads open sand there almost 4 °C too cold (26.5 against 30.2 °C). It is a tree-lined dune outside the tropics, so the tool shouldn't be used at sites like it without a trial.

A larger effect was reported by Hill and others (2015): 2.2 to 3.0 °C at about 45 cm in Costa Rica. It isn't scored because the shade rating and dates needed to run the model weren't found. In the model, 50% cloth over a whole Chennai hatchery cools a nest by 1.4 to 2.0 °C and 70% cloth by 2.0 to 2.7 °C.

**Edges.** The same geometry says a nest right under the edge of a large cloth gets 50% of the cooling, 0.5 m inside gets 77%, 1 m gets 87% and 2 m gets 93%.

**Chennai 2019.** The seven nests averaged 33.1 °C under cloth. The model gives 31.9 °C with no cloth at all. So weak cloth alone leaves 1.1 °C unexplained on average. Hotter sand could cover that. So could late laying: with no cloth, single laying weeks run from 29.9 to 33.5 °C. The study doesn't give laying dates, so the causes can't be separated.

### How many thermometers?

I used the 31 nests as stand-ins for thermometers. The average gap of a few nests corrects the others laid that year.

| Nests averaged | Miss before | Miss after |
|---|---|---|
| 1 | 0.89 °C | 0.94 °C |
| 2 | 0.85 | 0.77 |
| 3 | 0.81 | 0.68 |
| 4 | 0.80 | 0.65 |

Nests in one year scatter by 0.69 °C, so the average of *n* spots carries about 0.69/√n °C of doubt. The tool shows the dates at plus and minus that much. It is one standard error, not a 95% range, and doesn't include error in the model itself.

## 9. Order of work

The model choices above were made while looking at the 31 nests and the nine sexed years. The two 2019 hatcheries were compared after the main model was set, using weekly laying dates from 15 January to 26 March because the real ones weren't published. Their site averages do appear in the incubation-time fit (section 3), but not in the sand fit. They were the last check, and nothing was changed afterwards to improve them. The Chennai result was poor and is reported as it came out. The cloth trials and the thermometer test in section 8 came last, after the project was first published, and no constant was changed because of them. The patch-size formula was added for them. The plan table and the "one degree, one month" result came after that, because of it.

## References

- Abreu-Grobois FA and others 2020. PeerJ 8:e8451. https://doi.org/10.7717/peerj.8451
- Chandarana, Manoharakrishnan and Shanker 2017. Long-term Monitoring and Community-based Conservation of Olive Ridley Turtles in Odisha. Dakshin Foundation.
- Esteban N and others 2018. Scientific Reports 8:17625. https://doi.org/10.1038/s41598-018-35821-6
- Gammon M and others 2020. Frontiers in Ecology and Evolution 8. https://doi.org/10.3389/fevo.2020.556379
- Hewapathiranage and Rajakaruna 2026. Herpetological Conservation and Biology 21:132–145.
- Hill JE and others 2015. PLoS ONE 10:e0129528. https://doi.org/10.1371/journal.pone.0129528
- Maulany RI, Booth DT, Baxter GS 2012. Emergence success and sex ratio of natural and relocated nests of olive ridley turtles from Alas Purwo National Park. Copeia 2012:738–747. https://doi.org/10.1643/CH-12-088
- Morales-Mérida and others 2025. Ecology and Evolution. https://doi.org/10.1002/ece3.71750
- Pusapati C and others 2021. Chelonian Conservation and Biology 20:60–70. https://doi.org/10.2744/CCB-1450.1
- Shanker K and others 2024. Monitoring Sea Turtles in India, 2008–2024. Dakshin Foundation.
- Vindas-Picado and others 2020. Mitigation and Adaptation Strategies for Global Change. https://doi.org/10.1007/s11027-020-09932-3
- Wiggins and others 2023. Wildlife Society Bulletin. https://doi.org/10.1002/wsb.1497
- Wood A, Booth DT, Limpus CJ 2014. Journal of Experimental Marine Biology and Ecology 451:105–114. https://doi.org/10.1016/j.jembe.2013.11.005
