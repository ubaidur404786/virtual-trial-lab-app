// Chapter 10: can we trust the simulator? Success criteria S1-S4.
// Email item B4: S3 re-run with 2,000 trials (is the 8% false-alarm rate real or noise?).
// Email item B6: S4 now checks "no healing after the last visit" directly, and is shown to be able to FAIL.
import React, { useState } from "react";
import { motion } from "framer-motion";
import { Chapter, Explain, Extra, Source, Term } from "../components/ui.jsx";
import { COLORS, sim } from "../data.js";

const Badge = ({ ok }) => <span className={`badge ${ok ? "badge--pass" : "badge--fail"}`}>{ok ? "PASS" : "FAIL"}</span>;
const c = sim.checks;
const nullP = sim.trials["H false | 83"].p;           // the 2,000 null trials of the notebook (H false)

// running false-alarm rate after 1, 2, ... 2000 trials, and the band where a fair 5% test would be
function Running({ upTo }) {
  const W = 620, H = 220, l = 40, r = 12, t = 12, b = 32;
  const R = nullP.length;
  const x = (i) => l + (i / R) * (W - l - r);
  const y = (v) => t + (1 - v / 16) * (H - t - b);
  let k = 0;
  const pts = [];
  for (let i = 0; i < upTo; i++) {
    if (nullP[i] < 0.05) k += 1;
    if (i >= 19 && (i % 5 === 0 || i === upTo - 1)) pts.push([i + 1, (k / (i + 1)) * 100]);
  }
  const band = (i, s) => 5 + s * 1.96 * Math.sqrt((0.05 * 0.95) / i) * 100;
  const bandPath = [];
  for (let i = 20; i <= R; i += 10) bandPath.push(`${x(i)},${y(Math.min(16, band(i, 1)))}`);
  for (let i = R; i >= 20; i -= 10) bandPath.push(`${x(i)},${y(Math.max(0, band(i, -1)))}`);
  const last = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Running false-alarm rate as virtual trials are added">
      {[0, 5, 10, 15].map((v) => (
        <g key={v}><line x1={l} x2={W - r} y1={y(v)} y2={y(v)} stroke="rgba(23,32,51,.07)" /><text x={l - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#5b6478">{v}%</text></g>
      ))}
      <polygon points={bandPath.join(" ")} fill="rgba(47,158,68,.14)" />
      <text x={x(R) - 4} y={y(3.4)} textAnchor="end" fontSize="11" fill={COLORS.heal}>where a fair 5% test lands</text>
      <line x1={x(300)} x2={x(300)} y1={t} y2={H - b} stroke="#172033" strokeDasharray="2 4" />
      <text x={x(300) + 4} y={t + 10} fontSize="11" fill="#3d4659">old version: 300 trials</text>
      <path d={pts.map((p, i) => `${i ? "L" : "M"}${x(p[0])},${y(p[1])}`).join(" ")} fill="none" stroke={COLORS.reject} strokeWidth="2.5" />
      {last && <circle cx={x(last[0])} cy={y(last[1])} r="5" fill={COLORS.reject} />}
      {last && <text x={x(last[0]) - 6} y={y(last[1]) - 9} textAnchor="end" fontSize="12" fontWeight="700" fill={COLORS.reject}>{last[1].toFixed(2)}%</text>}
      {[0, 500, 1000, 1500, 2000].map((v) => <text key={v} x={x(v)} y={H - b + 16} textAnchor="middle" fontSize="11" fill="#5b6478">{v}</text>)}
      <text x={W - r} y={H - 2} textAnchor="end" fontSize="11" fill="#5b6478">number of virtual trials (H false, 83 patients) →</text>
    </svg>
  );
}

