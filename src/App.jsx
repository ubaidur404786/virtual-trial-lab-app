import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import Intro from "./chapters/Intro.jsx";
import DataMap from "./chapters/DataMap.jsx";
import Censoring from "./chapters/Censoring.jsx";
import KaplanMeier from "./chapters/KaplanMeier.jsx";
import Testing from "./chapters/Testing.jsx";
import Interaction from "./chapters/Interaction.jsx";
import PaperMatch from "./chapters/PaperMatch.jsx";
import PaperLimits from "./chapters/PaperLimits.jsx";
import Generator, { defaultSettings } from "./chapters/Generator.jsx";
import Checks from "./chapters/Checks.jsx";
import ManyTrials from "./chapters/ManyTrials.jsx";
import FourCells from "./chapters/FourCells.jsx";
import Confounding from "./chapters/Confounding.jsx";
import WinnersCurse from "./chapters/WinnersCurse.jsx";
import Designs from "./chapters/Designs.jsx";
import Robustness from "./chapters/Robustness.jsx";
import Circularity from "./chapters/Circularity.jsx";
import Summary from "./chapters/Summary.jsx";
import OwnData from "./chapters/OwnData.jsx";
import { ChapterMeta, ChapterNum, Ch, Drug, Nav, StoryContext } from "./components/ui.jsx";
import { ChainStrip, DetailPanel, EvidenceBoard, PipelineNav } from "./components/pipeline_ui.jsx";
import { FLOW, STAGES } from "./pipeline.jsx";
import { interaction } from "./data.js";

const COMP = { Intro, DataMap, Censoring, KaplanMeier, Testing, Interaction, PaperMatch, PaperLimits, Generator, Checks, ManyTrials, FourCells, Confounding, WinnersCurse, Designs, Robustness, Circularity, Summary, OwnData };

// q = the question shown in the pipeline list, item = the email request it answers, secs = time in the guided tour
const META = {
  DataMap: { q: "How are the 3 files linked?", secs: 12 },
  Censoring: { q: "Why not just count healed ulcers?", secs: 13 },
  Intro: { q: "What are A and B, and what is H?", secs: 13, item: "A1" },
  KaplanMeier: { q: "Does sildenafil look faster?", secs: 13 },
  Testing: { q: "Real effect or luck?", secs: 13 },
  Interaction: { q: "Better with bosentan?", secs: 14 },
  PaperMatch: { q: "Do we match the real trial?", secs: 14, item: "A2" },
  PaperLimits: { q: "What does the paper admit?", secs: 13, item: "A3" },
  Generator: { q: "Can we make virtual trials?", secs: 13 },
  Checks: { q: "Can we trust the test?", secs: 14, item: "B4 B6" },
  ManyTrials: { q: "Could 83 patients find H?", secs: 14, item: "B5" },
  FourCells: { q: "H in % healed: what power?", secs: 13, item: "C7" },
  Confounding: { q: "Can sicker patients fake H?", secs: 13, item: "C8" },
  WinnersCurse: { q: "Is 2.45 too good to be true?", secs: 13, item: "C9" },
  Designs: { q: "Which new trial is best?", secs: 13, item: "C10" },
  Robustness: { q: "Robust to another simulator?", secs: 12, item: "C11" },
  Circularity: { q: "Why not add virtual patients?", secs: 11 },
  Summary: { q: "So what is the answer?", secs: 14 },
  OwnData: { q: "Use your own data", secs: 10 },
};

const CHAPTERS = FLOW.map((f) => ({ ...f, ...META[f.comp], C: COMP[f.comp], answerable: f.comp !== "OwnData" }));

const NUM = Object.fromEntries(CHAPTERS.map((c, k) => [c.comp, k + 1]));

/** The one question the whole app answers, and our answer, always on top. */
function MainQuestion({ current }) {
  const [open, setOpen] = useState(true);
  const ix = interaction.AxB;
  return (
    <div className={`mainq${open ? "" : " is-closed"}`}>
      <div className="mainq__row">
        <span className="mainq__label">Main question (H)</span>
        <span className="mainq__q">Do finger ulcers heal faster with <Drug k="A" /> in patients who also take <Drug k="B" />?</span>
        <button className="mainq__toggle" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? "Hide our answer" : "Show our answer"}</button>
      </div>
      {open && (
        <div className="mainq__row mainq__row--a">
          <span className="mainq__label mainq__label--a">Our answer</span>
          <span className="mainq__a">
            <b>Not proven.</b> There is a hint (interaction {ix.hr.toFixed(2)}, 95% CI {ix.lo.toFixed(2)} to {ix.hi.toFixed(2)}, p = {ix.p.toFixed(2)}), but this robust Cox test gives 8.25% false alarms with 83 patients. The fair <b>permutation test</b> (5.2% false alarms) gives <b>p = 0.15</b>, so we do not reject the null: the trial was too small to tell.
            A new trial of about <b>250-300 patients, half on bosentan</b>, could answer it.{" "}
            {current !== NUM.Summary && <Ch to="Summary">See how we get there (chapter {NUM.Summary}) →</Ch>}
          </span>
        </div>
      )}
    </div>
  );
}

const fromHash = () => {
  const n = parseInt(window.location.hash.replace("#", ""), 10);
  return n >= 1 && n <= CHAPTERS.length ? n - 1 : 0;
};

const Mark = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3" />
    <circle cx="10" cy="15.5" r="1.2" fill="#3bc9db" stroke="none" />
    <circle cx="14" cy="17.5" r="1.2" fill="#ffd43b" stroke="none" />
  </svg>
);

