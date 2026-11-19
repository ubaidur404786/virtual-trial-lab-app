import React, { useState } from "react";
import { motion } from "framer-motion";
import { Chapter, Code, Explain, Stat } from "../components/ui.jsx";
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
      lead={<>A 12-week trial with <b>83 patients</b> who have digital ulcers: painful sores on the fingertips caused by poor blood flow. A coin toss gave each patient <b style={{ color: COLORS.A }}>treatment A</b> or a <b style={{ color: COLORS.P }}>Placebo</b> (a pill with no drug). Some patients also take <b style={{ color: COLORS.B }}>therapy B</b>. Each dot below is one real patient: hover one.</>}
      answer="Two things: do ulcers heal faster with A than with Placebo, and does A work better in patients who also take B?"
    >
      <div className="grid2">
        <div>
          <div className="viz" style={{ position: "relative" }}>
            <svg viewBox={`0 0 ${cols * gap + 4} ${Math.ceil(patients.length / cols) * gap + 4}`}>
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
                  {p.B === 1 && <circle cx={p.x} cy={p.y} r={15} fill="none" stroke={COLORS.B} strokeWidth="2.5" strokeDasharray="3 2" />}
                  <circle cx={p.x} cy={p.y} r={6 + p.n_ulc * 1.1} fill={p.A ? COLORS.A : COLORS.P} opacity={hover && hover.pid !== p.pid ? 0.35 : 0.95} />
                </motion.g>
              ))}
            </svg>
            {hover && (
              <div className="tip" style={{ left: 12, top: 12 }}>
                <b>{hover.pid}</b>: {hover.A ? "A" : "Placebo"}, {hover.B ? "takes B" : "no B"}, {hover.n_ulc} ulcer{hover.n_ulc > 1 ? "s" : ""}, last visit week {hover.last}
              </div>
            )}
            <div className="legend">
              <span><span className="dot" style={{ background: COLORS.A }} />A ({nA})</span>
              <span><span className="dot" style={{ background: COLORS.P }} />Placebo ({patients.length - nA})</span>
              <span><span className="dot" style={{ border: `2px dashed ${COLORS.B}`, background: "transparent" }} />takes therapy B ({nB})</span>
              <span>bigger dot = more ulcers</span>
            </div>
          </div>
          <div className="stats mt">
            <Stat value={real.sizes.patients} label="patients" color={COLORS.P} />
            <Stat value={real.sizes.ulcers} label="ulcers (1 to 8 per patient)" color={COLORS.A} />
            <Stat value={real.sizes.visits} label="visit rows (weeks 0, 4, 8, 12)" color={COLORS.heal} />
            <Stat value={nB} label="patients on therapy B" color={COLORS.B} />
          </div>
        </div>

        <div className="explain">
          <div className="card" style={{ borderColor: "rgba(12,133,153,.4)" }}>
            <h3>Question 1, the main one</h3>
            <p>Do ulcers heal <b>faster</b> with A than with Placebo?</p>
          </div>
          <div className="card" style={{ borderColor: "rgba(112,72,232,.4)" }}>
            <h3>Question 2, hypothesis H</h3>
            <p>Does A work <b>better in patients who also take B</b>? (an A × B <b>interaction</b>)</p>
          </div>
          <Explain
            tabs={{
              Analogy: (
                <>
                  <p>Think of two groups of gardeners. One group gets a new fertiliser (A), the other gets plain water that looks the same (Placebo). We check the plants every 4 weeks and ask: <b>do the flowers open faster?</b></p>
                  <p>Some gardeners also use a special soil (B). Question 2 asks: <b>does the fertiliser work better in that soil?</b></p>
                </>
              ),
              "How to use": (
                <ul>
                  <li>Use the chapter rail above, or <b>Next</b> at the bottom. <b>Tour</b> plays everything for you.</li>
                  <li>Every chapter has tabs: an <b>analogy</b>, the <b>real numbers</b>, and the <b>Python code</b> from my notebook.</li>
                  <li>Chapters 7 to 10 are a <b>lab</b>: you generate virtual trials yourself and watch the test decide.</li>
                </ul>
              ),
              Code: (
                <Code>{`def load(path):
    df = pd.read_csv(path, skipinitialspace=True)
    df.columns = df.columns.str.strip()    # clean column names
    for c in df.select_dtypes("object"):
        df[c] = df[c].str.strip()          # clean text values
    return df

patients, ulcers, visits = load("patients.csv"), load("ulcers.csv"), load("visits.csv")`}</Code>
              ),
            }}
          />
        </div>
      </div>
    </Chapter>
  );
}
