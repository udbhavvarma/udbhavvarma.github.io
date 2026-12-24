/* The maths behind /insure-ai/. Pure functions, tested in tests/demos.test.mjs. */
export const FIRMS = 1000, YEARS = 200, CLAIM_RATE = .03, CLAIM = 1e6, CAPITAL_RETURN = .1;

/* Inverse of the normal distribution (Acklam's approximation). */
export function quantile(p) {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-.007784894002430293, -.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [.007784695709041462, .3224671290700398, 2.445134137142996, 3.754408661907416];
  const tail = q => (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  if (p < .02425) return tail(Math.sqrt(-2 * Math.log(p)));
  if (p > 1 - .02425) return -tail(Math.sqrt(-2 * Math.log(1 - p)));
  const q = p - .5, r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

function random(seed) {
  return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

/* One draw per firm per year, plus one shared draw per year. Fixed, so moving the slider changes only how much is shared. */
export function world(seed = 7) {
  const next = random(seed);
  const shared = Array.from({ length: YEARS }, (_, i) => quantile((i + .5) / YEARS));
  for (let i = YEARS - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [shared[i], shared[j]] = [shared[j], shared[i]]; }
  const own = Float32Array.from({ length: YEARS * FIRMS }, () => quantile(Math.min(1 - 1e-9, Math.max(1e-9, next()))));
  return { shared, own };
}
/* Did firm f have a claim in year y? One-factor model: each firm's luck is part shared, part its own. */
export function fails(w, year, firm, share) {
  return Math.sqrt(share) * w.shared[year] + Math.sqrt(1 - share) * w.own[year * FIRMS + firm] > quantile(1 - CLAIM_RATE);
}
export function claims(w, share) {
  const cut = quantile(1 - CLAIM_RATE), a = Math.sqrt(share), b = Math.sqrt(1 - share);
  return w.shared.map((m, y) => { let n = 0; for (let f = 0; f < FIRMS; f++) if (a * m + b * w.own[y * FIRMS + f] > cut) n++; return n; });
}
/* What the insurer holds back to survive all but the worst year, and what it must charge each firm. */
export function price(list) {
  const mean = list.reduce((s, n) => s + n, 0) / list.length;
  const worst = Math.max(...list);
  return { mean, worst, premium: (mean + CAPITAL_RETURN * (worst - mean)) * CLAIM / FIRMS };
}

/* Highest failure rate still consistent with the test results, at 95% confidence (exact binomial bound). */
export function worstRate(tests, mistakes) {
  if (mistakes >= tests) return 1;
  let low = 0, high = 1;
  for (let i = 0; i < 80; i++) {
    const p = (low + high) / 2, step = Math.log(p) - Math.log1p(-p);
    let term = tests * Math.log1p(-p), sum = Math.exp(term);
    for (let k = 1; k <= mistakes; k++) { term += Math.log(tests - k + 1) - Math.log(k) + step; sum += Math.exp(term); }
    if (sum > .05) low = p; else high = p;
  }
  return high;
}
/* An action may run unchecked once its worst plausible cost is below the cost of a person checking it. */
export const allowedHarm = (tests, mistakes, check) => check / worstRate(tests, mistakes);
export function testsNeeded(harm, check) {
  if (harm <= check) return 0;
  return Math.ceil(Math.log(.05) / Math.log1p(-check / harm));
}
