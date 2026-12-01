# Virtual Trial Lab

**Live app: https://ubaidur404786.github.io/virtual-trial-lab-app/**

A playground for **generative AI in clinical research**. It explains, with animations, my analysis of a
synthetic copy of the **SEDUCE trial** (Hachulla et al., Ann Rheum Dis 2015): **sildenafil** vs placebo for
finger ulcers in systemic sclerosis (83 patients), and hypothesis H: does sildenafil work better in patients
who already take **bosentan**? In the data files sildenafil is called "treatment A" and bosentan
"background therapy B"; hover a drug name in the app to see this.

Each chapter asks one question. You play with the chart, then reveal the answer, which is added to
"What we know so far". The tags (A1 ... C11) are the review's requests.

| Part | Chapters |
|---|---|
| The trial | 1 What does the trial want to know? (A1: what A and B are) · 2 How are the files linked? · 3 Why not count healed ulcers? (censoring) · 4 Does sildenafil look faster? (Kaplan-Meier, Cox) |
| The tests | 5 Real effect or luck? (the 8 steps of a test) · 6 Better with bosentan? (interaction) |
| The paper | 7 Do we match the real trial? (A2) · 8 What does the paper admit? (A3, one-sided sample size live) |
| The simulator | 9 Can we make virtual trials? · 10 Can we trust it, and the test? (B4: 2,000 null trials; B6: S4 fixed) · 11 Could 83 patients find H? (B5: power table) |
| Exploring H | 12 H in % healed (C7) · 13 Can sicker patients fake H? (C8) · 14 Is 2.45 too good to be true? (C9, winner's curse) · 15 Which new trial is best? (C10) · 16 Robust to another simulator? (C11) |
| The answer | 17 Why not add virtual patients? (circularity) · 18 So what is the answer? |

## How it works
- `src/lib/stats.js`: the virtual patient generator, Kaplan-Meier, and a Cox model (Efron ties, robust
  standard errors clustered by patient). On the real data it gives the same numbers as Python `lifelines`:
  HR 1.42 (p 0.18), interaction 2.45 (95% CI 0.90 to 6.72, p 0.08). Check it with `node test_stats.mjs`.
- `src/data/real_data.json`: the synthetic trial data (83 patients, 192 ulcers, 332 visits), from `export_real_data.py`.
- `src/data/sim_results.json`: results of `prepare_notebook/version1_DU_trial_analysis.ipynb`, written by
  `python export_version1_results.py` (it re-runs the notebook's own code with the same seeds, about 9 minutes;
  the longest tables of Sections 16-20 are copied from the executed notebook).
- `src/assets/paper/`: small crops of the paper (CC BY-NC 4.0), shown next to the comparisons.

## Run it yourself
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # one self-contained file: dist/index.html
```

React 18, Vite, framer-motion. The trial data are synthetic. The virtual trials answer design questions
(power, sample size); they are not proof of H.
