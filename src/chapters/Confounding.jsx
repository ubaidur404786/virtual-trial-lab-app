// Chapter 13 (email item C8): confounding by indication. Doctors give bosentan to sicker patients.
// In a world where the TRUE interaction is 1, how often does the test still say "sildenafil works better with bosentan"?
import React, { useState } from "react";
import { motion } from "framer-motion";
import { Chapter, Drug, Explain, Extra, Source, Term } from "../components/ui.jsx";
import { COLORS, sim } from "../data.js";

const ROWS = sim.c8;
const WORLDS = [
  { key: "8a", title: "8a. Bosentan given at random", conf: false, mod: false, adj: false,
    text: "The reference: bosentan does not depend on how sick the patient is." },
  { key: "8b", title: "8b. Sicker patients take bosentan", conf: true, mod: false, adj: false,
    text: "Severe patients (3+ ulcers) take bosentan 65% of the time, mild ones 20%. Severe patients heal slower. Sildenafil works the same in everybody." },
  { key: "8c", title: "8c. ... and sildenafil works better in severe patients", conf: true, mod: true, adj: false,
    text: "Same world, but sildenafil helps severe patients more (HR 2.0 vs 1.0). This still has nothing to do with bosentan." },
  { key: "8d", title: "8d. Same as 8c, analysis adjusted for severity", conf: true, mod: true, adj: true,
    text: "The analysis adds severity and sildenafil × severity to the Cox model." },
];

// a small cause-and-effect picture of the world that is selected
function Diagram({ w }) {
  const box = (x, y, label, color, sub) => (
    <g>
      <rect x={x - 70} y={y - 22} width={140} height={44} rx={10} fill="#fff" stroke={color} strokeWidth="2" />
      <text x={x} y={y - 2} textAnchor="middle" fontSize="13" fontWeight="700" fill={color}>{label}</text>
      {sub && <text x={x} y={y + 14} textAnchor="middle" fontSize="10.5" fill="#5b6478">{sub}</text>}
    </g>
  );
  const arrow = (x1, y1, x2, y2, color, on, dash) => (
    <motion.line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth="2.5" strokeDasharray={dash} markerEnd="url(#arr)"
      initial={false} animate={{ opacity: on ? 1 : 0.12 }} />
  );
  return (
    <svg viewBox="0 0 600 250" role="img" aria-label="Cause and effect diagram: severity, bosentan, sildenafil and healing">
      <defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#5b6478" /></marker></defs>
      {box(110, 50, "Severity", COLORS.cens, "3 or more ulcers")}
      {box(110, 200, "Bosentan", COLORS.B, "chosen by the doctor")}
      {box(330, 50, "Sildenafil", COLORS.A, "coin toss")}
      {box(490, 200, "Healing", COLORS.heal, "time to heal")}
      {arrow(110, 72, 110, 176, COLORS.cens, w.conf)}
      {arrow(180, 62, 420, 182, COLORS.cens, w.conf)}
      {arrow(360, 72, 460, 176, COLORS.A, true)}
      {arrow(180, 200, 418, 200, COLORS.B, false, "5 4")}
      {/* red dashed curve: severity changes the size of the sildenafil effect (world 8c) */}
      <motion.path d="M180,40 C250,100 340,130 404,122" fill="none" stroke={COLORS.reject} strokeWidth="2.5" strokeDasharray="6 4" markerEnd="url(#arr)" initial={false} animate={{ opacity: w.mod ? 1 : 0 }} />
      <motion.text x={428} y={118} fontSize="11.5" fill={COLORS.reject} initial={false} animate={{ opacity: w.mod ? 1 : 0 }}>severity changes how</motion.text>
      <motion.text x={428} y={133} fontSize="11.5" fill={COLORS.reject} initial={false} animate={{ opacity: w.mod ? 1 : 0 }}>well sildenafil works</motion.text>
      <text x={300} y={218} textAnchor="middle" fontSize="11" fill="#8a93a6">no true bosentan effect, no true interaction</text>
      <text x={118} y={150} fontSize="11" fill={COLORS.cens} opacity={w.conf ? 1 : 0.2}>sicker → more bosentan</text>
      {w.adj && <text x={490} y={244} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={COLORS.heal}>analysis adjusts for severity ✓</text>}
    </svg>
  );
}

function Bars({ rows, active }) {
  const W = 600, l = 250, r = 40, rowH = 34, top = 22;
  const H = top + rows.length * rowH + 16;
  const x = (v) => l + (v / 30) * (W - l - r);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="False-alarm rate of the interaction test in each world">
      <line x1={x(5)} x2={x(5)} y1={top - 12} y2={H - 14} stroke={COLORS.heal} strokeDasharray="3 3" />
      <text x={x(5)} y={top - 14} textAnchor="middle" fontSize="11" fill={COLORS.heal}>fair test: 5%</text>
      {rows.map((d, i) => {
        const y = top + i * rowH;
        const on = d.key === active;
        return (
          <g key={d.name + d.n} opacity={on ? 1 : 0.5}>
            <text x={8} y={y + 15} fontSize="11.5" fontWeight={on ? 700 : 400} fill="#172033">{d.key} {d.n === 300 ? "(300 patients)" : "(83 patients)"}</text>
            <motion.rect x={l} y={y + 4} height={18} rx={4} fill={d.rate > 10 ? COLORS.reject : COLORS.B} initial={{ width: 0 }} animate={{ width: x(d.rate) - l }} transition={{ delay: i * 0.08 }} />
            <line x1={x(d.lo)} x2={x(d.hi)} y1={y + 13} y2={y + 13} stroke="#172033" strokeWidth="1.5" />
            <text x={x(d.hi) + 6} y={y + 17} fontSize="11.5" fontWeight="700">{d.rate.toFixed(1)}%</text>
          </g>
        );
      })}
      {[0, 10, 20, 30].map((v) => <text key={v} x={x(v)} y={H - 2} textAnchor="middle" fontSize="10.5" fill="#8a93a6">{v}%</text>)}
    </svg>
  );
}

