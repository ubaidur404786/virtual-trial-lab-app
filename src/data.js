// All numbers in the app come from two files made by Python:
//   real_data.json    <- web_app/export_real_data.py (the 3 CSV files, cleaned like the notebook)
//   sim_results.json  <- last code cell of Part 3 in Ubaid_DU_trail_analysis.ipynb
import real from "./data/real_data.json";
import sim from "./data/sim_results.json";
import { coxFit, interactionTest, kaplanMeier } from "./lib/stats.js";

export { real, sim };

export const ulcers = real.ulcers;
export const patients = real.patients;
export const visits = real.visits;

// Part 2 re-computed live in the browser (same model as lifelines, checked against the notebook)
export const primary = coxFit(ulcers, ["A"]).A;
export const interaction = interactionTest(ulcers).fit;
export const subNoB = coxFit(ulcers.filter((r) => !r.B), ["A"]).A;
export const subB = coxFit(ulcers.filter((r) => r.B), ["A"]).A;

export const km = {
  A: kaplanMeier(ulcers.filter((r) => r.A)),
  P: kaplanMeier(ulcers.filter((r) => !r.A)),
  A0: kaplanMeier(ulcers.filter((r) => r.A && !r.B)),
  A1: kaplanMeier(ulcers.filter((r) => r.A && r.B)),
  P0: kaplanMeier(ulcers.filter((r) => !r.A && !r.B)),
  P1: kaplanMeier(ulcers.filter((r) => !r.A && r.B)),
};

// what the generator copies from the real patients (Part 3, Section 10.6)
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

export const COLORS = {
  A: "#0c8599", P: "#868e96", B: "#7048e8", heal: "#2f9e44", cens: "#e8590c", reject: "#e03131", accept: "#1c7ed6", gold: "#f59f00",
};