// a rate with its 95% interval on a 0-15% scale, and the 3-7% pass zone
function RateLine({ rows }) {
  const W = 620, l = 210, r = 20, rowH = 30, top = 24;
  const H = top + rows.length * rowH + 18;
  const x = (v) => l + (v / 15) * (W - l - r);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="False-alarm rates with 95% intervals">
      <rect x={x(3)} y={top - 14} width={x(7) - x(3)} height={H - top - 4} fill="rgba(47,158,68,.08)" />
      <text x={(x(3) + x(7)) / 2} y={top - 16} textAnchor="middle" fontSize="11" fill={COLORS.heal}>pass zone 3-7%</text>
      <line x1={x(5)} x2={x(5)} y1={top - 10} y2={H - 16} stroke={COLORS.heal} strokeDasharray="3 3" />
      {rows.map((d, i) => {
        const yy = top + i * rowH + 8;
        return (
          <g key={d.label}>
            <text x={8} y={yy + 4} fontSize="12" fill="#3d4659">{d.label}</text>
            <motion.line x1={x(d.lo)} x2={x(d.hi)} y1={yy} y2={yy} stroke={COLORS.reject} strokeWidth="4" strokeLinecap="round" opacity=".45"
              initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: i * 0.1 }} />
            <circle cx={x(d.rate)} cy={yy} r="5.5" fill={COLORS.reject} />
            <text x={x(d.hi) + 8} y={yy + 4} fontSize="11.5" fontWeight="700" fill="#172033">{d.rate.toFixed(1)}%</text>
          </g>
        );
      })}
      {[0, 5, 10, 15].map((v) => <text key={v} x={x(v)} y={H - 2} textAnchor="middle" fontSize="10.5" fill="#8a93a6">{v}%</text>)}
    </svg>
  );
}

