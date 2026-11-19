import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Chapter, Explain, Slider, Term } from "../components/ui.jsx";
import { COLORS, sim } from "../data.js";
import { interactionTest, makeRng, makeVirtualTrial } from "../lib/stats.js";
import { settingsToCfg } from "./Generator.jsx";

const BINS = 20;
const powerAt = (n) => sim.power.find((d) => d.scenario === "H true" && d.patients === n)["% of trials with p < 0.05"];
const power83 = powerAt(83);
const power200 = powerAt(200);

function Rain({ ps, falling }) {
  const W = 640, H = 250, l = 30, r = 12, base = H - 30;
  const counts = new Array(BINS).fill(0);
  ps.forEach((p) => (counts[Math.min(BINS - 1, Math.floor(p * BINS))] += 1));
  const maxC = Math.max(12, ...counts);
  const bw = (W - l - r) / BINS;
  const x = (p) => l + p * (W - l - r);
  return (
    <svg viewBox={`0 0 ${W} ${H}`}>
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

function PowerCurve({ live }) {
  const W = 640, H = 240, l = 46, r = 16, t = 14, b = 34;
  const pts = sim.power.filter((d) => d.scenario === "H true");
  const x = (n) => l + (n / 820) * (W - l - r);
  const y = (v) => t + (1 - v / 100) * (H - t - b);
  const key = "% of trials with p < 0.05";
  const d = pts.map((p, i) => `${i ? "L" : "M"}${x(p.patients)},${y(p[key])}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`}>
      {[0, 20, 40, 60, 80, 100].map((v) => (
        <g key={v}><line x1={l} x2={W - r} y1={y(v)} y2={y(v)} stroke="rgba(23,32,51,.07)" /><text x={l - 6} y={y(v) + 4} fontSize="11" textAnchor="end" fill="#5b6478">{v}%</text></g>
      ))}
      <line x1={l} x2={W - r} y1={y(80)} y2={y(80)} stroke={COLORS.heal} strokeDasharray="5 4" />
      <text x={W - r} y={y(80) - 5} fontSize="11" textAnchor="end" fill={COLORS.heal}>80% power (usual goal)</text>
      <line x1={x(83)} x2={x(83)} y1={t} y2={H - b} stroke="rgba(23,32,51,.35)" strokeDasharray="2 4" />
      <text x={x(83) + 4} y={t + 10} fontSize="11" fill="#5b6478">real trial: 83</text>
      <motion.path d={d} fill="none" stroke={COLORS.B} strokeWidth="3" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4 }} />
      {pts.map((p) => (
        <g key={p.patients}>
          <circle cx={x(p.patients)} cy={y(p[key])} r="5" fill={COLORS.B} />
          <text x={x(p.patients)} y={y(p[key]) + 18} textAnchor="middle" fontSize="11" fill="#3d4659">{p[key].toFixed(0)}%</text>
        </g>
      ))}
      {live.map((p, i) => (
        <motion.circle key={i} initial={{ r: 0 }} animate={{ r: 7 }} cx={x(p.n)} cy={y(p.share)} fill="none" stroke={COLORS.gold} strokeWidth="2.5" />
      ))}
      {[0, 200, 400, 600, 800].map((n) => <text key={n} x={x(n)} y={H - b + 16} textAnchor="middle" fontSize="11" fill="#5b6478">{n}</text>)}
      <text x={W - r} y={H - 2} textAnchor="end" fontSize="11" fill="#5b6478">patients in the trial →</text>
    </svg>
  );
}

