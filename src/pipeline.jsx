// The app as ONE pipeline: 8 stages from the data to the decision (+ "Use your own data").
// For every chapter:
//   chain    = the 4 boxes of the chain strip: DATA -> FORMULA -> OUTPUT -> MEANING
//   evidence = what the revealed answer adds to the evidence board ("for H", "against H", "neutral")
//   detail   = the "Read in detail" panel, in 4 steps like explanations/hypothesis_testing/explanation.md:
//              1 the table (dummy, then real) 2 the formula (then with the numbers) 3 the output 4 what it means
//   task     = where to read more in the submitted notebook Ubaid_DU_followup_answers.ipynb
// Every number here is printed by that notebook (web_app/check_app_numbers.py checks the simulation ones).
import React from "react";
import { sim } from "./data.js";

import fJoin from "./assets/explain/f01_join_table.png";
import fCens from "./assets/explain/f02_censoring.png";
import fKm4 from "./assets/explain/f03_km_four_groups.png";
import fGrid from "./assets/explain/f04_b_grid.png";
import fB3p from "./assets/explain/f05_b3_to_p.png";
import fForest from "./assets/explain/f05b_forest_hr.png";
import fTests from "./assets/explain/f05c_all_tests.png";
import fGen from "./assets/explain/f06_generator_s1.png";
import fNull from "./assets/explain/f07_null_pvalues.png";
import fPower from "./assets/explain/f08_power_curve.png";
import fCells from "./assets/explain/f09_four_cells.png";
import fConf from "./assets/explain/f10_confounding.png";
import fWin from "./assets/explain/f11_winners_curse.png";
import fDes from "./assets/explain/f12_designs.png";
import fRob from "./assets/explain/f13_robustness.png";
import fPipe from "./assets/explain/f14_pipeline.png";
import cDrug from "./assets/explain/paper/paper_t1_abstract_drug.png";
import cRule from "./assets/explain/paper/paper_t1_bosentan_rule.png";
import cWith from "./assets/explain/paper/paper_t2_withdrawals.png";
import cTime from "./assets/explain/paper/paper_t3_inaccurate_time.png";
import cHr from "./assets/explain/paper/paper_t2_primary_hr.png";
import cSub from "./assets/explain/paper/paper_t2_bosentan_subgroup.png";
import cPp from "./assets/explain/paper/paper_t2_per_protocol.png";
import cDose from "./assets/explain/paper/paper_t3_dose_recruitment.png";
import cPlan from "./assets/explain/paper/paper_t3_sample_size_plan.png";
import cPlac from "./assets/explain/paper/paper_t3_high_placebo.png";
import cConc from "./assets/explain/paper/paper_t3_conclusion.png";

const S3 = sim.checks.S3;
const G = sim.power_grid;
const pw = (n, hr) => G.table[G.patients.indexOf(n)][G.hr.indexOf(hr)];
const c9 = sim.c9.table.find((r) => r.true === 1.5);
const D = Object.fromEntries(sim.c10.designs.map((d) => [d.name.split(" ")[0], d]));
const V = Object.fromEntries(sim.c11.map((v) => [v.name.split(" ")[0], v]));
const C8 = sim.c8;

export const STAGES = [
  { id: 1, name: "Data", color: "#172033", out: "83 patients, 192 ulcers, 55 censored" },
  { id: 2, name: "Question", color: "#7048e8", out: "A = sildenafil, B = bosentan; test A × B" },
  { id: 3, name: "Real test", color: "#0c8599", out: "interaction 2.45, p = 0.08: a hint" },
  { id: 4, name: "Paper", color: "#868e96", out: "same counts; paper underpowered" },
  { id: 5, name: "Trust", color: "#f59f00", out: `test too optimistic: ${S3["rate %"].toFixed(2)}% false alarms` },
  { id: 6, name: "Power", color: "#1c7ed6", out: `83 patients: ${pw(83, 2.45).toFixed(0)}% power at best` },
  { id: 7, name: "Explore H", color: "#e03131", out: "2.45 likely too high; enrich to 50% B" },
  { id: 8, name: "Decision", color: "#2f9e44", out: "not enough evidence; ~250-300 patients" },
  { id: 9, name: "Your data", color: "#5b6478", out: "run stages 1-3 (and a quick power check) on new files" },
];

