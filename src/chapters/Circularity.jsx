import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Ch, Chapter, Explain, Source, fmtP } from "../components/ui.jsx";
import { COLORS, sim } from "../data.js";

export default function Circularity() {
  const [added, setAdded] = useState(0);
  const [run, setRun] = useState(0);
  const target = 400;
  useEffect(() => {
    setAdded(0);
    let a = 0;
    const id = setInterval(() => {
      a = Math.min(target, a + 8);
      setAdded(a);
      if (a >= target) clearInterval(id);
    }, 40);
    return () => clearInterval(id);
  }, [run]);

  // p falls on a log scale from the real p to the mixed p as clones are added (an illustration of the two real end points)
  const p0 = sim.circularity.p_real, p1 = sim.circularity.p_mix;
  const p = Math.exp(Math.log(p0) + (Math.log(p1) - Math.log(p0)) * (added / target));
  const cols = 30, g = 19;
  const total = 83 + added;

  return (
    <Chapter
      n={17}
      kicker="a warning"
      title="Why not add virtual patients to the real ones?"
      lead={<>It is tempting: add 400 virtual patients to the 83 real ones and test H (sildenafil works better with bosentan) again. The p-value becomes tiny. But the virtual patients were built <b>from</b> the effect we saw in the same 83 patients.</>}
      answer="Because they are copies of our own result. The p-value shrinks, but the evidence does not grow. The simulator is for planning trials, not for proving H."
      myths={[{ myth: "A tiny p with 483 patients proves H.", truth: "400 of them were generated from the 83 real ones. It is the same witness asked 400 times." }]}
    >
      <div className="grid2">
        <div className="viz">
          <svg viewBox={`0 0 ${cols * g} ${Math.ceil((83 + target) / cols) * g + 4}`}>
            {Array.from({ length: total }, (_, i) => {
              const real = i < 83;
              return (
                <motion.circle
                  key={i}
                  cx={10 + (i % cols) * g}
                  cy={10 + Math.floor(i / cols) * g}
                  r={6}
                  fill={real ? COLORS.P : "transparent"}
                  stroke={real ? "none" : COLORS.cens}
                  strokeWidth="1.6"
                  strokeDasharray={real ? undefined : "2 2"}
                  initial={real ? false : { scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  style={{ transformOrigin: `${10 + (i % cols) * g}px ${10 + Math.floor(i / cols) * g}px` }}
                />
              );
            })}
          </svg>
          <div className="legend">
            <span><span className="dot" style={{ background: COLORS.P }} />83 real patients</span>
            <span><span className="dot" style={{ border: `2px dashed ${COLORS.cens}` }} />virtual copies, made from the same 83</span>
          </div>
          <div className="row mt"><button className="btn btn--small" onClick={() => setRun(run + 1)}>↻ Replay</button></div>
        </div>

        <div className="explain">
          <div className="stats">
            <div className="stat"><div className="stat__v" style={{ color: COLORS.P }}>{fmtP(p0)}</div><div className="stat__l">p with the 83 real patients</div></div>
            <div className="stat"><div className="stat__v" style={{ color: COLORS.reject }}>{fmtP(p)}</div><div className="stat__l">p with 83 real + {added} virtual</div></div>
          </div>
          <div className="card" style={{ borderColor: "rgba(232,89,12,.45)" }}>
            <h3>The p-value fell. The evidence did not grow.</h3>
            <p>Notebook result: real 83 alone → interaction {sim.circularity.hr_real.toFixed(2)}, p = {p0.toFixed(2)}. Real 83 + 400 virtual → <b>{sim.circularity.hr_mix.toFixed(2)}</b>, p = <b>{fmtP(p1)}</b>. This looks "very significant", but it only repeats our own assumption back to us.</p>
          </div>
          <Explain
            tabs={{
              Analogy: <p>One witness tells the police a story. Then the police record the <b>same witness 400 times</b> and say "401 witnesses agree!". The story is not more true. It is the same story.</p>,
              "So what is the simulator for?": (
                <ul>
                  <li><b>Design questions</b>: is the test fair (<Ch to="Checks" />)? What is the power (<Ch to="ManyTrials" />, <Ch to="FourCells" />)? Can bias fake H (<Ch to="Confounding" />)? Is our estimate inflated (<Ch to="WinnersCurse" />)? Which design (<Ch to="Designs" />)? Are the answers robust (<Ch to="Robustness" />)?</li>
                  <li><b>Not</b> to decide if H is true. Only new real patients can do that.</li>
                </ul>
              ),
            }}
          />
          <p className="note">The falling number during the animation is only an illustration between the two real results (83 alone and 83 + 400) from the notebook.</p>
        </div>
      </div>
      <Source nb="21" />
    </Chapter>
  );
}
