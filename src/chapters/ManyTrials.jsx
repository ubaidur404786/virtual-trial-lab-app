// Chapter 11 (email item B5): how often does a trial find H? One effect size is not enough: a grid of
// effect sizes x trial sizes gives a power table. The reader can also run virtual trials live in the browser.
import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Ch, Chapter, Explain, Extra, Slider, Source, Term } from "../components/ui.jsx";
import { COLORS, sim, toGen } from "../data.js";
import { interactionTest, makeRng, makeVirtualTrial } from "../lib/stats.js";
import { settingsToCfg } from "./Generator.jsx";

const BINS = 20;
const G = sim.power_grid;                        // rows = patients, columns = true interaction HR
const cell = (n, hr) => G.table[G.patients.indexOf(n)][G.hr.indexOf(hr)];

// colour of a power cell: red-ish below 50, amber 50-80, green from 80
const heat = (v, isNull) => {
  if (isNull) return v > 7 ? "#ffe3e3" : "#f1f3f5";
  if (v >= 80) return `rgba(47,158,68,${0.25 + (v - 80) / 40})`;
  if (v >= 50) return `rgba(245,159,0,${0.2 + (v - 50) / 100})`;
  return `rgba(224,49,49,${0.08 + v / 300})`;
};

function Rain({ ps, falling }) {
  const W = 640, H = 230, l = 30, r = 12, base = H - 30;
  const counts = new Array(BINS).fill(0);
  ps.forEach((p) => (counts[Math.min(BINS - 1, Math.floor(p * BINS))] += 1));
  const maxC = Math.max(12, ...counts);
  const bw = (W - l - r) / BINS;
  const x = (p) => l + p * (W - l - r);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Histogram of p-values of the virtual trials">
      <rect x={x(0)} y={14} width={bw} height={base - 14} fill="rgba(224,49,49,.08)" />
      <text x={x(0) + 4} y={28} fontSize="11" fill={COLORS.reject} fontWeight="700">p &lt; 0.05: "found it"</text>
      {counts.map((c, i) => (
        <motion.rect key={i} x={x(i / BINS) + 1.5} width={bw - 3} rx={3} initial={false} animate={{ y: base - (c / maxC) * (base - 40), height: (c / maxC) * (base - 40) }} transition={{ type: "spring", stiffness: 200, damping: 24 }} fill={i === 0 ? COLORS.reject : "rgba(28,126,214,.55)"} />
      ))}
      <line x1={l} x2={W - r} y1={base} y2={base} stroke="rgba(23,32,51,.3)" />
      {[0, 0.25, 0.5, 0.75, 1].map((v) => (
        <text key={v} x={x(v)} y={base + 17} textAnchor="middle" fontSize="11" fill="#5b6478">{v}</text>
      ))}
      <text x={W - r} y={H - 2} textAnchor="end" fontSize="11" fill="#5b6478">p-value of each virtual trial →</text>
      <AnimatePresence>
        {falling.map((d) => (
          <motion.circle key={d.id} cx={x(Math.min(0.999, d.p))} r="4.5" fill={d.p < 0.05 ? COLORS.reject : COLORS.accept} initial={{ cy: 0, opacity: 1 }} animate={{ cy: base - 6, opacity: 0.2 }} exit={{ opacity: 0 }} transition={{ duration: 0.7, ease: "easeIn" }} />
        ))}
      </AnimatePresence>
    </svg>
  );
}

