// The statistics engine of the app. Same ideas as the notebook (Part 2 and Part 3), written in plain JS
// so the browser can generate and analyse virtual trials live. No black box: every function is short.

// ---------- random numbers (seeded, so a trial can be replayed) ----------
export function makeRng(seed = 2026) {
  let a = seed >>> 0;
  const uniform = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const normal = () => {
    let u = 0;
    while (u === 0) u = uniform();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * uniform());
  };
  // Marsaglia-Tsang gamma(shape, scale)
  const gamma = (shape, scale) => {
    if (shape < 1) return gamma(shape + 1, scale) * uniform() ** (1 / shape);
    const d = shape - 1 / 3, c = 1 / Math.sqrt(9 * d);
    for (;;) {
      let x, v;
      do { x = normal(); v = 1 + c * x; } while (v <= 0);
      v = v * v * v;
      const u = uniform();
      if (Math.log(u) < 0.5 * x * x + d - d * v + d * Math.log(v)) return d * v * scale;
    }
  };
  return {
    uniform,
    normal,
    gamma,
    exponential: (mean) => -Math.log(1 - uniform()) * mean,
    binomial1: (p) => (uniform() < p ? 1 : 0),
    choice: (arr) => arr[Math.floor(uniform() * arr.length)],
    shuffle: (arr) => {
      const a2 = arr.slice();
      for (let i = a2.length - 1; i > 0; i--) {
        const j = Math.floor(uniform() * (i + 1));
        [a2[i], a2[j]] = [a2[j], a2[i]];
      }
      return a2;
    },
  };
}

// ---------- normal distribution ----------
export function normalPdf(x) {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}
export function normalCdf(x) {
  // Abramowitz-Stegun 7.1.26 on erf
  const s = x < 0 ? -1 : 1;
  const z = Math.abs(x) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * z);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z);
  return 0.5 * (1 + s * y);
}
export const twoSidedP = (z) => 2 * (1 - normalCdf(Math.abs(z)));
export function zCrit(alpha) {
  // inverse by bisection, good enough for a slider
  let lo = 0, hi = 6;
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if (twoSidedP(m) > alpha) lo = m; else hi = m;
  }
  return (lo + hi) / 2;
}

// ---------- the virtual patient generator (Part 3, Section 10.6) ----------
export function makeVirtualTrial({ n, speed, frailty, hrA, hrB, hrAxB, pB, countsB0, countsB1, lastWeeks }, rng) {
  const base = Array.from({ length: n }, (_, i) => i % 2);
  const A = rng.shuffle(base);                                         // 1. coin toss 1:1
  const rows = [];
  const pts = [];
  for (let i = 0; i < n; i++) {
    const B = rng.binomial1(pB);                                       // 2. therapy B
    const nUlc = rng.choice(B ? countsB1 : countsB0);                  // 3. ulcers per patient
    const last = rng.choice(lastWeeks);                                // 4. last visit
    const strength = frailty > 0 ? rng.gamma(1 / frailty, frailty) : 1; // 5. healing strength
    const rate = speed * strength * hrA ** A[i] * hrB ** B * hrAxB ** (A[i] * B);
    const ulcers = [];
    for (let k = 0; k < nUlc; k++) {
      const trueTime = rng.exponential(1 / rate);                      // 6. healing time
      const firstVisitHealed = Math.ceil(trueTime / 4) * 4;            // 7. we look at 4, 8, 12 only
      const healed = firstVisitHealed <= last ? 1 : 0;
      const t = healed ? firstVisitHealed : last;
      rows.push({ pid: i, A: A[i], B, t, e: healed, trueTime });
      ulcers.push({ t, e: healed, trueTime });
    }
    pts.push({ pid: i, A: A[i], B, last, strength, ulcers });
  }
  return { rows, pts };
}

// ---------- Kaplan-Meier ----------
export function kaplanMeier(rows) {
  const times = [...new Set(rows.map((r) => r.t))].sort((a, b) => a - b);
  let s = 1;
  const out = [{ t: 0, s: 1, atRisk: rows.length, events: 0 }];
  for (const t of times) {
    const atRisk = rows.filter((r) => r.t >= t).length;
    const events = rows.filter((r) => r.t === t && r.e === 1).length;
    if (atRisk > 0 && events > 0) s *= 1 - events / atRisk;
    out.push({ t, s, atRisk, events });
  }
  return out;
}

