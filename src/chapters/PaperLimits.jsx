// Chapter 8 (email item A3): the limitations the paper admits, what it does not say, and one of them
// (the sample size was planned for a one-sided test) worked out live.
import React, { useState } from "react";
import { motion } from "framer-motion";
import { Ch, Chapter, Explain, Extra, Slider, Source, Term } from "../components/ui.jsx";
import { COLORS } from "../data.js";
import { normalCdf } from "../lib/stats.js";
import reasonsImg from "../assets/paper/10_reasons_primary_not_reached.jpg";
import limitsImg from "../assets/paper/12_strengths_limitations_conclusion.jpg";
import statsImg from "../assets/paper/03_statistical_analysis_sample_size.jpg";

// [what the authors say, what it means in plain words, where the app looks at it]
const ADMITTED = [
  ["Placebo healed unexpectedly well (66% instead of about 30%)", "Good wound care in expert centres. Less room for sildenafil to show a gain.", <><Ch to="FourCells" /> shows a high placebo rate does NOT by itself lower power</>],
  ["Time to healing is inaccurate (visits only every 4 weeks)", "An ulcer healed at week 8 + 5 days and one at week 8 + 25 days both count as “healed at 12”.", <>chapters <Ch to="Censoring">2</Ch> and <Ch to="Checks">10</Ch>: these tied times make the test too optimistic</>],
  ["Calcium channel blockers may have helped placebo patients", "Another drug for blood flow, taken more often in the placebo arm.", <><Ch to="PaperMatch" /> (23/42 vs 28/41 users)</>],
  ["Low compliance limit (66%) for the per-protocol group", "Patients who took little drug still count as “per protocol”.", ""],
  ["Dose may be too low (20 mg, 3 times a day)", "Up to 80 mg 3 times a day is used in lung hypertension. A real effect may be hidden.", ""],
  ["Recruitment target not reached (83 of 120 patients)", "Funding ended. Fewer patients = less power.", <><Ch to="ManyTrials" /></>],
  ["Sample size planned for a one-sided test, but two-sided tests were used", "The trial was underpowered even by its own plan.", "worked out on this page"],
  ["Time to healing is hard to measure; future trials may prefer the number of ulcers at each visit", "The authors suggest another main endpoint.", <><Ch to="Designs" /> tests this idea</>],
  ["Raynaud measured with a simple 0-100 scale, not the standard Raynaud score", "A weak secondary endpoint.", ""],
];

const NOT_SAID = [
  ["No interaction test", "The bosentan finding is a subgroup p-value (0.08) that disappears after adjustment (0.41), yet the abstract calls it “promising”."],
  ["Subgroup probably chosen after seeing the data", "Bosentan was not randomised, and several subgroups were looked at (season, bosentan, ulcer size) with no correction."],
  ["Big chance imbalance at baseline", "Disease duration 9.6 years (sildenafil) vs 4.1 years (placebo). Not discussed."],
  ["Wrong percentages in Table 1", "Calcium channel blockers: 23/42 = 54.8% and 28/41 = 68.3%, not 45.1% and 54.9%."],
  ["A typo in the text", "“29 patients (70.3%)” fully healed, but Table 3 (and 26/37 = 70.3%) says 26."],
  ["The significant count result may be fragile", "Plain Poisson gives p = 0.01 (paper) / 0.007 (ours). The counts vary 4 times more than Poisson allows; with a robust SE p = 0.15."],
  ["Funding", "An unrestricted grant from Pfizer, the maker of sildenafil. It is declared, which is good practice."],
];

const powerOf = (events, hr, z) => normalCdf(Math.sqrt((events * Math.log(hr) ** 2) / 4) - z) * 100;

function PowerVsEvents({ events, hr }) {
  const W = 620, H = 240, l = 44, r = 14, t = 14, b = 34;
  const x = (d) => l + ((d - 20) / 180) * (W - l - r);
  const y = (p) => t + (1 - p / 100) * (H - t - b);
  const line = (z) => Array.from({ length: 181 }, (_, i) => 20 + i).map((d, i) => `${i ? "L" : "M"}${x(d)},${y(powerOf(d, hr, z))}`).join(" ");
  const one = powerOf(events, hr, 1.645), two = powerOf(events, hr, 1.96);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Power against number of healing events, one-sided and two-sided tests">
      {[0, 20, 40, 60, 80, 100].map((v) => (
        <g key={v}><line x1={l} x2={W - r} y1={y(v)} y2={y(v)} stroke="rgba(23,32,51,.07)" /><text x={l - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#5b6478">{v}%</text></g>
      ))}
      <line x1={l} x2={W - r} y1={y(80)} y2={y(80)} stroke={COLORS.heal} strokeDasharray="5 4" />
      <text x={W - r} y={y(80) - 5} textAnchor="end" fontSize="11" fill={COLORS.heal}>80% (the goal)</text>
      <path d={line(1.645)} fill="none" stroke={COLORS.gold} strokeWidth="3" />
      <path d={line(1.96)} fill="none" stroke={COLORS.B} strokeWidth="3" />
      <line x1={x(events)} x2={x(events)} y1={t} y2={H - b} stroke="#172033" strokeDasharray="2 4" />
      <motion.circle initial={false} animate={{ cx: x(events), cy: y(one) }} r="6" fill={COLORS.gold} stroke="#fff" strokeWidth="2" />
      <motion.circle initial={false} animate={{ cx: x(events), cy: y(two) }} r="6" fill={COLORS.B} stroke="#fff" strokeWidth="2" />
      <text x={x(events) + 9} y={y(one) - 6} fontSize="12" fontWeight="700" fill={COLORS.gold}>{one.toFixed(0)}%</text>
      <text x={x(events) + 9} y={y(two) + 16} fontSize="12" fontWeight="700" fill={COLORS.B}>{two.toFixed(0)}%</text>
      {[20, 60, 100, 140, 180].map((d) => <text key={d} x={x(d)} y={H - b + 16} textAnchor="middle" fontSize="11" fill="#5b6478">{d}</text>)}
      <text x={W - r} y={H - 2} textAnchor="end" fontSize="11" fill="#5b6478">number of healing events →</text>
    </svg>
  );
}