// the power table as a heat map; clicking a cell loads that world into the live controls
function PowerTable({ pick, picked }) {
  return (
    <div className="scroll">
      <table className="t heat">
        <thead>
          <tr>
            <th>patients ↓ / true interaction →</th>
            {G.hr.map((h) => <th key={h} className="num" style={{ textAlign: "center" }}>{h === 1 ? "1.0 (H false)" : h}</th>)}
          </tr>
        </thead>
        <tbody>
          {G.patients.map((n, i) => (
            <tr key={n}>
              <td><b>{n}</b>{n === 83 ? " (SEDUCE)" : n === 120 ? " (SEDUCE plan)" : ""}</td>
              {G.hr.map((h, j) => {
                const v = G.table[i][j];
                const on = picked && picked.n === n && picked.hr === h;
                return (
                  <td key={h} className="cell" style={{ background: heat(v, h === 1), outline: on ? "2px solid #172033" : "none", cursor: "pointer" }}
                    onClick={() => pick(n, h)} title="Click to load this world into the live controls">
                    {v.toFixed(v >= 99.95 ? 0 : 1)}%
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ManyTrials({ settings, setSettings }) {
  const [ps, setPs] = useState([]);
  const [falling, setFalling] = useState([]);
  const [running, setRunning] = useState(false);
  const [nTrials, setNTrials] = useState(200);
  const [replayKey, setReplayKey] = useState(null);
  const [picked, setPicked] = useState(null);
  const stop = useRef(false);

  const runLive = () => {
    stop.current = false;
    setReplayKey(null);
    setRunning(true);
    setPs([]);
    const rng = makeRng(settings.seed + 7);
    const cfg = settingsToCfg(settings);
    const out = [];
    let id = 0;
    const perFrame = settings.n > 300 ? 1 : settings.n > 120 ? 2 : 4;
    const tick = () => {
      if (stop.current) { setRunning(false); return; }
      const batch = [];
      for (let k = 0; k < perFrame && out.length < nTrials; k++) {
        const p = interactionTest(makeVirtualTrial(cfg, rng).rows).p;
        out.push(p);
        batch.push({ id: id++, p });
      }
      setPs(out.slice());
      setFalling((f) => [...f.slice(-30), ...batch]);
      if (out.length < nTrials) requestAnimationFrame(tick);
      else setRunning(false);
    };
    requestAnimationFrame(tick);
  };
  useEffect(() => () => { stop.current = true; }, []);

  const replay = (k) => {
    stop.current = true;
    setReplayKey(k);
    const all = sim.trials[k].p;
    const step = Math.ceil(all.length / 160);
    let i = 0;
    setPs([]);
    const t = setInterval(() => {
      i = Math.min(all.length, i + step);
      setPs(all.slice(0, i));
      setFalling(all.slice(Math.max(0, i - 6), i).map((p, j) => ({ id: `${k}-${i}-${j}`, p })));
      if (i >= all.length) clearInterval(t);
    }, 40);
  };

  // a click on the table sets the live world: H false for 1.0, otherwise H true with that effect
  const pick = (n, hr) => {
    setPicked({ n, hr });
    setSettings({ ...settings, n, hOn: hr !== 1, axb: hr === 1 ? settings.axb : toGen(hr) });
  };

  const share = ps.length ? (ps.filter((p) => p < 0.05).length / ps.length) * 100 : 0;
  const hTrue = replayKey ? replayKey.startsWith("H true") : settings.hOn;
  const p83 = cell(83, 2.45);

  return (
    <Chapter
      n={11}
      kicker="the simulator"
      title="Could a trial of 83 patients find H at all?"
      lead={<>The true size of the sildenafil × bosentan effect is unknown (its CI goes from 0.90 to 6.72). So we do not test one size: we test a <b>grid</b> of effect sizes and trial sizes, 1,000 virtual trials per cell. Each cell is the <Term k="power">power</Term>: how often the trial finds H. Click a cell, then press “Run trials” to check it yourself.</>}
      answer={<>Rarely. With 83 patients, power is {cell(83, 1.5).toFixed(0)}% if the true interaction is 1.5, {cell(83, 2.0).toFixed(0)}% if 2.0 and {p83.toFixed(0)}% even if it is the 2.45 we saw. 80% power needs about <b>170</b> patients (2.45), <b>280</b> (2.0) or <b>more than 600</b> (1.5).</>}
      myths={[{ myth: "Our trial did not find H, so H is false.", truth: `Even in a world where H is true with the size we saw, a trial of 83 patients misses it ${(100 - p83).toFixed(0)}% of the time. Not finding it says little.` }]}
    >
      <div className="grid2">
        <div style={{ display: "grid", gap: 12 }}>
          <div className="card">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <h3>Power table (% of virtual trials with p &lt; 0.05)</h3>
              <span className="note">green = 80% or more</span>
            </div>
            <PowerTable pick={pick} picked={picked} />
            <div className="stats mt">
              {[["2.45", "if the true effect is 2.45 (what we saw)"], ["2.0", "if it is 2.0 (a safer guess)"], ["3.0", "if it is 3.0"], ["1.5", "if it is only 1.5"]].map(([h, lab]) => (
                <div key={h} className="stat" style={{ borderTopColor: COLORS.heal }}>
                  <div className="stat__v" style={{ color: COLORS.heal }}>{G.n80[h] ? `≈ ${G.n80[h]}` : "> 600"}</div>
                  <div className="stat__l">patients for 80% power {lab}</div>
                </div>
              ))}
            </div>
            <p className="note mt">The first column (H false) is the false-alarm rate: {cell(83, 1).toFixed(1)}% at 83 patients, falling to about 5% from 300 patients (<Ch to="Checks" />). Each cell has a simulation error of at most 1.6 points.</p>
          </div>
          <div className="viz">
            <div className="kicker">{replayKey ? `Replaying the notebook: ${replayKey.replace(" | ", ", ")} patients (interaction 2.45 when H is true)` : `Live in your browser: ${settings.hOn ? "H true" : "H false"}, ${settings.n} patients`}</div>
            <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: "-.03em", color: hTrue ? COLORS.heal : COLORS.reject }}>
              {share.toFixed(1)}% <span style={{ fontSize: 14, color: "#5b6478", fontWeight: 500 }}>of {ps.length} trials found p &lt; 0.05 → {hTrue ? "power" : "false alarms"}</span>
            </div>
            <Rain ps={ps} falling={falling} />
          </div>
        </div>

        <div className="explain">
          <div className="card">
            <h3>Run it live</h3>
            {picked && <p className="note">Loaded from the table: {picked.n} patients, true interaction {picked.hr === 1 ? "1 (H false)" : picked.hr}. The table says {cell(picked.n, picked.hr).toFixed(1)}%.</p>}
            <div className="switch mb">
              <button className={!settings.hOn ? "is-on" : ""} onClick={() => setSettings({ ...settings, hOn: false })}>H false</button>
              <button className={settings.hOn ? "is-on" : ""} onClick={() => setSettings({ ...settings, hOn: true })}>H true</button>
            </div>
            <Slider label="Patients per trial" value={settings.n} min={20} max={800} step={1} onChange={(v) => setSettings({ ...settings, n: v })} />
            <Slider label="Number of virtual trials" value={nTrials} min={50} max={500} step={50} onChange={setNTrials} />
            <div className="row">
              <button className="btn btn--primary" onClick={runLive} disabled={running}>{running ? "Running…" : "▶ Run trials"}</button>
              {running && <button className="btn btn--small" onClick={() => (stop.current = true)}>Stop</button>}
            </div>
            <p className="note mt">With 200 trials the live % wobbles by about ±6 points (simulation error), so expect it near the table, not equal.</p>
            <h3 className="mt">Or replay the notebook's trials</h3>
            <div className="chips">
              {Object.keys(sim.trials).map((k) => (
                <button key={k} className={`chip${replayKey === k ? " is-on" : ""}`} style={{ "--chip": k.startsWith("H true") ? COLORS.heal : COLORS.reject }} onClick={() => replay(k)}>{k.replace(" | ", ", ")} patients ({sim.trials[k].p.length})</button>
              ))}
            </div>
          </div>
          <Explain
            tabs={{
              "Read it": (
                <ul>
                  <li><b>H false</b>: a fair test finds “p &lt; 0.05” about <b>5%</b> of the time. The p-values spread <b>evenly</b> from 0 to 1.</li>
                  <li><b>H true</b>: the p-values <b>pile up near 0</b>. Power = the share of red. Below 80% the trial often <b>misses</b> a real effect.</li>
                  <li>Read a row to see what a given trial can find; read a column to see how many patients a given effect needs.</li>
                </ul>
              ),
              "Which effect to plan for?": (
                <>
                  <p>Planning with 2.45 (the value we saw) is <b>optimistic</b>: an estimate from a small trial that is “nearly significant” is usually too big (<Ch to="WinnersCurse" />, the <Term k="winner">winner's curse</Term>).</p>
                  <p>A safer planning value is 1.5 to 2.0, which means <b>about 300 patients</b> or more.</p>
                </>
              ),
              Analogy: (
                <p>A smoke alarm. If there is no fire, it should beep rarely (false alarm). If there is a fire, it should beep almost always (power). A small fire (small effect) needs a more sensitive alarm (more patients).</p>
              ),
            }}
          />
          <Extra
            title="the power of an interaction, by hand"
            flow={`input : SE of the log interaction at 83 patients = 0.51  (from chapter 6)
        true HR 2.0  ->  ln 2.0 = 0.69
calc  : power at 83 = Phi(0.69 / 0.51 - 1.96) = Phi(-0.60) = 27 %
        80% needs ln HR / SE >= 1.96 + 0.84 = 2.80  ->  SE <= 0.69 / 2.80 = 0.25
        SE falls like 1/sqrt(n):  n = 83 x (0.51 / 0.25)² = 83 x 4.2 = 350
output: about 350 patients by hand; the simulation says about 280
        (its trials have a slightly smaller SE, and the test is a bit optimistic)`}
          >
            <p>An interaction is a <b>difference of two effects</b>, so its variance is the <b>sum</b> of two variances. That is why it needs so many patients.</p>
          </Extra>
        </div>
      </div>
      <Source nb="14" />
    </Chapter>
  );
}
