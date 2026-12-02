// Chapter 7 (email item A2): our results next to the real SEDUCE paper. What matches, what does not, and why
// synthetic data can never give a clinical conclusion.
import React, { useState } from "react";
import { motion } from "framer-motion";
import { Ch, Chapter, Drug, Explain, Extra, Source, Term } from "../components/ui.jsx";
import { COLORS, interaction, primary, subB } from "../data.js";
import fig2 from "../assets/paper/09_figure2_healing_rate.jpg";
import subgroupImg from "../assets/paper/08b_bosentan_subgroup_safety.jpg";
import profileImg from "../assets/paper/04_figure1_trial_profile.jpg";

// verdict: "same" = copied exactly, "close" = same story, different random number, "diff" = structure not copied
const ROWS = {
  "Patients & design": [
    ["Patients sildenafil / placebo", "42 / 41", "42 / 41", "same"],
    ["Ulcers at entry (sildenafil / placebo)", "192 (89 / 103)", "192 (89 / 103)", "same"],
    ["Bosentan users (sildenafil / placebo)", "28 (15 / 13), 80 ulcers", "28 (15 / 13), 80 ulcers", "same"],
    ["Centres", "25", "25", "same"],
    ["Per-protocol patients", "35 / 38", "35 / 38", "same"],
    ["Years since first symptom (sildenafil / placebo)", "9.6 / 4.1", "9.6 / 4.1", "same"],
    ["Women", "78.3%", "78.3%", "same"],
  ],
  "Main result": [
    ["Primary HR (all patients)", "1.33 (0.88-2.00), p = 0.18", `${primary.hr.toFixed(2)} (${primary.lo.toFixed(2)}-${primary.hi.toFixed(2)}), p = ${primary.p.toFixed(2)}`, "close"],
    ["... adjusted for ulcer count", "1.27 (0.85-1.89), p = 0.25", "1.34 (0.82-2.19), p = 0.25", "close"],
    ["... per protocol", "1.49 (0.98-2.28), p = 0.06", "1.64 (0.94-2.87), p = 0.08", "close"],
    ["All entry ulcers healed at W12", "26/37 (70.3%) vs 23/38 (60.5%)", "26/37 (70.3%) vs 23/38 (60.5%)", "same"],
    ["Active ulcers per patient, ratio at W12", "0.57, p = 0.01", "0.57; p = 0.007 plain, 0.15 robust", "close"],
  ],
  Bosentan: [
    ["Sildenafil HR in bosentan users", "1.75 (0.94-3.26), p = 0.08", `${subB.hr.toFixed(2)} (${subB.lo.toFixed(2)}-${subB.hi.toFixed(2)}), p = ${subB.p.toFixed(2)}`, "close"],
    ["... adjusted for severity", "p = 0.41 (signal gone)", "p = 0.06 (signal stays)", "diff"],
    ["Interaction test sildenafil × bosentan", "not reported", `${interaction.AxB.hr.toFixed(2)} (${interaction.AxB.lo.toFixed(2)}-${interaction.AxB.hi.toFixed(2)}), p = ${interaction.AxB.p.toFixed(2)}`, "new"],
  ],
  "Healing & dropouts": [
    ["Placebo: % ulcers healed W4 / W8 / W12", "29 / 51 / 66", "29 / 52 / 66", "same"],
    ["Sildenafil: % ulcers healed W4 / W8 / W12", "34 / 65 / 78", "34 / 65 / 78", "same"],
    ["Patients who stopped (sildenafil / placebo)", "8 / 6", "8 / 5 stopped the drug; 5 / 3 not seen at W12", "diff"],
    ["Stops for side effects", "5 / 3", "5 / 3", "same"],
  ],
};
const BADGE = { same: ["match--same", "same"], close: ["match--close", "close"], diff: ["match--diff", "different"], new: ["match--close", "only here"] };

// % of ulcers healed at each visit: paper Figure 2 vs our data (ITT)
const HEAL = [
  { w: 4, paperP: 29, oursP: 29.1, paperA: 34, oursA: 33.7 },
  { w: 8, paperP: 51, oursP: 51.5, paperA: 65, oursA: 65.2 },
  { w: 12, paperP: 66, oursP: 66.0, paperA: 78, oursA: 77.5 },
];

