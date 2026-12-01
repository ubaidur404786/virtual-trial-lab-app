"""Export the results of the version 1 notebook that the web app needs -> src/data/sim_results.json

How it works (so the app always shows the SAME numbers as the notebook):
  1. it opens prepare_notebook/version1_DU_trial_analysis.ipynb,
  2. it runs the notebook's own code cells that build the data, the generator and the simulations
     (same code, same random seeds -> same results),
  3. it keeps the arrays the app animates (p-values of the replayed trials, the winner's-curse cloud),
  4. the long simulations of Sections 16-20 are NOT re-run (they take about 15 minutes): their result
     tables are copied below from the executed notebook (see the section number next to each one).

Run from the web_app folder:   python export_version1_results.py      (about 5 minutes, prints progress)
"""
import json
import os
import time

import matplotlib

matplotlib.use("Agg")                     # no windows: the notebook's figures are drawn and thrown away
import matplotlib.pyplot as plt           # noqa: E402

plt.show = lambda *a, **k: plt.close("all")

HERE = os.path.dirname(os.path.abspath(__file__))
NB_DIR = os.path.join(HERE, "..", "prepare_notebook")
NB = os.path.join(NB_DIR, "version1_DU_trial_analysis.ipynb")
OUT = os.path.join(HERE, "src", "data", "sim_results.json")

code_cells = ["".join(c["source"]) for c in json.load(open(NB, encoding="utf-8"))["cells"] if c["cell_type"] == "code"]
ns = {"KEEP": {}}                         # the notebook's variables live here
os.chdir(NB_DIR)                          # the notebook reads the CSV files from its parent folder
T0 = time.time()


def run(marker, replace=()):
    """Run the one notebook code cell that contains `marker` (lines starting with % are IPython magics: skipped)."""
    hits = [s for s in code_cells if marker in s]
    assert len(hits) == 1, f"{len(hits)} cells contain {marker!r}"
    src = "\n".join(l for l in hits[0].splitlines() if not l.lstrip().startswith("%"))
    for old, new in replace:
        assert old in src, old
        src = src.replace(old, new)
    exec(compile(src, marker, "exec"), ns)
    print(f"[{time.time() - T0:5.0f} s] ran the cell with: {marker}", flush=True)


run("SEED = 2026")                                  # Section 1.3: libraries and the 3 CSV files
run('ulc["A"] = (ulc.treatment == "A")')            # Section 7.1
run("def cox(data, cols, label)")                   # Section 7.2
run("sub_tab = pd.DataFrame(rows)")                 # Section 9.1
run("cph_int = CoxPHFitter()")                      # Section 9.2
run("def cox_fit(")                                 # Section 12.2
run("def make_trial(")                              # Section 12.3
run("target_healed = real_pl0")                     # Section 12.4 step 1
run("REAL_HR = {")                                  # Section 12.4 step 2
run("big = make_trial(5000")                        # Section 12.5: S1 and S2
run("null83 = run_trials(2000")                     # Section 13: 2,000 null trials
# Section 14: the power grid, stopped after 400 patients; keep the p-values of every cell
run("HR_GRID = [1.0", replace=[
    ("N_GRID = [83, 120, 200, 300, 400, 600]", "N_GRID = [83, 120, 200, 300, 400]"),
    ("power_rows.append({", "KEEP[(n_, h)] = res['p']; power_rows.append({"),
])
print(ns["power_table"])

np = ns["np"]
SEED, WORLD, gen = ns["SEED"], ns["WORLD"], ns["gen"]

# Section 18: winner's curse cloud, true interaction 1.5 (same seed as the notebook)
wc = ns["run_trials"](5000, 83, np.random.default_rng(SEED + 90), **{**WORLD, "hr_AxB": gen(1.5)})
print(f"[{time.time() - T0:5.0f} s] winner's curse: median HR {np.median(wc['hr']):.2f}, "
      f"p<0.05 median {np.median(wc['hr'][wc['p'] < 0.05]):.2f}", flush=True)

run("fake = to_frame(make_trial(400")                # Section 21: circularity
m_mix = ns["m_mix"]

