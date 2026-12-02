import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { BellCurve } from "../components/BellCurve.jsx";
import { Ch, Chapter, Drug, Explain, Slider, Source, Verdict, Term } from "../components/ui.jsx";
import { COLORS, interaction, primary } from "../data.js";
import { normalCdf, zCrit } from "../lib/stats.js";

// two-proportion z-test, complete healing at week 12 (notebook Section 8.1)
const pA = 26 / 37, pP = 23 / 38, pool = 49 / 75;
const zProp = (pA - pP) / Math.sqrt(pool * (1 - pool) * (1 / 37 + 1 / 38));
const pProp = 2 * (1 - normalCdf(Math.abs(zProp)));
// Welch t-test on pain change (Section 8.2): t = -1.99, p = 0.051 from scipy. On the z scale we show the same p.
const pPain = 0.051;
const zPain = -zCrit(pPain);

const TESTS = {
  primary: {
    name: "Primary: healing speed",
    z: primary.z, p: primary.p, color: COLORS.A,
    steps: [
      "H0: HR = 1 (sildenafil heals at the same speed as placebo). H1: HR ≠ 1.",
      "α = 0.05",
      "Ulcers of one patient are linked → robust SE clustered by patient. Censoring → survival model.",
      "Cox proportional hazards model",
      `z = log(HR) / SE = ${primary.z.toFixed(2)}   (HR = ${primary.hr.toFixed(2)})`,
      `p = ${primary.p.toFixed(3)}`,
      "p ≥ 0.05 → cannot reject H0",
      "Sildenafil looks a bit faster, but a difference this size can easily come from chance with 83 patients. The paper says the same (HR 1.33, p = 0.18).",
    ],
  },
  healing: {
    name: "All ulcers healed at w12",
    z: zProp, p: pProp, color: COLORS.heal,
    steps: [
      "H0: same % of patients fully healed at week 12 in both groups. H1: different.",
      "α = 0.05",
      "Patients independent, enough patients per group (more than 5 healed and not healed).",
      "Two-proportion z-test",
      `z = (70.3% − 60.5%) / SE = ${zProp.toFixed(2)}`,
      `p = ${pProp.toFixed(3)}`,
      "p ≥ 0.05 → cannot reject H0",
      "26 of 37 (sildenafil) vs 23 of 38 (placebo): a 10-point gap, but not enough evidence. Same numbers as the paper's Table 3.",
    ],
  },
  pain: {
    name: "Pain change",
    z: zPain, p: pPain, color: COLORS.B,
    steps: [
      "H0: mean pain change is the same with sildenafil and placebo. H1: different.",
      "α = 0.05",
      "σ is unknown → t-test. Shapiro p = 0.83 and 0.49 → normal enough. Variances may differ → Welch.",
      "Welch t-test",
      "t = −1.99 (mean change −25.8 vs −9.5). Shown on the z scale with the same p.",
      "p = 0.051",
      "p is just above 0.05 → cannot reject H0 (borderline)",
      "Pain seems to drop more with sildenafil, but we cannot be sure. Borderline is not significant.",
    ],
  },
  interaction: {
    name: "Hypothesis H: sildenafil × bosentan",
    z: interaction.AxB.z, p: interaction.AxB.p, color: COLORS.gold,
    steps: [
      "H0: ratio of HRs = 1 (sildenafil works the same with or without bosentan). H1: ratio ≠ 1.",
      "α = 0.05",
      "Same Cox model + one extra column A_x_B = A × B (1 only for sildenafil AND bosentan), clustered by patient. Bosentan was NOT randomised.",
      "Cox model with interaction term",
      `z = log(${interaction.AxB.hr.toFixed(2)}) / SE = ${interaction.AxB.z.toFixed(2)}`,
      `p = ${interaction.AxB.p.toFixed(3)}`,
      "p ≥ 0.05 → cannot reject H0",
      "A hint that sildenafil works better with bosentan, but only 28 patients take bosentan: not strong enough.",
    ],
  },
};
const STEP_NAMES = ["Write H0 and H1", "Choose α", "Check assumptions", "Pick the test", "Test statistic", "p-value", "Decide", "Plain words"];