// ---------- tiny linear algebra ----------
function solve(M, v) {
  // Gauss-Jordan for small symmetric systems
  const n = v.length;
  const a = M.map((row, i) => [...row, v[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    [a[c], a[p]] = [a[p], a[c]];
    const d = a[c][c] || 1e-12;
    for (let k = c; k <= n; k++) a[c][k] /= d;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = a[r][c];
      for (let k = c; k <= n; k++) a[r][k] -= f * a[c][k];
    }
  }
  return a.map((row) => row[n]);
}
function inverse(M) {
  const n = M.length;
  return M.map((_, j) => solve(M, Array.from({ length: n }, (_, i) => (i === j ? 1 : 0)))).map((col, j, cols) =>
    cols.map((c) => c[j]),
  );
}

/**
 * Cox proportional hazards, Efron ties, robust (sandwich) variance clustered by patient.
 * This is what lifelines does with cluster_col="patient_id".
 * rows: [{t, e, pid, ...}], covs: names of the columns to use. Returns {beta, se, hr, z, p, lo, hi} per covariate.
 */
export function coxFit(rows, covs) {
  const p = covs.length;
  const X = rows.map((r) => covs.map((c) => r[c]));
  const times = [...new Set(rows.filter((r) => r.e === 1).map((r) => r.t))].sort((a, b) => a - b);
  let beta = new Array(p).fill(0);

  const pass = (b) => {
    const risk = rows.map((_, i) => Math.exp(X[i].reduce((s, x, j) => s + x * b[j], 0)));
    let ll = 0;
    const U = new Array(p).fill(0);
    const I = Array.from({ length: p }, () => new Array(p).fill(0));
    for (const t of times) {
      const R = [], D = [];
      rows.forEach((r, i) => {
        if (r.t >= t) R.push(i);
        if (r.t === t && r.e === 1) D.push(i);
      });
      const d = D.length;
      const sum = (idx, f) => idx.reduce((s, i) => s + f(i), 0);
      const S0r = sum(R, (i) => risk[i]);
      const S0d = sum(D, (i) => risk[i]);
      const S1r = covs.map((_, j) => sum(R, (i) => risk[i] * X[i][j]));
      const S1d = covs.map((_, j) => sum(D, (i) => risk[i] * X[i][j]));
      const S2r = covs.map((_, j) => covs.map((_, k) => sum(R, (i) => risk[i] * X[i][j] * X[i][k])));
      const S2d = covs.map((_, j) => covs.map((_, k) => sum(D, (i) => risk[i] * X[i][j] * X[i][k])));
      D.forEach((i) => {
        ll += Math.log(risk[i]);
        X[i].forEach((x, j) => (U[j] += x));
      });
      // Efron: the d tied healings at time t share the risk set step by step (k = 0..d-1)
      for (let k = 0; k < d; k++) {
        const f = k / d;
        const den = S0r - f * S0d;
        const m = S1r.map((s, j) => (s - f * S1d[j]) / den);
        ll -= Math.log(den);
        for (let j = 0; j < p; j++) {
          U[j] -= m[j];
          for (let l = 0; l < p; l++) I[j][l] += (S2r[j][l] - f * S2d[j][l]) / den - m[j] * m[l];
        }
      }
    }
    return { ll, U, I };
  };

  for (let it = 0; it < 30; it++) {
    const { U, I } = pass(beta);
    const step = solve(I, U);
    let shrink = 1;
    const maxStep = Math.max(...step.map(Math.abs));
    if (maxStep > 2) shrink = 2 / maxStep;                 // keep steps sane in tiny trials
    beta = beta.map((b, j) => b + shrink * step[j]);
    if (maxStep < 1e-9) break;
  }
  const { I, ll } = pass(beta);
  const V = inverse(I);
  const resid = lifelinesScoreResiduals(rows, X, beta);
  // robust variance: sum score residuals inside each patient, then sandwich
  const byCluster = new Map();
  rows.forEach((r, i) => {
    const cur = byCluster.get(r.pid) || new Array(p).fill(0);
    resid[i].forEach((v, j) => (cur[j] += v));
    byCluster.set(r.pid, cur);
  });
  const meat = Array.from({ length: p }, () => new Array(p).fill(0));
  for (const u of byCluster.values()) for (let j = 0; j < p; j++) for (let l = 0; l < p; l++) meat[j][l] += u[j] * u[l];
  const VM = V.map((row) => covs.map((_, l) => row.reduce((s, v, k) => s + v * meat[k][l], 0)));
  const robust = VM.map((row) => covs.map((_, l) => row.reduce((s, v, k) => s + v * V[k][l], 0)));
  const out = { ll, n: rows.length, clusters: byCluster.size };
  covs.forEach((c, j) => {
    const se = Math.sqrt(Math.max(robust[j][j], 1e-12));
    const z = beta[j] / se;
    out[c] = { beta: beta[j], se, hr: Math.exp(beta[j]), z, p: twoSidedP(z), lo: Math.exp(beta[j] - 1.96 * se), hi: Math.exp(beta[j] + 1.96 * se) };
  });
  return out;
}

/**
 * Score residuals exactly as lifelines 0.30 computes them for the robust variance: rows sorted by (time, event)
 * and taken one by one (lifelines does not split ties here). Copying it makes the app match the notebook.
 */
function lifelinesScoreResiduals(rows, X, beta) {
  const p = beta.length;
  const order = rows.map((_, i) => i).sort((i, j) => rows[i].t - rows[j].t || rows[i].e - rows[j].e || i - j);
  const n = order.length;
  const phi = order.map((i) => Math.exp(X[i].reduce((s, x, j) => s + x * beta[j], 0)));
  const rPhi = new Array(n), rPhiX = new Array(n);
  let s0 = 0;
  const s1 = new Array(p).fill(0);
  for (let q = n - 1; q >= 0; q--) {
    s0 += phi[q];
    X[order[q]].forEach((x, j) => (s1[j] += phi[q] * x));
    rPhi[q] = s0;
    rPhiX[q] = s1.slice();
  }
  const resid = rows.map(() => new Array(p).fill(0));
  let c0 = 0;
  const c1 = new Array(p).fill(0);
  for (let q = 0; q < n; q++) {
    const i = order[q];
    if (rows[i].e) {
      c0 += 1 / rPhi[q];
      for (let j = 0; j < p; j++) c1[j] += rPhiX[q][j] / rPhi[q] / rPhi[q];
    }
    for (let j = 0; j < p; j++) {
      let sc = -phi[q] * (X[i][j] * c0 - c1[j]);
      if (rows[i].e) sc += X[i][j] - rPhiX[q][j] / rPhi[q];
      resid[i][j] = sc;
    }
  }
  return resid;
}

/** The same interaction test as the notebook: Cox with A, B and A x B. */
export function interactionTest(rows) {
  const r2 = rows.map((r) => ({ ...r, AxB: r.A * r.B }));
  const fit = coxFit(r2, ["A", "B", "AxB"]);
  return { hr: fit.AxB.hr, p: fit.AxB.p, z: fit.AxB.z, fit };
}
