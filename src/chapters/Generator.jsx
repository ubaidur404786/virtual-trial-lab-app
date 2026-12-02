import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BellCurve } from "../components/BellCurve.jsx";
import { Ch, Chapter, Code, Drug, Explain, Slider, Source, Verdict, fmtP, Term } from "../components/ui.jsx";
import { COLORS, genBase, sim } from "../data.js";
import { interactionTest, makeRng, makeVirtualTrial } from "../lib/stats.js";

const STEPS = [
  ["Group", "coin toss sildenafil / placebo"],
  ["Bosentan", `yes for ${(genBase.pB * 100).toFixed(0)}% of patients`],
  ["Ulcers", "copied from real patients"],
  ["Last visit", "copied dropouts"],
  ["Strength", "frailty: one per patient"],
  ["Heal time", "random, with the drug effects"],
  ["What we see", "only weeks 4, 8, 12"],
];
// line numbers of the Python generator (shown on the right) for each step
const CODE_LINES = [[2], [3], [4, 5], [6], [7, 8, 9, 10], [12, 13, 14], [16, 17, 18, 19]];
// a short version of make_trial (notebook Section 12.3), the same model the browser runs. A = sildenafil, B = bosentan
const PY = `def make_virtual_trial(n_patients, speed, frailty, hr_A, hr_B, hr_AxB, rng):
    A = rng.permutation(np.arange(n_patients) % 2)                 # 1. coin toss: 1 = sildenafil
    B = rng.binomial(1, p_B, n_patients)                           # 2. 1 = takes bosentan
    n_ulc = np.where(B == 1, rng.choice(counts_B1, n_patients),    # 3. ulcers per patient
                             rng.choice(counts_B0, n_patients))
    last = rng.choice(last_weeks, n_patients)                      # 4. last visit
    if frailty > 0:                                                # 5. healing strength (mean 1)
        strength = rng.gamma(1 / frailty, frailty, n_patients)
    else:
        strength = np.ones(n_patients)

    rate = speed * strength * hr_A**A * hr_B**B * hr_AxB**(A * B)  # 6. healing time
    rate_ulc = np.repeat(rate, n_ulc)
    true_time = rng.exponential(1 / rate_ulc)

    first_visit_healed = np.ceil(true_time / 4) * 4                # 7. look at 4, 8, 12 only
    last_ulc = np.repeat(last, n_ulc)
    healed = (first_visit_healed <= last_ulc).astype(int)
    time_weeks = np.where(healed == 1, first_visit_healed, last_ulc)`;

export const defaultSettings = {
  n: 83, hOn: true, axb: genBase.hrAxB, frailty: genBase.frailty, speed: genBase.speed, seed: 2026,
};

export function settingsToCfg(s) {
  return { ...genBase, n: s.n, speed: s.speed, frailty: s.frailty, hrAxB: s.hOn ? s.axb : 1 };
}

