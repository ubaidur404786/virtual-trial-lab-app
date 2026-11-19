import React from "react";
import { motion } from "framer-motion";
import { Chapter } from "../components/ui.jsx";
import { COLORS, interaction, primary, sim } from "../data.js";

export default function Summary() {
  const pw = (n) => sim.power.find((d) => d.scenario === "H true" && d.patients === n)?.["% of trials with p < 0.05"];
  const need = sim.power.find((d) => d.scenario === "H true" && d["% of trials with p < 0.05"] >= 80)?.patients;
  const rows = [
    ["Do ulcers heal faster with A? (primary)", "Cox, clustered by patient", `HR = ${primary.hr.toFixed(2)} (${primary.lo.toFixed(2)}–${primary.hi.toFixed(2)}), p = ${primary.p.toFixed(2)}`, "cannot reject H0"],
    ["All ulcers healed at week 12", "two-proportion z-test", "70% vs 61%, p = 0.38", "cannot reject H0"],
    ["Pain change", "Welch t-test", "−25.8 vs −9.5, p = 0.051", "cannot reject H0 (borderline)"],
    ["H: A works better with B", "Cox with A × B", `ratio = ${interaction.AxB.hr.toFixed(2)} (${interaction.AxB.lo.toFixed(2)}–${interaction.AxB.hi.toFixed(2)}), p = ${interaction.AxB.p.toFixed(2)}`, "cannot reject H0 (hint only)"],
    ["Part 3: is the test fair?", "300 virtual trials, H false", `false alarms ${sim.checks.false_alarm.toFixed(1)}%`, sim.checks.S3_pass ? "fair (S3 pass)" : "too many false alarms (S3 fail)"],
    ["Part 3: could 83 patients find H?", "300 virtual trials, H true", `power ${pw(83)?.toFixed(0)}% at 83 patients`, need ? `80% reached by ${need} patients (optimistic)` : "more than 800 patients"],
  ];
  return (
    <Chapter
      n={11}
      kicker="the answer"
      title="So, does A work better with B?"
      lead={<>All results point the same way: A <b>may</b> help, more with B. None is significant. The simulator explains why: the trial is too small to know.</>}
      answer="Not enough evidence yet. Not significant means not enough evidence, not “no effect”. The next trial needs at least about 200 patients, more if the true effect is smaller, and should randomise A within B users."
    >
      <div className="card scroll">
        <table className="t">
          <thead><tr><th>Question</th><th>Method</th><th>Result</th><th>Decision</th></tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <motion.tr key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.1 }}>
                <td><b>{r[0]}</b></td><td>{r[1]}</td><td style={{ fontVariantNumeric: "tabular-nums" }}>{r[2]}</td>
                <td><span className={`badge ${r[3].startsWith("cannot") ? "badge--warn" : r[3].includes("fail") || r[3].includes("too many") ? "badge--fail" : "badge--pass"}`}>{r[3]}</span></td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid3 mt">
        <div className="card" style={{ borderColor: "rgba(12,133,153,.4)" }}><h3>What we know</h3><p>A <b>may</b> help, more with B. The data give a <b>hint</b>, not proof.</p></div>
        <div className="card" style={{ borderColor: "rgba(112,72,232,.4)" }}><h3>Why we cannot be sure</h3><p>Only 83 patients and 28 on B. B was not randomised. The trial was not designed to test H.</p></div>
        <div className="card" style={{ borderColor: "rgba(47,158,68,.4)" }}><h3>What to do next</h3><p>A new trial with <b>at least about 200 patients</b> (more if the true effect is smaller than 2.45) that <b>randomises A within B users</b>. Use the simulator to plan it.</p></div>
      </div>
      <p className="note mt" style={{ color: "#5b6478" }}>
        Every number on this page comes from the 3 data files and from Part 3 of the notebook. The browser re-computes Part 2 with the same Cox model (Efron ties, robust SE clustered by patient) and gives the same numbers as lifelines.
      </p>
    </Chapter>
  );
}