export default function Confounding() {
  const [k, setK] = useState(2);
  const w = WORLDS[k];
  const r83 = ROWS.find((d) => d.key === w.key && d.n === 83);

  return (
    <Chapter
      n={13}
      kicker="exploring H"
      title="Could sicker patients fake a bosentan effect?"
      lead={<><Drug k="B" /> was not given by a coin toss: doctors give it to patients with more severe ulcer disease. This is <Term k="confounding">confounding</Term> by indication. Here the <b>true interaction is 1</b> in every world (H is false), so every “p &lt; 0.05” is a false alarm. 2,000 virtual trials per world. Pick a world.</>}
      answer={<>Sicker patients taking bosentan is <b>not enough</b> to fake H (7.7%, like the reference). But if sildenafil simply works better in severe patients, a fake interaction appears in <b>14%</b> of trials, and in <b>27%</b> with 300 patients. Adjusting for severity removes it, exactly as the paper saw (p 0.08 → 0.41).</>}
      myths={[{ myth: "A bigger trial fixes a bias.", truth: "No. In world 8c the false alarms go UP from 14% to 27% with 300 patients. More patients make a biased answer look more certain. Only the right analysis (or design) removes it." }]}
    >
      <div className="chips mb">
        {WORLDS.map((wd, i) => (
          <button key={wd.key} className={`chip${i === k ? " is-on" : ""}`} onClick={() => setK(i)}>{wd.title}</button>
        ))}
      </div>
      <div className="grid2">
        <div style={{ display: "grid", gap: 12 }}>
          <div className="viz">
            <Diagram w={w} />
            <p className="note">{w.text}</p>
          </div>
          <div className="viz">
            <h3 style={{ margin: "0 0 6px", fontSize: 15 }}>How often the test says “sildenafil works better with bosentan” (it never does here)</h3>
            <Bars rows={ROWS} active={w.key} />
          </div>
        </div>
        <div className="explain">
          <div className="stats">
            <div className="stat" style={{ borderTopColor: r83.rate > 10 ? COLORS.reject : COLORS.B }}>
              <div className="stat__v" style={{ color: r83.rate > 10 ? COLORS.reject : COLORS.B }}>{r83.rate.toFixed(1)}%</div>
              <div className="stat__l">false alarms, world {w.key}, 83 patients (95% CI {r83.lo.toFixed(1)}-{r83.hi.toFixed(1)})</div>
            </div>
            <div className="stat">
              <div className="stat__v">{r83.hr.toFixed(2)}</div>
              <div className="stat__l">typical interaction HR the test sees (truth: 1)</div>
            </div>
          </div>
          <Explain
            tabs={{
              "What it means": (
                <ul>
                  <li><b>8b:</b> sildenafil is still randomised <b>inside</b> bosentan users and non-users, so “sicker patients take bosentan” alone does not create a fake interaction.</li>
                  <li><b>8c:</b> an apparent sildenafil × bosentan interaction can really be a sildenafil × <Term k="severity">severity</Term> interaction, because bosentan <b>marks</b> the severe patients.</li>
                  <li><b>8d:</b> adjusting for severity brings the false alarms back to 9% (83 patients) and 5% (300 patients).</li>
                  <li><b>The paper:</b> its bosentan subgroup went from p = 0.08 to <b>p = 0.41</b> after adjusting for severity. This is what world 8c predicts.</li>
                </ul>
              ),
              "For the next trial": (
                <p>Randomise sildenafil <b>within</b> bosentan users <b>and</b> within severity groups, and include severity (and sildenafil × severity) in the planned analysis.</p>
              ),
            }}
          />
          <Extra
            title="an interaction with bosentan that is really an interaction with severity"
            flow={`                   share severe   sildenafil HR in that group
bosentan users          60 %      0.6 x 2.0 + 0.4 x 1.0  ≈ 1.6   (mostly severe -> big effect)
non-users               20 %      0.2 x 2.0 + 0.8 x 1.0  ≈ 1.2   (mostly mild   -> small effect)
ratio = 1.6 / 1.2 ≈ 1.3   <- looks like "sildenafil works better with bosentan"`}
          >
            <p>Rough averages, just to see the mechanism. Bosentan does nothing here; it only tells us who is severe. The simulation's typical fake interaction is 1.38, close to this hand estimate.</p>
          </Extra>
        </div>
      </div>
      <Source nb="17" paper="bosentan subgroup, “p = 0.41 after adjustment for severity”" />
    </Chapter>
  );
}
