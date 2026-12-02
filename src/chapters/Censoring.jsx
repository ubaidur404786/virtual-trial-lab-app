import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Ch, Chapter, Code, Explain, Extra, Source, Term } from "../components/ui.jsx";
import { COLORS, km, ulcers } from "../data.js";

// pick a mix of real ulcers: healed at 4, 8, 12 and censored at 4, 8, 12
function pickUlcers() {
  const want = [[4, 1], [8, 1], [12, 1], [4, 0], [8, 0], [12, 0], [8, 1], [4, 1], [12, 0], [12, 1]];
  const used = new Set();
  return want.map(([t, e]) => {
    const u = ulcers.find((r) => r.t === t && r.e === e && !used.has(r.id) && !used.has(r.pid + "p"));
    used.add(u.id);
    used.add(u.pid + "p");
    return u;
  });
}

export default function Censoring() {
  const rows = useMemo(pickUlcers, []);
  const [week, setWeek] = useState(0);
  const [run, setRun] = useState(0);
  useEffect(() => {
    setWeek(0);
    let w = 0;
    const id = setInterval(() => {
      w += 0.1;
      setWeek(Math.min(12.5, w));
      if (w >= 12.5) clearInterval(id);
    }, 55);
    return () => clearInterval(id);
  }, [run]);

  const W = 640, left = 112, right = 40, laneH = 30, top = 34;
  const H = top + rows.length * laneH + 30;
  const x = (w) => left + (w / 12) * (W - left - right);
  const seen = Math.floor(week / 4) * 4; // last visit that happened

  const naive = (g) => ulcers.filter((r) => r.A === g).reduce((s, r) => s + r.e, 0) / ulcers.filter((r) => r.A === g).length;
  const kmHealed = (curve) => 1 - curve[curve.length - 1].s;

  return (
    <Chapter
      n={3}
      kicker="the data"
      title="Why can't we just count the healed ulcers?"
      lead={<>We never see the exact day an ulcer heals, only the next visit. And when a patient leaves, we stop seeing their ulcers. Those ulcers are <Term k="censored">censored</Term>. Press replay and watch the 12 weeks.</>}
      answer="Because 55 of the 192 ulcers are censored: we stopped watching them while they were still open. Counting them as “never healed” is too pessimistic. Kaplan-Meier handles them correctly."
      myths={[{ myth: "A censored ulcer is an ulcer that did not heal.", truth: "It is an ulcer we stopped watching. It may have healed the day after the patient left. We only know it was still open at the last visit." }]}
    >
      <div className="grid2">
        <div className="viz">
          <svg viewBox={`0 0 ${W} ${H}`}>
            {[0, 4, 8, 12].map((v) => (
              <g key={v}>
                <line x1={x(v)} x2={x(v)} y1={top - 10} y2={H - 26} stroke="rgba(23,32,51,.14)" strokeDasharray="3 5" />
                <text x={x(v)} y={H - 10} textAnchor="middle" fontSize="12" fill="#5b6478">week {v}</text>
                {v > 0 && week >= v && (
                  <motion.rect key={`f${v}-${run}`} x={x(v) - 14} y={top - 14} width={28} height={H - top - 12} rx={10} fill={COLORS.gold} initial={{ opacity: 0.55 }} animate={{ opacity: 0 }} transition={{ duration: 0.9 }} />
                )}
                {v > 0 && (
                  <g transform={`translate(${x(v)},${top - 22})`} opacity={week >= v ? 1 : 0.35}>
                    <path d="M-9,0 Q0,-7 9,0 Q0,7 -9,0 Z" fill="#fff" stroke={week >= v ? COLORS.gold : "#8a93a6"} strokeWidth="1.6" />
                    <circle r="2.8" fill={week >= v ? COLORS.gold : "#8a93a6"} />
                  </g>
                )}
              </g>
            ))}
            {rows.map((u, i) => {
              const y = top + i * laneH + laneH / 2;
              const end = u.t;
              const shown = Math.min(week, end);
              const reached = week >= end;
              return (
                <g key={u.id}>
                  <text x={8} y={y + 4} fontSize="11.5" fill={u.A ? COLORS.A : COLORS.P}>{u.id} {u.A ? "sildenafil" : "placebo"}</text>
                  <line x1={x(0)} x2={x(shown)} y1={y} y2={y} stroke="rgba(23,32,51,.35)" strokeWidth="5" strokeLinecap="round" />
                  {u.e === 1 && reached && (
                    <>
                      <motion.rect initial={{ opacity: 0 }} animate={{ opacity: 1 }} x={x(end - 4)} y={y - 9} width={x(4) - x(0)} height={18} rx={6} fill="rgba(47,158,68,.12)" stroke="rgba(47,158,68,.5)" strokeDasharray="3 3" />
                      <motion.circle initial={{ r: 0 }} animate={{ r: 9 }} cx={x(end)} cy={y} fill={COLORS.heal} />
                      <text x={x(end)} y={y + 4} textAnchor="middle" fontSize="11" fontWeight="800" fill="#ffffff">✓</text>
                    </>
                  )}
                  {u.e === 0 && reached && (
                    <>
                      <motion.line initial={{ opacity: 0 }} animate={{ opacity: 1 }} x1={x(end)} x2={end === 12 ? x(end) : x(end) + 70} y1={y} y2={y} stroke={COLORS.cens} strokeDasharray="2 5" strokeWidth="3" />
                      <motion.circle initial={{ r: 0 }} animate={{ r: 9 }} cx={x(end)} cy={y} fill="#ffffff" stroke={COLORS.cens} strokeWidth="3" />
                      <text x={end === 12 ? x(end) + 14 : x(end) + 76} y={y + 5} fontSize="13" fontWeight="800" fill={COLORS.cens}>?</text>
                    </>
                  )}
                </g>
              );
            })}
            <motion.line x1={x(Math.min(week, 12))} x2={x(Math.min(week, 12))} y1={top - 6} y2={H - 26} stroke={COLORS.gold} strokeWidth="2" opacity=".7" />
          </svg>
          <div className="legend">
            <span><span className="dot" style={{ background: COLORS.heal }} />healed, seen at this visit (green box: it healed somewhere inside these 4 weeks)</span>
            <span><span className="dot" style={{ border: `2px solid ${COLORS.cens}` }} />censored: last time we saw it, still open</span>
          </div>
          <div className="row mt">
            <button className="btn btn--small" onClick={() => setRun(run + 1)}>↻ Replay the 12 weeks</button>
            <span className="note">last visit done: week {seen}</span>
          </div>
        </div>

        <div className="explain">
          <Explain
            tabs={{
              Analogy: (
                <>
                  <p>You bake cookies and only <b>open the oven every 4 minutes</b>. When a cookie is ready you know it was ready <b>sometime in the last 4 minutes</b>, not the exact second.</p>
                  <p>If you leave the kitchen at minute 8, the cookies still baking are not "failed cookies". You just <b>do not know</b> what happened after. This is censoring.</p>
                </>
              ),
              "Real data": (
                <ul>
                  <li><b>137</b> ulcers healed, <b>55</b> censored (192 in total).</li>
                  <li>time_weeks is the visit where the ulcer was <b>first seen healed</b>, or the <b>last visit</b> if it was not healed.</li>
                  <li>So every time is 4, 8 or 12: the data are <b>interval-censored</b>.</li>
                </ul>
              ),
              Code: (
                <Code>{`# time_weeks   = when it healed, or when we last saw it
# event_healed = 1 if healed, 0 if censored
ulc[["du_id", "time_weeks", "event_healed"]].head()
ulc["event_healed"].value_counts()    # 1: 137, 0: 55`}</Code>
              ),
            }}
          />
          <div className="card">
            <h3>Why not just count "healed / all"?</h3>
            <p>That treats every censored ulcer as <b>"never healed"</b>, which is too pessimistic: some of them healed after the patient left.</p>
            <table className="t">
              <thead><tr><th>healed by week 12</th><th className="num">naive count</th><th className="num">Kaplan-Meier</th></tr></thead>
              <tbody>
                <tr><td style={{ color: COLORS.A }}>sildenafil</td><td className="num">{(naive(1) * 100).toFixed(1)}%</td><td className="num"><b>{(kmHealed(km.A) * 100).toFixed(1)}%</b></td></tr>
                <tr><td style={{ color: COLORS.P }}>placebo</td><td className="num">{(naive(0) * 100).toFixed(1)}%</td><td className="num"><b>{(kmHealed(km.P) * 100).toFixed(1)}%</b></td></tr>
              </tbody>
            </table>
            <p className="note mt">Kaplan-Meier (next chapter) uses the censored ulcers correctly: they count while we can see them, then leave the risk set.</p>
          </div>
          <Extra
            title="the paper's own warning about these visit times"
            flow={`ulcer X heals at week 8 + 5 days    -> next visit week 12 -> recorded "healed at 12"
ulcer Y heals at week 8 + 25 days   -> next visit week 12 -> recorded "healed at 12"
              very different real times, the same number in the data (a "tie")`}
          >
            <p>The authors list this as a limitation: time to healing is <b>inaccurate</b> when ulcers are only checked every 4 weeks. <Ch to="Checks" cap /> shows that these tied times also make the statistical test a bit too optimistic.</p>
          </Extra>
        </div>
      </div>
      <Source nb="4 and 7.1" paper="Discussion, reasons for not reaching the primary end point" />
    </Chapter>
  );
}