// The chapters in pipeline order. `comp` names the chapter component (mapped in App.jsx).
export const FLOW = [
  {
    comp: "DataMap", stage: 1, task: "Setup (first code cell)",
    chain: ["3 CSV files", "join on patient_id", "1 row = 1 ulcer", "ulcers of a patient are linked"],
    evidence: { dir: "neutral", text: "The unit is the ulcer (192), but the evidence counts in patients (83)." },
    detail: {
      dummy: `patients.csv                  ulcers.csv
patient_id treatment  B       du_id patient_id time healed
P001       A          0       D001  P001        8    1
P002       A          1       D003  P001       12    0
                              D004  P002        8    1
joined on patient_id (1 row = 1 ulcer):
du_id patient_id  A  B  time_weeks  event_healed
D001  P001        1  0      8            1
D003  P001        1  0     12            0   censored
D004  P002        1  1      8            1`,
      real: `patients.csv   83 rows (1 per patient), 47 columns
ulcers.csv    192 rows (1 per ulcer: 1 to 8 per patient)
visits.csv    332 rows (83 patients x 4 visits: W0, W4, W8, W12)`,
      formula: "ulcer row  +  the row of its patient  (merge on patient_id, many ulcers to one patient)",
      filled: "192 ulcer rows  <-  83 patient rows:  192 / 83 = 2.3 ulcers per patient on average",
      output: "83 patients, 192 ulcers, 332 visit rows",
      look: "192 rows to analyse, but only 83 independent patients.",
      meaning: <>Ulcers of the same patient share the same body and heal together. So every model later uses <code>cluster_col="patient_id"</code>: the error bars count patients, not ulcers.</>,
      fig: fJoin, figCap: "The 2 files and the joined table (dummy rows taken from the real files).",
      crop: cWith, cropCap: "Paper, page 3, left column, RESULTS Patients, lines 1 to 5.",
    },
  },
  {
    comp: "Censoring", stage: 1, task: "Task 2.3 and Task 3",
    chain: ["time_weeks + event_healed", "S(t) = S(t-1) × (1 − healed / open)", "Kaplan-Meier curve", "censored ≠ failed"],
    evidence: { dir: "neutral", text: "55 of 192 ulcers are censored: we need survival methods (Kaplan-Meier, Cox)." },
    detail: {
      dummy: `du_id  time_weeks  event_healed
D001        8           1        healed, first seen healed at week 8
D003       12           0        still open at week 12 -> CENSORED
D008        4           1        healed at week 4`,
      real: `192 ulcers:  137 healed (event_healed = 1)
              55 censored (event_healed = 0, 28.6%)  -> still open at the patient's last visit`,
      formula: "S(t) = S(previous visit) × (1 − ulcers healed at t / ulcers still open just before t)",
      filled: "sildenafil, week 4:  S(4) = 1 × (1 − 30 / 89) = 0.663  -> 66.3% still open, 33.7% healed",
      output: `km = KaplanMeierFitter().fit(T, E)
week 12, still open:  sildenafil 0.183   placebo 0.319`,
      look: "1 − 0.183 = 81.7% healed (Kaplan-Meier) vs 77.5% if the censored ulcers count as failures.",
      meaning: <>A censored ulcer is not a failure: we stopped watching it. Counting it as "not healed" makes every group look worse. Kaplan-Meier and Cox use it correctly: it counts while it is watched, then leaves.</>,
      fig: fCens, figCap: "The first 24 ulcers of ulcers.csv: a dot = healed at that visit, a cross = censored.",
      crop: cTime, cropCap: "Paper, page 5, right column: healing is only seen at visits (W4, W8, W12).",
    },
  },
  {
    comp: "Intro", stage: 2, task: "Task 1",
    chain: ["treatment, background_therapy_B", "AxB = A × B", "A, B, AxB columns", "H is about A × B"],
    evidence: { dir: "neutral", text: "H is a question about A × B, and bosentan (B) was not given by coin toss." },
    detail: {
      dummy: `patient  treatment  background_therapy_B   ->   A  B  AxB
P001     A          0                            1  0   0
P002     A          1                            1  1   1   <- the only group where AxB = 1
P003     Placebo    0                            0  0   0`,
      real: `                                       paper          our CSV files
patients sildenafil / placebo          42 / 41        42 / 41
ulcers at entry (sildenafil / placebo) 192 (89/103)   192 (89/103)
bosentan patients (sildenafil/placebo) 28 (15 / 13)   28 (15 / 13)
ulcers in bosentan patients            80             80`,
      formula: "H:  the sildenafil effect WITH bosentan  ≠  the sildenafil effect WITHOUT bosentan",
      filled: "AxB = 1 only for sildenafil + bosentan: 15 patients, 39 ulcers",
      output: "A = sildenafil 20 mg × 3 a day (randomised)\nB = bosentan, taken before the trial (NOT randomised)",
      look: "B was not randomised: bosentan users may be different (often sicker) patients.",
      meaning: <>The test of H is the <b>A × B interaction</b>, not "sildenafil works in bosentan users". And because B was chosen by doctors, a link between B and severity can fake an interaction (stage 7, confounding).</>,
      crop: cRule, cropCap: "Paper, page 2, left column, Patients, lines 14 to 16: the bosentan rule.",
      crop2: cDrug, crop2Cap: "Paper, page 1, abstract: sildenafil vs placebo.",
    },
  },
  {
    comp: "KaplanMeier", stage: 3, task: "Task 2.1",
    chain: ["A, time, event", "hazard = base × exp(b·A)", "HR 1.42, p = 0.18", "a bit faster, not proven"],
    evidence: { dir: "for", text: "Split by bosentan, the sildenafil gap is bigger in bosentan users (a weak sign for H)." },
    detail: {
      dummy: `group        ulcers  healed  ulcer-weeks   speed = healed / ulcer-weeks
sildenafil     10       8         60        8 / 60 = 0.133
placebo        10       6         80        6 / 80 = 0.075    ratio 0.133 / 0.075 = 1.78`,
      real: `group                     patients ulcers healed ulcer-weeks  rate per 100
placebo, no bosentan          28      62     45      540         8.33
placebo + bosentan            13      41     23      336         6.85
sildenafil, no bosentan       27      50     36      432         8.33
sildenafil + bosentan         15      39     33      248        13.31`,
      formula: "hazard(t) = baseline(t) × exp(b · A)        HR = exp(b)",
      filled: "b = 0.35  ->  HR = exp(0.35) = 1.42    (ln 1.42 = 0.35)",
      output: `model                 HR  CI low CI high    p   paper
ITT, unadjusted     1.42    0.85    2.36  0.18   1.33 (0.88-2.00) p=0.18
ITT, adj. ulcers    1.34    0.82    2.19  0.25   1.27 (0.85-1.89) p=0.25`,
      look: "HR 1.42 (CI 0.85 to 2.36 includes 1), p = 0.18: the same conclusion as the paper.",
      meaning: <>Sildenafil heals a little faster, but chance can explain it. In the 4 groups, the gap is 8.33 vs 8.33 without bosentan and 13.31 vs 6.85 with it: that is the question of H.</>,
      fig: fKm4, figCap: "Kaplan-Meier curves of the 4 groups (A × B).",
      crop: cHr, cropCap: "Paper, page 3, right column, Primary end point, lines 1 to 3.",
    },
  },
  {
    comp: "Testing", stage: 3, task: "Task 2.3",
    chain: ["4 outcomes", "z = estimate / SE", "4 p-values", "none below 0.05"],
    evidence: { dir: "neutral", text: "No test reaches p < 0.05 with the right method; pain comes closest (p = 0.051)." },
    detail: {
      dummy: `the 8 steps of a test
1 H0: no difference        2 H1: a difference          3 alpha = 0.05
4 estimate (difference)    5 noise (SE)                6 z = estimate / SE
7 p = chance of |z| this big if H0 is true             8 p < 0.05 ? reject H0 : cannot reject`,
      real: `outcome                       test                 p
time to healing               Cox (robust SE)      0.18
all ulcers healed at W12      2 proportions        0.38
pain change W0 -> W12         Welch t-test         0.051
sildenafil x bosentan (H)     Cox interaction      0.080`,
      formula: "z = estimate / SE        p = 2 × (1 − Φ(|z|))",
      filled: "H:  z = 0.898 / 0.514 = 1.75   ->   p = 2 × (1 − Φ(1.75)) = 0.080",
      output: `healed_by_w4:  p = 0.495
healed_by_w8:  p = 0.055
healed_by_w12: p = 0.079`,
      look: "Every p is above 0.05.",
      meaning: <>We cannot reject H0 anywhere. That is "not enough evidence", not "no effect". The log-rank test gives 0.043 only because it treats the 192 ulcers as independent (it forgets the patient link).</>,
      fig: fTests, figCap: "All 24 tests of sildenafil vs placebo (explanations/hypothesis_testing).",
    },
  },
  {
    comp: "Interaction", stage: 3, task: "Task 2.2",
    chain: ["4 groups (A × B)", "exp(b1·A + b2·B + b3·A×B)", "exp(b3) = 2.45, p = 0.08", "a hint, not proof"],
    evidence: { dir: "for", text: "Interaction HR 2.45, but CI 0.90 to 6.72 and p = 0.08: a hint, not proof." },
    detail: {
      dummy: `group                     A B AxB   b1·A + b2·B + b3·AxB    HR vs placebo, no bosentan
placebo, no bosentan      0 0  0    0                       1         (reference)
placebo + bosentan        0 1  0    b2                      exp(b2)
sildenafil, no bosentan   1 0  0    b1                      exp(b1)
sildenafil + bosentan     1 1  1    b1 + b2 + b3            exp(b1 + b2 + b3)`,
      real: `rough check before any model (rates per 100 ulcer-weeks):
sildenafil effect WITHOUT bosentan =  8.33 / 8.33 = 1.00
sildenafil effect WITH bosentan    = 13.31 / 6.85 = 1.94      ratio 1.94 / 1.00 = 1.94`,
      formula: "hazard(t) = baseline(t) × exp(b1·A + b2·B + b3·A×B)        H0: b3 = 0",
      filled: "b3 = 0.898, SE = 0.514  ->  exp(0.898) = 2.45;  z = 1.75;  p = 0.080;  CI exp(0.898 ± 1.96×0.514) = 0.90 to 6.72",
      output: `           exp(coef)  lower 95%  upper 95%      p
A              1.006      0.527      1.922  0.984
B              0.795      0.346      1.829  0.590
A_x_B          2.455      0.897      6.719  0.080`,
      look: "Row A_x_B: 2.455, CI includes 1, p = 0.080.",
      meaning: <>Inside bosentan users alone, sildenafil gives HR 2.24, p = 0.06, and 1.02 without bosentan. But two separate p-values do not test H: only b3 compares the two effects, and p = 0.08. So: a hint, with only 28 bosentan patients. Next: is our data like the paper's?</>,
      fig: fGrid, figCap: "b1, b2, b3 build the 4 hazard ratios.",
      fig2: fB3p, fig2Cap: "From b3 to the p-value: z = 1.75 under the normal curve.",
      fig3: fForest, fig3Cap: "Forest plot: a line crossing 1 means not significant.",
      crop: cSub, cropCap: "Paper, page 4, right column, Subgroup of patients receiving bosentan, lines 1 to 7.",
    },
  },
  {
    comp: "PaperMatch", stage: 4, task: "Task 2",
    chain: ["paper tables vs CSV", "same count? same HR?", "counts equal, HR 1.42 vs 1.33", "good for methods only"],
    evidence: { dir: "against", text: "In the paper the bosentan signal disappears after adjusting for severity (p 0.08 → 0.41)." },
    detail: {
      dummy: `fact                       paper     ours     verdict
patients A / placebo       42 / 41   42 / 41  same
primary HR                 1.33      1.42     differs by chance?`,
      real: `model                   ours                     paper
ITT, unadjusted         1.42 (0.85-2.36) p 0.18  1.33 (0.88-2.00) p 0.18
ITT, adj. ulcer count   1.34 (0.82-2.19) p 0.25  1.27 (0.85-1.89) p 0.25
per protocol            1.64 (0.94-2.87) p 0.08  1.49 (0.98-2.28) p 0.06
per protocol, adjusted  1.55 (0.93-2.59) p 0.10  1.43 (0.93-2.19) p 0.10`,
      formula: "bootstrap: draw 83 patients with replacement, refit the Cox model, repeat 1,000 times",
      filled: "bootstrap HR: median 1.40, 95% range 0.88 to 2.48  -> the paper's 1.33 is well inside",
      output: `bosentan subgroup   ours: HR 2.24 (0.96-5.22) p 0.06, adjusted for severity p 0.06
                    paper: HR 1.75 (0.94-3.26) p 0.08, adjusted for severity p 0.41`,
      look: "Counts identical; HRs within chance; but the severity adjustment does not remove our bosentan signal.",
      meaning: <>The CSV files copy the trial's design and counts exactly. The hazard ratios differ by chance only. One real link is lost (severity ↔ bosentan), so the data are good for <b>testing methods</b>, never for clinical conclusions.</>,
      crop: cPp, cropCap: "Paper, page 4, right column, Per protocol analysis, lines 1 to 3.",
    },
  },
  {
    comp: "PaperLimits", stage: 4, task: "Task 3",
    chain: ["the paper's plan", "d = 4 (zα + zβ)² / (ln HR)²", "81 events: 80% one-sided, 70% two-sided", "underpowered"],
    evidence: { dir: "neutral", text: "The paper itself was underpowered (83 of 120 planned patients, one-sided plan)." },
    detail: {
      dummy: `the plan of a trial: which HR to detect, which alpha, which power
-> how many healing EVENTS the Cox test needs (Schoenfeld 1983)`,
      real: `planned HR 1.737, 80% power, one-sided 5%  -> 81 healing events
recruited 83 of the 120 planned patients`,
      formula: "d = 4 × (z_alpha + z_power)² / (ln HR)²        ln(1.737) = 0.552,  (ln HR)² = 0.305",
      filled: "one-sided: 4 × (1.645 + 0.842)² / 0.305 = 81     two-sided: 4 × (1.960 + 0.842)² / 0.305 = 103",
      output: "81 events: power one-sided 0.80, two-sided 0.70",
      look: "The analysis was two-sided, so the real power was 70%, not 80%.",
      meaning: <>Even the main question was underpowered, and H was never planned at all. The paper calls the bosentan result "promising" but never tests it as an interaction. So the real trial cannot answer H: we build <b>virtual trials</b> (stage 5).</>,
      crop: cPlan, cropCap: "Paper, page 2, left column, Statistical analysis: 144 ulcers, 81 events.",
      crop2: cDose, crop2Cap: "Paper, page 6, left column: dose and recruitment limits, 'underpowered'.",
    },
  },
  {
    comp: "Generator", stage: 5, task: "Part B, checks 1 and 2",
    chain: ["83 real patients", "rate = speed × frailty × HRs", "virtual trials like the real", "H can be switched on/off"],
    evidence: { dir: "neutral", text: "A generator with 2 tuned numbers copies the real trial and lets us switch H on or off." },
    detail: {
      dummy: `one virtual patient:
1 coin toss -> A          2 bosentan? p = 0.337 -> B     3 number of ulcers (copied)
4 last visit (copied)     5 healing strength (frailty)   6 healing time ~ Exponential
7 seen only at W4/W8/W12  -> healed if seen by the last visit, else censored`,
      real: `speed 0.15 per week, frailty variance 0.5 (tuned on the 83 patients)
P(bosentan) = 28 / 83 = 0.337;  ulcers per patient and last visits copied from the files`,
      formula: "rate = speed × strength × HR_A^A × HR_B^B × HR_AxB^(A·B)       time ~ Exponential(rate)",
      filled: "to make Cox SEE 2.45, the generator needs 2.45^1.361 = 3.38  (factor 1.361 from calibration)",
      output: `factor  generator AxB  Cox sees
 1.35        3.353       2.436
 1.40        3.506       2.502
factor = 1.361; to make Cox see 2.45, the generator uses an interaction of 3.38`,
      look: "Cox sees a smaller interaction than the generator (frailty dilutes it), hence the factor.",
      meaning: <>The virtual patients heal like the real ones (check S1) and my fast Cox function equals lifelines (largest difference: HR 1.1e-04). Now we can ask: is the test itself fair?</>,
      fig: fGen, figCap: "Check S1: % healed per group, real vs virtual.",
    },
  },
  {
    comp: "Checks", stage: 5, task: "Task 4 and Task 6",
    chain: ["2,000 trials, H false", "rate = alarms / trials, Wilson CI", `${S3["rate %"].toFixed(2)}% (${S3["CI low %"].toFixed(1)}-${S3["CI high %"].toFixed(1)})`, "test too optimistic"],
    evidence: { dir: "against", text: `The test is too optimistic (${S3["rate %"].toFixed(2)}% false alarms, not 5%), so p = 0.08 is weaker than it looks.` },
    detail: {
      dummy: `trial  true interaction  p      false alarm?
1      1 (H false)       0.86   no
2      1 (H false)       0.03   YES  (p < 0.05 although H is false)
...    a fair test says YES in 5% of the trials`,
      real: `patients  rate %  CI low %  CI high %  trials
      83    ${S3["rate %"].toFixed(2)}      ${S3["CI low %"].toFixed(2)}       ${S3["CI high %"].toFixed(2)}    2000
     200    7.20      5.76       8.97    1000
     400    6.80      5.40       8.53    1000`,
      formula: "rate = trials with p < 0.05 / trials        95% CI: Wilson interval",
      filled: `${Math.round(S3["rate %"] * 20)} / 2,000 = ${S3["rate %"].toFixed(2)}%,  CI ${S3["CI low %"].toFixed(2)} to ${S3["CI high %"].toFixed(2)}%  -> 5% is outside`,
      output: `{'rate %': ${S3["rate %"]}, 'MC-SE %': ${S3["MC-SE %"]}, 'CI low %': ${S3["CI low %"]}, 'CI high %': ${S3["CI high %"]}, 'trials': 2000}
S4 (broken generator): ulcers healed after the last visit = 213 -> FAIL, as it should`,
      look: "The CI does not include 5%: the extra false alarms are real, and shrink with more patients.",
      meaning: <>With 83 patients the robust SE is a bit too small, so the test says "found it" too often. Our p = 0.08 is therefore even less convincing. S4 is now a real check: it catches a broken generator.</>,
      fig: fNull, figCap: "p-values of 2,000 virtual trials where H is false.",
    },
  },
  {
    comp: "ManyTrials", stage: 6, task: "Task 5",
    chain: ["virtual trials, H true", "power = trials with p < 0.05 / trials", `83 patients: ${pw(83, 2.45).toFixed(0)}%`, "83 were never enough"],
    evidence: { dir: "neutral", text: `Even if H is true at 2.45, 83 patients find it only ${pw(83, 2.45).toFixed(0)}% of the time: a miss says little.` },
    detail: {
      dummy: `world: H TRUE (interaction 2.45), 83 patients
trial 1: p = 0.02 found   trial 2: p = 0.31 missed   trial 3: p = 0.04 found ...
power = found / trials`,
      real: `true interaction HR  1.00  1.50  2.00  2.45  3.00
patients
83                  ${G.table[0].map((v) => v.toFixed(1).padStart(4)).join("  ")}
200                 ${G.table[2].map((v) => v.toFixed(1).padStart(4)).join("  ")}
400                 ${G.table[4].map((v) => v.toFixed(1).padStart(4)).join("  ")}`,
      formula: "power = trials with p < 0.05 / trials   (column 1.0 = false alarms)",
      filled: `83 patients, HR 2.45:  ${pw(83, 2.45).toFixed(1)}%    HR 2.0: ${pw(83, 2.0).toFixed(1)}%    HR 1.5: ${pw(83, 1.5).toFixed(1)}%`,
      output: `patients needed for 80% power: {1.5: 'more than 600', 2.0: ${G.n80["2.0"]}, 2.45: ${G.n80["2.45"]}, 3.0: ${G.n80["3.0"]}}`,
      look: "Row 83: far below 80% in every column.",
      meaning: <>83 patients could not answer H even if it were true. 80% power needs about {G.n80["2.45"]} patients (2.45), {G.n80["2.0"]} (2.0) or more than 600 (1.5). Which true value is realistic? Stage 7.</>,
      fig: fPower, figCap: "Power vs number of patients, one line per true interaction.",
      crop: cDose, cropCap: "Paper, page 6, left column: 'makes the study underpowered'.",
    },
  },
  {
    comp: "FourCells", stage: 7, task: "Task 7",
    chain: ["% healed in 4 cells", "interaction = HR with B / HR without B", "paper subgroup: 20% power", "only strong synergy is findable"],
    evidence: { dir: "neutral", text: "Written as % healed, the paper's own subgroup (interaction ~1.5) gives only 20% power." },
    detail: {
      dummy: `% healed at W12     no bosentan   bosentan
placebo                 66           66
sildenafil              71           85     <- the paper's subgroup scenario`,
      real: sim.c7.map((s) => `${s.name.padEnd(24)} ${s.cells.join("/").padEnd(12)} HR ${s.hr.toFixed(2)}  power ${s.power.map((p) => p.toFixed(1)).join(" / ")}`).join("\n"),
      formula: "interaction = HR of sildenafil WITH bosentan / HR of sildenafil WITHOUT bosentan",
      filled: "paper's subgroup:  1.75 / 1.15 = 1.52  (≈ 1.53)",
      output: "power at 83 / 200 / 400 patients (1,000 trials each), last column above",
      look: "The paper's subgroup: 20.4% power at 83 patients, 57% at 400.",
      meaning: <>Only a strong synergy is findable with a trial of this size. A high placebo healing rate does not lower power by itself: more healing gives more events and a more precise test.</>,
      fig: fCells, figCap: "Power of each 4-cell scenario at 83, 200 and 400 patients.",
      crop: cPlac, cropCap: "Paper, page 5, left column: an unexpectedly high placebo healing rate.",
    },
  },
  {
    comp: "Confounding", stage: 7, task: "Task 8",
    chain: ["severity → bosentan", "+ sildenafil better if severe", "fake H in 14%", "adjust for severity"],
    evidence: { dir: "against", text: "Severity can fake H (14% of trials, 27% with 300 patients); the paper's adjusted p = 0.41 fits this." },
    detail: {
      dummy: `severe patient -> takes bosentan more often
severe patient -> sildenafil works better (a severity effect, not a bosentan effect)
=> sildenafil looks better in bosentan users: a FAKE A × B`,
      real: C8.map((r) => `${r.key} ${r.name.padEnd(62).slice(0, 62)} ${String(r.n).padStart(3)} pts  ${r.rate.toFixed(1)}%`).join("\n"),
      formula: "adjusted model: hazard = base × exp(b1·A + b2·B + b3·A×B + b4·severe + b5·A×severe)",
      filled: `world 8c: ${C8[2].rate.toFixed(1)}% fake alarms -> adjusted ${C8[3].rate.toFixed(1)}%;  300 patients: ${C8[4].rate.toFixed(1)}% -> ${C8[5].rate.toFixed(1)}%`,
      output: "true interaction = 1 in every world; the % = trials that still find p < 0.05",
      look: "A bigger trial makes the bias WORSE (14% -> 27%) unless the analysis adjusts.",
      meaning: <>Sicker patients taking bosentan is not enough to fake H. But if sildenafil simply works better in severe patients, a fake interaction appears. The paper's bosentan p going from 0.08 to 0.41 after adjusting for severity is exactly this pattern.</>,
      fig: fConf, figCap: "% of trials finding a fake interaction, with and without the severity adjustment.",
      crop: cSub, cropCap: "Paper, page 4, right column: bosentan subgroup, p = 0.41 after adjustment.",
    },
  },
  {
    comp: "WinnersCurse", stage: 7, task: "Task 9",
    chain: ["5,000 trials, truth 1.5", "keep trials with 0.05 ≤ p < 0.10", `median ${c9.near.toFixed(2)}`, "2.45 is likely too high"],
    evidence: { dir: "against", text: `A trial like ours (p ≈ 0.08) reports ~${c9.near.toFixed(1)} when the truth is 1.5: 2.45 is likely too high.` },
    detail: {
      dummy: `truth 1.5. trial A: 1.2 (p 0.6)   trial B: 2.3 (p 0.07)   trial C: 3.1 (p 0.02)
only B and C "look interesting", and both are far above 1.5`,
      real: sim.c9.table.map((r) => `truth ${r.true.toFixed(2)}: power ${r.power.toFixed(1)}%  median all ${r.all.toFixed(2)}  p 0.05-0.10 ${r.near.toFixed(2)}  p<0.05 ${r.sig.toFixed(2)}`).join("\n"),
      formula: "median HR of the trials selected by their p-value",
      filled: `truth 1.5:  all trials ${c9.all.toFixed(2)},  0.05 ≤ p < 0.10 ${c9.near.toFixed(2)},  p < 0.05 ${c9.sig.toFixed(2)}`,
      output: "a small trial can only look nearly significant if its estimate is big",
      look: `Our 2.45 sits right where a true 1.5 to 2.0 would land after selection.`,
      meaning: <>Plan the next trial for a true interaction of 1.5 to 2.0, not 2.45. That is why stage 8 asks for ~250-300 patients and not 171.</>,
      fig: fWin, figCap: "Interaction HR of 5,000 virtual 83-patient trials, truth 1.5.",
    },
  },
  {
    comp: "Designs", stage: 7, task: "Task 10",
    chain: ["5 designs", "n80 = smallest n with power ≥ 80%", `enrich 50%: ~${D.D2.n80}`, "the best new trial"],
    evidence: { dir: "neutral", text: `Best new trial: 50% bosentan users (stratified), about ${D.D2.n80} patients.` },
    detail: {
      dummy: `design         what changes                    power at 200 / 300
D0 like SEDUCE coin toss, 34% bosentan          ${D.D0.power[2]} / ${D.D0.power[3]}
D2 enrich      recruit 50% bosentan users      ${D.D2.power[2]} / ${D.D2.power[3]}`,
      real: sim.c10.designs.map((d) => `${d.name.padEnd(16)} n80 ~${String(d.n80).padStart(3)}   ${d.what}`).join("\n"),
      formula: "n80 = the n where the power line crosses 80% (straight line between 2 sizes)",
      filled: `D2: ${D.D2.power[2]}% at 200 and ${D.D2.power[3]}% at 300  ->  ~${D.D2.n80} patients`,
      output: `patients for 80% power: ${sim.c10.designs.map((d) => `${d.name.split(" ")[0]} ${d.n80}`).join(", ")}`,
      look: "D2 (enrich) is lowest; D3 (count at W12) is clearly worse.",
      meaning: <>Enrich the trial to half bosentan users and stratify the coin toss. Keep time to healing per ulcer as the endpoint: counting ulcers at W12 throws away when they healed.</>,
      fig: fDes, figCap: "Patients needed for 80% power per design (true interaction 2.0).",
    },
  },
  {
    comp: "Robustness", stage: 7, task: "Task 11",
    chain: ["7 simulators", "same tests, other assumptions", `frailty ×3: ${V.V6.p300}% at 300`, "direction holds"],
    evidence: { dir: "neutral", text: "In 7 different simulators the direction holds; the sample size is the fragile number." },
    detail: {
      dummy: `same question, different simulator:
V1 slow start  V2 fast start  V3 drug dropout  V4 dropout if open  V5/V6 stronger frailty`,
      real: sim.c11.map((v) => `${v.name.padEnd(24)} false alarms ${v.fa.toFixed(1)}%   power 83: ${v.p83.toFixed(1)}%   300: ${v.p300.toFixed(1)}%`).join("\n"),
      formula: "for each variant: re-calibrate, then false alarms (H false) and power (H true) as in stages 5 and 6",
      filled: `V0 reference: ${V.V0.p300}% at 300;  V5 frailty ×2: ${V.V5.p300}%;  V6 frailty ×3: ${V.V6.p300}%`,
      output: "false alarms stay 5.6-7.8%; power at 83 stays 17-39%",
      look: "Stronger frailty (ulcers of a patient more alike) cuts power the most.",
      meaning: <>Every simulator agrees: the test is a bit optimistic and 83 patients are far too few. If ulcers of one patient are more alike than in my model, even 300 patients are not enough.</>,
      fig: fRob, figCap: "Power at 83 and 300 patients in each simulator variant.",
    },
  },
  {
    comp: "Circularity", stage: 8, task: "version 1 notebook, Section 21",
    chain: ["83 real + 400 virtual", "z = b / SE, SE ∝ 1 / √n", `p = ${sim.circularity.p_mix.toExponential(1)}`, "copies are not evidence"],
    evidence: { dir: "neutral", text: "Adding virtual patients shrinks p but adds no evidence: they are copies of our own result." },
    detail: {
      dummy: `ask the same witness 400 times: the story sounds surer, it is not truer`,
      real: `real trial:              83 patients  interaction ${sim.circularity.hr_real.toFixed(2)}  p = ${sim.circularity.p_real.toFixed(3)}
real + 400 virtual:     483 patients  interaction ${sim.circularity.hr_mix.toFixed(2)}  p = ${sim.circularity.p_mix.toExponential(1)}`,
      formula: "SE shrinks like 1 / √n, so z = b / SE grows and p falls, whatever b is",
      filled: "483 / 83 = 5.8 times more rows -> SE about √5.8 = 2.4 times smaller",
      output: `p_mix = ${sim.circularity.p_mix.toExponential(2)}`,
      look: "The tiny p comes from the generator's own setting, not from new patients.",
      meaning: <>The simulator is for <b>planning</b> trials (power, design, bias), never for proving H.</>,
    },
  },
  {
    comp: "Summary", stage: 8, task: "Final answer",
    chain: ["stages 1-7", "weigh for / against", "not enough evidence", "new trial ~250-300, half on B"],
    evidence: null,
    detail: {
      dummy: `for H:      interaction 2.45, the gap is bigger with bosentan
against H:  p = 0.08 with a too-optimistic test; severity can fake it; 2.45 likely inflated
neutral:    83 patients had only 20-54% power`,
      real: `real test     2.45 (0.90-6.72), p = 0.080
trust         false alarms ${S3["rate %"].toFixed(2)}% (5% expected)
power         ${pw(83, 1.5).toFixed(0)}% (1.5) to ${pw(83, 2.45).toFixed(0)}% (2.45) at 83 patients
explore       winner's curse ~${c9.near.toFixed(1)} from a true 1.5; severity can fake H
design        enrich to 50% bosentan: ~${D.D2.n80} patients`,
      formula: "decision = evidence (stage 3) weighed by trust (5), power (6) and the checks of H (7)",
      filled: "a weak hint × an optimistic test × low power × a possible bias  =  not enough evidence",
      output: "H: not proven, not disproven.\nNext trial: ~250-300 patients, half on bosentan, stratified by severity.",
      look: "The answer is a trial design, not a yes / no.",
      meaning: <>The SEDUCE data cannot say whether H is true. A trial built for H needs about 250-300 patients, half of them on bosentan, randomised within severity strata, with time to healing per ulcer and a clustered Cox interaction test.</>,
      fig: fPipe, figCap: "The whole pipeline in one picture.",
      crop: cConc, cropCap: "Paper, page 6, left column, Conclusion: 'promising' in bosentan users.",
    },
  },
  {
    comp: "OwnData", stage: 9, task: "the whole notebook (it runs on new files unchanged)",
    chain: ["your 3 CSV files", "same code as stages 1-3", "counts, KM, Cox, interaction", "is H visible in your data?"],
    evidence: null,
    detail: {
      dummy: `patients.csv  needs: patient_id, treatment (A / Placebo), background_therapy_B, last_assessed_week
ulcers.csv    needs: du_id, patient_id, time_weeks, event_healed
visits.csv    optional here (shown as a row count)`,
      real: "drop the 3 original files: you must get 83 / 192 / 55 censored, HR 1.42, interaction 2.45 (p 0.08)",
      formula: "the same JS functions as the rest of the app: kaplanMeier(), coxFit(), interactionTest()",
      filled: "quick power: 200 virtual trials built from YOUR patient mix (ulcers per patient, bosentan share, last visits)",
      output: "everything runs in your browser; nothing is uploaded",
      look: "Stages 5-7 (110,000 Cox fits) are not re-run here: use the notebook for them.",
      meaning: <>More data in the future? Drop it here first for a quick look; then run <code>Ubaid_DU_followup_answers.ipynb</code> on the same files for the full answer.</>,
    },
  },
];
