// Chapter 14 (email item C9): the winner's curse. With a SMALLER true interaction (1.5), trials of 83 patients
// that happen to land near significance show estimates far bigger than the truth.
import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Chapter, Explain, Extra, Source, Term } from "../components/ui.jsx";
import { COLORS, sim } from "../data.js";

const C = sim.c9.cloud;                               // 5,000 virtual trials, true interaction 1.5, 83 patients
const TRIALS = C.hr.map((hr, i) => ({ hr, p: C.p[i] }));
const WINDOWS = {
  all: { label: "All 5,000 trials", f: () => true, color: "#868e96" },
  near: { label: "0.05 ≤ p < 0.10 (like our trial)", f: (d) => d.p >= 0.05 && d.p < 0.1, color: COLORS.gold },
  sig: { label: "p < 0.05 (“significant”)", f: (d) => d.p < 0.05, color: COLORS.reject },
};
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : NaN; };

function Cloud({ win }) {
  const W = 620, H = 300, l = 48, r = 14, t = 12, b = 36;
  const lx = (v) => l + ((Math.log(Math.min(Math.max(v, 0.2), 15)) - Math.log(0.2)) / (Math.log(15) - Math.log(0.2))) * (W - l - r);
  const ly = (p) => t + ((Math.log10(Math.max(p, 1e-4)) - 0) / (-4)) * (H - t - b);   // p = 1 at top, 0.0001 at bottom
  const f = WINDOWS[win].f;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Observed interaction against p-value for 5,000 virtual trials with a true interaction of 1.5">
      <rect x={l} y={ly(0.1)} width={W - l - r} height={ly(0.05) - ly(0.1)} fill="rgba(245,159,0,.15)" />
      <rect x={l} y={ly(0.05)} width={W - l - r} height={ly(1e-4) - ly(0.05)} fill="rgba(224,49,49,.05)" />
      {[1, 0.1, 0.05, 0.01, 0.001].map((p) => <g key={p}><line x1={l} x2={W - r} y1={ly(p)} y2={ly(p)} stroke="rgba(23,32,51,.07)" /><text x={l - 6} y={ly(p) + 4} textAnchor="end" fontSize="10.5" fill="#5b6478">{p}</text></g>)}
      {TRIALS.map((d, i) => {
        const on = f(d);
        return <circle key={i} cx={lx(d.hr)} cy={ly(d.p)} r={on ? 2.2 : 1.6} fill={on ? (d.p < 0.05 ? COLORS.reject : d.p < 0.1 ? COLORS.gold : "#868e96") : "#ced4da"} opacity={on ? 0.75 : 0.35} />;
      })}
      <line x1={lx(1.5)} x2={lx(1.5)} y1={t} y2={H - b} stroke={COLORS.heal} strokeWidth="2.5" />
      <text x={lx(1.5) - 4} y={H - b - 6} textAnchor="end" fontSize="11.5" fontWeight="700" fill={COLORS.heal}>truth 1.5</text>
      <line x1={lx(2.45)} x2={lx(2.45)} y1={t} y2={H - b} stroke="#172033" strokeDasharray="5 4" />
      <text x={lx(2.45) + 4} y={t + 12} fontSize="11.5" fontWeight="700" fill="#172033">our 2.45</text>
      <line x1={lx(1)} x2={lx(1)} y1={t} y2={H - b} stroke="#adb5bd" />
      {[0.25, 0.5, 1, 2, 4, 8].map((v) => <text key={v} x={lx(v)} y={H - b + 16} textAnchor="middle" fontSize="11" fill="#5b6478">{v}</text>)}
      <text x={W - r} y={H - 2} textAnchor="end" fontSize="11" fill="#5b6478">interaction HR the trial sees (log scale) →</text>
      <text x={12} y={t + 4} fontSize="11" fill="#5b6478" transform={`rotate(-90 12 ${t + 4})`} textAnchor="end">p-value (log)</text>
    </svg>
  );
}

