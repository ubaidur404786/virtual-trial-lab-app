// Chapter 16 (email item C11): are the conclusions robust if the generator is different?
// Seven worlds: hazard shape, two dropout rules, stronger frailty. Three conclusions are re-checked in each.
import React, { useState } from "react";
import { motion } from "framer-motion";
import { Chapter, Explain, Source, Term } from "../components/ui.jsx";
import { COLORS, sim } from "../data.js";

const V = sim.c11;
const CONCLUSIONS = [
  { k: "fa", title: "1. A few too many false alarms", holds: "holds everywhere", ok: true, text: "5.6% to 7.8% in all seven worlds (a fair test: 5%)." },
  { k: "p83", title: "2. 83 patients are far too few", holds: "holds everywhere", ok: true, text: "Power at 83 patients is 17% to 39% (true interaction 2.0)." },
  { k: "p300", title: "3. About 300 patients are enough", holds: "fragile", ok: false, text: "True when the hazard shape or the dropout rules change (81-86%). Not true if ulcers of one patient are more alike: 56% and 38%." },
];

function Bars({ k }) {
  const W = 620, l = 200, r = 46, rowH = 30, top = 14;
  const H = top + V.length * rowH + 18;
  const max = k === "fa" ? 12 : 100;
  const x = (v) => l + (v / max) * (W - l - r);
  const ref = k === "fa" ? 5 : 80;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Result in each generator variant">
      <line x1={x(ref)} x2={x(ref)} y1={top - 6} y2={H - 16} stroke={COLORS.heal} strokeDasharray="4 4" />
      <text x={x(ref)} y={H - 4} textAnchor="middle" fontSize="11" fill={COLORS.heal}>{k === "fa" ? "fair: 5%" : "goal: 80%"}</text>
      {V.map((d, i) => {
        const v = d[k];
        const bad = k === "p300" ? v < 80 : k === "p83" ? v < 80 : v > 5;
        return (
          <g key={d.name}>
            <text x={8} y={top + i * rowH + 15} fontSize="12" fill="#172033">{d.name}</text>
            <motion.rect x={l} y={top + i * rowH + 3} height={18} rx={4} fill={bad ? (k === "fa" ? COLORS.B : COLORS.reject) : COLORS.heal} opacity={k === "fa" ? 0.8 : 0.85}
              initial={false} animate={{ width: x(v) - l }} transition={{ type: "spring", stiffness: 140, damping: 20 }} />
            <motion.text y={top + i * rowH + 16} fontSize="11.5" fontWeight="700" initial={false} animate={{ x: x(v) + 6 }}>{v.toFixed(1)}%</motion.text>
          </g>
        );
      })}
    </svg>
  );
}

export default function Robustness() {
  const [k, setK] = useState("p300");
  return (
    <Chapter
      n={16}
      kicker="exploring H"
      title="Do the answers survive a different simulator?"
      lead={<>Everything so far used one generator. What if the real world is different? The notebook changed the generator in six ways and checked three conclusions again (2,000 trials for false alarms, 1,000 for each power). Pick a conclusion to see it in every world.</>}
      answer={<>The direction holds everywhere: the test is a bit too optimistic and 83 patients are far too few. The sample size is the fragile number: if ulcers of the same patient are more alike than in our model (stronger <Term k="frailty">frailty</Term>), 300 patients give only 38-56% power and 500+ would be needed.</>}
      myths={[{ myth: "Patients who drop out because their ulcer is not healing must bias the result.", truth: "Here they did not: dropout removed slow healers from both arms in the same way. It biases the hazard ratio only if it acts differently in the two arms." }]}
    >
      <div className="chips mb">
        {CONCLUSIONS.map((c) => (
          <button key={c.k} className={`chip${c.k === k ? " is-on" : ""}`} style={{ "--chip": c.ok ? COLORS.heal : COLORS.cens }} onClick={() => setK(c.k)}>{c.title}</button>
        ))}
      </div>
      <div className="grid2">
        <div style={{ display: "grid", gap: 12 }}>
          <div className="viz">
            <h3 style={{ margin: "0 0 6px", fontSize: 15 }}>{k === "fa" ? "False alarms (H false, 83 patients)" : k === "p83" ? "Power with 83 patients (true interaction 2.0)" : "Power with 300 patients (true interaction 2.0)"}</h3>
            <Bars k={k} />
          </div>
          <div className="card scroll">
            <table className="t">
              <thead><tr><th>World</th><th>What changes</th><th className="num">false alarms</th><th className="num">power 83</th><th className="num">power 300</th><th className="num">HR seen (true 2.0)</th><th className="num">% leaving early</th></tr></thead>
              <tbody>
                {V.map((d) => (
                  <tr key={d.name}>
                    <td><b>{d.name}</b></td><td>{d.what}</td><td className="num">{d.fa.toFixed(1)}%</td><td className="num">{d.p83.toFixed(0)}%</td>
                    <td className="num" style={{ fontWeight: 700, color: d.p300 < 80 ? COLORS.reject : COLORS.heal }}>{d.p300.toFixed(0)}%</td>
                    <td className="num">{d.hrSeen.toFixed(1)}</td><td className="num">{d.leave.toFixed(0)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="explain">
          {CONCLUSIONS.map((c) => (
            <div key={c.k} className={`callout ${c.ok ? "callout--green" : ""}`} style={{ opacity: c.k === k ? 1 : 0.6 }}>
              <b>{c.title}</b>: <span className={`match ${c.ok ? "match--same" : "match--close"}`}>{c.holds}</span>
              <div style={{ marginTop: 4 }}>{c.text}</div>
            </div>
          ))}
          <Explain
            tabs={{
              "Why frailty matters": (
                <>
                  <p>Frailty = how alike the ulcers of one patient are. With the same effect inside each patient, stronger clustering does two things:</p>
                  <ul>
                    <li>the HR the Cox model sees gets <b>smaller</b> (2.0 → 1.7 → 1.6): fast healers leave early and the patients left are the slow ones;</li>
                    <li>the error bar gets <b>bigger</b>: 192 ulcers are worth fewer independent patients.</li>
                  </ul>
                  <p>So before planning a real trial, <b>measure the clustering</b> on real data.</p>
                </>
              ),
              "Shape and dropout": (
                <ul>
                  <li><b>Hazard shape (V1, V2):</b> power at 300 stays 81-86%. The Cox model does not care about the shape of the baseline healing speed.</li>
                  <li><b>Dropout (V3, V4):</b> even with twice or three times as many patients leaving early (17% or 26% instead of 9%), power stays 82-84% and the HR is not biased.</li>
                </ul>
              ),
            }}
          />
        </div>
      </div>
      <Source nb="20" />
    </Chapter>
  );
}
