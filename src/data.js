// All numbers in the app come from two files made by Python:
//   real_data.json    <- web_app/export_real_data.py (the 3 CSV files, cleaned like the notebook)
//   sim_results.json  <- web_app/export_version1_results.py (runs the code of
//                        prepare_notebook/version1_DU_trial_analysis.ipynb with the same seeds)
//
// Names: the data files call the drugs "A" and "B". The paper (SEDUCE trial) tells us
//   A = sildenafil 20 mg three times a day (randomised against placebo)
//   B = bosentan, already taken by the patient before the trial (NOT randomised)
// In the code below the columns keep their short names: r.A = 1 means sildenafil, r.B = 1 means bosentan.
import real from "./data/real_data.json";
import sim from "./data/sim_results.json";
import { coxFit, interactionTest, kaplanMeier } from "./lib/stats.js";

export { real, sim };

export const ulcers = real.ulcers;
export const patients = real.patients;
export const visits = real.visits;

// Part 2 re-computed live in the browser (same model as lifelines, checked against the notebook)
export const primary = coxFit(ulcers, ["A"]).A;                        // sildenafil vs placebo
export const interaction = interactionTest(ulcers).fit;                // sildenafil x bosentan
export const subNoB = coxFit(ulcers.filter((r) => !r.B), ["A"]).A;     // sildenafil effect without bosentan
export const subB = coxFit(ulcers.filter((r) => r.B), ["A"]).A;        // sildenafil effect with bosentan

// Kaplan-Meier curves. Keys: A = sildenafil, P = placebo, 0 = no bosentan, 1 = bosentan
export const km = {
  A: kaplanMeier(ulcers.filter((r) => r.A)),
  P: kaplanMeier(ulcers.filter((r) => !r.A)),
  A0: kaplanMeier(ulcers.filter((r) => r.A && !r.B)),
  A1: kaplanMeier(ulcers.filter((r) => r.A && r.B)),
  P0: kaplanMeier(ulcers.filter((r) => !r.A && !r.B)),
  P1: kaplanMeier(ulcers.filter((r) => !r.A && r.B)),
};

// what the generator copies from the real patients (notebook Section 12)
export const genBase = {
  pB: sim.generator.p_B,
  countsB0: sim.generator.counts_B0,
  countsB1: sim.generator.counts_B1,
  lastWeeks: sim.generator.last_weeks,
  speed: sim.generator.speed,
  frailty: sim.generator.frailty,
  hrA: sim.generator.gen.A,
  hrB: sim.generator.gen.B,
  hrAxB: sim.generator.gen.AxB,
};

// convert an interaction "as the Cox model sees it" into the value inside the generator (Section 12.4)
export const toGen = (hrSeen) => Math.exp(sim.generator.factor * Math.log(hrSeen));

// Colour = meaning everywhere: sildenafil teal, placebo grey, bosentan violet
export const COLORS = {
  A: "#0c8599", P: "#868e96", B: "#7048e8", heal: "#2f9e44", cens: "#e8590c", reject: "#e03131", accept: "#1c7ed6", gold: "#f59f00",
};

// plain-language group names, used in legends and tables (no hover there: legends stay short)
export const NAMES = {
  A: "sildenafil", P: "placebo",
  A0: "sildenafil, no bosentan", A1: "sildenafil + bosentan",
  P0: "placebo, no bosentan", P1: "placebo + bosentan",
};
