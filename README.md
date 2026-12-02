# Virtual Trial Lab

**Live app: https://ubaidur404786.github.io/virtual-trial-lab-app/**

A playground for **generative AI in clinical research**. It explains, with animations, my analysis of a
synthetic copy of the **SEDUCE trial** (Hachulla et al., Ann Rheum Dis 2015): **sildenafil** vs placebo for
finger ulcers in systemic sclerosis (83 patients), and hypothesis H: does sildenafil work better in patients
who already take **bosentan**? In the data files sildenafil is called "treatment A" and bosentan
"background therapy B"; hover a drug name in the app to see this.

The app is **one pipeline from the data to the decision**: 8 stages (18 chapters), plus a 9th stage, "Use your own data". A banner on every page shows the main question (H) and our answer; every "chapter N" in the text is a link.
Each chapter asks one question. You play with the chart, then reveal the answer, which adds one piece of
evidence ("for H", "against H", "neutral") to the **evidence board**. Every chapter shows its **chain**
(data -> formula -> output -> what it means), and a **"Read in detail"** panel explains it in 4 steps
(a dummy table then the real one, the formula then with our numbers, what Python prints, what it means),
with Python figures and the paper crop. The tags (A1 ... C11) are the review's requests.

| Stage | Chapters |
|---|---|
| 1 Data | How are the 3 files linked? · Why not just count healed ulcers? (censoring) |
| 2 Question | What are A and B, and what is H? (A1) |
| 3 Real test | Does sildenafil look faster? (Kaplan-Meier, Cox) · Real effect or luck? (the 8 steps of a test) · Better with bosentan? (interaction) |
| 4 Paper | Do we match the real trial? (A2) · What does the paper admit? (A3) |
| 5 Trust | Can we make virtual trials? · Can we trust the test? (B4: 2,000 null trials; B6: S4 fixed) |
| 6 Power | Could 83 patients find H? (B5: power table) |
| 7 Explore H | H in % healed (C7) · Can sicker patients fake H? (C8) · Is 2.45 too good to be true? (C9) · Which new trial is best? (C10) · Robust to another simulator? (C11) |
| 8 Decision | Why not add virtual patients? · So what is the answer? |
| 9 Your data | drop new `patients.csv` / `ulcers.csv` / `visits.csv`: stages 1-3 and a quick power check run again in the browser (nothing is uploaded) |

## How it works
- `src/lib/stats.js`: the virtual patient generator, Kaplan-Meier, and a Cox model (Efron ties, robust
  standard errors clustered by patient). On the real data it gives the same numbers as Python `lifelines`:
  HR 1.42 (p 0.18), interaction 2.45 (95% CI 0.90 to 6.72, p 0.08). Check it with `node test_stats.mjs`.
- `src/data/real_data.json`: the synthetic trial data (83 patients, 192 ulcers, 332 visits), from `export_real_data.py`.
- `src/data/sim_results.json`: the simulation results. They are the numbers of the submitted notebook
  `Ubaid_DU_followup_answers.ipynb`: `python web_app/check_app_numbers.py` (from the project folder) looks for
  every number the app shows in the notebook's printed outputs (90 numbers, all found).
- `src/pipeline.jsx`: the stages, the chain of each chapter, its evidence and its "Read in detail" text.
- `figures/make_app_figures.py`: makes the Python figures of the detail panel (`src/assets/explain/`)
  from the CSV files and `sim_results.json`, and copies the paper crops used there.
- `src/assets/paper/`: small crops of the paper (CC BY-NC 4.0), shown next to the comparisons.

## Run it yourself
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # one self-contained file: dist/index.html
```

React 18, Vite, framer-motion. The trial data are synthetic. The virtual trials answer design questions
(power, sample size); they are not proof of H.
