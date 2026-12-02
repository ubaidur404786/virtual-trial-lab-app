import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, animate, motion } from "framer-motion";

/** Shared story state: which chapter answers the reader has revealed (the "case file"). */
export const StoryContext = createContext({ known: {}, reveal: () => {}, total: 18 });
export const useStory = () => useContext(StoryContext);
/** The chapter's place in the pipeline (set by App.jsx), so chapters can be reordered without editing them. */
export const ChapterNum = createContext(null);
/** The current chapter's pipeline entry (question q, review request, notebook task), set by App.jsx. */
export const ChapterMeta = createContext(null);
/** Navigation: chapter number of a component name, its question, and a function to go there (set by App.jsx). */
export const Nav = createContext({ num: () => null, go: () => {}, q: () => "" });

/**
 * A link to another chapter, by its component name, so the number stays right if chapters move.
 * <Ch to="WinnersCurse" /> writes "chapter 14" and jumps there on click. cap = "Chapter", children = own text.
 */
export function Ch({ to, cap = false, children }) {
  const { num, go, q } = useContext(Nav);
  const n = num(to);
  if (n == null) return <>{children}</>;
  return (
    <a href={`#${n}`} className="chlink" title={`Go to chapter ${n}: ${q(to)}`} onClick={(e) => { e.preventDefault(); go(n - 1); }}>
      {children ?? `${cap ? "Chapter" : "chapter"} ${n}`}
    </a>
  );
}

/** The review's 11 requests (the follow-up email), by their item code. */
export const EMAIL_ITEMS = {
  A1: "say what A and B are",
  A2: "compare our results with the paper",
  A3: "list the paper's limitations",
  B4: "is the 8% false-alarm rate real?",
  B5: "a power table over effect sizes",
  B6: "fix success criterion S4",
  C7: "four-cell healing scenarios",
  C8: "confounding by severity",
  C9: "the winner's curse",
  C10: "the best new trial design",
  C11: "robustness to another simulator",
};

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

// ---------- popups (glossary words and drug names) ----------
// Open the popup above the word, or below it when there is no room above; slide it sideways so it stays
// inside the window. The popup is drawn on top of the whole page (a portal into <body>, position: fixed),
// so no box with hidden overflow (banner, table, detail panel) can cut it. Returns the props for motion.span.
function usePopup(ref, open, width, close) {
  const [pl, setPl] = useState(null);
  useLayoutEffect(() => {
    if (!open || !ref.current) { setPl(null); return; }
    const r = ref.current.getBoundingClientRect();
    const half = Math.min(width, window.innerWidth * 0.86) / 2;
    const cx = r.left + r.width / 2;
    let shift = 0;
    if (cx - half < 8) shift = 8 - (cx - half);
    if (cx + half > window.innerWidth - 8) shift = window.innerWidth - 8 - (cx + half);
    setPl({ below: false, shift, cx, top: r.top, bottom: r.bottom, h: null });
  }, [open, ref, width]);
  // second step: measure the popup's real height, then put it on the side that has room
  // (above if it fits, else the larger side, scrolling inside the popup only if neither side is tall enough)
  const popRef = useRef(null);
  useLayoutEffect(() => {
    if (!pl || pl.h != null || !popRef.current) return;
    const h = popRef.current.offsetHeight;
    const above = pl.top - 16, below = window.innerHeight - pl.bottom - 16;
    const goBelow = h > above && below > above;
    setPl({ ...pl, h, below: goBelow, maxH: Math.max(120, goBelow ? below : above) });
  }, [pl]);
  // a fixed popup would stay behind when the page scrolls, so close it then
  useEffect(() => {
    if (!open) return;
    const onScroll = (e) => { if (!popRef.current?.contains(e.target)) close(); };
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll, true); window.removeEventListener("resize", onScroll); };
  }, [open, close]);
  const p = pl ?? { below: false, shift: 0, cx: -9999, top: 0, bottom: 0 };
  return {
    ready: !!pl,
    ref: popRef,
    className: p.below ? "is-below" : "",
    style: {
      left: p.cx + p.shift,
      ...(p.below ? { top: p.bottom + 8 } : { bottom: window.innerHeight - p.top + 8 }),
      ...(p.h == null ? { visibility: "hidden" } : { maxHeight: p.maxH, ...(p.h > p.maxH ? { overflowY: "auto", pointerEvents: "auto" } : {}) }),
      "--arrow": `${-p.shift}px`,
    },
    initial: { opacity: 0, x: "-50%", y: p.below ? -4 : 4 },
    animate: { opacity: 1, x: "-50%", y: 0 },
    exit: { opacity: 0 },
    transition: { duration: 0.15 },
  };
}

// Open on hover or focus; a click (or a tap on a phone) toggles. A tap fires hover, focus and click
// together, so a click within 400 ms of opening keeps the popup open instead of closing it again.
function popupHandlers(setOpen, opened) {
  const show = () => setOpen((o) => { if (!o) opened.current = Date.now(); return true; });
  return {
    onMouseEnter: show,
    onMouseLeave: () => setOpen(false),
    onFocus: show,
    onBlur: () => setOpen(false),
    onClick: () => setOpen((o) => (o && Date.now() - opened.current < 400 ? true : !o ? ((opened.current = Date.now()), true) : false)),
  };
}