export default function PaperLimits() {
  const [events, setEvents] = useState(81);
  const [hr, setHr] = useState(1.737);
  return (
    <Chapter
      n={8}
      kicker="the paper"
      title="What does the paper admit about itself?"
      lead={<>Good papers list their own weak points. SEDUCE lists nine. On the left: each one in plain words. On the right: one of them worked out live. The planned 81 events give 80% power only for a <Term k="onesided">one-sided</Term> test.</>}
      answer={<>The authors admit a high placebo healing rate, inaccurate healing times, too few patients (83 of 120) and a sample size planned one-sided (two-sided power was only about 70%). They do not say that the bosentan finding was never tested as an interaction and disappears after adjustment.</>}
      myths={[{ myth: "If the authors list a limitation, it is not a problem any more.", truth: "Listing it is honest, but the result still carries it. Here several limitations point the same way: the trial was too small to answer either question." }]}
    >
      <div className="grid2">
        <div style={{ display: "grid", gap: 12 }}>
          <div className="card scroll">
            <h3>What the authors say (Discussion)</h3>
            <table className="t">
              <thead><tr><th>#</th><th>Limitation</th><th>In plain words</th><th>In this app</th></tr></thead>
              <tbody>
                {ADMITTED.map(([a, b, c], i) => (
                  <motion.tr key={a} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }}>
                    <td>{i + 1}</td><td><b>{a}</b></td><td>{b}</td><td className="note">{c}</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="card" style={{ borderColor: "rgba(224,49,49,.35)" }}>
            <h3>What the paper does NOT say (my critical reading)</h3>
            <ul style={{ margin: 0, paddingLeft: 18, color: "#3d4659" }}>
              {NOT_SAID.map(([a, b]) => <li key={a} style={{ marginBottom: 6 }}><b>{a}.</b> {b}</li>)}
            </ul>
          </div>
        </div>

        <div className="explain">
          <div className="viz">
            <h3 style={{ margin: "0 0 4px", fontSize: 15 }}>Limitation 7, live: power for the paper's planned sample size</h3>
            <PowerVsEvents events={events} hr={hr} />
            <div className="legend">
              <span><span className="dot" style={{ background: COLORS.gold }} />one-sided test (the plan)</span>
              <span><span className="dot" style={{ background: COLORS.B }} />two-sided test (what was done)</span>
            </div>
            <div className="mt">
              <Slider label="Healing events" value={events} min={20} max={200} step={1} onChange={setEvents} />
              <Slider label="Hazard ratio the trial hoped for" value={hr} min={1.2} max={2.5} step={0.01} onChange={setHr} fmt={(v) => v.toFixed(2)} />
              <button className="btn btn--small" onClick={() => { setEvents(81); setHr(1.737); }}>Back to the paper's plan (81 events, HR 1.737)</button>
            </div>
          </div>
          <Extra
            title="the sample-size formula by hand"
            flow={`events needed  d = 4 x (z_alpha + z_power)² / (ln HR)²      ln(1.737) = 0.552, squared = 0.305

one-sided 5% : z = 1.645  ->  d = 4 x (1.645 + 0.842)² / 0.305 = 81    <- the paper's 81
two-sided 5% : z = 1.960  ->  d = 4 x (1.960 + 0.842)² / 0.305 = 103

with 81 events and a two-sided test:
power = Phi( sqrt(81 x 0.305 / 4) - 1.96 ) = Phi(2.485 - 1.960) = Phi(0.525) = 70 %`}
          >
            <p>So the plan was only right for a one-sided test. And this is before taking into account that ulcers of the same patient are linked, which lowers power further.</p>
          </Extra>
          <Explain
            tabs={{
              "Paper: limitations": (
                <>
                  <img className="paperimg" src={limitsImg} alt="Paper text: strengths and limitations, and conclusion" />
                  <p className="figcap">Hachulla et al. 2015, “Strengths and limitations” and “Conclusion” (CC BY-NC 4.0).</p>
                </>
              ),
              "Paper: reasons": (
                <>
                  <img className="paperimg" src={reasonsImg} alt="Paper text: the potential reasons for not reaching the primary end point" />
                  <p className="figcap">Hachulla et al. 2015, Discussion, “The potential reasons for not reaching the primary end point”.</p>
                </>
              ),
              "Paper: sample size": (
                <>
                  <img className="paperimg" src={statsImg} alt="Paper text: statistical analysis and sample size" />
                  <p className="figcap">Hachulla et al. 2015, “Statistical analysis”: 81 events for 80% power, HR 1.737.</p>
                </>
              ),
            }}
          />
        </div>
      </div>
      <Source nb="11" paper="Discussion, “Strengths and limitations”, “Statistical analysis”" />
    </Chapter>
  );
}
