// Units everywhere: kilometres, ecliptic J2000 axes, plain [x, y, z] arrays of doubles.
export const AU = 149597870.7, LY = 9460730472580.8, C = 299792.458, DAY = 864e5;
const E = 23.4392911 * Math.PI / 180, ce = Math.cos(E), se = Math.sin(E);
export const rad = Math.PI / 180;

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const len = a => Math.hypot(a[0], a[1], a[2]);
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// equatorial J2000 -> ecliptic J2000
export const eq2ecl = v => [v[0], v[1] * ce + v[2] * se, -v[1] * se + v[2] * ce];
export const radec = (ra, dec, d = 1) => eq2ecl([
  d * Math.cos(dec * rad) * Math.cos(ra * rad), d * Math.cos(dec * rad) * Math.sin(ra * rad), d * Math.sin(dec * rad)]);

// ecliptic axes -> three.js axes (y up)
export const sc = v => [v[0], v[2], -v[1]];

// position on a Kepler ellipse. el: {a, e, i, om, w, ma, jd, n}, n in degrees a day
export function kepler(el, jd) {
  let M = ((el.ma + el.n * (jd - el.jd)) % 360) * rad, x = el.e > .8 ? Math.PI : M + el.e * Math.sin(M);
  if (el.e > .8) { M = ((M % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); }
  for (let k = 0; k < 30; k++) {
    const d = (x - el.e * Math.sin(x) - M) / (1 - el.e * Math.cos(x)); x -= d; if (Math.abs(d) < 1e-11) break;
  }
  return onEllipse(el, x);
}
export function onEllipse(el, x) {
  const X = el.a * (Math.cos(x) - el.e), Y = el.a * Math.sqrt(1 - el.e * el.e) * Math.sin(x);
  const o = el.w * rad, O = el.om * rad, I = el.i * rad, c = Math.cos, s = Math.sin;
  return [(c(o) * c(O) - s(o) * s(O) * c(I)) * X + (-s(o) * c(O) - c(o) * s(O) * c(I)) * Y,
    (c(o) * s(O) + s(o) * c(O) * c(I)) * X + (-s(o) * s(O) + c(o) * c(O) * c(I)) * Y,
    s(o) * s(I) * X + c(o) * s(I) * Y];
}
export const orbitNormal = el => [Math.sin(el.i * rad) * Math.sin(el.om * rad), -Math.sin(el.i * rad) * Math.cos(el.om * rad), Math.cos(el.i * rad)];

// smooth position along evenly spaced track points (Catmull-Rom)
export function track(t, jd) {
  const u = (jd - t.jd) / t.step, n = t.p.length / 3, i = Math.floor(u);
  if (u < 0 || u > n - 1) return null;
  const f = u - i, g = (k, c) => t.p[3 * clamp(k, 0, n - 1) + c], out = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    const a = g(i - 1, c), b = g(i, c), d = g(i + 1, c), e = g(i + 2, c);
    out[c] = b + .5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a)));
  }
  return out;
}

export function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; }

const nf = (x, d) => x.toLocaleString('en-US', { maximumFractionDigits: d });
export function fmtKm(km) {
  if (km < 1) return nf(km * 1000, 0) + ' m';
  if (km < 1e6) return nf(km, km < 100 ? 1 : 0) + ' km';
  if (km < 1e9) return nf(km / 1e6, km < 1e8 ? 2 : 1) + '\u00a0million\u00a0km';
  if (km < .05 * LY) return nf(km / 1e9, 2) + '\u00a0billion\u00a0km (' + nf(km / AU, 1) + '\u00a0AU)';
  const ly = km / LY; return nf(ly, ly < 100 ? 2 : 0) + ' light-years';
}
export function fmtTime(s) {
  if (s < 1) return nf(s * 1000, 0) + ' ms';
  if (s < 120) return nf(s, 1) + ' seconds';
  if (s < 7200) return nf(s / 60, 1) + ' minutes';
  if (s < 172800) return nf(s / 3600, 1) + ' hours';
  if (s < 3.2e7) return nf(s / 86400, 1) + ' days';
  return nf(s / 31557600, 1) + ' years';
}
export { nf };
