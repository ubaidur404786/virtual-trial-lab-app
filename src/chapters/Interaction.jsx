import React from "react";
import { motion } from "framer-motion";
import { Chapter, Code, Explain, Term } from "../components/ui.jsx";
import { COLORS, interaction, km, patients, subB, subNoB } from "../data.js";

function Forest({ rows }) {
  const W = 640, l = 170, r = 70, rowH = 58, top = 26;
  const H = top + rows.length * rowH + 30;
  const lx = (v) => l + ((Math.log(v) - Math.log(0.25)) / (Math.log(8) - Math.log(0.25))) * (W - l - r);
  return (
    <svg viewBox={`0 0 ${W} ${H}`}>
      <rect x={lx(1)} y={top - 10} width={lx(8) - lx(1)} height={H - top - 20} fill="rgba(12,133,153,.05)" />
      <text x={lx(2.8)} y={top - 12} textAnchor="middle" fontSize="11" fill={COLORS.A}>A heals faster →</text>
      <text x={lx(0.5)} y={top - 12} textAnchor="middle" fontSize="11" fill={COLORS.P}>← Placebo faster</text>
      <line x1={lx(1)} x2={lx(1)} y1={top - 6} y2={H - 26} stroke="#172033" strokeWidth="1.5" />
      <text x={lx(1)} y={H - 8} textAnchor="middle" fontSize="11" fill="#172033">1 = no difference</text>
      {[0.25, 0.5, 2, 4, 8].map((v) => (
        <text key={v} x={lx(v)} y={H - 8} textAnchor="middle" fontSize="11" fill="#5b6478">{v}</text>
      ))}
      {rows.map((d, i) => {
        const y = top + i * rowH + rowH / 2;
        const hi = Math.min(d.hi, 8), lo = Math.max(d.lo, 0.25);
        return (
          <g key={d.label}>
            <text x={8} y={y - 4} fontSize="13" fontWeight="700" fill={d.color}>{d.label}</text>
            <text x={8} y={y + 13} fontSize="11" fill="#5b6478">{d.sub}</text>
            <motion.line x1={lx(1)} x2={lx(1)} y1={y} y2={y} stroke={d.color} strokeWidth="4" strokeLinecap="round" animate={{ x1: lx(lo), x2: lx(hi) }} transition={{ delay: 0.3 + i * 0.4, duration: 0.9, ease: "easeOut" }} opacity=".55" />
            <motion.rect width={16} height={16} rx={3} y={y - 8} fill={d.color} initial={{ x: lx(1) - 8, scale: 0 }} animate={{ x: lx(d.hr) - 8, scale: 1 }} transition={{ delay: 0.3 + i * 0.4, type: "spring", stiffness: 120, damping: 14 }} />
            <motion.text x={W - 4} y={y + 4} textAnchor="end" fontSize="12.5" fontWeight="700" fill="#172033" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 + i * 0.4 }}>
              {d.hr.toFixed(2)}
            </motion.text>
            <motion.text x={W - 4} y={y + 19} textAnchor="end" fontSize="10.5" fill={d.p < 0.05 ? COLORS.reject : COLORS.accept} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 + i * 0.4 }}>
              p = {d.p.toFixed(2)}
            </motion.text>
          </g>
        );
      })}
    </svg>
  );
}

