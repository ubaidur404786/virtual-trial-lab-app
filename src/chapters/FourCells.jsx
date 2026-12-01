// Chapter 12 (email item C7): four-cell scenarios. A clinician thinks in "% of ulcers healed by week 12" in the
// four groups (sildenafil or placebo) x (bosentan or not). Each scenario uses published values; the notebook
// turned them into virtual trials and counted how often the interaction test finds H.
import React, { useState } from "react";
import { motion } from "framer-motion";
import { Chapter, Drug, Explain, Extra, Source, Term } from "../components/ui.jsx";
import { COLORS, sim } from "../data.js";

const SC = sim.c7;
const SIZES = [83, 200, 400];

function Cell({ v, label, color, delay }) {
  return (
    <div className="card" style={{ padding: "10px 12px", borderColor: color + "55" }}>
      <div className="note">{label}</div>
      <div style={{ fontFamily: "var(--display)", fontSize: 30, fontWeight: 800, color }}>{v}%</div>
      <div style={{ height: 8, background: "rgba(23,32,51,.07)", borderRadius: 8 }}>
        <motion.div key={v} initial={{ width: 0 }} animate={{ width: `${v}%` }} transition={{ delay, duration: 0.6 }} style={{ height: "100%", background: color, borderRadius: 8 }} />
      </div>
    </div>
  );
}

