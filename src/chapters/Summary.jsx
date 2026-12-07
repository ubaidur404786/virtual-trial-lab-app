// Chapter 18: the answer to the whole problem, every email item in one table, and how to say it to a clinician.
import React, { useContext, useState } from "react";
import { motion } from "framer-motion";
import { Ch, Chapter, Drug, Nav, Source } from "../components/ui.jsx";
import { interaction, primary, sim } from "../data.js";

const G = sim.power_grid;
const cell = (n, hr) => G.table[G.patients.indexOf(n)][G.hr.indexOf(hr)];

export default function Summary() {
  const [view, setView] = useState("answer");
  const nav = useContext(Nav);
  const rows = [
    ["Main question", "Do ulcers heal faster with sildenafil?", `HR ${primary.hr.toFixed(2)} (${primary.lo.toFixed(2)}-${primary.hi.toFixed(2)}), p = ${primary.p.toFixed(2)}; paper 1.33, p = 0.18`, "warn", "not enough evidence", "KaplanMeier"],
    ["Hypothesis H", "Does sildenafil work better with bosentan?", `interaction ${interaction.AxB.hr.toFixed(2)} (${interaction.AxB.lo.toFixed(2)}-${interaction.AxB.hi.toFixed(2)}), p = ${interaction.AxB.p.toFixed(2)}`, "warn", "a hint only", "Interaction"],
    ["A1", "What are A and B?", "A = sildenafil 20 mg 3 times a day; B = bosentan already taken (not randomised). All counts match the paper", "pass", "decoded", "Intro"],
    ["A2", "Our results vs the paper", "design, counts, healing % copied; HRs differ by chance; severity link lost (adjusted p 0.06 vs 0.41)", "warn", "methods only, no clinical use", "PaperMatch"],
    ["A3", "The paper's limitations", "high placebo healing, coarse visits, 83 of 120 patients, sample size planned one-sided (two-sided power about 70%)", "warn", "trial too small", "PaperLimits"],
    ["B4", "Is 8% false alarms real?", `${sim.checks.S3["rate %"].toFixed(2)}% with 2,000 trials (CI ${sim.checks.S3["CI low %"].toFixed(1)}-${sim.checks.S3["CI high %"].toFixed(1)}%)`, "fail", "real: test too optimistic", "Checks"],
    ["B5", "Power table", `83 patients: ${cell(83, 1.5).toFixed(0)}-${cell(83, 2.45).toFixed(0)}% power; 80% needs about 170 / 280 / 600+ patients (HR 2.45 / 2.0 / 1.5)`, "fail", "SEDUCE underpowered", "ManyTrials"],
    ["B6", "S4 fixed", "checks “no healing after the last visit” ulcer by ulcer; catches a broken generator (213 ulcers)", "pass", "pass, and can fail", "Checks"],
    ["C7", "Four-cell scenarios", "the paper's own subgroup: 20% power at 83 patients; high placebo healing does not by itself lower power", "fail", "low power", "FourCells"],
    ["C8", "Confounding by severity", "fake interaction in 14% (83 patients) and 27% (300) if sildenafil works better in severe patients; gone after adjusting", "warn", "adjust for severity", "Confounding"],
    ["C9", "Winner's curse", "with a truth of 1.5, trials like ours show about 2.2; significant ones about 2.8", "warn", "2.45 probably too big", "WinnersCurse"],
    ["C10", "Best design", "enrich to 50% bosentan users: about 250 patients; SEDUCE-like 275; count endpoint 465", "pass", "enrichment", "Designs"],
    ["C11", "Robustness", "direction holds in all 7 worlds; sample size grows a lot with stronger clustering", "warn", "measure clustering first", "Robustness"],
  ];

  return (
    <Chapter
      n={18}
      kicker="the answer"
      title="So, does sildenafil work better with bosentan?"
      lead={<>We cannot tell from this trial, and now we know <b>why</b> and <b>what would answer it</b>. Every request of the review is in the table below; click a row to jump to its chapter.</>}
      answer={<>Not enough evidence. The SEDUCE data cannot say whether H is true: the estimate is very uncertain, the test is a bit too optimistic, the trial had only 20-54% power, and part of the signal may be a severity effect in disguise. A new trial built for H needs about <b>250-300 patients, half of them on bosentan</b>, stratified by severity.</>}
    >
      <div className="switch mb" style={{ maxWidth: 560 }}>
        {[["answer", "The answer in 4 points"], ["table", "Every request"], ["clinician", "Said to a clinician"]].map(([k, l]) => (
          <button key={k} className={view === k ? "is-on" : ""} onClick={() => setView(k)}>{l}</button>
        ))}
      </div>

      {view === "answer" && (
        <div className="grid2" style={{ gridTemplateColumns: "1fr 1fr" }}>
          {[
            ["1. The data cannot tell", "rgba(28,126,214,.4)", <>Interaction {interaction.AxB.hr.toFixed(2)} with a CI from {interaction.AxB.lo.toFixed(2)} to {interaction.AxB.hi.toFixed(2)}. The robust Cox test gives 8.25% false alarms instead of 5%, so its p = 0.08 is too optimistic. The permutation test is fair (5.2% false alarms) and gives <b>p = 0.15</b>, so we do not reject the null. The trial had only 20-54% power to find H.</>],
            ["2. The signal is probably weaker than it looks", "rgba(245,159,0,.5)", <>A small trial can only look “nearly significant” with a big estimate (winner's curse), and part of it may be severity in disguise: the paper's own adjusted p is 0.41.</>],
            ["3. H is still worth testing", "rgba(112,72,232,.4)", <><Drug k="B" /> and <Drug k="A" /> act on two different vessel-narrowing pathways, so a synergy is plausible. But only a trial designed for it can answer.</>],
            ["4. The trial that would answer it", "rgba(47,158,68,.45)", <>About 250-300 patients, half on bosentan, sildenafil randomised inside bosentan and severity groups, time to healing of each ulcer, an interaction test written in advance, adjusted for severity, with a corrected SE or a permutation test.</>],
          ].map(([h, c, t], i) => (
            <motion.div key={h} className="card" style={{ borderColor: c, borderWidth: 2 }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
              <h3>{h}</h3><p>{t}</p>
            </motion.div>
          ))}
        </div>
      )}

      {view === "table" && (
        <div className="card scroll">
          <table className="t">
            <thead><tr><th>Item</th><th>Question</th><th>Result</th><th>Verdict</th></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <motion.tr key={r[0]} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 + i * 0.04 }}
                  style={{ cursor: "pointer" }} onClick={() => nav.go(nav.num(r[5]) - 1)} title={`Go to chapter ${nav.num(r[5])}`}>
                  <td><b>{r[0]}</b></td><td>{r[1]} <Ch to={r[5]}>→ chapter {nav.num(r[5])}</Ch></td><td style={{ fontVariantNumeric: "tabular-nums" }}>{r[2]}</td>
                  <td><span className={`badge badge--${r[3]}`}>{r[4]}</span></td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {view === "clinician" && (
        <div className="card" style={{ maxWidth: 780 }}>
          <p style={{ fontSize: 17, lineHeight: 1.6 }}>
            “In SEDUCE, about 66% of finger ulcers healed by week 12 on placebo and 78% on sildenafil, a difference that could be chance. In patients already on bosentan, sildenafil looked better, but that group had only 28 patients, they were sicker, and after adjusting for how severe their disease was the difference disappeared. With so few patients a difference this large easily appears by chance. To know whether bosentan really boosts sildenafil, we would need a new trial of about 250-300 patients, half of them on bosentan.”
          </p>
        </div>
      )}

      <div className="grid3 mt">
        <div className="card"><h3>What the simulator was for</h3><p>Design and method questions: is the test fair, what is the power, can bias fake H, which design. Never to “prove” H (<Ch to="Circularity" />).</p></div>
        <div className="card"><h3>Limits of this work</h3><p>Everything in the simulator depends on its assumptions (frailty, proportional hazards, new ulcers not affected by the drugs). It was calibrated on synthetic data, so its numbers illustrate the method, not a real protocol.</p></div>
        <div className="card"><h3>Fixing the optimistic test</h3><p>A permutation test (shuffle sildenafil within bosentan groups, keep each patient's ulcers together) brings false alarms from 8.5% to 5.2% on null virtual trials. On the real data it gives p = 0.15 for the interaction (robust Cox: 0.08).</p></div>
      </div>
      <Source nb="22 and 23" />
    </Chapter>
  );
}