export default function App() {
  const [i, setI] = useState(fromHash);
  const [tour, setTour] = useState(false);
  const [settings, setSettings] = useState(defaultSettings);
  const [elapsed, setElapsed] = useState(0);
  const [known, setKnown] = useState({});
  const [detail, setDetail] = useState(null); // null = closed, 0..3 = open at that step

  const story = useMemo(() => ({ known, total: CHAPTERS.length, reveal: (n) => setKnown((k) => ({ ...k, [n]: true })) }), [known]);
  const nav = { num: (c) => NUM[c] ?? null, q: (c) => CHAPTERS[NUM[c] - 1]?.q ?? "", go: (k) => go(k) };

  const go = (k) => {
    const n = Math.max(0, Math.min(CHAPTERS.length - 1, k));
    setI(n);
    setElapsed(0);
    setDetail((d) => (d == null ? null : 0));
    history.replaceState(null, "", `#${n + 1}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    const onKey = (e) => {
      if (["INPUT", "TEXTAREA"].includes(e.target.tagName)) return;
      if (e.key === "ArrowRight") go(i + 1);
      if (e.key === "ArrowLeft") go(i - 1);
      if (e.key === "Escape") setDetail(null);
    };
    const onHash = () => { setI(fromHash()); window.scrollTo({ top: 0, behavior: "smooth" }); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("hashchange", onHash);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("hashchange", onHash); };
  });

  // guided tour: walk the pipeline, open the detail panel and move through its 4 steps, reveal the answer, move on
  useEffect(() => {
    if (!tour) return;
    const secs = CHAPTERS[i].secs;
    const id = setInterval(() => {
      setElapsed((e) => {
        const next = e + 0.1;
        setDetail(Math.min(3, Math.floor((next / secs) * 4)));
        if (next >= secs * 0.7 && CHAPTERS[i].answerable) story.reveal(i + 1);
        if (next >= secs) {
          if (i < CHAPTERS.length - 1) go(i + 1);
          else setTour(false);
          return 0;
        }
        return next;
      });
    }, 100);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tour, i]);

  const ch = CHAPTERS[i];
  const { C } = ch;
  const nextCh = i < CHAPTERS.length - 1 ? { ...CHAPTERS[i + 1], k: i + 1 } : null;
  const open = detail != null;

  return (
    <MotionConfig reducedMotion="user">
      <StoryContext.Provider value={story}>
      <Nav.Provider value={nav}>
        <div className={`app${open ? " has-detail" : ""}`}>
          <aside className="spine">
            <div className="brand">
              <div className="brand__mark"><Mark /></div>
              <div>
                <div className="brand__name">Virtual Trial Lab</div>
                <div className="brand__sub">SEDUCE trial: 8 stages from the data to the decision, then a 9th to test your own data</div>
              </div>
            </div>

            <PipelineNav chapters={CHAPTERS} current={i} known={known} go={go} />
            <EvidenceBoard chapters={CHAPTERS} known={known} go={go} />

            <div className="spine__actions">
              <button className={`btn btn--small${tour ? " is-on" : ""}`} onClick={() => setTour(!tour)}>{tour ? "Pause tour" : "Play guided tour"}</button>
              <button className="btn btn--small" onClick={() => { setKnown({}); setTour(false); go(0); }}>Start again</button>
            </div>
            {tour && <div className="tourbar" aria-hidden="true"><div style={{ width: `${(elapsed / ch.secs) * 100}%` }} /></div>}
          </aside>

          <main className="main">
            <MainQuestion current={i + 1} />
            <ChainStrip chain={ch.chain} stage={ch.stage} open={open} active={detail} onOpen={setDetail} />
            <AnimatePresence mode="wait">
              <motion.div key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                <ChapterNum.Provider value={i + 1}>
                  <ChapterMeta.Provider value={ch}>
                    <C settings={settings} setSettings={setSettings} />
                  </ChapterMeta.Provider>
                </ChapterNum.Provider>
              </motion.div>
            </AnimatePresence>

            <div className="footer-nav">
              <button className="btn" onClick={() => go(i - 1)} disabled={i === 0}>Previous</button>
              <span className="note">Arrow keys also move between chapters</span>
              {nextCh ? (
                <button className="btn btn--primary" onClick={() => go(i + 1)}>
                  Next{nextCh.stage !== ch.stage ? ` stage, ${STAGES[nextCh.stage - 1].name}` : ""}: {nextCh.q}
                </button>
              ) : (
                <button className="btn btn--primary" onClick={() => go(0)}>Back to the first chapter</button>
              )}
            </div>
            <p className="honesty">
              Made by Ubaid for the DU trial assessment. Synthetic copy of the SEDUCE trial (Hachulla et al., Ann Rheum Dis 2015; paper images CC BY-NC 4.0). The numbers are those of the submitted notebook <code>Ubaid_DU_followup_answers.ipynb</code> (checked by <code>web_app/check_app_numbers.py</code>); Kaplan-Meier and Cox are recomputed live in the browser and equal lifelines. In the data files, A = sildenafil and B = bosentan. The virtual trials answer design questions; they are not proof of H.
            </p>
          </main>

          <AnimatePresence>
            {open && (
              <>
                <motion.div className="detail-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDetail(null)} />
                <DetailPanel key={i} ch={ch} n={i + 1} next={nextCh} active={detail} onClose={() => setDetail(null)} go={go} />
              </>
            )}
          </AnimatePresence>
        </div>
      </Nav.Provider>
      </StoryContext.Provider>
    </MotionConfig>
  );
}