function Patients({ trial, step }) {
  const show = trial.pts.slice(0, 120);
  const cols = 15, g = 38;
  const H = Math.ceil(show.length / cols) * g + 6;
  return (
    <svg viewBox={`0 0 ${cols * g} ${H}`}>
      {show.map((p, i) => {
        const cx = 19 + (i % cols) * g, cy = 19 + Math.floor(i / cols) * g;
        const healedAll = p.ulcers.every((u) => u.e), none = p.ulcers.every((u) => !u.e);
        const r = step >= 4 ? 5 + Math.min(2.2, p.strength) * 3 : 8;
        return (
          <motion.g key={i} initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: Math.min(i * 0.006, 0.6) }} style={{ transformOrigin: `${cx}px ${cy}px` }}>
            {step >= 1 && p.B === 1 && <motion.circle initial={{ r: 0 }} animate={{ r: 16 }} cx={cx} cy={cy} fill="none" stroke={COLORS.B} strokeWidth="2" strokeDasharray="3 2" />}
            <motion.circle cx={cx} cy={cy} r={r} initial={false} animate={{ r }} fill={step >= 0 ? (p.A ? COLORS.A : COLORS.P) : "#555"} opacity={step >= 6 && none ? 0.45 : 0.95} />
            {step >= 2 &&
              p.ulcers.slice(0, 8).map((u, k) => {
                const ang = (k / Math.max(p.ulcers.length, 1)) * Math.PI * 2 - Math.PI / 2;
                const col = step >= 6 ? (u.e ? COLORS.heal : COLORS.cens) : "#172033";
                return <motion.circle key={k} initial={{ r: 0 }} animate={{ r: 2.6, fill: col }} transition={{ delay: k * 0.04 }} cx={cx + Math.cos(ang) * 12} cy={cy + Math.sin(ang) * 12} />;
              })}
            {step >= 3 && p.last < 12 && <text x={cx} y={cy + 4} textAnchor="middle" fontSize="9" fontWeight="800" fill="#ffffff">{p.last}</text>}
            {step >= 6 && healedAll && <text x={cx + 11} y={cy - 9} fontSize="9" fill={COLORS.heal}>✓</text>}
          </motion.g>
        );
      })}
    </svg>
  );
}

function Buckets({ trial }) {
  const groups = [
    { label: "placebo, no bosentan", f: (r) => !r.A && !r.B, c: COLORS.P },
    { label: "sildenafil, no bosentan", f: (r) => r.A && !r.B, c: COLORS.A },
    { label: "placebo + bosentan", f: (r) => !r.A && r.B, c: COLORS.P },
    { label: "sildenafil + bosentan", f: (r) => r.A && r.B, c: COLORS.A },
  ];
  const seg = [
    { k: "w4", label: "healed w4", f: (r) => r.e && r.t === 4, c: "#69db7c" },
    { k: "w8", label: "w8", f: (r) => r.e && r.t === 8, c: "#40c057" },
    { k: "w12", label: "w12", f: (r) => r.e && r.t === 12, c: "#2b8a3e" },
    { k: "c", label: "censored", f: (r) => !r.e, c: COLORS.cens },
  ];
  return (
    <div>
      {groups.map((g, gi) => {
        const rows = trial.rows.filter(g.f);
        let acc = 0;
        return (
          <div key={g.label} style={{ display: "grid", gridTemplateColumns: "160px 1fr 70px", gap: 8, alignItems: "center", margin: "5px 0" }}>
            <span style={{ fontSize: 12.5, color: g.c }}>{g.label}</span>
            <div style={{ position: "relative", height: 16, background: "rgba(23,32,51,.06)", borderRadius: 6, overflow: "hidden" }}>
              {seg.map((s, si) => {
                const share = rows.length ? rows.filter(s.f).length / rows.length : 0;
                const left = acc;
                acc += share;
                return <motion.div key={s.k} initial={{ width: 0 }} animate={{ width: `${share * 100}%` }} transition={{ delay: gi * 0.12 + si * 0.08, duration: 0.6 }} style={{ position: "absolute", left: `${left * 100}%`, top: 0, bottom: 0, background: s.c }} />;
              })}
            </div>
            <span style={{ fontSize: 12, textAlign: "right" }}>{rows.length ? ((rows.filter((r) => r.e).length / rows.length) * 100).toFixed(0) : 0}% healed</span>
          </div>
        );
      })}
      <div className="legend">{seg.map((s) => <span key={s.k}><span className="dot" style={{ background: s.c }} />{s.label}</span>)}</div>
    </div>
  );
}

