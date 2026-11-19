import React, { useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { normalPdf, twoSidedP, zCrit } from "../lib/stats.js";

/**
 * The world where H0 is true: the bell curve of z. Rose tails = rejection area (size alpha).
 * Teal middle = "cannot reject" area. Gold = the p-value (area at least as far out as our z).
 */
export function BellCurve({ z, alpha = 0.05, label = "our z", height = 260, showP = true, extraDots = [] }) {
  const W = 640, H = height, pad = 26, base = H - 34;
  const x = (v) => pad + ((v + 4.2) / 8.4) * (W - 2 * pad);
  const y = (d) => base - (d / 0.4) * (base - 24);
  const zc = zCrit(alpha);
  const zz = Math.max(-4.1, Math.min(4.1, z));
  const p = twoSidedP(z);

  const area = (a, b) => {
    const pts = [];
    for (let v = a; v <= b + 1e-9; v += 0.04) pts.push(`${x(v).toFixed(1)},${y(normalPdf(v)).toFixed(1)}`);
    return `M${x(a)},${base} L${pts.join(" L")} L${x(b)},${base} Z`;
  };
  const curve = useMemo(() => {
    const pts = [];
    for (let v = -4.2; v <= 4.2; v += 0.04) pts.push(`${x(v).toFixed(1)},${y(normalPdf(v)).toFixed(1)}`);
    return "M" + pts.join(" L");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [H]);
  const az = Math.abs(zz);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Bell curve with z = ${z.toFixed(2)} and alpha = ${alpha}`}>
      <defs>
        <pattern id="pstripe" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="7" height="7" fill="rgba(245,159,0,.15)" />
          <line x1="0" y1="0" x2="0" y2="7" stroke="rgba(245,159,0,.85)" strokeWidth="2.4" />
        </pattern>
        <filter id="glow"><feGaussianBlur stdDeviation="4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>

      {/* acceptance area */}
      <motion.path d={area(-zc, zc)} fill="rgba(28,126,214,.13)" initial={false} animate={{ d: area(-zc, zc) }} transition={{ duration: 0.5 }} />
      {/* rejection tails */}
      <motion.path d={area(-4.2, -zc)} fill="rgba(224,49,49,.30)" initial={false} animate={{ d: area(-4.2, -zc) }} transition={{ duration: 0.5 }} />
      <motion.path d={area(zc, 4.2)} fill="rgba(224,49,49,.30)" initial={false} animate={{ d: area(zc, 4.2) }} transition={{ duration: 0.5 }} />
      {/* p-value area */}
      {showP && (
        <>
          <motion.path initial={false} animate={{ d: area(-4.2, -az) }} transition={{ duration: 0.7 }} fill="url(#pstripe)" />
          <motion.path initial={false} animate={{ d: area(az, 4.2) }} transition={{ duration: 0.7 }} fill="url(#pstripe)" />
        </>
      )}

      <path d={curve} fill="none" stroke="#172033" strokeWidth="2.2" />
      <line x1={pad} x2={W - pad} y1={base} y2={base} stroke="rgba(23,32,51,.3)" />
      {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((v) => (
        <g key={v}>
          <line x1={x(v)} x2={x(v)} y1={base} y2={base + 5} stroke="rgba(23,32,51,.3)" />
          <text x={x(v)} y={base + 18} textAnchor="middle" fontSize="11" fill="#5b6478">{v}</text>
        </g>
      ))}

      {/* critical lines */}
      {[-zc, zc].map((v, i) => (
        <motion.g key={i} initial={false} animate={{ x: x(v) }} transition={{ duration: 0.5 }}>
          <line x1={0} x2={0} y1={base} y2={30} stroke="#e03131" strokeDasharray="4 4" strokeWidth="1.5" />
          <text x={0} y={22} textAnchor="middle" fontSize="11" fill="#e03131" fontWeight="700">{(i ? "+" : "−") + zc.toFixed(2)}</text>
        </motion.g>
      ))}

      <text x={x(0)} y={y(0.2)} textAnchor="middle" fontSize="12" fill="#1c7ed6" fontWeight="700">cannot reject H0</text>
      <text x={x(0)} y={y(0.2) + 15} textAnchor="middle" fontSize="11" fill="#1c7ed6">{((1 - alpha) * 100).toFixed(0)}% of H0 worlds</text>
      <text x={x(-3.4)} y={y(0.07)} textAnchor="middle" fontSize="11" fill="#e03131" fontWeight="700">reject</text>
      <text x={x(3.4)} y={y(0.07)} textAnchor="middle" fontSize="11" fill="#e03131" fontWeight="700">reject</text>

      {extraDots.map((d, i) => (
        <circle key={i} cx={x(Math.max(-4.1, Math.min(4.1, d)))} cy={base - 4 - (i % 12) * 5} r="2.6" fill={Math.abs(d) > zc ? "#e03131" : "#1c7ed6"} opacity=".8" />
      ))}

      {/* our z: a ball drops onto the axis */}
      <AnimatePresence>
        <motion.g key="ball" initial={false} animate={{ x: x(zz) }} transition={{ type: "spring", stiffness: 90, damping: 16 }}>
          <line x1={0} x2={0} y1={base} y2={y(normalPdf(zz)) - 6} stroke="#f59f00" strokeWidth="2.5" />
          <motion.circle key={z.toFixed(3)} cx={0} r="8" fill="#f59f00" filter="url(#glow)" initial={{ cy: 0 }} animate={{ cy: base - 8 }} transition={{ type: "spring", stiffness: 160, damping: 11 }} />
          <text x={0} y={y(normalPdf(zz)) - 14} textAnchor="middle" fontSize="12" fill="#f59f00" fontWeight="800">
            {label} = {z.toFixed(2)}
          </text>
        </motion.g>
      </AnimatePresence>
      {showP && (
        <text x={W - pad} y={44} textAnchor="end" fontSize="12" fill="#f59f00">gold area = p-value = {p < 0.001 ? p.toExponential(1) : p.toFixed(3)}</text>
      )}
    </svg>
  );
}