export default function Interaction() {
  const nB = patients.filter((p) => p.B).length;
  const nBA = patients.filter((p) => p.B && p.A).length;
  const rows = [
    { label: "A in patients without B", sub: `${patients.length - nB} patients`, color: COLORS.P, ...subNoB },
    { label: "A in patients with B", sub: `${nB} patients (${nBA} on A)`, color: COLORS.B, ...subB },
    { label: "Ratio of HRs (A × B)", sub: "the test of hypothesis H", color: COLORS.gold, ...interaction.AxB },
  ];
  const heal = (k) => (1 - km[k].at(-1).s) * 100;
  const groups = [
    { k: "P0", label: "Placebo, no B", c: COLORS.P },
    { k: "A0", label: "A, no B", c: COLORS.A },
    { k: "P1", label: "Placebo + B", c: COLORS.P },
    { k: "A1", label: "A + B", c: COLORS.A },
  ];

  return (
    <Chapter
      n={6}
      kicker="the tests"
      title="Does A work better with B?"
      lead={<>An <Term k="interaction">interaction</Term> asks if the effect of A <b>changes</b> when B is present. We do not compare two p-values: we test the <b>ratio of the two hazard ratios</b> with one extra column, <code>A_x_B = A × B</code>.</>}
      answer={<>There is a hint, not proof. The ratio of HRs is {interaction.AxB.hr.toFixed(2)}, but its <Term k="ci">95% CI</Term> ({interaction.AxB.lo.toFixed(2)} to {interaction.AxB.hi.toFixed(2)}) includes 1 and p = {interaction.AxB.p.toFixed(2)}. Only 28 patients take B, and B was not randomised.</>}
      myths={[{ myth: "With B p = 0.06, without B p = 0.94, so A only works with B.", truth: "Two separate p-values do not test the difference between groups. Only the interaction term does, and it gives p = 0.08." }]}
    >
      <div className="grid2">
        <div>
          <div className="viz"><Forest rows={rows} /></div>
          <div className="card mt">
            <h3>Ulcers healed by week 12 (Kaplan-Meier), 4 groups</h3>
            {groups.map((g, i) => (
              <div key={g.k} style={{ display: "grid", gridTemplateColumns: "120px 1fr 52px", gap: 10, alignItems: "center", margin: "6px 0" }}>
                <span style={{ fontSize: 13, color: g.c }}>{g.label}</span>
                <div style={{ background: "rgba(23,32,51,.07)", borderRadius: 999, height: 14, overflow: "hidden", border: g.k.endsWith("1") ? `1px dashed ${COLORS.B}` : "1px solid transparent" }}>
                  <motion.div initial={{ width: 0 }} animate={{ width: `${heal(g.k)}%` }} transition={{ delay: 0.2 + i * 0.15, duration: 0.9 }} style={{ height: "100%", background: g.c, borderRadius: 999 }} />
                </div>
                <b style={{ fontSize: 13, textAlign: "right" }}>{heal(g.k).toFixed(0)}%</b>
              </div>
            ))}
            <p className="note">Without B the two bars are almost the same. With B there is a big gap, partly because <b>Placebo + B</b> heals badly (only 13 patients).</p>
          </div>
        </div>

        <div className="explain">
          <Explain
            tabs={{
              Analogy: (
                <>
                  <p>Coffee (A) and sugar (B). The question is not "is coffee good?" but "is coffee <b>better with sugar</b>?".</p>
                  <p>Effect of coffee with sugar ÷ effect of coffee without sugar = the <b>ratio</b>. If the ratio is 1, sugar changes nothing about coffee.</p>
                </>
              ),
              "Real data": (
                <ul>
                  <li>Ratio of HRs = <b>{interaction.AxB.hr.toFixed(2)}</b>, 95% CI <b>{interaction.AxB.lo.toFixed(2)} to {interaction.AxB.hi.toFixed(2)}</b>, p = <b>{interaction.AxB.p.toFixed(2)}</b>.</li>
                  <li>The CI includes 1 → <b>cannot reject H0</b>. A hint only.</li>
                  <li>Only <b>{nB}</b> patients take B. B was <b>not randomised</b>, so B users may be different patients. The trial was not designed to test H: this is <b>exploratory</b>.</li>
                </ul>
              ),
              "The trap": (
                <>
                  <p><b>Subgroup p-value fallacy:</b> "with B, p = {subB.p.toFixed(2)}; without B, p = {subNoB.p.toFixed(2)}, so A works only with B". This is <b>wrong</b>.</p>
                  <p>Two separate p-values do not test the <b>difference</b> between the groups. Only the interaction term does.</p>
                </>
              ),
              Code: (
                <Code hl={[2]}>{`ulc["B"]     = ulc["background_therapy_B"]
ulc["A_x_B"] = ulc["A"] * ulc["B"]       # 1 only for A AND B

data = ulc[["time_weeks", "event_healed", "A", "B", "A_x_B", "patient_id"]]
cph_int = CoxPHFitter()
cph_int.fit(data, duration_col="time_weeks", event_col="event_healed",
            cluster_col="patient_id")`}</Code>
              ),
            }}
          />
          <div className="card" style={{ borderColor: "rgba(245,159,0,.45)" }}>
            <h3>So why is the answer unclear?</h3>
            <p>Is H false, or is the trial just <b>too small</b> to see it? We cannot answer with 83 patients alone. Next: we build a <b>trial simulator</b> and run the trial hundreds of times.</p>
          </div>
        </div>
      </div>
    </Chapter>
  );
}