// ---------- the drugs: the data files call them A and B, the paper gives the real names ----------
// Hover (or tap) a drug name anywhere in the app to see what it is and how it is called in the data files.
const DRUGS = {
  A: {
    name: "Sildenafil",
    tag: "A",
    color: "#0c8599",
    rows: [
      ["In the data files", <>treatment = <b>"A"</b> (column <code>treatment</code>)</>],
      ["Dose", "20 mg by mouth, 3 times a day, for 12 weeks"],
      ["What it does", "relaxes the small blood vessels (a PDE-5 inhibitor, the same molecule as Viagra), so more blood reaches the fingers"],
      ["In this trial", <>given by <b>coin toss</b> (randomised): 42 of 83 patients, 89 ulcers</>],
    ],
  },
  B: {
    name: "Bosentan",
    tag: "B",
    color: "#7048e8",
    rows: [
      ["In the data files", <><b>background therapy B</b> (column <code>background_therapy_B</code> = 1)</>],
      ["What it does", "blocks endothelin, a hormone that squeezes the vessels (an endothelin receptor antagonist)"],
      ["Known effect", "approved to PREVENT new finger ulcers in systemic sclerosis; it did not speed up healing in an earlier trial (RAPIDS-2)"],
      ["In this trial", <>NOT given by the trial: patients already took it (stable dose for 1 month or more). <b>Not randomised</b>: 28 of 83 patients (15 sildenafil, 13 placebo), 80 ulcers</>],
    ],
  },
  P: {
    name: "Placebo",
    tag: "P",
    color: "#868e96",
    rows: [
      ["In the data files", <>treatment = <b>"Placebo"</b></>],
      ["What it is", "a pill that looks exactly like sildenafil but has no drug in it"],
      ["Why", "so that patients and doctors cannot tell the groups apart; any difference then comes from the drug"],
      ["In this trial", "41 of 83 patients, 103 ulcers"],
    ],
  },
};

/**
 * A drug name with an info popup.  <Drug k="A" /> writes "sildenafil" with a small "A" tag;
 * hovering shows that sildenafil is "treatment A" in the data files, its dose and what it does.
 * Props: k = "A" | "B" | "P", cap = start with a capital letter, children = other text to show.
 */
export function Drug({ k, cap = false, children }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const opened = useRef(0);
  const close = useCallback(() => setOpen(false), []);
  const { ready, ...pop } = usePopup(ref, open, 340, close);
  const d = DRUGS[k];
  const word = children ?? (cap ? d.name : d.name.toLowerCase());
  return (
    <button
      type="button"
      ref={ref}
      className="drug"
      style={{ "--drug": d.color }}
      {...popupHandlers(setOpen, opened)}
      aria-describedby={open ? `drug-${k}` : undefined}
    >
      {word}
      {k !== "P" && <span className="drug__tag" aria-hidden="true">{d.tag}</span>}
      {createPortal(
        <AnimatePresence>
        {open && ready && (
          <motion.span id={`drug-${k}`} role="tooltip" {...pop} className={`term__pop drug__pop ${pop.className}`}>
            <span className="drug__head">
              {d.name}
              {k !== "P" && <span className="drug__chip">= "{k === "A" ? "treatment A" : "therapy B"}" in the data</span>}
            </span>
            {d.rows.map(([label, text]) => (
              <span key={label} className="drug__row"><span className="drug__label">{label}</span><span>{text}</span></span>
            ))}
          </motion.span>
        )}
      </AnimatePresence>,
        document.body
      )}
    </button>
  );
}

/**
 * "Extra details" box, like in the notebook: a tiny dummy example worked by hand.
 * flow = lines shown as input -> calculation -> output (monospace), children = plain words around it.
 */
export function Extra({ title, flow, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`extra${open ? " is-open" : ""}`}>
      <button type="button" className="extra__head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="extra__icon">{open ? "−" : "+"}</span>
        <span><b>Extra details:</b> {title}</span>
      </button>
      {open && (
        <motion.div className="extra__body" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}>
          {children}
          {flow && <pre className="code">{flow.replace(/^\n/, "")}</pre>}
        </motion.div>
      )}
    </div>
  );
}

/** Where to read more: the notebook section and/or the paper page behind a chapter. */
export function Source({ nb, paper }) {
  const meta = useContext(ChapterMeta);
  return (
    <p className="source">
      <b>Read more.</b>{" "}
      {meta?.task && <>Follow-up notebook <code>Ubaid_DU_followup_answers.ipynb</code>: <b>{meta.task}</b>. </>}
      {nb && <>First notebook <code>Ubaid_DU_trail_analysis.ipynb</code>: Section {nb}. </>}
      {paper && <>Paper (Hachulla et al., Ann Rheum Dis 2015): {paper}.</>}
    </p>
  );
}

