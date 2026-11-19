import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Intro from "./chapters/Intro.jsx";
import DataMap from "./chapters/DataMap.jsx";
import Censoring from "./chapters/Censoring.jsx";
import KaplanMeier from "./chapters/KaplanMeier.jsx";
import Testing from "./chapters/Testing.jsx";
import Interaction from "./chapters/Interaction.jsx";
import Generator, { defaultSettings } from "./chapters/Generator.jsx";
import ManyTrials from "./chapters/ManyTrials.jsx";
import Checks from "./chapters/Checks.jsx";
import Circularity from "./chapters/Circularity.jsx";
import Summary from "./chapters/Summary.jsx";
import { StoryContext } from "./components/ui.jsx";
import { interaction, primary, sim } from "./data.js";

const power83 = sim.power.find((d) => d.scenario === "H true" && d.patients === 83)["% of trials with p < 0.05"];

// q = the chapter as a question (left list), short = what goes into the case file once revealed
const CHAPTERS = [
  { part: "The trial", q: "What does the trial want to know?", C: Intro, secs: 10, short: "Two questions: is A faster than Placebo, and is A better with B?" },
  { q: "How are the 3 files linked?", C: DataMap, secs: 10, short: "By patient_id: 1 patient, 1 to 8 ulcers, 4 visits. Ulcers of one patient are linked." },
  { q: "Why not just count healed ulcers?", C: Censoring, secs: 12, short: "55 ulcers are censored. We must not count them as failures." },
  { q: "Does A look faster?", C: KaplanMeier, secs: 11, short: `A looks a bit faster (HR ${primary.hr.toFixed(2)}), but p = ${primary.p.toFixed(2)}.` },
  { part: "The tests", q: "Real effect or luck?", C: Testing, secs: 13, short: "All 4 tests: cannot reject H0. Not enough evidence." },
  { q: "Does A work better with B?", C: Interaction, secs: 12, short: `A hint (ratio ${interaction.AxB.hr.toFixed(2)}), but p = ${interaction.AxB.p.toFixed(2)}: not proven.` },
  { part: "The simulator", q: "Can we make realistic virtual trials?", C: Generator, secs: 13, short: "Yes: a simple generator copies the 83 patients and can switch H on or off." },
  { q: "Could 83 patients find H at all?", C: ManyTrials, secs: 14, short: `Only ${power83.toFixed(0)}% of the time, even if H is true.` },
  { q: "Can we trust the simulator?", C: Checks, secs: 11, short: `Realism passes. The test gives ${sim.checks.false_alarm.toFixed(0)}% false alarms instead of 5%.` },
  { q: "Why not add virtual patients?", C: Circularity, secs: 11, short: "Copies of our own result: p shrinks, evidence does not grow." },
  { part: "The answer", q: "So what is the answer?", C: Summary, secs: 14, short: "Not enough evidence yet: the trial is too small. Next trial: 200+ patients." },
];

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

  const story = useMemo(() => ({ known, total: CHAPTERS.length, reveal: (n) => setKnown((k) => ({ ...k, [n]: true })) }), [known]);

  const go = (k) => {
    const n = Math.max(0, Math.min(CHAPTERS.length - 1, k));
    setI(n);
    setElapsed(0);
    history.replaceState(null, "", `#${n + 1}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    const onKey = (e) => {
      if (["INPUT", "TEXTAREA"].includes(e.target.tagName)) return;
      if (e.key === "ArrowRight") go(i + 1);
      if (e.key === "ArrowLeft") go(i - 1);
    };
    const onHash = () => setI(fromHash());
    window.addEventListener("keydown", onKey);
    window.addEventListener("hashchange", onHash);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("hashchange", onHash); };
  });

  // guided tour: play the chapter, reveal its answer near the end, move on
  useEffect(() => {
    if (!tour) return;
    const secs = CHAPTERS[i].secs;
    const id = setInterval(() => {
      setElapsed((e) => {
        const next = e + 0.1;
        if (next >= secs * 0.7) story.reveal(i + 1);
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

  const { C } = CHAPTERS[i];
  const knownList = CHAPTERS.map((c, k) => ({ ...c, n: k + 1 })).filter((c) => known[c.n]);

  return (
    <StoryContext.Provider value={story}>
      <div className="app">
        <aside className="spine">
          <div className="brand">
            <div className="brand__mark"><Mark /></div>
            <div>
              <div className="brand__name">Virtual Trial Lab</div>
              <div className="brand__sub">The DU trial, explained by playing</div>
            </div>
          </div>

          <nav aria-label="Chapters">
            <ol className="steps">
              {CHAPTERS.map((c, k) => (
                <li key={c.q} className="steps__item">
                  {c.part && <div className="steps__part">{c.part}</div>}
                  <button
                    className={`steps__btn${k === i ? " is-current" : ""}${known[k + 1] ? " is-known" : ""}`}
                    onClick={() => go(k)}
                    aria-current={k === i ? "step" : undefined}
                    title={c.q}
                  >
                    <span className="steps__dot">{known[k + 1] && k !== i ? "✓" : k + 1}</span>
                    <span>{c.q}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>

          <div className="casefile" aria-live="polite">
            <h2>What we know so far</h2>
            {knownList.length === 0 ? (
              <p className="empty">Nothing yet. Press “Show the answer” in a chapter and the answer is pinned here.</p>
            ) : (
              <ol>
                <AnimatePresence initial={false}>
                  {knownList.map((c) => (
                    <motion.li key={c.n} value={c.n} initial={{ opacity: 0, x: -10, backgroundColor: "#fff3bf" }} animate={{ opacity: 1, x: 0, backgroundColor: "rgba(255,243,191,0)" }} transition={{ duration: 0.9 }}>
                      {c.short}
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ol>
            )}
          </div>

          <div className="spine__actions">
            <button className={`btn btn--small${tour ? " is-on" : ""}`} onClick={() => setTour(!tour)}>{tour ? "Pause tour" : "Play guided tour"}</button>
            <button className="btn btn--small" onClick={() => { setKnown({}); go(0); }}>Start again</button>
          </div>
          {tour && <div className="tourbar" aria-hidden="true"><div style={{ width: `${(elapsed / CHAPTERS[i].secs) * 100}%` }} /></div>}
        </aside>

        <main className="main">
          <AnimatePresence mode="wait">
            <motion.div key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              <C settings={settings} setSettings={setSettings} />
            </motion.div>
          </AnimatePresence>

          <div className="footer-nav">
            <button className="btn" onClick={() => go(i - 1)} disabled={i === 0}>Previous</button>
            <span className="note">Arrow keys also move between chapters</span>
            {i < CHAPTERS.length - 1 ? (
              <button className="btn btn--primary" onClick={() => go(i + 1)}>Next: {CHAPTERS[i + 1].q}</button>
            ) : (
              <button className="btn btn--primary" onClick={() => go(0)}>Back to the first chapter</button>
            )}
          </div>
          <p className="honesty">
            Made by Ubaid for the DU trial assessment. Synthetic trial data. Same methods and numbers as the notebook <code>Ubaid_DU_trail_analysis.ipynb</code>. The virtual trials answer design questions; they are not proof of H.
          </p>
        </main>
      </div>
    </StoryContext.Provider>
  );
}