function PowerBars({ power }) {
  const W = 600, H = 170, l = 36, b = 28, t = 10;
  const y = (v) => t + (1 - v / 100) * (H - t - b);
  const bw = 90, gap = (W - l - 3 * bw) / 4;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Power at 83, 200 and 400 patients">
      {[0, 50, 100].map((v) => <g key={v}><line x1={l} x2={W} y1={y(v)} y2={y(v)} stroke="rgba(23,32,51,.07)" /><text x={l - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#5b6478">{v}%</text></g>)}
      <line x1={l} x2={W} y1={y(80)} y2={y(80)} stroke={COLORS.heal} strokeDasharray="5 4" />
      <text x={W} y={y(80) - 4} textAnchor="end" fontSize="11" fill={COLORS.heal}>80%</text>
      {power.map((v, i) => {
        const x = l + gap + i * (bw + gap);
        return (
          <g key={i}>
            <motion.rect x={x} width={bw} rx={6} fill={v >= 80 ? COLORS.heal : COLORS.B} initial={false} animate={{ y: y(v), height: y(0) - y(v) }} transition={{ type: "spring", stiffness: 140, damping: 18 }} />
            <motion.text x={x + bw / 2} textAnchor="middle" fontSize="13" fontWeight="800" fill="#172033" initial={false} animate={{ y: y(v) - 6 }}>{v.toFixed(0)}%</motion.text>
            <text x={x + bw / 2} y={H - 8} textAnchor="middle" fontSize="12" fill="#3d4659">{SIZES[i]} patients</text>
          </g>
        );
      })}
    </svg>
  );
}

export default function FourCells() {
  const [k, setK] = useState(1);
  const s = SC[k];
  const [p00, p01, p10, p11] = s.cells;               // placebo/no bos, placebo/bos, sildenafil/no bos, sildenafil/bos
  const lam = (p) => -Math.log(1 - p / 100) / 12;        // constant weekly healing chance that gives p% by week 12

  return (
    <Chapter
      n={12}
      kicker="exploring H"
      title="If we describe H in % healed, how much power do we get?"
      lead={<>Hazard ratios are hard to picture. A doctor thinks in <b>% of ulcers healed by week 12</b> in four groups. Each scenario takes its four numbers from published values (SEDUCE, its bosentan subgroup, older trials). The notebook turned each into 1,000 virtual trials per size. Pick a scenario.</>}
      answer={<>Only a strong synergy gives a fair chance. The paper's own bosentan subgroup (interaction about 1.5) gives just 20% power with 83 patients and 57% with 400. And a high placebo healing rate does <b>not</b> by itself lower power: 66% placebo healing gives more power than 30% for the same +20 points.</>}
      myths={[{ myth: "SEDUCE failed because placebo ulcers healed too well.", truth: "Only half true. With more healing there are more healing events, and the test gets more precise. What hurt SEDUCE was a smaller sildenafil gain than planned and fewer patients than planned." }]}
    >
      <div className="chips mb">
        {SC.map((sc, i) => (
          <button key={sc.name} className={`chip${i === k ? " is-on" : ""}`} style={{ "--chip": sc.hr === 1 ? COLORS.P : COLORS.B }} onClick={() => setK(i)}>{i}. {sc.name}</button>
        ))}
      </div>
      <div className="grid2">
        <div style={{ display: "grid", gap: 12 }}>
          <div className="viz">
            <p style={{ margin: "0 0 10px", color: "#3d4659" }}><b>Story:</b> {s.story}</p>
            <div style={{ display: "grid", gridTemplateColumns: "110px 1fr 1fr", gap: 10, alignItems: "center" }}>
              <span />
              <b className="note" style={{ textAlign: "center" }}>no bosentan</b>
              <b className="note" style={{ textAlign: "center", color: COLORS.B }}>with bosentan</b>
              <b className="note">placebo</b>
              <Cell v={p00} label="healed by week 12" color={COLORS.P} delay={0} />
              <Cell v={p01} label="healed by week 12" color={COLORS.P} delay={0.1} />
              <b className="note" style={{ color: COLORS.A }}>sildenafil</b>
              <Cell v={p10} label="healed by week 12" color={COLORS.A} delay={0.2} />
              <Cell v={p11} label="healed by week 12" color={COLORS.A} delay={0.3} />
              <b className="note">gain from sildenafil</b>
              <b style={{ textAlign: "center", fontSize: 18 }}>{p10 - p00 >= 0 ? "+" : ""}{p10 - p00} points</b>
              <b style={{ textAlign: "center", fontSize: 18, color: COLORS.B }}>{p11 - p01 >= 0 ? "+" : ""}{p11 - p01} points</b>
            </div>
            <p className="note mt">H is about the <b>difference between the two gains</b> (bottom row). On the hazard scale this scenario means an interaction of <b>{s.hr.toFixed(2)}</b>{s.hr === 1 ? " (no interaction: H is false)" : ""}.</p>
          </div>
          <div className="viz">
            <h3 style={{ margin: "0 0 6px", fontSize: 15 }}>{s.hr === 1 ? "False alarms (H is false here, so this should be about 5%)" : "Power to detect H (1,000 virtual trials per bar)"}</h3>
            <PowerBars power={s.power} />
          </div>
        </div>

        <div className="explain">
          <div className="card scroll">
            <h3>All five scenarios</h3>
            <table className="t">
              <thead><tr><th>Scenario</th><th className="num">% healed</th><th className="num">interaction</th>{SIZES.map((n) => <th key={n} className="num">power {n}</th>)}</tr></thead>
              <tbody>
                {SC.map((sc, i) => (
                  <tr key={sc.name} style={i === k ? { background: "#f3f0ff" } : undefined} onClick={() => setK(i)}>
                    <td>{i}. {sc.name}</td><td className="num">{sc.cells.join(" / ")}</td><td className="num">{sc.hr.toFixed(2)}</td>
                    {sc.power.map((v, j) => <td key={j} className="num" style={{ fontWeight: 700, color: v >= 80 ? COLORS.heal : undefined }}>{v.toFixed(0)}%</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="note mt">Cell order: placebo / placebo + bosentan / sildenafil / sildenafil + bosentan.</p>
          </div>
          <Explain
            tabs={{
              "Where the numbers come from": (
                <ul>
                  <li><b>SEDUCE Figure 2</b>: 66% healed on placebo, 78% on <Drug k="A" /> by week 12.</li>
                  <li><b>SEDUCE bosentan subgroup</b>: sildenafil HR 1.75 in <Drug k="B" /> users.</li>
                  <li><b>Older trials</b> (Korn 2004, quoted by the paper): about 30% healed on placebo; SEDUCE planned 30% → 50%.</li>
                  <li><b>RAPIDS-2</b> (quoted by the paper): bosentan alone does not speed up healing, so placebo + bosentan = placebo without it (except scenario 2).</li>
                  <li><b>Our data</b>: 73 / 56 / 72 / 85%.</li>
                </ul>
              ),
              "3 vs 4": (
                <p>Scenarios 3 and 4 both add +20 points only with bosentan. With 30% placebo healing, power at 400 patients is 71%; with 66% it is <b>86%</b>, although the interaction HR is smaller (1.82 vs 1.94). The reason: precision depends on the number of <b>healing events</b>, and with high healing there are many more.</p>
              ),
            }}
          />
          <Extra
            title={`from “% healed” to a hazard ratio, by hand (scenario ${k})`}
            flow={`a constant weekly healing chance λ gives  P(healed by week 12) = 1 - e^(-12 λ),  so  λ = -ln(1 - p) / 12

placebo,    no bosentan : p = ${p00}%  ->  λ = ${lam(p00).toFixed(4)}
placebo,    bosentan    : p = ${p01}%  ->  λ = ${lam(p01).toFixed(4)}
sildenafil, no bosentan : p = ${p10}%  ->  λ = ${lam(p10).toFixed(4)}
sildenafil, bosentan    : p = ${p11}%  ->  λ = ${lam(p11).toFixed(4)}

interaction = (λ sil+bos / λ pla+bos) / (λ sil / λ pla)
            = (${(lam(p11) / lam(p01)).toFixed(2)}) / (${(lam(p10) / lam(p00)).toFixed(2)}) = ${((lam(p11) / lam(p01)) / (lam(p10) / lam(p00))).toFixed(2)}`}
          >
            <p>The same “+20 points” can mean a different hazard ratio, depending on where you start. The notebook uses a slightly longer formula that also includes the <Term k="frailty">frailty</Term>, so the virtual trials reproduce the four % within 1-2 points.</p>
          </Extra>
        </div>
      </div>
      <Source nb="16" paper="Figure 2 and the bosentan subgroup" />
    </Chapter>
  );
}