export default function ManyTrials({ settings, setSettings }) {
  const [ps, setPs] = useState([]);
  const [falling, setFalling] = useState([]);
  const [running, setRunning] = useState(false);
  const [nTrials, setNTrials] = useState(200);
  const [live, setLive] = useState([]);
  const [replayKey, setReplayKey] = useState(null);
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
      else {
        setRunning(false);
        if (settings.hOn) setLive((l) => [...l, { n: settings.n, share: (out.filter((p) => p < 0.05).length / out.length) * 100 }]);
      }
    };
    requestAnimationFrame(tick);
  };
  useEffect(() => () => { stop.current = true; }, []);

  const replay = (k) => {
    stop.current = true;
    setReplayKey(k);
    const all = sim.trials[k].p;
    let i = 0;
    setPs([]);
    const t = setInterval(() => {
      i = Math.min(all.length, i + 6);
      setPs(all.slice(0, i));
      setFalling(all.slice(Math.max(0, i - 6), i).map((p, j) => ({ id: `${k}-${i}-${j}`, p })));
      if (i >= all.length) clearInterval(t);
    }, 40);
  };

  const share = ps.length ? (ps.filter((p) => p < 0.05).length / ps.length) * 100 : 0;
  const hTrue = replayKey ? replayKey.startsWith("H true") : settings.hOn;
  const fa = sim.checks.false_alarm;

  return (
    <Chapter
      n={8}
      kicker="the simulator"
      title="Could a trial of 83 patients find H at all?"
      lead={<>One trial can be lucky or unlucky, so we run <b>hundreds</b>. With H <b>false</b>, the share of “p &lt; 0.05” is the <Term k="falsealarm">false alarm</Term> rate (should be 5%). With H <b>true</b>, it is the <Term k="power">power</Term>. Press “Run trials” and watch the p-values fall.</>}
      answer={<>Only {power83.toFixed(0)}% of the time, even if H is true with the size we saw, so the trial would miss it about 4 times in 10. With 200 patients it would find it {power200.toFixed(0)}% of the time.</>}
      myths={[{ myth: "Our trial did not find H, so H is false.", truth: `Even in a world where H is true, a trial of 83 patients misses it ${(100 - power83).toFixed(0)}% of the time. Not finding it says little.` }]}
    >
      <div className="grid2">
        <div>
          <div className="viz">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <div>
                <div className="kicker">{replayKey ? `Replaying the notebook: ${replayKey.replace(" | ", ", ")} patients` : `Live in your browser: ${settings.hOn ? "H true" : "H false"}, ${settings.n} patients`}</div>
                <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: "-.03em", color: hTrue ? COLORS.heal : COLORS.reject }}>
                  {share.toFixed(1)}% <span style={{ fontSize: 14, color: "#5b6478", fontWeight: 500 }}>of {ps.length} trials found p &lt; 0.05 → {hTrue ? "power" : "false alarms"}</span>
                </div>
              </div>
            </div>
            <Rain ps={ps} falling={falling} />
          </div>
          <div className="card mt">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <h3>Power curve from the notebook (300 trials per point)</h3>
              <span className="note"><span className="dot" style={{ border: `2px solid ${COLORS.gold}` }} />your live runs (H true)</span>
            </div>
            <PowerCurve live={live} />
          </div>
        </div>

        <div className="explain">
          <div className="card">
            <h3>Run it live</h3>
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
            <h3 className="mt">Or replay the notebook</h3>
            <div className="chips">
              {Object.keys(sim.trials).map((k) => (
                <button key={k} className={`chip${replayKey === k ? " is-on" : ""}`} style={{ "--chip": k.startsWith("H true") ? COLORS.heal : COLORS.reject }} onClick={() => replay(k)}>{k.replace(" | ", ", ")} patients</button>
              ))}
            </div>
          </div>
          <Explain
            tabs={{
              "Read it": (
                <ul>
                  <li><b>H false, 83 patients</b>: a fair test finds "p &lt; 0.05" about <b>5%</b> of the time. The notebook found <b>{fa.toFixed(1)}%</b>.</li>
                  <li><b>H true, 83 patients</b>: power is the share of red. Below 80% means the trial often <b>misses</b> a real effect.</li>
                  <li>When H is false, the p-values spread <b>evenly</b> from 0 to 1. When H is true, they <b>pile up near 0</b>.</li>
                </ul>
              ),
              "Why above 5%?": (
                <>
                  <p>The robust (clustered) standard error is a <b>large-sample</b> method. With only 83 patients and 28 B users it is a bit <b>too small</b>, so z is a bit too big and false alarms go above 5%.</p>
                  <p>So even a "significant" interaction in a trial this small would be hard to trust.</p>
                </>
              ),
              "Optimistic?": (
                <>
                  <p>The power curve assumes the true A × B is the one we saw (2.45). A first estimate from a small trial is often <b>too big</b>, and its CI goes down to 0.90.</p>
                  <p>Try it: in chapter 7 set <b>A × B inside the generator</b> to about 2 (Cox then sees about 1.6) and run trials here with 200 patients. Power drops a lot.</p>
                </>
              ),
              Analogy: (
                <p>A smoke alarm. If there is no fire, it should beep rarely (false alarm). If there is a fire, it should beep almost always (power). A good alarm needs both, and the alarm is bigger (more patients) when the fire is small.</p>
              ),
            }}
          />
        </div>
      </div>
    </Chapter>
  );
}
