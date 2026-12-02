import React, { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Chapter, Stat, Verdict, fmtP } from "../components/ui.jsx";
import { COLORS, genBase, real, toGen } from "../data.js";
import { coxFit, interactionTest, kaplanMeier, makeRng, makeVirtualTrial } from "../lib/stats.js";

// "Use your own data": the first stages of the pipeline run again, in the browser, on new CSV files
// with the columns of data_dictionary.md. Nothing is uploaded anywhere.
const NEED = {
  patients: ["patient_id", "treatment", "background_therapy_B", "last_assessed_week"],
  ulcers: ["du_id", "patient_id", "time_weeks", "event_healed"],
  visits: ["patient_id", "visit_week"],
};

/** Small CSV reader: trims the spaces the trial files put around every value. */
function parseCsv(text) {
  const lines = text.replace(/\r/g, "").split("\n").filter((l) => l.trim() !== "");
  const split = (l) => {
    const out = [];
    let cur = "", q = false;
    for (const ch of l) {
      if (ch === '"') q = !q;
      else if (ch === "," && !q) { out.push(cur.trim()); cur = ""; }
      else cur += ch;
    }
    out.push(cur.trim());
    return out;
  };
  const head = split(lines[0]);
  return { head, rows: lines.slice(1).map((l) => Object.fromEntries(split(l).map((v, i) => [head[i], v]))) };
}

function kindOf(name, head) {
  for (const k of Object.keys(NEED)) if (name.toLowerCase().includes(k)) return k;
  if (head.includes("du_id")) return "ulcers";
  if (head.includes("visit_week")) return "visits";
  if (head.includes("treatment")) return "patients";
  return null;
}

/** The same data as the app uses: 1 row per ulcer with A, B, t, e, pid. */
function build(files) {
  const P = files.patients.rows, U = files.ulcers.rows;
  const byId = new Map(P.map((p) => [p.patient_id, p]));
  const problems = [];
  const rows = [];
  let orphan = 0, bad = 0;
  for (const u of U) {
    const p = byId.get(u.patient_id);
    if (!p) { orphan++; continue; }
    const t = Number(u.time_weeks), e = Number(u.event_healed);
    if (!Number.isFinite(t) || !(e === 0 || e === 1)) { bad++; continue; }
    rows.push({ pid: u.patient_id, A: p.treatment === "A" ? 1 : 0, B: Number(p.background_therapy_B) === 1 ? 1 : 0, t, e });
  }
  if (orphan) problems.push(`${orphan} ulcers have a patient_id that is not in patients.csv (left out).`);
  if (bad) problems.push(`${bad} ulcers have no usable time_weeks / event_healed (left out).`);
  const tr = new Set(P.map((p) => p.treatment));
  if (![...tr].every((v) => v === "A" || v === "Placebo")) problems.push(`treatment should be "A" or "Placebo"; found: ${[...tr].join(", ")}.`);
  const pts = P.map((p) => ({
    pid: p.patient_id, A: p.treatment === "A" ? 1 : 0, B: Number(p.background_therapy_B) === 1 ? 1 : 0,
    last: Number(p.last_assessed_week), n_ulc: rows.filter((r) => r.pid === p.patient_id).length,
  }));
  return { rows, pts, problems, visits: files.visits ? files.visits.rows.length : null };
}

function fromApp() {
  return {
    rows: real.ulcers.map((u) => ({ pid: u.pid, A: u.A, B: u.B, t: u.t, e: u.e })),
    pts: real.patients.map((p) => ({ pid: p.pid, A: p.A, B: p.B, last: p.last, n_ulc: p.n_ulc })),
    problems: [], visits: real.visits.length,
  };
}

function analyse(d) {
  const { rows, pts } = d;
  const arm = (a) => pts.filter((p) => p.A === a);
  const res = {
    nP: pts.length, nU: rows.length, cens: rows.filter((r) => !r.e).length,
    nA: arm(1).length, nPl: arm(0).length, nB: pts.filter((p) => p.B).length,
    uA: rows.filter((r) => r.A).length, uPl: rows.filter((r) => !r.A).length,
    kmA: kaplanMeier(rows.filter((r) => r.A)), kmP: kaplanMeier(rows.filter((r) => !r.A)),
  };
  try { res.primary = coxFit(rows, ["A"]).A; } catch { res.primary = null; }
  try { res.inter = interactionTest(rows).fit.AxB; } catch { res.inter = null; }
  return res;
}