export default function Generator({ settings, setSettings }) {
  const [step, setStep] = useState(-1);
  const [result, setResult] = useState(null);
  const [nonce, setNonce] = useState(0);
  const timer = useRef(null);
  const trial = useMemo(() => makeVirtualTrial(settingsToCfg(settings), makeRng(settings.seed)), [settings]);
  const set = (k) => (v) => setSettings({ ...settings, [k]: v });

  const play = () => {
    clearInterval(timer.current);
    setResult(null);
    setStep(0);
    let s = 0;
    timer.current = setInterval(() => {
      s += 1;
      if (s > 6) {
        clearInterval(timer.current);
        setResult(interactionTest(trial.rows));
        return;
      }
      setStep(s);
    }, 850);
  };
  useEffect(() => {
    play();
    return () => clearInterval(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trial, nonce]);

  const g = sim.generator;
  return (
    <Chapter
      n={9}
      kicker="the simulator"
      title="Can we build realistic virtual trials?"
      lead={<>A pilot trains in a flight simulator. This generator makes <b>virtual patients</b> that behave like the 83 real ones. You decide inside the simulator whether <b>H is true or false</b>, then check if the same Cox test finds it. Watch the 7 steps, then press “New virtual trial”.</>}
      answer={<>Yes. A simple generator with only 2 tuned numbers (healing speed and <Term k="frailty">frailty</Term>) copies the real patients, keeps ulcers of one patient linked, and lets us switch H on or off.</>}
    >
      <div className="pipe">
        {STEPS.map(([a, b], i) => (
          <div key={a} className={`pipe__step${i === step ? " is-on" : ""}${i < step || result ? " is-done" : ""}`}>
            <b>{i < step || result ? "✓" : i + 1}</b>
            {a}
            <div style={{ fontSize: 10.5, opacity: 0.8 }}>{b}</div>
          </div>
        ))}
      </div>

      <div className="grid2">
        <div>
          <div className="viz">
            <div className="row" style={{ justifyContent: "space-between", marginBottom: 6 }}>
              <span className="note">{settings.n} virtual patients, {trial.rows.length} ulcers {settings.n > 120 ? "(first 120 drawn)" : ""}</span>
              <span className="note">dot size = healing strength, number = left early (week)</span>
            </div>
            <Patients trial={trial} step={step} key={settings.seed + "-" + nonce} />
          </div>
          <AnimatePresence>
            {step >= 6 && (
              <motion.div className="card mt" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                <h3>What the trial sees (same columns as ulcers.csv)</h3>
                <Buckets trial={trial} />
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {result && (
              <motion.div className="card mt" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} style={{ borderColor: "rgba(245,159,0,.5)" }}>
                <h3>The same Cox interaction test as <Ch to="Interaction" /></h3>
                <div className="stats mb">
                  <div className="stat"><div className="stat__v" style={{ color: COLORS.gold }}>{result.hr.toFixed(2)}</div><div className="stat__l">interaction HR the test sees</div></div>
                  <div className="stat"><div className="stat__v">{result.fit.AxB.lo.toFixed(2)}–{result.fit.AxB.hi.toFixed(2)}</div><div className="stat__l">95% CI</div></div>
                  <div className="stat"><div className="stat__v" style={{ color: result.p < 0.05 ? COLORS.reject : COLORS.accept }}>{fmtP(result.p)}</div><div className="stat__l">p-value</div></div>
                </div>
                <BellCurve z={result.z} height={200} />
                <Verdict p={result.p} />
                <p className="note mt">
                  Truth inside the simulator: <b>{settings.hOn ? `H is TRUE (sildenafil × bosentan = ${settings.axb.toFixed(2)} inside the generator)` : "H is FALSE (sildenafil × bosentan = 1)"}</b>.{" "}
                  {settings.hOn && result.p >= 0.05 && "The test missed a real effect: this is a type II error."}
                  {!settings.hOn && result.p < 0.05 && "The test found an effect that does not exist: a false alarm (type I error)."}
                  {settings.hOn && result.p < 0.05 && <>The test found the real effect this time. Is that luck? <Ch to="ManyTrials" cap /> runs it hundreds of times.</>}
                  {!settings.hOn && result.p >= 0.05 && "Correct: no effect, and the test did not find one."}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="explain">
          <div className="card">
            <h3>Your controls</h3>
            <div className="switch mb">
              <button className={!settings.hOn ? "is-on" : ""} onClick={() => set("hOn")(false)}>H false (no extra effect)</button>
              <button className={settings.hOn ? "is-on" : ""} onClick={() => set("hOn")(true)}>H true</button>
            </div>
            {settings.hOn && <Slider label="Sildenafil × bosentan effect inside the generator" value={settings.axb} min={1} max={6} step={0.05} onChange={set("axb")} fmt={(v) => v.toFixed(2)} />}
            <Slider label="Patients in the trial" value={settings.n} min={20} max={800} step={1} onChange={set("n")} />
            <Slider label="Frailty (how linked ulcers of one patient are)" value={settings.frailty} min={0} max={2} step={0.1} onChange={set("frailty")} fmt={(v) => v.toFixed(1)} />
            <Slider label="Healing speed per week" value={settings.speed} min={0.05} max={0.3} step={0.01} onChange={set("speed")} fmt={(v) => v.toFixed(2)} />
            <div className="row">
              <button className="btn btn--primary" onClick={() => setSettings({ ...settings, seed: Math.floor(Math.random() * 1e6) })}>🎲 New virtual trial</button>
              <button className="btn btn--small" onClick={() => setNonce(nonce + 1)}>↻ Replay steps</button>
              <button className="btn btn--small" onClick={() => setSettings({ ...defaultSettings })}>Reset to notebook</button>
            </div>
            <p className="note mt">Notebook values: speed {g.speed.toFixed(2)}, frailty {g.frailty}, calibration factor {g.factor.toFixed(2)} → inside the generator: sildenafil × bosentan = {g.gen.AxB.toFixed(2)}, bosentan = {g.gen.B.toFixed(2)}, sildenafil = {g.gen.A.toFixed(2)}. Seed {settings.seed}.</p>
          </div>
          <Explain
            tabs={{
              "This step": (
                <p>
                  {step < 0 && "Press New virtual trial."}
                  {step === 0 && <>A <b>coin toss</b> gives half the patients <Drug k="A" /> (teal) and half <Drug k="P" /> (grey), exactly 1:1 like the real randomisation.</>}
                  {step === 1 && <>About <b>{(genBase.pB * 100).toFixed(0)}%</b> of virtual patients take <Drug k="B" /> (dashed ring), like 28 of the 83 real ones. Not by coin toss: it is a property of the patient.</>}
                  {step === 2 && <>Each patient gets a number of ulcers <b>copied from a real patient with the same bosentan status</b> (bosentan users have more ulcers).</>}
                  {step === 3 && <>The last visit is copied from a real patient: some leave at week 4 or 8 (the number on the dot). Their ulcers will be censored.</>}
                  {step === 4 && <>Each patient gets one <b>healing strength</b> (frailty), shared by all their ulcers. Big dot = strong healer: all their ulcers tend to heal together. This builds <b>clustering</b> in on purpose.</>}
                  {step === 5 && <>Each ulcer gets a true healing time. Its speed = speed × strength × the drug effects as hazard ratios (sildenafil, bosentan, and the extra sildenafil × bosentan effect that H is about).</>}
                  {step >= 6 && <>We only "look" at weeks 4, 8, 12, and never after the last visit. Green = healed, orange = censored. The output has the <b>same columns</b> as the real ulcer table.</>}
                </p>
              ),
              "Python code": <Code hl={step >= 0 ? CODE_LINES[Math.min(step, 6)] : []}>{PY}</Code>,
              "Why this model?": (
                <ul>
                  <li>Only <b>2 numbers to tune</b> (speed, frailty) + 3 effects: a small dataset cannot support a big model.</li>
                  <li>Clustering and interval-censoring are built in, like the real trial.</li>
                  <li>I can switch H on or off and change the trial size, which is exactly what the design questions need.</li>
                  <li>Rejected: GAN / VAE / CTGAN (need thousands of patients, ignore censoring, can copy real patients), LLM rows (not calibrated), bootstrap (cannot make a world where H is false).</li>
                </ul>
              ),
            }}
          />
        </div>
      </div>
      <Source nb="12" />
    </Chapter>
  );
}