export default function WinnersCurse() {
  const [win, setWin] = useState("near");
  const sel = useMemo(() => TRIALS.filter(WINDOWS[win].f), [win]);
  const med = median(sel.map((d) => d.hr));
  const tab = sim.c9.table;

  return (
    <Chapter
      n={14}
      kicker="exploring H"
      title="Is our 2.45 too good to be true?"
      lead={<>Imagine the <b>true</b> interaction is only <b>1.5</b>. The notebook ran 5,000 trials of 83 patients in that world. Each dot is one trial: how big the effect looked, and its p-value. Now keep only the trials that look like ours. This is the <Term k="winner">winner's curse</Term>.</>}
      answer={<>Probably yes. With a true interaction of 1.5, all trials together are fair (median 1.54), but the trials with p between 0.05 and 0.10, like ours, show about <b>2.2</b>, and the “significant” ones about <b>2.8</b>. A small trial can only look nearly significant if its estimate is big. Plan the next trial for 1.5 to 2.0, not 2.45.</>}
      myths={[{ myth: "The estimate from the trial is our best guess of the true effect.", truth: "Only before you select. Once you look at it BECAUSE p was small (or nearly small), it is biased upwards. Selection by p-value inflates effects." }]}
    >
      <div className="chips mb">
        {Object.entries(WINDOWS).map(([k, w]) => (
          <button key={k} className={`chip${k === win ? " is-on" : ""}`} style={{ "--chip": w.color }} onClick={() => setWin(k)}>{w.label}</button>
        ))}
      </div>
      <div className="grid2">
        <div className="viz">
          <Cloud win={win} />
          <div className="legend">
            <span><span className="dot" style={{ background: COLORS.reject }} />p &lt; 0.05</span>
            <span><span className="dot" style={{ background: COLORS.gold }} />0.05 ≤ p &lt; 0.10</span>
            <span><span className="dot" style={{ background: "#868e96" }} />p ≥ 0.10</span>
          </div>
        </div>
        <div className="explain">
          <div className="stats">
            <div className="stat" style={{ borderTopColor: WINDOWS[win].color }}>
              <motion.div key={win} className="stat__v" style={{ color: WINDOWS[win].color }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{med.toFixed(2)}</motion.div>
              <div className="stat__l">median interaction these trials show (truth 1.5)</div>
            </div>
            <div className="stat">
              <div className="stat__v">{sel.length}</div>
              <div className="stat__l">of 5,000 trials ({((sel.length / TRIALS.length) * 100).toFixed(0)}%)</div>
            </div>
          </div>
          <div className="card scroll">
            <h3>Three possible truths (notebook)</h3>
            <table className="t">
              <thead><tr><th className="num">truth</th><th className="num">power</th><th className="num">median, all</th><th className="num">median, 0.05-0.10</th><th className="num">median, p&lt;0.05</th><th className="num">wrong sign</th></tr></thead>
              <tbody>
                {tab.map((r) => (
                  <tr key={r.true}><td className="num"><b>{r.true}</b></td><td className="num">{r.power.toFixed(0)}%</td><td className="num">{r.all.toFixed(2)}</td><td className="num" style={{ color: COLORS.gold, fontWeight: 700 }}>{r.near.toFixed(2)}</td><td className="num" style={{ color: COLORS.reject, fontWeight: 700 }}>{r.sig.toFixed(2)}</td><td className="num">{r.wrong.toFixed(1)}%</td></tr>
                ))}
              </tbody>
            </table>
            <p className="note mt">Whatever the truth (1.25, 1.5 or 2.0), trials with p between 0.05 and 0.10 show about <b>2.1 to 2.2</b>. With a truth of 1.25, 11% of the “significant” trials even point the <b>wrong way</b> (HR below 1).</p>
          </div>
          <Explain
            tabs={{
              Analogy: <p>At an auction, the winner is usually the person who <b>overestimated</b> the object. In research, the trials that “win” (small p) are often the ones where chance pushed the estimate up.</p>,
              "What it means": (
                <ul>
                  <li>Our 2.45 with p = 0.08 sits exactly where trials land when the truth is only 1.25 to 2.0.</li>
                  <li>So 2.45 should <b>not</b> be the planning value for the next trial. Chapter 15 plans for 2.0.</li>
                  <li>The log-effect of the significant trials is exaggerated about <b>2.6 times</b> when the truth is 1.5.</li>
                </ul>
              ),
            }}
          />
          <Extra
            title="why “p between 0.05 and 0.10” fixes the size of the estimate"
            flow={`input : SE of the log interaction with 83 patients ≈ 0.51
calc  : 0.05 ≤ p < 0.10   <=>   1.645 < |z| ≤ 1.96
        <=>  |log HR| between 1.645 x 0.51 = 0.84  and  1.96 x 0.51 = 1.00
        <=>  HR between e^0.84 = 2.3  and  e^1.00 = 2.7
output: ANY trial this size with p in that window shows about 2.3 to 2.7
        (the simulation: median 2.2, because the SE changes a little between trials)`}
          >
            <p>The p-value window, not the truth, decides how big the estimate looks. Our 2.45 is right in the middle.</p>
          </Extra>
        </div>
      </div>
      <Source nb="18" />
    </Chapter>
  );
}