export default function Testing() {
  const [key, setKey] = useState("primary");
  const [alpha, setAlpha] = useState(0.05);
  const [step, setStep] = useState(0);
  const [own, setOwn] = useState(null);
  const test = TESTS[key];
  useEffect(() => {
    setStep(0);
    let s = 0;
    const id = setInterval(() => {
      s += 1;
      setStep(s);
      if (s >= 7) clearInterval(id);
    }, 900);
    return () => clearInterval(id);
  }, [key]);

  const z = own ?? test.z;
  const p = own != null ? 2 * (1 - normalCdf(Math.abs(own))) : test.p;

  return (
    <Chapter
      n={5}
      kicker="the tests"
      title="Is the difference real, or just luck?"
      lead={<>Imagine thousands of trials where <Term k="h0">H0</Term> is true (<Drug k="A" /> does nothing). Their z values form this bell curve. If our z lands in a <b style={{ color: COLORS.reject }}>red tail</b>, that would be rare under H0, so we reject H0. In the <b style={{ color: COLORS.accept }}>blue middle</b> it looks like normal luck. The gold area is the <Term k="pvalue">p-value</Term>.</>}
      answer="We cannot tell. All four results land in the blue “cannot reject H0” zone. Pain change comes closest (p = 0.051)."
      myths={[
        { myth: "p = 0.18 means an 18% chance that sildenafil does nothing.", truth: "p is the chance of a result this big IF sildenafil did nothing. It is not the chance that H0 is true." },
        { myth: "Not significant means sildenafil has no effect.", truth: "It means not enough evidence. A small trial can easily miss a real effect." },
        { myth: "p = 0.051 is basically significant.", truth: "We fixed α = 0.05 before testing. Moving the line after seeing the result is cheating. It is borderline, and we report it as borderline." },
      ]}
    >
      <div className="chips mb">
        {Object.entries(TESTS).map(([k, t]) => (
          <button key={k} className={`chip${k === key && own == null ? " is-on" : ""}`} style={{ "--chip": t.color }} onClick={() => { setKey(k); setOwn(null); }}>{t.name}</button>
        ))}
      </div>
      <div className="grid2">
        <div>
          <div className="viz">
            <BellCurve z={z} alpha={alpha} label={own != null ? "your z" : "z"} />
          </div>
          <div className="grid2 mt" style={{ gridTemplateColumns: "1fr 1fr" }}>
            <Slider label="α (how strict we are)" value={alpha} min={0.01} max={0.1} step={0.01} onChange={setAlpha} fmt={(v) => v.toFixed(2)} />
            <Slider label="Try your own z" value={own ?? Number(test.z.toFixed(2))} min={-4} max={4} step={0.05} onChange={setOwn} fmt={(v) => v.toFixed(2)} />
          </div>
          <Verdict p={p} alpha={alpha} />
          <p className="note mt">The critical value moves with α: α = 0.05 gives ±{zCrit(0.05).toFixed(2)}. Make α bigger and the red tails grow: easier to reject, but more false alarms.</p>
        </div>

        <div className="explain">
          <div className="card" style={{ padding: 10 }}>
            {STEP_NAMES.map((s, i) => (
              <motion.div
                key={key + i}
                initial={{ opacity: 0.25 }}
                animate={{ opacity: i <= step ? 1 : 0.25, x: i === step ? 4 : 0 }}
                transition={{ duration: 0.35 }}
                onClick={() => setStep(i)}
                style={{ display: "grid", gridTemplateColumns: "26px 1fr", gap: 8, padding: "6px 4px", cursor: "pointer", borderBottom: i < 7 ? "1px solid rgba(23,32,51,.07)" : 0 }}
              >
                <span className="rail__num" style={i <= step ? { background: test.color, color: "#ffffff" } : undefined}>{i + 1}</span>
                <span>
                  <b style={{ fontSize: 13 }}>{s}</b>
                  <br />
                  <span style={{ fontSize: 13, color: "#3d4659" }}>{test.steps[i]}</span>
                </span>
              </motion.div>
            ))}
          </div>
          <Explain
            tabs={{
              "p-value": (
                <p>The <b style={{ color: COLORS.gold }}>gold area</b> is the p-value: the chance, <b>if H0 were true</b>, to get a z at least this far from 0. Small gold area = surprising result under H0.</p>
              ),
              "Careful!": (
                <ul>
                  <li>p ≥ 0.05 does <b>not</b> mean "no effect". It means <b>not enough evidence</b>.</li>
                  <li>p is <b>not</b> the chance that H0 is true.</li>
                  <li>A small trial can miss a real effect (low <b>power</b>). <Ch to="ManyTrials" cap /> measures this.</li>
                </ul>
              ),
            }}
          />
        </div>
      </div>
      <Source nb="2, 7 and 8" paper="Table 3" />
    </Chapter>
  );
}