function MiniKm({ a, p }) {
  const W = 420, H = 190, l = 44, r = 12, t = 10, b = 28;
  const tmax = Math.max(12, ...a.map((x) => x.t), ...p.map((x) => x.t));
  const x = (w) => l + (w / tmax) * (W - l - r);
  const y = (s) => t + (1 - s) * (H - t - b);
  const path = (c) => {
    let d = `M${x(0)},${y(1)}`, prev = 1;
    for (const q of c.slice(1)) { d += ` L${x(q.t)},${y(prev)} L${x(q.t)},${y(q.s)}`; prev = q.s; }
    return d + ` L${x(tmax)},${y(prev)}`;
  };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Kaplan-Meier curves of your data">
      {[0, 0.5, 1].map((s) => (
        <g key={s}><line x1={l} x2={W - r} y1={y(s)} y2={y(s)} stroke="rgba(23,32,51,.08)" /><text x={l - 6} y={y(s) + 4} textAnchor="end" fontSize="11" fill="#5b6478">{s * 100}%</text></g>
      ))}
      {[0, 4, 8, 12].filter((w) => w <= tmax).map((w) => <text key={w} x={x(w)} y={H - 8} textAnchor="middle" fontSize="11" fill="#5b6478">W{w}</text>)}
      <motion.path d={path(p)} fill="none" stroke={COLORS.P} strokeWidth="3" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2 }} />
      <motion.path d={path(a)} fill="none" stroke={COLORS.A} strokeWidth="3" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2 }} />
    </svg>
  );
}