r4 = lambda x: float(round(float(x), 4))
lst = lambda a, d=4: [float(round(float(v), d)) for v in a]
REAL_INT, s1, POOLS = ns["REAL_INT"], ns["s1"], ns["POOLS"]
pt = ns["power_table"]

out = {
    "source": "prepare_notebook/version1_DU_trial_analysis.ipynb",
    # ---------- Part 2 on the real (synthetic) data ----------
    "real": {"hr_A": 1.42, "p_A": 0.18, "hr_AxB": r4(REAL_INT["HR"]), "ci_AxB": [r4(REAL_INT["low"]), r4(REAL_INT["high"])],
             "p_AxB": r4(REAL_INT["p"]), "se_AxB": r4(REAL_INT["se"])},
    # ---------- Section 12: the generator ----------
    "generator": {"speed": float(ns["SPEED"]), "frailty": float(ns["FRAILTY"]), "factor": r4(ns["FACTOR"]),
                  "gen": {k: float(v) for k, v in ns["GEN"].items()}, "p_B": float(POOLS["p_B"]),
                  "counts_B0": [int(v) for v in POOLS["counts_B0"]], "counts_B1": [int(v) for v in POOLS["counts_B1"]],
                  "last_weeks": [int(v) for v in POOLS["last_weeks"]]},
    "calibration": [{"factor": float(r.factor), "gen_AxB": round(float(r["generator AxB"]), 2),
                     "cox_sees": round(float(r["Cox sees (geometric mean of 5)"]), 2)} for _, r in ns["calib"].iterrows()],
    # ---------- Sections 12.5, 13, 15: success criteria ----------
    "checks": {
        "S1": [{"group": g, "real": float(s1.loc[g, "real %"]), "virtual": float(s1.loc[g, "virtual %"])} for g in s1.index],
        "S2": {"real": round(float(ns["real_c"]), 1), "virtual": round(float(ns["virt_c"]), 1)},
        "S1_pass": bool(ns["S1"]), "S2_pass": bool(ns["S2"]),
        "S3": {k: round(float(v), 2) for k, v in ns["S3_res"].items()},
        "S3_pass": False, "false_alarm": round(float(ns["S3_res"]["rate %"]), 2),
        # Section 13.1 (printed tables of the notebook)
        "S3_by_n": [{"patients": 83, "rate": 8.25, "lo": 7.12, "hi": 9.54, "trials": 2000},
                    {"patients": 200, "rate": 7.20, "lo": 5.76, "hi": 8.97, "trials": 1000},
                    {"patients": 400, "rate": 6.80, "lo": 5.40, "hi": 8.53, "trials": 1000}],
        "naive_rate": 13.1,
        "ties": [{"method": "lifelines formula (used everywhere)", "rate": 7.30, "lo": 6.24, "hi": 8.52, "sdz": 1.115},
                 {"method": "ties grouped (Breslow residuals)", "rate": 6.60, "lo": 5.59, "hi": 7.77, "sdz": 1.080},
                 {"method": "no ties at all (diagnostic only)", "rate": 6.85, "lo": 5.82, "hi": 8.04, "sdz": 1.086}],
        # Section 15 (printed table): S4 now checks "no healing after the last visit" ulcer by ulcer
        "S4_pass": True,
        "S4": {"columns": ["real data", "null generator", "calibrated generator", "BROKEN generator (test)"],
               "rows": [["healed: visit <= last visit", True, True, True, False],
                        ["censored: time = last visit", True, True, True, True],
                        ["times only 4 / 8 / 12", True, True, True, True],
                        ["1 to 8 ulcers per patient", True, True, True, True],
                        ["ulcers healed AFTER the last visit", 0, 0, 0, 213]]},
        "censor_profile": {"columns": ["real", "null generator", "calibrated generator"],
                           "rows": [["% patients last seen W4", 3.6, 3.2, 3.6], ["% last seen W8", 6.0, 6.2, 6.5],
                                    ["% last seen W12", 90.4, 90.6, 89.9], ["% ulcers censored", 28.6, 33.3, 27.9]]},
    },
    # ---------- Section 14: power grid (simulated) ----------
    "power_grid": {"hr": [1.0, 1.5, 2.0, 2.45, 3.0], "patients": [83, 120, 200, 300, 400, 600],
                   # rows = patients, columns = true interaction HR (the 600 row is copied from the notebook)
                   "table": [[float(pt.loc[n, h]) for h in [1.0, 1.5, 2.0, 2.45, 3.0]] for n in [83, 120, 200, 300, 400]]
                   + [[6.3, 69.8, 97.9, 100.0, 100.0]],
                   "n80": {"1.5": None, "2.0": 278, "2.45": 171, "3.0": 118}},
    "power": [{"scenario": "H false", "patients": 83, "% of trials with p < 0.05": float(pt.loc[83, 1.0])}]
    + [{"scenario": "H true", "patients": n, "% of trials with p < 0.05": float(pt.loc[n, 2.45])} for n in [83, 120, 200, 300, 400]]
    + [{"scenario": "H true", "patients": 600, "% of trials with p < 0.05": 100.0}],
    "trials": {"H false | 83": {"p": lst(ns["null83"]["p"])},
               "H true | 83": {"p": lst(ns["KEEP"][(83, 2.45)])},
               "H true | 200": {"p": lst(ns["KEEP"][(200, 2.45)])},
               "H true | 400": {"p": lst(ns["KEEP"][(400, 2.45)])}},
    # ---------- Section 16 (C7): four-cell scenarios (printed table) ----------
    "c7": [
        {"name": "No synergy", "cells": [66, 66, 78, 78], "hr": 1.00, "power": [6.7, 5.0, 6.1],
         "story": "Sildenafil helps everybody the same (the paper overall). H is FALSE."},
        {"name": "The paper's subgroup", "cells": [66, 66, 71, 85], "hr": 1.53, "power": [20.4, 35.3, 57.0],
         "story": "Sildenafil HR 1.15 without bosentan and 1.75 with it: the paper's own bosentan subgroup."},
        {"name": "Like our data", "cells": [73, 56, 72, 85], "hr": 2.38, "power": [55.1, 86.3, 99.0],
         "story": "Bosentan users heal worse on placebo (sicker) and sildenafil only works with bosentan."},
        {"name": "Old placebo rate (30%)", "cells": [30, 30, 30, 50], "hr": 1.94, "power": [23.7, 45.6, 71.1],
         "story": "30% healed on placebo (older trials); +20 points with sildenafil, only with bosentan."},
        {"name": "High placebo rate (66%)", "cells": [66, 66, 66, 86], "hr": 1.82, "power": [32.5, 59.5, 85.8],
         "story": "66% healed on placebo (like SEDUCE); the same +20 points, only with bosentan."},
    ],
    # ---------- Section 17 (C8): confounding by indication (printed table) ----------
    "c8": [
        {"key": "8a", "name": "Bosentan given at random", "rate": 6.85, "lo": 5.82, "hi": 8.04, "hr": 1.01, "n": 83},
        {"key": "8b", "name": "Sicker patients take bosentan, sildenafil works the same in all", "rate": 7.70, "lo": 6.61, "hi": 8.95, "hr": 1.00, "n": 83},
        {"key": "8c", "name": "... and sildenafil works better in severe patients", "rate": 14.20, "lo": 12.74, "hi": 15.80, "hr": 1.38, "n": 83},
        {"key": "8d", "name": "Same world as 8c, analysis adjusted for severity", "rate": 9.10, "lo": 7.92, "hi": 10.44, "hr": 0.99, "n": 83},
        {"key": "8c", "name": "8c with 300 patients", "rate": 26.60, "lo": 23.95, "hi": 29.42, "hr": 1.38, "n": 300},
        {"key": "8d", "name": "8d with 300 patients", "rate": 5.10, "lo": 3.90, "hi": 6.64, "hr": 1.00, "n": 300},
    ],
    # ---------- Section 18 (C9): winner's curse ----------
    "c9": {"table": [
        {"true": 1.25, "trials": 3000, "power": 11.07, "all": 1.27, "sig": 2.73, "near": 2.14, "exag": 4.61, "wrong": 10.84},
        {"true": 1.5, "trials": 5000, "power": 19.08, "all": 1.54, "sig": 2.84, "near": 2.17, "exag": 2.59, "wrong": 2.31},
        {"true": 2.0, "trials": 3000, "power": 38.73, "all": 2.06, "sig": 3.07, "near": 2.21, "exag": 1.62, "wrong": 0.17}],
        "cloud": {"true": 1.5, "hr": lst(wc["hr"], 3), "p": lst(wc["p"], 5)}},
    # ---------- Section 19 (C10): designs (printed table), true interaction 2.0 ----------
    "c10": {"patients": [100, 150, 200, 300, 400, 500], "designs": [
        {"name": "D0 SEDUCE-like", "power": [46.6, 58.2, 69.6, 83.4, 90.0, 95.4], "n80": 275,
         "what": "coin toss 1:1, 34% bosentan users, time to healing of each ulcer (Cox)"},
        {"name": "D1 stratify", "power": [45.4, 55.8, 65.6, 82.6, 93.0, 97.4], "n80": 285,
         "what": "coin toss 1:1 INSIDE each bosentan group"},
        {"name": "D2 enrich 50%", "power": [43.0, 62.8, 74.4, 86.0, 94.2, 97.4], "n80": 248,
         "what": "recruit 50% bosentan users (+ stratified coin toss)"},
        {"name": "D3 count at W12", "power": [28.8, 35.2, 42.2, 58.8, 72.2, 84.2], "n80": 465,
         "what": "one number per patient: active ulcers at week 12 (Poisson, robust SE)"},
        {"name": "D4 enrich + count", "power": [28.8, 38.6, 48.6, 65.0, 78.2, 86.2], "n80": 422,
         "what": "D2 and D3 together"}]},
    # ---------- Section 20 (C11): robustness (printed table) ----------
    "c11": [
        {"name": "V0 calibrated", "what": "nothing changed (reference)", "fa": 6.8, "ci": "5.8-8.0", "p83": 37.5, "p300": 85.5, "hrSeen": 2.0, "leave": 9.2},
        {"name": "V1 slow start", "what": "healing slow in weeks 0-4, fast in weeks 8-12", "fa": 7.6, "ci": "6.6-8.9", "p83": 39.2, "p300": 86.0, "hrSeen": 2.1, "leave": 9.2},
        {"name": "V2 fast start", "what": "healing fast early, slow late", "fa": 5.6, "ci": "4.7-6.7", "p83": 32.5, "p300": 80.8, "hrSeen": 1.9, "leave": 9.2},
        {"name": "V3 drug-related dropout", "what": "sildenafil patients leave 2.5 times more often", "fa": 7.8, "ci": "6.8-9.1", "p83": 35.7, "p300": 83.5, "hrSeen": 2.0, "leave": 17.1},
        {"name": "V4 informative dropout", "what": "patients with an open ulcer leave 4 times more often", "fa": 7.7, "ci": "6.6-9.0", "p83": 34.1, "p300": 81.6, "hrSeen": 2.0, "leave": 26.0},
        {"name": "V5 frailty x 2", "what": "ulcers of one patient twice as alike", "fa": 7.2, "ci": "6.2-8.5", "p83": 21.7, "p300": 55.5, "hrSeen": 1.7, "leave": 9.2},
        {"name": "V6 frailty x 3", "what": "ulcers of one patient three times as alike", "fa": 7.0, "ci": "6.0-8.2", "p83": 16.9, "p300": 37.7, "hrSeen": 1.6, "leave": 9.6},
    ],
    # ---------- Section 21: circularity ----------
    "circularity": {"p_real": r4(REAL_INT["p"]), "hr_real": r4(REAL_INT["HR"]),
                    "hr_mix": r4(m_mix.hazard_ratios_["A_x_B"]), "p_mix": float(m_mix.summary.loc["A_x_B", "p"])},
}

with open(OUT, "w", encoding="utf-8") as f:
    json.dump(out, f, separators=(",", ":"))
print(f"[{time.time() - T0:5.0f} s] wrote {OUT} ({os.path.getsize(OUT) / 1024:.0f} KB)")
