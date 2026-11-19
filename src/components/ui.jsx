import React, { createContext, useContext, useEffect, useState } from "react";
import { AnimatePresence, animate, motion } from "framer-motion";

/** Shared story state: which chapter answers the reader has revealed (the "case file"). */
export const StoryContext = createContext({ known: {}, reveal: () => {}, total: 11 });
export const useStory = () => useContext(StoryContext);

/** Side panel with tabs: every chapter explains the same idea in a few ways. */
export function Explain({ tabs }) {
  const names = Object.keys(tabs);
  const [on, setOn] = useState(names[0]);
  const current = tabs[on] ? on : names[0];
  return (
    <div className="explain">
      <div className="tabs" role="tablist">
        {names.map((n) => (
          <button key={n} role="tab" aria-selected={n === current} className={`tab${n === current ? " is-on" : ""}`} onClick={() => setOn(n)}>
            {n}
          </button>
        ))}
      </div>
      <motion.div key={current} className="explain__body" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
        {tabs[current]}
      </motion.div>
    </div>
  );
}

/** Python from the notebook, shown as it is. Lines listed in `hl` get a highlight. */
export function Code({ children, hl = [] }) {
  const lines = String(children).replace(/^\n/, "").replace(/\s+$/, "").split("\n");
  return (
    <pre className="code">
      {lines.map((l, i) => {
        const hash = l.indexOf("#");
        const body = hash >= 0 ? <>{l.slice(0, hash)}<span className="c">{l.slice(hash)}</span></> : l;
        return (
          <span key={i} className={hl.includes(i + 1) ? "hl" : undefined}>
            {body}
            {"\n"}
          </span>
        );
      })}
    </pre>
  );
}

/** A number that counts up when it appears or changes. */
export function Count({ value, digits = 0, dur = 1.1, suffix = "" }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const c = animate(v, value, { duration: dur, ease: [0.16, 1, 0.3, 1], onUpdate: setV });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return <>{v.toFixed(digits)}{suffix}</>;
}

export function Stat({ value, label, color, digits = 0, suffix = "" }) {
  return (
    <div className="stat" style={{ borderTopColor: color }}>
      <div className="stat__v" style={{ color }}>
        {typeof value === "number" ? <Count value={value} digits={digits} suffix={suffix} /> : value}
      </div>
      <div className="stat__l">{label}</div>
    </div>
  );
}

export const fmtP = (p) => (p < 0.001 ? p.toExponential(1) : p.toFixed(3));

export function Verdict({ p, alpha = 0.05, what = "H0" }) {
  const reject = p < alpha;
  return (
    <motion.div
      key={`${reject}-${p.toFixed(3)}-${alpha}`}
      className={`verdict ${reject ? "verdict--reject" : "verdict--keep"}`}
      initial={{ scale: 0.97, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 20 }}
    >
      <span className="verdict__icon">{reject ? "✕" : "≈"}</span>
      <span>
        p = {fmtP(p)} {reject ? "is smaller than" : "is not smaller than"} α = {alpha}, so{" "}
        {reject ? <>we <b>reject {what}</b>.</> : <>we <b>cannot reject {what}</b>. Not enough evidence, which is not the same as proof of no effect.</>}
      </span>
    </motion.div>
  );
}