function HealBars() {
  const W = 620, H = 230, l = 36, b = 34, t = 12;
  const y = (v) => t + (1 - v / 100) * (H - t - b);
  const groupW = (W - l) / 3;
  const bars = [
    { k: "paperP", c: COLORS.P, o: 0.45, lab: "placebo, paper" },
    { k: "oursP", c: COLORS.P, o: 1, lab: "placebo, our data" },
    { k: "paperA", c: COLORS.A, o: 0.45, lab: "sildenafil, paper" },
    { k: "oursA", c: COLORS.A, o: 1, lab: "sildenafil, our data" },
  ];
  const bw = 30;
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Percent of ulcers healed at weeks 4, 8 and 12, paper vs our data">
        {[0, 25, 50, 75, 100].map((v) => (
          <g key={v}><line x1={l} x2={W} y1={y(v)} y2={y(v)} stroke="rgba(23,32,51,.07)" /><text x={l - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#5b6478">{v}%</text></g>
        ))}
        {HEAL.map((h, gi) => {
          const x0 = l + gi * groupW + (groupW - bars.length * (bw + 6)) / 2;
          return (
            <g key={h.w}>
              {bars.map((bar, bi) => (
                <g key={bar.k}>
                  <motion.rect x={x0 + bi * (bw + 6)} width={bw} rx={4} fill={bar.c} opacity={bar.o}
                    initial={{ y: y(0), height: 0 }} animate={{ y: y(h[bar.k]), height: y(0) - y(h[bar.k]) }} transition={{ delay: gi * 0.2 + bi * 0.06, duration: 0.7 }} />
                  <text x={x0 + bi * (bw + 6) + bw / 2} y={y(h[bar.k]) - 4} textAnchor="middle" fontSize="10.5" fill="#3d4659">{Math.round(h[bar.k])}</text>
                </g>
              ))}
              <text x={l + gi * groupW + groupW / 2} y={H - 10} textAnchor="middle" fontSize="12" fill="#3d4659">week {h.w}</text>
            </g>
          );
        })}
      </svg>
      <div className="legend">
        {bars.map((bar) => <span key={bar.k}><span className="dot" style={{ background: bar.c, opacity: bar.o }} />{bar.lab}</span>)}
      </div>
    </>
  );
}

// bootstrap: redraw 83 patients 200 times -> how far the primary HR moves by chance (notebook Section 10.3)
function BootBar() {
  const W = 620, H = 92, l = 20, r = 20;
  const lx = (v) => l + ((Math.log(v) - Math.log(0.6)) / (Math.log(3.2) - Math.log(0.6))) * (W - l - r);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Bootstrap range of the primary hazard ratio, 0.88 to 2.48">
      <motion.rect x={lx(0.88)} y={30} height={20} rx={10} fill="rgba(112,72,232,.18)" stroke="rgba(112,72,232,.5)"
        initial={{ width: 0 }} animate={{ width: lx(2.48) - lx(0.88) }} transition={{ duration: 1 }} />
      <text x={(lx(0.88) + lx(2.48)) / 2} y={22} textAnchor="middle" fontSize="11.5" fill={COLORS.B}>95% of redrawn trials: HR 0.88 to 2.48</text>
      <line x1={lx(1)} x2={lx(1)} y1={26} y2={58} stroke="#172033" strokeDasharray="3 3" />
      <circle cx={lx(1.33)} cy={40} r={6} fill={COLORS.reject} />
      <circle cx={lx(primary.hr)} cy={40} r={6} fill="#172033" />
      <text x={lx(1.33) - 8} y={72} textAnchor="end" fontSize="11.5" fill={COLORS.reject}>paper 1.33</text>
      <text x={lx(primary.hr) + 8} y={72} fontSize="11.5" fill="#172033">ours {primary.hr.toFixed(2)}</text>
      {[0.6, 1, 2, 3].map((v) => <text key={v} x={lx(v)} y={H - 2} textAnchor="middle" fontSize="10.5" fill="#8a93a6">{v}</text>)}
    </svg>
  );
}

