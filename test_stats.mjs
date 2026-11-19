// Check the JS engine against the notebook (lifelines): node test_stats.mjs
import fs from "fs";
import { coxFit, interactionTest, kaplanMeier, makeRng, makeVirtualTrial } from "./src/lib/stats.js";

const d = JSON.parse(fs.readFileSync("./src/data/real_data.json"));
const f1 = coxFit(d.ulcers, ["A"]);
console.log("primary A   (notebook HR 1.42, p 0.18):", f1.A.hr.toFixed(2), f1.A.p.toFixed(3));
const it = interactionTest(d.ulcers).fit;
console.log("interaction (notebook 2.45, CI 0.90-6.72, p 0.08):", it.AxB.hr.toFixed(2), it.AxB.lo.toFixed(2), it.AxB.hi.toFixed(2), it.AxB.p.toFixed(3));
console.log("  A", it.A.hr.toFixed(2), " B", it.B.hr.toFixed(2));
const km = (g) => kaplanMeier(d.ulcers.filter(g)).map((x) => `${x.t}:${x.s.toFixed(3)}`).join(" ");
console.log("KM A (S12 0.183):", km((r) => r.A), "| KM P (S12 0.319):", km((r) => !r.A));

const pB = d.patients.filter((p) => p.B).length / d.patients.length;
const cfg = {
  speed: 0.15, frailty: 0.5, hrA: 1, hrB: 1, hrAxB: 1, pB,
  countsB0: d.patients.filter((p) => !p.B).map((p) => p.n_ulc),
  countsB1: d.patients.filter((p) => p.B).map((p) => p.n_ulc),
  lastWeeks: d.patients.map((p) => p.last),
};
const rng = makeRng(1);
let fa = 0;
const t0 = Date.now();
for (let i = 0; i < 300; i++) if (interactionTest(makeVirtualTrial({ ...cfg, n: 83 }, rng).rows).p < 0.05) fa++;
console.log("false alarms H false n=83:", (fa / 3).toFixed(1), "% in", Date.now() - t0, "ms");
const t1 = Date.now();
interactionTest(makeVirtualTrial({ ...cfg, n: 800 }, rng).rows);
console.log("one n=800 fit:", Date.now() - t1, "ms");