// ---------- glossary: plain definitions on hover, focus or tap ----------
const GLOSSARY = {
  censored: <>An ulcer we <b>stopped watching</b> before it healed (the patient left, or the study ended). Not a failure: we just do not know what happened next.</>,
  hazard: <>The <b>chance to heal right now</b> for an ulcer that is still open.</>,
  hr: <><b>Hazard ratio</b> = healing chance with A ÷ healing chance with Placebo. 1 = same speed. Above 1 = A heals faster.</>,
  pvalue: <>If A did nothing (H0 true), the <b>chance to see a result at least this big</b> just by luck. Small p = surprising under H0.</>,
  alpha: <>The line we draw before testing, usually <b>0.05</b>. If p is below it, we reject H0.</>,
  h0: <>The "nothing special" claim we try to reject, for example <b>"A heals at the same speed as Placebo"</b>.</>,
  power: <>If the effect is <b>real</b>, the chance that the trial finds it (p &lt; 0.05). 80% is the usual goal.</>,
  interaction: <>When the effect of one thing <b>depends on</b> another. Here: does A work <b>better when B is present</b>?</>,
  km: <><b>Kaplan-Meier</b>: a staircase curve of the share of ulcers still open over time, which handles censored ulcers correctly.</>,
  cox: <><b>Cox model</b>: compares healing speed between groups and gives a hazard ratio with a p-value.</>,
  frailty: <>A hidden <b>healing strength</b> per patient. Strong healers heal all their ulcers fast, so ulcers of one patient are linked.</>,
  cluster: <>Ulcers of the <b>same patient</b> are linked (same body, same blood flow), so 192 ulcers are not 192 independent pieces of evidence.</>,
  ci: <><b>95% confidence interval</b>: the range of values that fit the data. If it includes 1, "no effect" is still possible.</>,
  falsealarm: <>The test says "found an effect" when there is <b>none</b> (type I error). A fair test does this 5% of the time.</>,
};

export function Term({ k, children }) {
  const [open, setOpen] = useState(false);
  return (
    <button
      type="button"
      className="term"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      onClick={() => setOpen((o) => !o)}
      aria-describedby={open ? `g-${k}` : undefined}
    >
      {children}
      <AnimatePresence>
        {open && (
          <motion.span id={`g-${k}`} role="tooltip" className="term__pop" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
            {GLOSSARY[k]}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

/** "Common mistake" card: click to flip to the truth. */
export function Myth({ myth, truth }) {
  const [flip, setFlip] = useState(false);
  return (
    <button type="button" className={`myth${flip ? " is-flipped" : ""}`} onClick={() => setFlip(!flip)} aria-pressed={flip}>
      <div className="myth__inner">
        <div className="myth__face myth__face--front">
          <span className="myth__tag">Common mistake</span>
          <span className="myth__text">{myth}</span>
          <span className="myth__hint">Click to see what is true</span>
        </div>
        <div className="myth__face myth__face--back">
          <span className="myth__tag">What is true</span>
          <span className="myth__text">{truth}</span>
          <span className="myth__hint">Click to flip back</span>
        </div>
      </div>
    </button>
  );
}

/**
 * A chapter = one question. The reader explores, then reveals the short answer,
 * which is pinned into the case file on the left.
 */
export function Chapter({ n, kicker, title, lead, answer, myths = [], children }) {
  const { known, reveal, total } = useStory();
  const shown = !!known[n];
  return (
    <section>
      <div className="kicker"><b>Chapter {n} of {total}</b>, {kicker}</div>
      <h1 className="title">{title}</h1>
      {lead && <p className="lead">{lead}</p>}
      {answer && (
        <div className="slipbar">
          <AnimatePresence mode="wait" initial={false}>
            {shown ? (
              <motion.div
                key="slip"
                className="slip"
                initial={{ opacity: 0, y: -18, clipPath: "inset(0 0 100% 0)" }}
                animate={{ opacity: 1, y: 0, clipPath: "inset(0 0 0% 0)" }}
                transition={{ duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }}
              >
                <div className="slip__label">✓ Answer, added to “What we know so far”</div>
                <div className="slip__text">{answer}</div>
              </motion.div>
            ) : (
              <motion.div key="ask" className="row" exit={{ opacity: 0 }}>
                <button className="btn btn--reveal" onClick={() => reveal(n)}>Show the answer</button>
                <span className="note">Explore the chart first, then check if you guessed right.</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
      {children}
      {myths.length > 0 && (
        <div className="grid3 mt" style={{ marginTop: 22 }}>
          {myths.map((m, k) => <Myth key={k} {...m} />)}
        </div>
      )}
    </section>
  );
}

export function Slider({ label, value, min, max, step, onChange, fmt = (v) => v }) {
  return (
    <div className="control">
      <label>
        <span>{label}</span>
        <b>{fmt(value)}</b>
      </label>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} aria-label={label} />
    </div>
  );
}