export default function PaperMatch() {
  const [tab, setTab] = useState("Main result");
  return (
    <Chapter
      n={7}
      kicker="the paper"
      title="Do our results match the real trial?"
      lead={<>The toy data were made <b>from</b> the published SEDUCE trial (Hachulla et al. 2015). So we can put our numbers next to the paper's. Pick a topic. <b style={{ color: "#2b8a3e" }}>Same</b> = copied exactly, <b style={{ color: "#d9480f" }}>close</b> = same story but a different random number, <b style={{ color: "#c92a2a" }}>different</b> = something the copy did not keep.</>}
      answer={<>The design, the counts and the healing % are copied exactly. The hazard ratios differ by chance (1.42 vs 1.33). One real link was lost: in the paper the bosentan signal disappears after adjusting for severity; in our copy it does not. So the toy data are good for <b>testing methods</b>, never for <b>clinical conclusions</b>.</>}
      myths={[
        { myth: "Our HR of 1.42 is a second estimate of how well sildenafil works.", truth: "No. The synthetic patients were made from the same 83 real patients. There is no new information in them, only a copy plus random noise." },
        { myth: "Our numbers differ from the paper, so one analysis is wrong.", truth: "Both are fine. Redrawing 83 patients moves the HR between about 0.9 and 2.5 by chance alone. 1.33 vs 1.42 is tiny next to that." },
      ]}
    >
      <div className="chips mb">
        {Object.keys(ROWS).map((k) => (
          <button key={k} className={`chip${k === tab ? " is-on" : ""}`} onClick={() => setTab(k)}>{k}</button>
        ))}
      </div>
      <div className="grid2">
        <div style={{ display: "grid", gap: 12 }}>
          <div className="card scroll">
            <table className="t">
              <thead><tr><th>Quantity</th><th>Paper (real patients)</th><th>Our data (synthetic)</th><th /></tr></thead>
              <tbody>
                {ROWS[tab].map(([q, paper, ours, v], i) => (
                  <motion.tr key={tab + q} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
                    <td><b>{q}</b></td><td>{paper}</td><td>{ours}</td>
                    <td><span className={`match ${BADGE[v][0]}`}>{BADGE[v][1]}</span></td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="viz">
            <h3 style={{ margin: "0 0 6px", fontSize: 15 }}>% of ulcers healed at each visit: paper (light) vs our data (dark)</h3>
            <HealBars />
            <p className="note">Placebo healing is <b>high</b> in both: 66% by week 12. The trial planned on about 30% (older trials). This is the paper's first limitation (<Ch to="PaperLimits">next chapter</Ch>).</p>
          </div>
          <div className="viz">
            <h3 style={{ margin: "0 0 6px", fontSize: 15 }}>How much can the main HR move by chance alone?</h3>
            <BootBar />
            <p className="note">We redrew 83 patients from our own data 200 times (a <b>bootstrap</b>) and refitted the Cox model each time. The paper's 1.33 sits well inside the cloud.</p>
          </div>
        </div>

        <div className="explain">
          <Explain
            tabs={{
              "Why different?": (
                <ol style={{ paddingLeft: 18, margin: 0, color: "#3d4659" }}>
                  <li><b>A copy, not the real patients.</b> The maker kept the summary numbers (counts, % healed per visit, Table 1) but drew <b>new random healing times</b>. Which ulcer heals at week 4 or 8, and in whom, is new noise.</li>
                  <li><b>Same totals do not fix the HR.</b> The HR depends on <i>who</i> heals <i>when</i>, and on how ulcers of one patient are linked.</li>
                  <li><b>Different software.</b> The paper used SAS (ties method not stated); we use Python <code>lifelines</code> with Efron ties. With only 3 visit times, this matters a little.</li>
                  <li><b>The severity link was not copied.</b> In the real trial, bosentan users had more severe disease, and severity explained the bosentan result. Our copy lost that link.</li>
                  <li><b>Small trial, wobbly numbers.</b> The 95% CI of the HR goes from 0.85 to 2.36.</li>
                </ol>
              ),
              "Not for clinical use": (
                <ul>
                  <li><b>No new patients.</b> Any signal is either copied from the paper (not new evidence) or noise from the generator (not true).</li>
                  <li><b>We do not know the recipe.</b> We cannot tell which links (severity, centre, season, other drugs) were kept. At least one was lost.</li>
                  <li><b>A clinical claim needs real patients</b>, ethics approval and an analysis plan written in advance.</li>
                  <li><b>What the copy IS good for:</b> checking code, tests and trial designs. That is what the rest of this app does.</li>
                </ul>
              ),
              "Paper: Figure 2": (
                <>
                  <img className="paperimg" src={fig2} alt="Paper Figure 2: percentage of digital ulcers healed at weeks 4, 8 and 12, placebo (hatched) vs sildenafil (black)" />
                  <p className="figcap">Hachulla et al. 2015, Figure 2 (CC BY-NC 4.0). Hatched = placebo, black = sildenafil.</p>
                </>
              ),
              "Paper: bosentan": (
                <>
                  <img className="paperimg" src={subgroupImg} alt="Paper text: subgroup of patients receiving bosentan concomitantly" />
                  <p className="figcap">Hachulla et al. 2015, “Subgroup of patients receiving bosentan concomitantly”. Note “p = 0.41” after adjustment for severity.</p>
                </>
              ),
              "Paper: dropouts": (
                <>
                  <img className="paperimg" src={profileImg} alt="Paper Figure 1: trial profile with the patients who stopped in each arm" />
                  <p className="figcap">Hachulla et al. 2015, Figure 1 (trial profile).</p>
                </>
              ),
            }}
          />
          <div className="callout">
            <b>Two small errors in the paper</b> found while checking: Table 1 prints calcium channel blocker users as 45.1% vs 54.9%, but 23 of 42 is <b>54.8%</b> and 28 of 41 is <b>68.3%</b> (wrong denominator). The text says “29 patients (70.3%)” fully healed, but Table 3 says <b>26</b> (26/37 = 70.3%).
          </div>
          <Extra
            title="“a copy of a copy”"
            flow={`83 real patients --(fit a model)--> generator --(random draws)--> our 83 synthetic patients
      ^                                                                    |
      |____ any "finding" here came from the left side, or from the dice ___|`}
          >
            <p>This is why our <Drug k="A" /> result can only <b>agree</b> or <b>disagree by chance</b> with the paper. It can never confirm it. The bosentan point is the clearest example: our copy keeps the <Term k="subgroup">subgroup</Term> signal only because it lost the severity link that explained it.</p>
          </Extra>
        </div>
      </div>
      <Source nb="10" paper="Figures 1-2, Tables 1 and 3, bosentan subgroup" />
    </Chapter>
  );
}