export default function Checks() {
  const [upTo, setUpTo] = useState(nullP.length);
  const S3 = c.S3;
  const k300 = nullP.slice(0, 300).filter((p) => p < 0.05).length;

  return (
    <Chapter
      n={10}
      kicker="the simulator"
      title="Can we trust the simulator, and the test?"
      lead={<>I wrote 4 rules <b>before</b> running the simulation. S1 and S2: do virtual patients look like real ones? S3: is the test fair (5% <Term k="falsealarm">false alarms</Term> when H is false)? S4: are the virtual patients possible at all? Version 0 saw 8% false alarms in 300 trials. <b>Is that real, or just bad luck?</b></>}
      answer={<>The 8% is <b>real</b>: with 2,000 trials the false-alarm rate is {S3["rate %"].toFixed(2)}% (95% CI {S3["CI low %"].toFixed(1)} to {S3["CI high %"].toFixed(1)}%), which does not include 5%. The test is a bit too optimistic with 83 patients. S1, S2 and the fixed S4 pass, and S4 now catches a broken generator.</>}
      myths={[
        { myth: "300 virtual trials gave 8%, so the test is clearly unfair.", truth: "With 300 trials the 95% interval was 4.9% to 11.1%: it included 5%. Only 2,000 trials could prove it." },
        { myth: "A check that always passes is a good check.", truth: "The old S4 could never fail (it checked things the code forces). The new S4 is tested on a deliberately broken generator, and it fails there, as it should." },
      ]}
    >
      <div className="grid2">
        <div style={{ display: "grid", gap: 12 }}>
          {/* ---------- B4: S3 with 2,000 trials ---------- */}
          <div className="card" style={{ borderColor: "rgba(224,49,49,.4)" }}>
            <div className="row" style={{ justifyContent: "space-between" }}><h3>S3 fair test: false alarms between 3% and 7%</h3><Badge ok={c.S3_pass} /></div>
            <Running upTo={upTo} />
            <div className="control">
              <label><span>Show the first … trials</span><b>{upTo}</b></label>
              <input type="range" min={50} max={nullP.length} step={50} value={upTo} onChange={(e) => setUpTo(Number(e.target.value))} aria-label="number of trials shown" />
            </div>
            <p className="note">Slide back to 300: the red line still jumps up and down there (the first 300 of these trials give {k300} false alarms = {(k300 / 3).toFixed(1)}%; version 0 had 24 = 8.0%). It settles only after about 1,000 trials, above the green band.</p>
          </div>
          <div className="card">
            <h3>Is the problem the small trial, or the tied visit times?</h3>
            <RateLine rows={[
              ...c.S3_by_n.map((d) => ({ label: `${d.patients} patients (${d.trials} trials)`, ...d })),
              ...c.ties.map((d) => ({ label: d.method.replace(" (used everywhere)", "").replace(" (diagnostic only)", " (diagnostic)"), ...d })),
            ]} />
            <p className="note">First 3 rows: the excess shrinks as the trial grows (8.3 → 7.2 → 6.8%), the known small-sample problem of the <Term k="sandwich">sandwich SE</Term>. Last 3 rows (same 2,000 trials): grouping the <Term k="ties">tied</Term> times properly brings 7.3% down to 6.6%, about the same as having no ties at all. So about <b>one third</b> of the excess comes from the ties, the rest from the small number of patients. Without any robust SE it would be {c.naive_rate}%.</p>
          </div>

          {/* ---------- B6: S4 fixed ---------- */}
          <div className="card">
            <div className="row" style={{ justifyContent: "space-between" }}><h3>S4 possible patients (now checked ulcer by ulcer)</h3><Badge ok={c.S4_pass} /></div>
            <div className="scroll">
              <table className="t">
                <thead><tr><th>Check</th>{c.S4.columns.map((h) => <th key={h} className="num" style={h.startsWith("BROKEN") ? { color: COLORS.reject } : undefined}>{h}</th>)}</tr></thead>
                <tbody>
                  {c.S4.rows.map(([label, ...vals]) => (
                    <tr key={label}>
                      <td>{label}</td>
                      {vals.map((v, i) => (
                        <td key={i} className="num" style={{ fontWeight: 700, color: v === false || (typeof v === "number" && v > 0) ? COLORS.reject : COLORS.heal }}>
                          {v === true ? "✓" : v === false ? "✗" : v}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="note mt">The broken generator lets ulcers heal after the patient left. The new S4 finds <b>213</b> such ulcers in 5,000 virtual patients, so the check really can fail. Real data, null and calibrated generators: 0.</p>
          </div>
          <div className="card">
            <h3>A check the code does NOT force: who leaves the study, and when</h3>
            <table className="t">
              <thead><tr><th />{c.censor_profile.columns.map((h) => <th key={h} className="num">{h}</th>)}</tr></thead>
              <tbody>{c.censor_profile.rows.map(([label, ...v]) => <tr key={label}><td>{label}</td>{v.map((x, i) => <td key={i} className="num">{x.toFixed(1)}</td>)}</tr>)}</tbody>
            </table>
            <p className="note mt">The virtual trials lose patients at the same visits as the real one, and censor about the same share of ulcers (27.9% vs 28.6%). The null world censors more (33.3%) because without H fewer sildenafil + bosentan ulcers heal: expected, not a defect.</p>
          </div>
        </div>

        <div className="explain">
          <div className="card">
            <div className="row" style={{ justifyContent: "space-between" }}><h3>S1 realism: % ulcers healed (within 10 points)</h3><Badge ok={c.S1_pass} /></div>
            {c.S1.map((g, i) => (
              <div key={g.group} style={{ display: "grid", gridTemplateColumns: "150px 1fr 84px", gap: 8, alignItems: "center", margin: "8px 0" }}>
                <span style={{ fontSize: 12.5, color: g.group.startsWith("sildenafil") ? COLORS.A : COLORS.P }}>{g.group}</span>
                <div style={{ display: "grid", gap: 3 }}>
                  <div style={{ height: 9, background: "rgba(23,32,51,.07)", borderRadius: 9 }}><motion.div initial={{ width: 0 }} animate={{ width: `${g.real}%` }} transition={{ delay: i * 0.12, duration: 0.8 }} style={{ height: "100%", background: "#172033", borderRadius: 9 }} /></div>
                  <div style={{ height: 9, background: "rgba(23,32,51,.07)", borderRadius: 9 }}><motion.div initial={{ width: 0 }} animate={{ width: `${g.virtual}%` }} transition={{ delay: 0.1 + i * 0.12, duration: 0.8 }} style={{ height: "100%", background: COLORS.B, borderRadius: 9 }} /></div>
                </div>
                <span style={{ fontSize: 12, textAlign: "right" }}>{g.real.toFixed(0)}% vs <b style={{ color: COLORS.B }}>{g.virtual.toFixed(0)}%</b></span>
              </div>
            ))}
            <div className="legend"><span><span className="dot" style={{ background: "#172033" }} />real</span><span><span className="dot" style={{ background: COLORS.B }} />virtual (5,000 patients)</span></div>
          </div>
          <div className="card">
            <div className="row" style={{ justifyContent: "space-between" }}><h3>S2 clustering</h3><Badge ok={c.S2_pass} /></div>
            <p>Patients with 2+ ulcers where <b>all or none</b> healed: real <b>{c.S2.real.toFixed(0)}%</b>, virtual <b style={{ color: COLORS.B }}>{c.S2.virtual.toFixed(0)}%</b>.</p>
          </div>
          <Explain
            tabs={{
              "What it means": (
                <ul>
                  <li>In a trial like SEDUCE, this interaction test says “p &lt; 0.05” about <b>1 time in 12</b> when there is nothing, instead of 1 in 20.</li>
                  <li>So a “p = 0.05” here is really more like 0.08, and <b>our p = 0.08 is really more like 0.12</b>.</li>
                  <li><b>Fixes</b> for a future analysis: a tie-aware robust SE, a small-sample correction, or a <b>permutation test</b> (shuffle sildenafil labels inside each bosentan group and recompute z). Simplest: use |z| &gt; 2.19 instead of 1.96. These fixes are diagnosed here but not yet re-validated.</li>
                </ul>
              ),
              Calibration: (
                <>
                  <p>The shared “healing strength” makes the Cox model see a <b>smaller</b> effect than the one inside the generator. So the effects are made stronger on the log scale; the factor <b>{sim.generator.factor.toFixed(2)}</b> gives back the interaction of 2.45 that we saw.</p>
                  <table className="t">
                    <thead><tr><th className="num">factor</th><th className="num">inside the generator</th><th className="num">Cox sees (mean of 5)</th></tr></thead>
                    <tbody>
                      {sim.calibration.map((r) => (
                        <tr key={r.factor}><td className="num">{r.factor.toFixed(2)}</td><td className="num">{r.gen_AxB.toFixed(2)}</td><td className="num">{r.cox_sees.toFixed(2)}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </>
              ),
            }}
          />
          <Extra
            title="is 8% out of 300 trials real? The coin-toss error of a simulation"
            flow={`input : 24 false alarms in R = 300 trials -> rate 0.080
calc  : Monte-Carlo SE = sqrt(0.08 x 0.92 / 300) = 0.0157
        95% CI = 8.0 ± 1.96 x 1.57 = 4.9% to 11.1%     <- contains 5%: could be luck
with R = 2000: a fair test would land in 5.0 ± 1.96 x sqrt(0.05 x 0.95 / 2000) = 4.0% to 6.0%
output: we got 8.25% -> far outside -> the excess is REAL`}
          >
            <p>A simulated % is itself an estimate (<Term k="mcse">Monte-Carlo error</Term>). Four times more trials halve the error. That is why item B4 asked for at least 2,000.</p>
          </Extra>
          <Extra
            title="why a robust SE only 10% too small gives 7.5% false alarms"
            flow={`if the SE is right:      z = estimate / SE has SD 1     -> |z| > 1.96 happens 5% of the time
if the SE is 10% small:  z is 10% too big, SD 1.10      -> P(|z| > 1.96) = P(|N(0,1)| > 1.78) = 7.5%
our trials:              SD of z = 1.115                -> about 7-8% false alarms`}
          />
        </div>
      </div>
      <Source nb="12.5, 13 and 15" />
    </Chapter>
  );
}