// ---------- glossary: plain definitions on hover, focus or tap ----------
const GLOSSARY = {
  mcse: <><b>Monte-Carlo error</b>: a % counted over R virtual trials is itself uncertain, like a coin tossed R times. Its error is √(rate × (1 − rate) / R). More trials, smaller error.</>,
  winner: <><b>Winner's curse</b>: the trials that “win” (small p) are often the ones where chance pushed the estimate up. So a published effect from a small trial is usually <b>too big</b>.</>,
  confounding: <><b>Confounding</b>: a third thing (here: how sick the patient is) is linked to both the treatment choice and the result, and creates a fake link between them.</>,
  enrich: <><b>Enrichment</b>: recruiting more of the patients you care about (here: half of the patients on bosentan instead of one third).</>,
  sandwich: <><b>Robust (sandwich) SE</b>: an error bar that allows ulcers of the same patient to be linked. It is a large-sample method: with few patients it is a bit <b>too small</b>.</>,
  ties: <><b>Ties</b>: many ulcers get exactly the same time (week 4, 8 or 12) because we only look at visits. Survival models must decide how to share these tied times.</>,
  subgroup: <><b>Subgroup analysis</b>: testing the drug only inside one part of the patients (here: bosentan users). Small and easy to over-read; it is not a test of a difference between groups.</>,
  onesided: <><b>One-sided test</b> looks only for “better”; a <b>two-sided</b> test looks for “better or worse”. Two-sided needs more patients for the same power.</>,
  severity: <><b>Severity</b> here = 3 or more ulcers at entry (the trial's own stratification rule). Sicker patients heal slower and take bosentan more often.</>,
  censored: <>An ulcer we <b>stopped watching</b> before it healed (the patient left, or the study ended). Not a failure: we just do not know what happened next.</>,
  hazard: <>The <b>chance to heal right now</b> for an ulcer that is still open.</>,
  hr: <><b>Hazard ratio</b> = healing chance with sildenafil ÷ healing chance with placebo. 1 = same speed. Above 1 = sildenafil heals faster.</>,
  pvalue: <>If the drug did nothing (H0 true), the <b>chance to see a result at least this big</b> just by luck. Small p = surprising under H0.</>,
  alpha: <>The line we draw before testing, usually <b>0.05</b>. If p is below it, we reject H0.</>,
  h0: <>The "nothing special" claim we try to reject, for example <b>"sildenafil heals at the same speed as placebo"</b>.</>,
  power: <>If the effect is <b>real</b>, the chance that the trial finds it (p &lt; 0.05). 80% is the usual goal.</>,
  interaction: <>When the effect of one thing <b>depends on</b> another. Here: does sildenafil work <b>better in patients who also take bosentan</b>?</>,
  km: <><b>Kaplan-Meier</b>: a staircase curve of the share of ulcers still open over time, which handles censored ulcers correctly.</>,
  cox: <><b>Cox model</b>: compares healing speed between groups and gives a hazard ratio with a p-value.</>,
  frailty: <>A hidden <b>healing strength</b> per patient. Strong healers heal all their ulcers fast, so ulcers of one patient are linked.</>,
  cluster: <>Ulcers of the <b>same patient</b> are linked (same body, same blood flow), so 192 ulcers are not 192 independent pieces of evidence.</>,
  ci: <><b>95% confidence interval</b>: the range of values that fit the data. If it includes 1, "no effect" is still possible.</>,
  falsealarm: <>The test says "found an effect" when there is <b>none</b> (type I error). A fair test does this 5% of the time.</>,
};

export function Term({ k, children }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const opened = useRef(0);
  const close = useCallback(() => setOpen(false), []);
  const { ready, ...pop } = usePopup(ref, open, 280, close);
  return (
    <button
      type="button"
      ref={ref}
      className="term"
      {...popupHandlers(setOpen, opened)}
      aria-describedby={open ? `g-${k}` : undefined}
    >
      {children}
      {createPortal(
        <AnimatePresence>
        {open && ready && (
          <motion.span id={`g-${k}`} role="tooltip" {...pop} className={`term__pop ${pop.className}`}>
            {GLOSSARY[k]}
          </motion.span>
        )}
      </AnimatePresence>,
        document.body
      )}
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
export function Chapter({ n: nOwn, kicker, title, lead, answer, myths = [], children }) {
  const { known, reveal, total } = useStory();
  const n = useContext(ChapterNum) ?? nOwn;
  const meta = useContext(ChapterMeta);
  const shown = !!known[n];
  return (
    <section>
      <div className="kicker"><b>Chapter {n} of {total}</b>, {kicker}</div>
      <h1 className="title">{title}</h1>
      {meta?.item && (
        <div className="qbox">
          <span className="qbox__label">{meta.item.includes(" ") ? "Answers the review requests" : "Answers the review request"}</span>
          {meta.item.split(" ").map((it) => (
            <span key={it} className="qbox__item"><b>{it}</b>: {EMAIL_ITEMS[it]}</span>
          ))}
        </div>
      )}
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
                <div className="slip__label">✓ Answer, pinned to the evidence board</div>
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
