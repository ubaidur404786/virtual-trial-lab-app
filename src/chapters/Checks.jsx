import React from "react";
import { motion } from "framer-motion";
import { Chapter, Explain, Term } from "../components/ui.jsx";
import { COLORS, sim } from "../data.js";

const Badge = ({ ok }) => <span className={`badge ${ok ? "badge--pass" : "badge--fail"}`}>{ok ? "PASS" : "FAIL"}</span>;

export default function Checks() {
  const c = sim.checks;
  const mc = 1.96 * Math.sqrt((0.05 * 0.95) / 300) * 100;
  const W = 640, H = 70, l = 20, r = 20;
  const x = (v) => l + (v / 15) * (W - l - r);

  return (
    <Chapter
      n={9}
      kicker="the simulator"
      title="Can we trust the simulator?"
      lead={<>I wrote these 4 rules <b>before</b> running the simulation. If virtual patients do not look like real ones (S1, S2), the power numbers mean little. If the test is not fair (S3), even the real p-value is hard to read.</>}
      answer={<>Mostly. Realism, clustering and plausibility pass. The fair-test check fails: the interaction test gives {c.false_alarm.toFixed(1)}% <Term k="falsealarm">false alarms</Term> instead of 5%, so it is a bit too optimistic with 83 patients.</>}
    >
      <div className="grid2">
        <div style={{ display: "grid", gap: 12 }}>
          <div className="card">
            <div className="row" style={{ justifyContent: "space-between" }}><h3>S1 realism: % ulcers healed by week 12 (within 10 points)</h3><Badge ok={c.S1_pass} /></div>
            {c.S1.map((g, i) => (
              <div key={g.group} style={{ display: "grid", gridTemplateColumns: "110px 1fr 90px", gap: 8, alignItems: "center", margin: "8px 0" }}>
                <span style={{ fontSize: 12.5, color: g.group.startsWith("A") ? COLORS.A : COLORS.P }}>{g.group}</span>
                <div style={{ display: "grid", gap: 3 }}>
                  <div style={{ height: 9, background: "rgba(23,32,51,.07)", borderRadius: 9 }}><motion.div initial={{ width: 0 }} animate={{ width: `${g.real}%` }} transition={{ delay: i * 0.12, duration: 0.8 }} style={{ height: "100%", background: "#172033", borderRadius: 9 }} /></div>
                  <div style={{ height: 9, background: "rgba(23,32,51,.07)", borderRadius: 9 }}><motion.div initial={{ width: 0 }} animate={{ width: `${g.virtual}%` }} transition={{ delay: 0.1 + i * 0.12, duration: 0.8 }} style={{ height: "100%", background: COLORS.B, borderRadius: 9 }} /></div>
                </div>
                <span style={{ fontSize: 12, textAlign: "right" }}>{g.real.toFixed(0)}% vs <b style={{ color: COLORS.B }}>{g.virtual.toFixed(0)}%</b></span>
              </div>
            ))}
            <div className="legend"><span><span className="dot" style={{ background: "#172033" }} />real</span><span><span className="dot" style={{ background: COLORS.B }} />virtual (5000 patients)</span></div>
          </div>
          <div className="grid3" style={{ gridTemplateColumns: "1fr 1fr" }}>
            <div className="card">
              <div className="row" style={{ justifyContent: "space-between" }}><h3>S2 clustering</h3><Badge ok={c.S2_pass} /></div>
              <p>Patients with 2+ ulcers where <b>all or none</b> healed: real <b>{c.S2.real.toFixed(0)}%</b>, virtual <b style={{ color: COLORS.B }}>{c.S2.virtual.toFixed(0)}%</b>.</p>
            </div>
            <div className="card">
              <div className="row" style={{ justifyContent: "space-between" }}><h3>S4 plausible patients</h3><Badge ok={c.S4_pass} /></div>
              <p>1 to 8 ulcers per patient, times only 4 / 8 / 12, no healing after the last visit.</p>
            </div>
          </div>
          <div className="card" style={{ borderColor: c.S3_pass ? undefined : "rgba(224,49,49,.4)" }}>
            <div className="row" style={{ justifyContent: "space-between" }}><h3>S3 fair test: false alarms between 3% and 7%</h3><Badge ok={c.S3_pass} /></div>
            <svg viewBox={`0 0 ${W} ${H}`}>
              <rect x={x(3)} y={18} width={x(7) - x(3)} height={22} rx={6} fill="rgba(47,158,68,.12)" stroke="rgba(47,158,68,.5)" />
              <text x={(x(3) + x(7)) / 2} y={14} textAnchor="middle" fontSize="11" fill={COLORS.heal}>pass zone 3–7%</text>
              <line x1={x(5 - mc)} x2={x(5 + mc)} y1={50} y2={50} stroke="#172033" strokeWidth="2" />
              <circle cx={x(5)} cy={50} r={3.5} fill="#172033" />
              <text x={x(5 + mc) + 6} y={54} fontSize="10.5" fill="#5b6478">a perfect test: 5% ± {mc.toFixed(1)} (300 trials)</text>
              <motion.circle cx={x(c.false_alarm)} cy={29} r={9} fill={c.S3_pass ? COLORS.heal : COLORS.reject} initial={{ cx: x(5) }} animate={{ cx: x(c.false_alarm) }} transition={{ delay: 0.4, type: "spring" }} />
              <text x={x(c.false_alarm)} y={33} textAnchor="middle" fontSize="9" fontWeight="800" fill="#ffffff">{c.false_alarm.toFixed(1)}</text>
              {[0, 5, 10, 15].map((v) => <text key={v} x={x(v)} y={H - 2} fontSize="10" textAnchor="middle" fill="#8a93a6">{v}%</text>)}
            </svg>
          </div>
        </div>

        <div className="explain">
          <Explain
            tabs={{
              "What it means": (
                <ul>
                  <li><b>S1, S2, S4</b> {c.S1_pass && c.S2_pass && c.S4_pass ? "pass" : "do not all pass"}: the virtual patients heal like the real ones and their ulcers are linked in the same way.</li>
                  <li><b>S3</b>: false alarms = <b>{c.false_alarm.toFixed(1)}%</b>. {c.S3_pass ? "Inside the pass zone: the test is fair at this size." : "Above 7%: with only 83 patients the robust interaction test gives too many false alarms. Part of this is simulation noise, but the point is clear: a small p in a trial this small would be hard to trust."}</li>
                  <li>The real B groups are small (about 40 ulcers each), so the real % themselves are noisy.</li>
                </ul>
              ),
              Calibration: (
                <>
                  <p>The shared "healing strength" makes the Cox model see a <b>smaller</b> effect than the one inside the generator. So I made the effects stronger on the log scale and kept the factor where Cox sees about <b>2.45</b>, the value of Part 2.</p>
                  <table className="t">
                    <thead><tr><th className="num">factor</th><th className="num">generator A × B</th><th className="num">Cox sees (mean of 3)</th></tr></thead>
                    <tbody>
                      {sim.calibration.map((r) => (
                        <tr key={r.factor} style={r.factor === sim.generator.factor ? { color: COLORS.gold, fontWeight: 700 } : undefined}>
                          <td className="num">{r.factor}</td><td className="num">{r["generator A x B"]}</td><td className="num">{r["Cox sees (mean of 3)"]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              ),
            }}
          />
        </div>
      </div>
    </Chapter>
  );
}
