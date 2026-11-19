# Virtual Trial Lab

**Live app: https://ubaidur404786.github.io/virtual-trial-lab-app/**

A quick playground for **generative AI in clinical research**. It explains, with animations, my analysis of a
synthetic 12-week trial: treatment A vs Placebo for digital ulcers in 83 patients, and hypothesis H
(does A work better with background therapy B?).

Each chapter asks one question. You play with the chart, then reveal the answer, which is added to
"What we know so far":

1. What does the trial want to know?
2. How are the three files linked?
3. Why can't we just count the healed ulcers? (censoring)
4. Does A look faster? (Kaplan-Meier, Cox)
5. Is the difference real, or just luck? (the 8 steps of a hypothesis test, p-value on the bell curve)
6. Does A work better with B? (interaction)
7. Can we build realistic virtual trials? (the virtual patient generator, step by step)
8. Could a trial of 83 patients find H at all? (hundreds of virtual trials run live: false alarms and power)
9. Can we trust the simulator? (success criteria S1 to S4)
10. Why not add virtual patients to the real ones? (circularity)
11. So, what is the answer?

## How it works
- `src/lib/stats.js`: the virtual patient generator, Kaplan-Meier, and a Cox model (Efron ties, robust
  standard errors clustered by patient). On the real data it gives the same numbers as Python `lifelines`:
  HR 1.42 (p 0.18), interaction 2.45 (95% CI 0.90 to 6.72, p 0.08). Check it with `node test_stats.mjs`.
- `src/data/real_data.json`: the synthetic trial data (83 patients, 192 ulcers, 332 visits).
- `src/data/sim_results.json`: results of 300 virtual trials per scenario from the analysis notebook.

## Run it yourself
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # one self-contained file: dist/index.html
```

React 18, Vite, framer-motion. The trial data are synthetic. The virtual trials answer design questions
(power, sample size); they are not proof of H.
