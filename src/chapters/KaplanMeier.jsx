import React, { useState } from "react";
import { motion } from "framer-motion";
import { Chapter, Code, Drug, Explain, Source, Term } from "../components/ui.jsx";
import { COLORS, km, primary } from "../data.js";

const SETS = {
  "sildenafil vs placebo": [
    { k: "A", label: "sildenafil", color: COLORS.A },
    { k: "P", label: "placebo", color: COLORS.P },
  ],
  "split by bosentan": [
    { k: "A0", label: "sildenafil, no bosentan", color: COLORS.A, dash: "6 4" },
    { k: "A1", label: "sildenafil + bosentan", color: COLORS.A },
    { k: "P0", label: "placebo, no bosentan", color: COLORS.P, dash: "6 4" },
    { k: "P1", label: "placebo + bosentan", color: COLORS.P },
  ],
};

export default function KaplanMeier() {
  const [set, setSet] = useState("sildenafil vs placebo");
  const [week, setWeek] = useState(12);
  const W = 640, H = 330, l = 54, r = 20, t = 18, b = 40;
  const x = (w) => l + (w / 12) * (W - l - r);
  const y = (s) => t + (1 - s) * (H - t - b);
  const stepPath = (curve) => {
    let d = `M${x(0)},${y(1)}`;
    let prev = 1;
    for (const p of curve.slice(1)) {
      d += ` L${x(p.t)},${y(prev)} L${x(p.t)},${y(p.s)}`;
      prev = p.s;
    }
    return d + ` L${x(12.6)},${y(prev)}`;
  };
  const at = (curve, w) => [...curve].reverse().find((p) => p.t <= w) ?? curve[0];

  return (
    <Chapter
      n={4}
      kicker="the first look"
      title="Does sildenafil look faster on the healing curves?"
      lead={<>A <Term k="km">Kaplan-Meier</Term> curve starts at 100% of ulcers open and steps down at each visit. Censored ulcers leave quietly without pulling it down. <b>Lower curve = faster healing.</b> Move the week and compare.</>}
      answer={<>Yes, a little. At week 12, {(km.A.at(-1).s * 100).toFixed(0)}% of sildenafil ulcers are still open against {(km.P.at(-1).s * 100).toFixed(0)}% on placebo. The <Term k="cox">Cox model</Term> gives <Term k="hr">HR</Term> = {primary.hr.toFixed(2)}, p = {primary.p.toFixed(2)}: not significant. The paper found HR 1.33, p = 0.18.</>}
      myths={[{ myth: "The curves are apart, so sildenafil works.", truth: "Curves from 83 patients always differ a bit by chance. Only a test tells us if the gap is bigger than luck." }]}
    >
      <div className="grid2">
        <div className="viz">
          <div className="row mb">
            <div className="switch" style={{ minWidth: 260 }}>
              {Object.keys(SETS).map((s) => (
                <button key={s} className={s === set ? "is-on" : ""} onClick={() => setSet(s)}>{s}</button>
              ))}
            </div>
          </div>
          <svg viewBox={`0 0 ${W} ${H}`}>
            {[0, 0.25, 0.5, 0.75, 1].map((s) => (
              <g key={s}>
                <line x1={l} x2={W - r} y1={y(s)} y2={y(s)} stroke="rgba(23,32,51,.08)" />
                <text x={l - 8} y={y(s) + 4} textAnchor="end" fontSize="11" fill="#5b6478">{s * 100}%</text>
              </g>
            ))}
            {[0, 4, 8, 12].map((w) => (
              <text key={w} x={x(w)} y={H - b + 18} textAnchor="middle" fontSize="11" fill="#5b6478">week {w}</text>
            ))}
            <text x={14} y={t + 4} fontSize="11" fill="#5b6478" transform={`rotate(-90 14 ${t + 4})`} textAnchor="end">ulcers still open</text>
            <defs>
              <clipPath id="kmReveal">
                <motion.rect key={set} x={0} y={0} height={H} initial={{ width: 0 }} animate={{ width: W }} transition={{ duration: 2, ease: "easeInOut" }} />
              </clipPath>
            </defs>
            <g clipPath="url(#kmReveal)">
              {SETS[set].map((c) => (
                <path key={set + c.k} d={stepPath(km[c.k])} fill="none" stroke={c.color} strokeWidth="3" strokeDasharray={c.dash} />
              ))}
            </g>
            <line x1={x(week)} x2={x(week)} y1={t} y2={H - b} stroke={COLORS.gold} strokeDasharray="4 4" />
            {(() => {
              // push labels apart so they never overlap
              const pts = SETS[set].map((c) => ({ c, p: at(km[c.k], week) })).sort((m, n) => y(m.p.s) - y(n.p.s));
              let lastY = -1e9;
              return pts.map(({ c, p }) => {
                const ly = Math.max(y(p.s) - 8, lastY + 15);
                lastY = ly;
                return (
                  <g key={"pt" + c.k}>
                    <motion.circle initial={false} animate={{ cx: x(week), cy: y(p.s) }} r="6" fill={c.color} stroke="#ffffff" strokeWidth="2" />
                    <motion.text initial={false} animate={{ x: x(week) + (week === 12 ? -12 : 10), y: ly }} textAnchor={week === 12 ? "end" : "start"} fontSize="12" fontWeight="700" fill={c.color} stroke="#ffffff" strokeWidth="3" paintOrder="stroke">{(p.s * 100).toFixed(1)}%</motion.text>
                  </g>
                );
              });
            })()}
          </svg>
          <div className="control mt">
            <label><span>Move the week</span><b>week {week}</b></label>
            <input type="range" min={0} max={12} step={4} value={week} onChange={(e) => setWeek(Number(e.target.value))} />
          </div>
          <div className="legend">
            {SETS[set].map((c) => (
              <span key={c.k}><span className="dot" style={{ background: c.color, opacity: c.dash ? 0.6 : 1 }} />{c.label} {c.dash ? "(dashed)" : ""}</span>
            ))}
          </div>
        </div>

        <div className="explain">
          <Explain
            tabs={{
              Analogy: (
                <>
                  <p>A class of students taking a hard exam. Every 4 minutes the teacher counts <b>who is still writing</b>. Some students leave for the doctor: they are not "failed", they just stop being counted.</p>
                  <p>Each step = (still writing) × (1 − share that finished now among those still in the room).</p>
                </>
              ),
              "Real data": (
                <>
                  <p>At week 12, ulcers still open: <b style={{ color: COLORS.A }}>sildenafil {(km.A.at(-1).s * 100).toFixed(1)}%</b> vs <b style={{ color: COLORS.P }}>placebo {(km.P.at(-1).s * 100).toFixed(1)}%</b>. The <Drug k="A" /> curve is lower, so it <b>looks</b> faster.</p>
                  <p>The same as the paper's Figure 2: ulcers healed at weeks 4 / 8 / 12 = <b>34 / 65 / 78%</b> with sildenafil and <b>29 / 51 / 66%</b> with placebo.</p>
                  <p>But a picture is not a test. The <b>Cox model</b> puts a number on it: HR = <b>{primary.hr.toFixed(2)}</b> (95% CI {primary.lo.toFixed(2)} to {primary.hi.toFixed(2)}), p = <b>{primary.p.toFixed(2)}</b>. HR &gt; 1 means faster healing with sildenafil. The paper: 1.33 (0.88 to 2.00), p = 0.18. Same conclusion.</p>
                  <p>Switch to <b>split by bosentan</b>: the gap between sildenafil and placebo is bigger in bosentan users. That is the question of hypothesis H.</p>
                </>
              ),
              Code: (
                <Code hl={[2, 5]}>{`km_A = KaplanMeierFitter()
km_A.fit(ulc_A["time_weeks"], ulc_A["event_healed"], label="sildenafil")   # ulc_A = ulcers with A = 1

cph = CoxPHFitter()
cph.fit(data, duration_col="time_weeks", event_col="event_healed",
        cluster_col="patient_id")   # ulcers of the same patient are linked`}</Code>
              ),
              "Hazard ratio": (
                <>
                  <p>The <b>hazard</b> is the "chance to heal right now" for an ulcer that is still open.</p>
                  <p><b>HR = hazard with sildenafil / hazard with placebo.</b> HR = 1: same speed. HR = 1.42: at any moment an open ulcer on sildenafil is 42% more likely to heal than one on placebo.</p>
                  <p><b>cluster_col</b>: ulcers of one patient are linked, so the model counts <b>patients</b>, not ulcers, when it measures uncertainty (robust standard errors).</p>
                </>
              ),
            }}
          />
          <div className="stats">
            <div className="stat"><div className="stat__v" style={{ color: COLORS.gold }}>{primary.hr.toFixed(2)}</div><div className="stat__l">HR of sildenafil (Cox)</div></div>
            <div className="stat"><div className="stat__v">{primary.lo.toFixed(2)}–{primary.hi.toFixed(2)}</div><div className="stat__l">95% CI (includes 1)</div></div>
            <div className="stat"><div className="stat__v" style={{ color: COLORS.accept }}>{primary.p.toFixed(2)}</div><div className="stat__l">p-value</div></div>
          </div>
        </div>
      </div>
      <Source nb="7" paper="Figure 2 and “Primary end point”" />
    </Chapter>
  );
}