export default function OwnData() {
  const [files, setFiles] = useState({});
  const [msgs, setMsgs] = useState([]);
  const [data, setData] = useState(null);
  const [res, setRes] = useState(null);
  const [power, setPower] = useState(null);
  const [drag, setDrag] = useState(false);
  const stop = useRef(false);

  const run = (d, label) => {
    stop.current = true;
    setData({ ...d, label });
    setRes(analyse(d));
    setPower(null);
  };

  const read = async (list) => {
    const next = { ...files };
    const m = [];
    for (const f of list) {
      const parsed = parseCsv(await f.text());
      const k = kindOf(f.name, parsed.head);
      if (!k) { m.push({ bad: true, text: `${f.name}: not recognised (expected patients, ulcers or visits columns).` }); continue; }
      const miss = NEED[k].filter((c) => !parsed.head.includes(c));
      if (miss.length) m.push({ bad: true, text: `${f.name} (${k}): missing column(s) ${miss.join(", ")}.` });
      else { next[k] = parsed; m.push({ bad: false, text: `${f.name}: read as ${k}.csv, ${parsed.rows.length} rows, all needed columns found.` }); }
    }
    setFiles(next);
    if (!next.patients || !next.ulcers) m.push({ bad: true, text: `Still needed: ${["patients", "ulcers"].filter((k) => !next[k]).map((k) => k + ".csv").join(" and ")}.` });
    setMsgs(m);
    if (next.patients && next.ulcers) {
      const d = build(next);
      d.problems.forEach((p) => m.push({ bad: true, text: p }));
      setMsgs([...m]);
      run(d, "your files");
    }
  };

  // a quick power check: virtual trials built from YOUR patient mix, the generator's speed and frailty
  const quickPower = () => {
    const R = 200;
    const pts = data.pts;
    const cfg = {
      n: pts.length, speed: genBase.speed, frailty: genBase.frailty, hrA: genBase.hrA, hrB: genBase.hrB,
      pB: pts.filter((p) => p.B).length / pts.length,
      countsB0: pts.filter((p) => !p.B && p.n_ulc > 0).map((p) => p.n_ulc),
      countsB1: pts.filter((p) => p.B && p.n_ulc > 0).map((p) => p.n_ulc),
      lastWeeks: pts.map((p) => p.last).filter((w) => [4, 8, 12].includes(w)),
    };
    if (!cfg.countsB0.length || !cfg.countsB1.length || !cfg.lastWeeks.length) {
      setPower({ error: "The quick power check needs patients with and without bosentan, and last visits at week 4, 8 or 12." });
      return;
    }
    const rng = makeRng(7);
    let i = 0, hitH = 0, hit0 = 0;
    stop.current = false;
    setPower({ done: 0, R });
    const chunk = () => {
      if (stop.current) return;
      for (let k = 0; k < 10 && i < R; k++, i++) {
        if (interactionTest(makeVirtualTrial({ ...cfg, hrAxB: toGen(2.45) }, rng).rows).p < 0.05) hitH++;
        if (interactionTest(makeVirtualTrial({ ...cfg, hrAxB: 1 }, rng).rows).p < 0.05) hit0++;
      }
      setPower({ done: i, R, power: (100 * hitH) / i, fa: (100 * hit0) / i, n: cfg.n });
      if (i < R) setTimeout(chunk, 0);
    };
    setTimeout(chunk, 0);
  };

  return (
    <Chapter
      kicker="use your own data"
      title="Drop new trial files: the first stages run again"
      lead={<>Give the app a new <code>patients.csv</code> and <code>ulcers.csv</code> (and <code>visits.csv</code> if you have it), with the columns of <code>data_dictionary.md</code>. The app checks the columns, then re-runs stages 1 to 3 (counts, censoring, Kaplan-Meier, Cox, the A × B test) and a quick power check. <b>The files stay in your browser.</b></>}
    >
      <div className="grid2">
        <div>
          <label
            className={`drop${drag ? " is-drag" : ""}`}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); read([...e.dataTransfer.files]); }}
          >
            <input type="file" accept=".csv,text/csv" multiple onChange={(e) => read([...e.target.files])} />
            <b>Drop the CSV files here</b>
            <span className="note">or click to choose them (2 or 3 files at once)</span>
          </label>
          <div className="row mt">
            <button className="btn btn--small" onClick={() => { setMsgs([{ bad: false, text: "The trial's own 3 files (already inside the app): the numbers must equal stage 3." }]); run(fromApp(), "the trial's own files"); }}>
              Try with the trial's own files
            </button>
            <span className="note">a check: it must give HR 1.42 and 2.45</span>
          </div>
          {msgs.length > 0 && (
            <ul className="msgs">
              {msgs.map((m, k) => <li key={k} className={m.bad ? "is-bad" : "is-ok"}>{m.bad ? "✕" : "✓"} {m.text}</li>)}
            </ul>
          )}
          <div className="card mt">
            <h3>Columns needed</h3>
            <p><b>patients.csv</b>: {NEED.patients.join(", ")}</p>
            <p><b>ulcers.csv</b>: {NEED.ulcers.join(", ")}</p>
            <p><b>visits.csv</b> (optional): {NEED.visits.join(", ")}</p>
            <p className="note">treatment is "A" or "Placebo"; background_therapy_B and event_healed are 0 / 1.</p>
          </div>
        </div>

        <div>
          {!res ? (
            <div className="callout">No data yet. Drop your files, or press “Try with the trial's own files”.</div>
          ) : (
            <motion.div key={data.label + res.nU} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <p className="note">Results for <b>{data.label}</b></p>
              <div className="stats">
                <Stat value={res.nP} label={`patients (${res.nA} sildenafil / ${res.nPl} placebo)`} />
                <Stat value={res.nU} label={`ulcers (${res.uA} / ${res.uPl})`} />
                <Stat value={res.cens} label="censored ulcers" color={COLORS.cens} />
                <Stat value={res.nB} label="patients on bosentan" color={COLORS.B} />
              </div>
              {data.visits != null && <p className="note">visits.csv: {data.visits} rows.</p>}
              <div className="viz mt">
                <MiniKm a={res.kmA} p={res.kmP} />
                <div className="legend"><span><span className="dot" style={{ background: COLORS.A }} />sildenafil</span><span><span className="dot" style={{ background: COLORS.P }} />placebo</span><span>ulcers still open (Kaplan-Meier)</span></div>
              </div>
              <table className="t mt">
                <thead><tr><th>test</th><th className="num">HR</th><th className="num">95% CI</th><th className="num">p</th></tr></thead>
                <tbody>
                  {[["sildenafil vs placebo (Cox)", res.primary], ["A × B interaction (H)", res.inter]].map(([n, f]) => (
                    <tr key={n}><td>{n}</td>{f ? <><td className="num">{f.hr.toFixed(2)}</td><td className="num">{f.lo.toFixed(2)} to {f.hi.toFixed(2)}</td><td className="num">{fmtP(f.p)}</td></> : <td colSpan={3}>could not fit</td>}</tr>
                  ))}
                </tbody>
              </table>
              {res.inter && <Verdict p={res.inter.p} what="H0 (no interaction)" />}
              <div className="card mt">
                <h3>Quick power check</h3>
                <p>200 virtual trials with H true (interaction 2.45) and 200 with H false, each with <b>{res.nP}</b> patients built like yours (ulcers per patient, bosentan share, last visits). Healing speed and frailty are the ones tuned on the original trial.</p>
                {!power || power.error ? (
                  <>
                    <button className="btn btn--primary btn--small" onClick={quickPower}>Run 400 virtual trials</button>
                    {power?.error && <p className="note">{power.error}</p>}
                  </>
                ) : (
                  <>
                    <div className="tourbar"><div style={{ width: `${(power.done / power.R) * 100}%` }} /></div>
                    <div className="stats mt">
                      <Stat value={power.power ?? 0} digits={1} suffix="%" label={`power at 2.45 (${power.done} of ${power.R} trials)`} color={COLORS.accept} />
                      <Stat value={power.fa ?? 0} digits={1} suffix="%" label="false alarms (H false)" color={COLORS.reject} />
                    </div>
                    {power.done === power.R && <p className="note">With 200 trials the error is about ±3 to 7 points. For the full answer (stages 5 to 7), run the notebook on the same files.</p>}
                  </>
                )}
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </Chapter>
  );
}
