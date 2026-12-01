import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Chapter, Code, Drug, Explain, Source, Term } from "../components/ui.jsx";
import { COLORS, patients, ulcers, visits } from "../data.js";

function Table({ title, color, cols, rows, keyCol, note, id }) {
  return (
    <div className="card" id={id} style={{ borderColor: color + "66", padding: 12 }}>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h3 style={{ color }}>{title}</h3>
        <span className="note">{note}</span>
      </div>
      <div className="scroll">
        <table className="t">
          <thead>
            <tr>{cols.map((c) => <th key={c.k} style={c.k === keyCol ? { color } : undefined}>{c.k}{c.tag && <span className="badge badge--warn" style={{ marginLeft: 4, padding: "0 6px" }}>{c.tag}</span>}</th>)}</tr>
          </thead>
          <tbody>
            <AnimatePresence mode="popLayout">
              {rows.map((r, i) => (
                <motion.tr key={r._k} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ delay: i * 0.06 }}>
                  {cols.map((c) => (
                    <td key={c.k} style={c.k === keyCol ? { color, fontWeight: 700 } : undefined}>{c.f ? c.f(r) : r[c.k]}</td>
                  ))}
                </motion.tr>
              ))}
            </AnimatePresence>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function DataMap() {
  const [idx, setIdx] = useState(1);
  const p = patients[idx];
  const myUlcers = ulcers.filter((u) => u.pid === p.pid);
  const myVisits = visits.filter((v) => v.pid === p.pid);

  return (
    <Chapter
      n={2}
      kicker="the data"
      title="How are the three files linked?"
      lead={<>Before any test, check how the files connect. <b>patient_id</b> is unique in <b>patients.csv</b> and repeats in <b>ulcers.csv</b> and <b>visits.csv</b>. Pick a patient and follow the links.</>}
      answer={<>By patient_id. One patient has 1 to 8 ulcers and 4 visit rows. Ulcers of the same patient are <Term k="cluster">linked</Term>, so 192 ulcers are not 192 independent patients.</>}
      myths={[{ myth: "192 ulcers means we have 192 independent pieces of evidence.", truth: "Ulcers of one patient share the same body. The real unit of evidence is closer to 83 patients, so the model clusters by patient." }]}
    >
      <div className="row mb">
        <button className="btn btn--small" onClick={() => setIdx((idx + patients.length - 1) % patients.length)}>◀</button>
        <div className="chips" style={{ flex: 1, overflowX: "auto", flexWrap: "nowrap" }}>
          {patients.slice(0, 14).map((q, i) => (
            <button key={q.pid} className={`chip${i === idx ? " is-on" : ""}`} style={{ "--chip": q.A ? COLORS.A : COLORS.P }} onClick={() => setIdx(i)}>{q.pid}</button>
          ))}
          {idx >= 14 && <button className="chip is-on">{p.pid}</button>}
        </div>
        <button className="btn btn--small" onClick={() => setIdx((idx + 1) % patients.length)}>▶</button>
        <button className="btn btn--small" onClick={() => setIdx(Math.floor(Math.random() * patients.length))}>🎲 random</button>
      </div>

      <div className="grid2">
        <div style={{ display: "grid", gap: 12, position: "relative" }}>
          <Table
            title="patients.csv (83 rows)"
            color={COLORS.P}
            keyCol="patient_id"
            note="1 row = 1 patient"
            cols={[
              { k: "patient_id", tag: "PK", f: (r) => r.pid },
              { k: "treatment", f: (r) => <span style={{ color: r.A ? COLORS.A : COLORS.P }}>{r.A ? "A (sildenafil)" : "Placebo"}</span> },
              { k: "background_therapy_B", f: (r) => (r.B ? <span style={{ color: COLORS.B }}>1 (bosentan)</span> : "0 (no)") },
              { k: "age", f: (r) => r.age.toFixed(0) },
              { k: "last week", f: (r) => r.last },
            ]}
            rows={[{ ...p, _k: p.pid }]}
          />
          <motion.div key={"a" + p.pid} className="note" style={{ textAlign: "center", color: COLORS.A }} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}>
            ▼ patient_id {p.pid} appears <b>{myUlcers.length}</b> time{myUlcers.length > 1 ? "s" : ""} in ulcers.csv (one-to-many)
          </motion.div>
          <Table
            title="ulcers.csv (192 rows)"
            color={COLORS.A}
            keyCol="patient_id"
            note="1 row = 1 ulcer"
            cols={[
              { k: "du_id", f: (r) => r.id },
              { k: "patient_id", tag: "FK", f: (r) => r.pid },
              { k: "size mm", f: (r) => r.mm.toFixed(1) },
              { k: "time_weeks", f: (r) => r.t },
              { k: "event_healed", f: (r) => (r.e ? <span style={{ color: COLORS.heal }}>1 healed</span> : <span style={{ color: COLORS.cens }}>0 censored</span>) },
            ]}
            rows={myUlcers.map((u) => ({ ...u, _k: u.id }))}
          />
          <motion.div key={"v" + p.pid} className="note" style={{ textAlign: "center", color: COLORS.heal }} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}>
            ▼ and {myVisits.length} times in visits.csv (weeks 0, 4, 8, 12)
          </motion.div>
          <Table
            title="visits.csv (332 rows)"
            color={COLORS.heal}
            keyCol="patient_id"
            note="1 row = 1 patient × 1 visit"
            cols={[
              { k: "patient_id", tag: "FK", f: (r) => r.pid },
              { k: "visit_week", f: (r) => r.w },
              { k: "assessed", f: (r) => (r.a ? "1 seen" : <span style={{ color: COLORS.cens }}>0 missed</span>) },
              { k: "active ulcers", f: (r) => (r.du == null ? <span className="note">empty</span> : r.du) },
            ]}
            rows={myVisits.map((v) => ({ ...v, _k: v.pid + v.w }))}
          />
        </div>

        <Explain
          tabs={{
            Analogy: (
              <>
                <p>A school: the <b>student list</b> has one row per student (patients). The <b>homework list</b> has one row per homework, with the student's ID on it (ulcers). The <b>attendance sheet</b> has one row per student per day (visits).</p>
                <p>The student ID is what connects the three lists. If an ID on a homework is not on the student list, something is wrong.</p>
              </>
            ),
            "Real data": (
              <ul>
                <li>Every patient_id in ulcers and visits exists in patients: <b>no orphans</b>.</li>
                <li>Each patient has <b>1 to 8 ulcers</b> and <b>exactly 4 visit rows</b> (83 × 4 = 332).</li>
                <li>Ulcers of the <b>same patient</b> share the same body and blood flow, so they are <b>not independent</b>. This matters a lot later (clustering).</li>
                <li>An empty value in a visit is a missed visit, which is <b>censoring</b>, not a data error.</li>
                <li>Column <code>treatment</code> holds <b>"A"</b> for <Drug k="A" /> or <b>"Placebo"</b>. <code>background_therapy_B</code> = 1 means the patient takes <Drug k="B" />.</li>
              </ul>
            ),
            Code: (
              <Code hl={[2, 3]}>{`# bring the treatment group into the ulcer table
ulc = ulcers.merge(patients[["patient_id", "treatment", "background_therapy_B"]],   # A = sildenafil, B = bosentan
                   on="patient_id", how="left", validate="many_to_one")

# 1) every patient_id in ulcers and visits exists in patients
print(ulcers.patient_id.isin(patients.patient_id).all())
print(visits.patient_id.isin(patients.patient_id).all())`}</Code>
            ),
          }}
        />
      </div>
      <Source nb="3" />
    </Chapter>
  );
}
