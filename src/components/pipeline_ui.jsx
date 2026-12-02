// The pieces of the pipeline layout: the stage list (left), the evidence board (left, below),
// the chain strip (top of each chapter) and the "Read in detail" panel (right, or a bottom sheet on a phone).
import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { STAGES } from "../pipeline.jsx";

const DIR = {
  for: { label: "for H", color: "#0c8599" },
  against: { label: "against H", color: "#e03131" },
  neutral: { label: "neutral", color: "#868e96" },
};

/** Left column: the 9 stages, each with its chapters. A stage is done when all its answers are revealed. */
export function PipelineNav({ chapters, current, known, go }) {
  return (
    <nav aria-label="Pipeline" className="pipe-nav">
      {STAGES.map((st) => {
        const items = chapters.map((c, k) => ({ ...c, k })).filter((c) => c.stage === st.id);
        const here = items.some((c) => c.k === current);
        const revealable = items.filter((c) => c.answerable);
        const done = revealable.length > 0 && revealable.every((c) => known[c.k + 1]);
        return (
          <div key={st.id} className={`pn-stage${here ? " is-here" : ""}${done ? " is-done" : ""}`} style={{ "--st": st.color }}>
            <button className="pn-head" onClick={() => go(items[0].k)} title={st.out}>
              <span className="pn-num">{done ? "✓" : st.id}</span>
              <span className="pn-name">{st.name}</span>
            </button>
            <ol className="pn-list">
              {items.map((c) => (
                <li key={c.k}>
                  <button
                    className={`pn-ch${c.k === current ? " is-current" : ""}${known[c.k + 1] ? " is-known" : ""}`}
                    onClick={() => go(c.k)}
                    aria-current={c.k === current ? "step" : undefined}
                  >
                    <span className="pn-dot" aria-hidden="true" />
                    <span>{c.q}{c.item && <span className="steps__item-tag">{c.item}</span>}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        );
      })}
    </nav>
  );
}

/** Every revealed answer adds one piece of evidence; the bar fills up toward the decision. */
export function EvidenceBoard({ chapters, known, go }) {
  const items = chapters.map((c, k) => ({ ...c, k })).filter((c) => c.evidence);
  const shown = items.filter((c) => known[c.k + 1]);
  const count = (d) => shown.filter((c) => c.evidence.dir === d).length;
  return (
    <div className="board" aria-live="polite">
      <h2>Evidence board <span className="note">{shown.length} / {items.length}</span></h2>
      <div className="board__bar" role="img" aria-label={`${shown.length} of ${items.length} pieces of evidence revealed`}>
        {items.map((c) => (
          <motion.span
            key={c.k}
            initial={false}
            animate={{ backgroundColor: known[c.k + 1] ? DIR[c.evidence.dir].color : "#dde3ec", scaleY: known[c.k + 1] ? 1 : 0.6 }}
            transition={{ duration: 0.5 }}
            title={c.q}
          />
        ))}
      </div>
      <div className="board__counts">
        {Object.entries(DIR).map(([d, v]) => (
          <span key={d}><span className="dot" style={{ background: v.color }} />{v.label} <b>{count(d)}</b></span>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="empty">Nothing yet. Press “Show the answer” in a chapter: its evidence is pinned here.</p>
      ) : (
        <ol className="board__list">
          <AnimatePresence initial={false}>
            {shown.map((c) => (
              <motion.li key={c.k} initial={{ opacity: 0, x: -10, backgroundColor: "#fff3bf" }} animate={{ opacity: 1, x: 0, backgroundColor: "rgba(255,243,191,0)" }} transition={{ duration: 0.9 }}>
                <button onClick={() => go(c.k)} style={{ "--d": DIR[c.evidence.dir].color }}>
                  <span className="board__tag">{DIR[c.evidence.dir].label}</span> {c.evidence.text}
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
      )}
      {shown.length === items.length && <p className="board__done">All evidence in. The decision is in stage 8.</p>}
    </div>
  );
}

const CHAIN_NAMES = ["Data", "Formula", "Output", "What it means"];

/** DATA -> FORMULA -> OUTPUT -> MEANING. The boxes light up one after the other; a click opens that step. */
export function ChainStrip({ chain, stage, onOpen, open, active }) {
  const [lit, setLit] = useState(0);
  useEffect(() => {
    setLit(0);
    const ids = [1, 2, 3, 4].map((k) => setTimeout(() => setLit(k), 350 * k));
    return () => ids.forEach(clearTimeout);
  }, [chain]);
  const st = STAGES.find((s) => s.id === stage);
  return (
    <div className="chain" style={{ "--st": st.color }}>
      <div className="chain__stage">Stage {st.id} · {st.name}</div>
      <ol className="chain__row">
        {chain.map((t, k) => (
          <li key={k} className={`chain__box${k < lit ? " is-lit" : ""}${open && active === k ? " is-active" : ""}`}>
            <button onClick={() => onOpen(k)} title={`Read step ${k + 1} in detail`}>
              <span className="chain__name">{CHAIN_NAMES[k]}</span>
              <span className="chain__txt">{t}</span>
            </button>
          </li>
        ))}
      </ol>
      <button className={`btn btn--small chain__open${open ? " is-on" : ""}`} onClick={() => onOpen(open ? null : 0)} aria-expanded={open}>
        {open ? "Close the detail" : "Read in detail →"}
      </button>
    </div>
  );
}

/** A formula that fills in: the general line first, then the same line with the numbers, typed in. */
function Filling({ text }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { setN(text.length); return; }
    const id = setInterval(() => setN((v) => (v >= text.length ? (clearInterval(id), v) : v + 2)), 18);
    return () => clearInterval(id);
  }, [text]);
  return <pre className="code code--fill">{text.slice(0, n)}<span className="caret" aria-hidden="true">{n < text.length ? "▍" : ""}</span></pre>;
}

function Fig({ src, cap, paper }) {
  const [big, setBig] = useState(false);
  if (!src) return null;
  return (
    <figure className={`dfig${paper ? " dfig--paper" : ""}`}>
      <button onClick={() => setBig(true)} title="Click to enlarge"><img src={src} alt={cap} loading="lazy" /></button>
      <figcaption>{paper && <b>Paper crop. </b>}{cap}</figcaption>
      <AnimatePresence>
        {big && (
          <motion.div className="lightbox" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setBig(false)} role="dialog" aria-label={cap}>
            <img src={src} alt={cap} />
            <span className="note">Click anywhere to close</span>
          </motion.div>
        )}
      </AnimatePresence>
    </figure>
  );
}

const STEP_NAMES = ["The table", "The formula", "The output", "What it means"];

/** The detail panel: 4 steps, then the Python figures, the paper crop and where to read more. */
export function DetailPanel({ ch, n, next, active, onClose, go }) {
  const d = ch.detail;
  const refs = useRef([]);
  const st = STAGES.find((s) => s.id === ch.stage);
  useEffect(() => {
    if (active != null) refs.current[active]?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [active, n]);
  const step = (k, body) => (
    <section ref={(el) => (refs.current[k] = el)} className={`dstep${active === k ? " is-active" : ""}`}>
      <h3><span className="dstep__num">{k + 1}</span>{STEP_NAMES[k]}</h3>
      {body}
    </section>
  );
  return (
    <motion.aside
      className="detail"
      style={{ "--st": st.color }}
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 30 }}
      transition={{ duration: 0.25 }}
      aria-label="Read in detail"
    >
      <div className="detail__head">
        <div>
          <div className="detail__kicker">Read in detail · stage {st.id} {st.name} · chapter {n}</div>
          <div className="detail__title">{ch.q}</div>
        </div>
        <button className="detail__close" onClick={onClose} aria-label="Close the detail panel">✕</button>
      </div>
      <div className="detail__body">
        {step(0, <>
          <p className="dlabel">A small example first</p>
          <pre className="code">{d.dummy}</pre>
          <p className="dlabel">Then the real data</p>
          <pre className="code">{d.real}</pre>
        </>)}
        {step(1, <>
          <pre className="code code--formula">{d.formula}</pre>
          <p className="dlabel">With our numbers</p>
          <Filling text={d.filled} />
        </>)}
        {step(2, <>
          <p className="dlabel">What Python prints</p>
          <pre className="code">{d.output}</pre>
          <p className="dlook"><b>Look at:</b> {d.look}</p>
        </>)}
        {step(3, <>
          <p>{d.meaning}</p>
          {next != null && (
            <button className="btn btn--small" onClick={() => go(next.k)}>Next: {next.q} →</button>
          )}
        </>)}
        <Fig src={d.fig} cap={d.figCap} />
        <Fig src={d.fig2} cap={d.fig2Cap} />
        <Fig src={d.fig3} cap={d.fig3Cap} />
        <Fig src={d.crop} cap={d.cropCap} paper />
        <Fig src={d.crop2} cap={d.crop2Cap} paper />
        <p className="dmore">
          {ch.task
            ? <>More: <b>{ch.task}</b> of the follow-up notebook <code>Ubaid_DU_followup_answers.ipynb</code>.</>
            : <>More: the first notebook <code>Ubaid_DU_trail_analysis.ipynb</code> (this point is not a follow-up task).</>}
        </p>
      </div>
    </motion.aside>
  );
}
