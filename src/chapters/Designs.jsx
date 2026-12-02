// Chapter 15 (email item C10): which trial design reaches 80% power for H with the fewest patients?
// Planning value: true interaction 2.0 (not 2.45, because of the winner's curse in chapter 14).
import React, { useState } from "react";
import { motion } from "framer-motion";
import { Ch, Chapter, Drug, Explain, Extra, Source, Term } from "../components/ui.jsx";
import { COLORS, sim } from "../data.js";

const D = sim.c10;
const PALETTE = ["#868e96", "#1c7ed6", "#2f9e44", "#e8590c", "#7048e8"];

function Curves({ on, focus, setFocus }) {
  const W = 620, H = 300, l = 44, r = 16, t = 14, b = 36;
  const x = (n) => l + ((n - 80) / 440) * (W - l - r);
  const y = (v) => t + (1 - v / 100) * (H - t - b);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Power against number of patients for five trial designs">
      {[0, 20, 40, 60, 80, 100].map((v) => <g key={v}><line x1={l} x2={W - r} y1={y(v)} y2={y(v)} stroke="rgba(23,32,51,.07)" /><text x={l - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#5b6478">{v}%</text></g>)}
      <line x1={l} x2={W - r} y1={y(80)} y2={y(80)} stroke={COLORS.heal} strokeDasharray="5 4" />
      <text x={l + 4} y={y(80) - 5} fontSize="11" fill={COLORS.heal}>80% power</text>
      {D.designs.map((d, i) => on[i] && (
        <g key={d.name} opacity={focus == null || focus === i ? 1 : 0.25} onMouseEnter={() => setFocus(i)} onMouseLeave={() => setFocus(null)} style={{ cursor: "pointer" }}>
          <motion.path d={d.power.map((v, j) => `${j ? "L" : "M"}${x(D.patients[j])},${y(v)}`).join(" ")} fill="none" stroke={PALETTE[i]} strokeWidth={focus === i ? 4 : 2.8} />
          {d.power.map((v, j) => <circle key={j} cx={x(D.patients[j])} cy={y(v)} r="4" fill={PALETTE[i]} />)}
          <line x1={x(d.n80)} x2={x(d.n80)} y1={y(80)} y2={y(0)} stroke={PALETTE[i]} strokeDasharray="2 3" opacity=".7" />
        </g>
      ))}
      {[100, 200, 300, 400, 500].map((n) => <text key={n} x={x(n)} y={H - b + 16} textAnchor="middle" fontSize="11" fill="#5b6478">{n}</text>)}
      <text x={W - r} y={H - 2} textAnchor="end" fontSize="11" fill="#5b6478">patients in the trial →</text>
    </svg>
  );
}

export default function Designs() {
  const [on, setOn] = useState(D.designs.map(() => true));
  const [focus, setFocus] = useState(null);
  const best = [...D.designs].sort((a, b) => a.n80 - b.n80)[0];

  return (
    <Chapter
      n={15}
      kicker="exploring H"
      title="Which new trial would find H with the fewest patients?"
      lead={<>Five designs, each changing one thing compared with SEDUCE. 500 virtual trials per design and size, in a world where the true sildenafil × bosentan interaction is <b>2.0</b> (a safer guess than 2.45, <Ch to="WinnersCurse" />). The dotted vertical line of each curve marks where it reaches 80% power. Hover a curve, or switch designs on and off.</>}
      answer={<><b>Enriching</b> the trial to 50% <Drug k="B" /> users needs the fewest patients (about {best.n80}, vs 275 for a SEDUCE-like trial). Stratifying alone gives no real gain. The “number of ulcers at week 12” endpoint is clearly worse (about 465), under my assumption that the drugs do not change new ulcers.</>}
      myths={[{ myth: "Counting ulcers at week 12 is simpler, so it needs fewer patients.", truth: "Simpler, but it throws away WHEN each ulcer healed, and the counts vary a lot between patients. Here it needs about 465 patients instead of 250-275." }]}
    >
      <div className="grid2">
        <div style={{ display: "grid", gap: 12 }}>
          <div className="viz">
            <Curves on={on} focus={focus} setFocus={setFocus} />
            <div className="chips mt">
              {D.designs.map((d, i) => (
                <button key={d.name} className={`chip${on[i] ? " is-on" : ""}`} style={{ "--chip": PALETTE[i] }} onClick={() => setOn(on.map((v, j) => (j === i ? !v : v)))}>{d.name}</button>
              ))}
            </div>
          </div>
          <div className="card scroll">
            <table className="t">
              <thead><tr><th>Design</th><th>What changes</th><th className="num">patients for 80%</th></tr></thead>
              <tbody>
                {D.designs.map((d, i) => (
                  <tr key={d.name} onMouseEnter={() => setFocus(i)} onMouseLeave={() => setFocus(null)} style={d === best ? { background: "#ebfbee" } : undefined}>
                    <td><span className="dot" style={{ background: PALETTE[i] }} /><b>{d.name}</b></td><td>{d.what}</td>
                    <td className="num" style={{ fontWeight: 700 }}>≈ {d.n80}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="note mt">Simulation error is about 2 points per point of a curve, so differences under about 25 patients are within noise.</p>
          </div>
        </div>
        <div className="explain">
          <div className="card callout--green callout">
            <h3>Recommended design for testing H</h3>
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              <li>main endpoint: time to healing of each ulcer (as SEDUCE);</li>
              <li><b>about 50% bosentan users</b> (<Term k="enrich">enrichment</Term>);</li>
              <li>coin toss for sildenafil <b>inside</b> bosentan groups and severity groups;</li>
              <li>analysis adjusted for severity (<Ch to="Confounding" />), with a small-sample / ties correction or a permutation test (<Ch to="Checks" />);</li>
              <li><b>about 250-300 patients</b> if the true interaction is 2.0; more if ulcers of one patient are more alike than in our model (<Ch to="Robustness" />).</li>
            </ul>
          </div>
          <Explain
            tabs={{
              "Why each result": (
                <ul>
                  <li><b>Enrichment wins:</b> the interaction compares bosentan users with non-users; the comparison is most precise when the two groups are the same size.</li>
                  <li><b>Stratifying gives no gain here:</b> with 250+ patients, chance imbalance of sildenafil inside the bosentan group is already small. Still worth doing: it costs nothing and makes the result more credible.</li>
                  <li><b>The count endpoint loses:</b> one number at one visit throws away timing; counts vary about 4 times more than their mean; new ulcers add noise.</li>
                </ul>
              ),
              Caveat: (
                <p>I assumed the drugs do not change <b>new</b> ulcers. The paper suggests sildenafil may reduce them (21.6% vs 39.5% of patients with a new ulcer). If the sildenafil + bosentan combination also prevented new ulcers, the count endpoint would gain. So it is a good <b>secondary</b> endpoint, but under my assumptions it should not replace time to healing for testing H.</p>
              ),
            }}
          />
          <Extra
            title="why 50% bosentan users helps, by hand"
            flow={`variance of the log interaction ≈ 4/d1 + 4/d0      (d1, d0 = healing events with / without bosentan)
200 patients, about 1.6 healed ulcers each -> about 320 events
  34% bosentan: d1 = 109, d0 = 211  ->  4/109 + 4/211 = 0.0367 + 0.0190 = 0.0557
  50% bosentan: d1 = 160, d0 = 160  ->  4/160 + 4/160 = 0.0250 + 0.0250 = 0.0500
gain: variance 10% smaller -> like about 11% more patients for free`}
          >
            <p>The simulation agrees: about 250 instead of 275 patients. The price: bosentan users are harder to find, and the answer applies mainly to them.</p>
          </Extra>
        </div>
      </div>
      <Source nb="19" paper="Discussion (the authors suggest the number of ulcers as a future endpoint)" />
    </Chapter>
  );
}
