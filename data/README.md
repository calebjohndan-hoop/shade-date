# Data

| File | Source | Notes |
|---|---|---|
| `era5_sea_cell_*.csv` | ERA5 daily values from the [Open-Meteo archive API](https://open-meteo.com/en/docs/historical-weather-api), read 26 December 2026 | Sea grid cell beside each beach: 13.0 N 80.5 E (Chennai), 19.25 N 85.0 E (Rushikulya), 15 November to 30 June, 2007 to 2026. For the cloth trials: 10.25 N 86.0 W (Playa Grande), 8.0 S 14.25 W (Ascension), 24.75 S 152.5 E (Mon Repos), trial seasons only |
| `era5_land_cell_*.csv` | Same, land cell | Used only as a robustness check |
| `cloth_trials.csv` | [Vindas-Picado 2020](https://doi.org/10.1007/s11027-020-09932-3), [Wiggins 2023](https://doi.org/10.1002/wsb.1497), [Wood 2014](https://doi.org/10.1016/j.jembe.2013.11.005) | Cooling measured under shade cloth at a stated depth, against open sand |
| `rushikulya_nest_temps.csv` | [Chandarana, Manoharakrishnan and Shanker 2017](https://www.dakshin.org/wp-content/uploads/2018/11/Chandarana-Manoharakrishnan-Shanker_2017_Long-term-Monitoring-and-Community-based-Conservation-of-Olive-Ridley-Turtles-in-Odisha.pdf), Tables 4 and 5, page 13 | 31 logged nests. See the notes below |
| `rushikulya_sex_ratio.csv` | [Shanker and others 2024](https://dakshin.org/wp-content/uploads/2025/08/Dakshin-Turtle-Report-2024_revised.pdf), Figure 6, page 27 | Percentages are printed. Temperatures were read off the figure's scale, to about 0.05 °C |
| `odisha_lab_constant_temp.csv` | [Abreu-Grobois and others 2020](https://doi.org/10.7717/peerj.8451), Table 1 | 31 embryos |
| `incubation_days.csv` | Chandarana 2017 Table 4; [Pusapati and others 2021](https://doi.org/10.2744/CCB-1450.1) | 13 nests and 2 site averages |
| `arribada_dates.csv` | Logged nest dates; [Mongabay-India 2018](https://india.mongabay.com/2018/04/hatchlings-out-and-turtles-in-a-second-mass-nesting-at-rushikulya-this-year/) and [2020](https://india.mongabay.com/2020/04/olive-ridleys-day-nest-in-odisha-after-seven-years-but-no-link-to-lockdown-say-experts/) | 2017 is left out because no dated source was found |

## Problems found in the 2017 tables

- Table 5 prints the 2013 temperatures again for 2014. The 2014 values here come from Table 4.
- One 2016 nest reads 21.04 °C in Table 5 and 31.04 °C in Table 4. 31.04 is used.
- One 2015 nest reads 28.09 °C in Table 4 and 29.00 °C in Table 5. That pattern suggests some values from 2014 on lost a digit, so 32.09 may mean 32.9. The printed values are used, and `alt_reading_c` holds the other reading. With it the model misses by 0.85 °C instead of 0.90 °C.

The tables and figure belong to their authors and are quoted here as facts for research, with credit.
