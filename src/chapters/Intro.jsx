// Chapter 1: the trial in one picture, and what "A" and "B" in the data files really are (email item A1).
import React, { useState } from "react";
import { motion } from "framer-motion";
import { Ch, Chapter, Code, Drug, Explain, Extra, Source, Stat, Term } from "../components/ui.jsx";
import { COLORS, patients, real } from "../data.js";

export default function Intro() {
  const [hover, setHover] = useState(null);
  const cols = 14, gap = 40;
  const pts = patients.map((p, i) => ({ ...p, x: 22 + (i % cols) * gap, y: 22 + Math.floor(i / cols) * gap }));
  const nA = patients.filter((p) => p.A).length;
  const nB = patients.filter((p) => p.B).length;

  return (
    <Chapter
      n={1}
      kicker="the trial"
      title="What does this trial want to know?"
      lead={<>The <b>SEDUCE trial</b>: 83 patients with <b>systemic sclerosis</b> and painful sores on the finger tips (<b>digital ulcers</b>, caused by poor blood flow). A coin toss gave each patient <Drug k="A" /> or a <Drug k="P" /> for 12 weeks. Some patients were <b>already</b> taking <Drug k="B" />. Hover a drug name to see what it is. Each dot below is one patient: hover one.</>}
      answer={<>Two things: do ulcers heal <b>faster with sildenafil</b> than with placebo, and does sildenafil work <b>better in patients who also take bosentan</b> (hypothesis H)?</>}
      myths={[{ myth: "Bosentan was a second treatment group of the trial.", truth: "No. Only sildenafil vs placebo was decided by the coin. Bosentan was a drug some patients already took, so bosentan users may be different (often sicker) patients." }]}
    >
      <div className="grid2">
        <div>
          <div className="viz" style={{ position: "relative" }}>
            <svg viewBox={`0 0 ${cols * gap + 4} ${Math.ceil(patients.length / cols) * gap + 4}`} role="img" aria-label="83 patients: colour = sildenafil or placebo, dashed ring = bosentan">
              {pts.map((p, i) => (
                <motion.g
                  key={p.pid}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.15 + i * 0.012, type: "spring", stiffness: 260, damping: 18 }}
                  style={{ transformOrigin: `${p.x}px ${p.y}px`, cursor: "pointer" }}
                  onMouseEnter={() => setHover(p)}
                  onMouseLeave={() => setHover(null)}
                >
                  {/* dashed violet ring = takes bosentan; dot colour = sildenafil (teal) or placebo (grey) */}
                  {p.B === 1 && <circle cx={p.x} cy={p.y} r={15} fill="none" stroke={COLORS.B} strokeWidth="2.5" strokeDasharray="3 2" />}
                  <circle cx={p.x} cy={p.y} r={6 + p.n_ulc * 1.1} fill={p.A ? COLORS.A : COLORS.P} opacity={hover && hover.pid !== p.pid ? 0.35 : 0.95} />
                </motion.g>
              ))}
            </svg>
            {hover && (
              <div className="tip" style={{ left: 12, top: 12 }}>
                <b>{hover.pid}</b>: {hover.A ? "sildenafil (A)" : "placebo"}, {hover.B ? "takes bosentan (B)" : "no bosentan"}, {hover.n_ulc} ulcer{hover.n_ulc > 1 ? "s" : ""}, last visit week {hover.last}
              </div>
            )}
            <div className="legend">
              <span><span className="dot" style={{ background: COLORS.A }} />sildenafil ({nA})</span>
              <span><span className="dot" style={{ background: COLORS.P }} />placebo ({patients.length - nA})</span>
              <span><span className="dot" style={{ border: `2px dashed ${COLORS.B}`, background: "transparent" }} />also takes bosentan ({nB})</span>
              <span>bigger dot = more ulcers</span>
            </div>
          </div>
          <div className="stats mt">
            <Stat value={real.sizes.patients} label="patients (25 centres)" color={COLORS.P} />
            <Stat value={real.sizes.ulcers} label="ulcers at entry (1 to 8 per patient)" color={COLORS.A} />
            <Stat value={real.sizes.visits} label="visit rows (weeks 0, 4, 8, 12)" color={COLORS.heal} />
            <Stat value={nB} label="patients on bosentan" color={COLORS.B} />
          </div>

          {/* A1: the data dictionary hides the drug names; the paper gives them */}
          <div className="card mt">
            <h3>Decoding the data files: what are A and B?</h3>
            {/* no scrolling wrapper here: it would cut off the drug popups */}
            <div>
              <table className="t">
                <thead><tr><th>Data dictionary says</th><th>The paper says</th><th>In this app</th></tr></thead>
                <tbody>
                  <tr><td>“Treatment A”, oral, fixed dose, 3 times a day</td><td>sildenafil 20 mg three times a day</td><td><Drug k="A" /></td></tr>
                  <tr><td>“Placebo”</td><td>placebo</td><td><Drug k="P" /></td></tr>
                  <tr><td>“Background therapy B”, stable dose for at least 1 month</td><td>concomitant bosentan, stable for at least 1 month</td><td><Drug k="B" /></td></tr>
                  <tr><td>“chronic systemic autoimmune vasculopathy”</td><td>systemic sclerosis (scleroderma)</td><td>systemic sclerosis</td></tr>
                  <tr><td>“vasospasm”</td><td>Raynaud's phenomenon (fingers turn white then blue in the cold)</td><td>Raynaud</td></tr>
                </tbody>
              </table>
            </div>
            <p className="note mt">The paper's bosentan rule is word for word the dictionary's rule, and every count in the files matches the paper (<Ch to="PaperMatch" /> checks them one by one). So A = sildenafil and B = bosentan. The small coloured tag after a drug name (<b style={{ color: COLORS.A }}>A</b>, <b style={{ color: COLORS.B }}>B</b>) reminds you of its name in the data files.</p>
          </div>
        </div>

        <div className="explain">
          <div className="card" style={{ borderColor: "rgba(12,133,153,.4)" }}>
            <h3>Question 1, the main one</h3>
            <p>Do ulcers heal <b>faster</b> with <Drug k="A" /> than with <Drug k="P" />?</p>
          </div>
          <div className="card" style={{ borderColor: "rgba(112,72,232,.4)" }}>
            <h3>Question 2, hypothesis H</h3>
            <p>Does <Drug k="A" /> work <b>better in patients who also take</b> <Drug k="B" />? This is an <Term k="interaction">interaction</Term> question.</p>
          </div>
          <Explain
            tabs={{
              Analogy: (
                <>
                  <p>A finger artery is like a <b>garden hose squeezed by two hands</b>. One hand is endothelin: <b>bosentan</b> blocks it. The other hand is a vessel that cannot relax: <b>sildenafil</b> helps it relax.</p>
                  <p>Each drug alone lets go of one hand. Both together might let go of <b>both hands</b>, so much more blood flows. That is why H is believable. But believable is not proven.</p>
                </>
              ),
              "How to use": (
                <ul>
                  <li>Use the list on the left, or <b>Next</b> at the bottom. <b>Play guided tour</b> plays everything for you.</li>
                  <li>Each chapter is one question. Explore the chart, then press <b>Show the answer</b>: it is pinned on the left, on the <b>evidence board</b>.</li>
                  <li>Dotted words and drug names open a short explanation when you hover (or tap) them.</li>
                  <li>Purple <b>“+ Extra details”</b> boxes work a tiny example by hand. You can skip them on a first reading.</li>
                </ul>
              ),
              Code: (
                <Code hl={[4, 5]}>{`patients, ulcers, visits = load("patients.csv"), load("ulcers.csv"), load("visits.csv")

ulc = ulcers.merge(patients[["patient_id", "treatment", "background_therapy_B"]], on="patient_id")
ulc["A"] = (ulc.treatment == "A").astype(int)   # 1 = sildenafil, 0 = placebo
ulc["B"] = ulc.background_therapy_B              # 1 = bosentan`}</Code>
              ),
            }}
          />
          <Extra
            title="what “a bigger effect with bosentan” means in numbers (dummy example)"
            flow={`                 placebo healed   sildenafil healed   effect of sildenafil
no bosentan           66 %            72 %              + 6 points
with bosentan         66 %            85 %              +19 points   <- H says this is bigger`}
          >
            <p>H does not ask “does bosentan help?”. It asks whether the <b>gain from sildenafil</b> is bigger in bosentan users. So we compare two gains, not two groups.</p>
          </Extra>
        </div>
      </div>
      <Source nb="1" paper="title page and “Patients”" />
    </Chapter>
  );
}
