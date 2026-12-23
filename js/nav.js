// Moving around: focus, zoom, drag, fly-to, history.
import { AU, LY, rad, add, sub, mul, len, dot, norm, cross, clamp, lerp } from './math.js';
import { P, W, get, basis } from './world.js';

export const st = { focus: null, F: [0, 0, 0], D: 3e4, dir: [1, 0, 0], az: 0, el: .3, off: [0, 0, 0], pan: [0, 0, 0], lz: 0, vaz: 0, vel: 0, rate: 1, showTrails: false, flight: null, hist: [], user: 0 };
const dirOf = (az, el) => [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)];
const setDir = d => { st.el = clamp(Math.asin(clamp(d[2], -1, 1)), -1.54, 1.54); st.az = Math.atan2(d[1], d[0]); };
export let minD = 1, wide = () => 1;
export const setWide = f => wide = f;
const MAXD = 4.2e5 * LY;

export function frameFor(o) { // how far back, and from which side
  const p = P(o), sun = get('Sun'); let D = o.r * 4.4, d;
  const lit = (q, az, el) => { const s = norm(q), a = Math.atan2(s[1], s[0]) + az; return dirOf(a, Math.asin(clamp(s[2], -1, 1)) + el); };
  if (o === sun) { D = o.r * 5.5; d = dirOf(st.az, .25); }
  else if (o.near) { D = o.near; d = o.normal(); }
  else if (o.kind === 'site') { D = o.model ? o.parent.r * .36 : o.parent.r * .55; const n = o.normal(); d = norm(add(n, mul(norm(cross([0, 0, 1], n)), .18))); }
  else if (o.sat) { D = o.span / 1000 * 1.9; const u = norm(sub(p, P(o.parent))), s = norm(sub(P(sun), p)); const t = norm(sub(s, mul(u, dot(s, u)))); d = norm(add(add(mul(u, .62), mul(t, .62)), mul(cross(u, t), .5))); }
  else if (o.kind === 'craft') { D = o.span / 1000 * 2; d = lit(sub(P(sun), p), .75, .3); if (o.name === 'Tianwen-2') D = .05; }
  else if (o.kind === 'star') { D = o.r * 6; d = dirOf(st.az, .2); if (o.planets) { const a = o.planets[o.planets.length - 1].el.a; D = Math.max(o.r * 6, Math.min(a, 60 * AU) * 2.7); d = dirOf(st.az, .55); } }
  else if (o.kind === 'bh') { D = o.r * 26; d = dirOf(st.az, .16); }
  else if (o.kind === 'exo') { d = lit(sub(P(o.parent), p), .8, .15); }
  else { d = lit(sub(P(sun), p), o.name === 'Earth' ? -.95 : -.6, o.name === 'Saturn' ? .3 * Math.sign(dot(sub(P(sun), p), basis(o)[1])) : .16); if (o.name === 'Saturn') D = o.r * 6.6; }
  return { D: D * wide(), dir: d };
}
export const SYSTEM = { solar: () => ({ o: get('Sun'), D: 95 * AU * wide(), dir: dirOf(st.az, .62) }), inner: () => ({ o: get('Sun'), D: 5 * AU * wide(), dir: dirOf(st.az, .75) }), stars: () => ({ o: get('Sun'), D: 38 * LY * wide(), dir: dirOf(st.az, .4) }), galaxy: () => ({ o: get('Sagittarius A*'), D: 1.5e5 * LY * wide(), dir: norm([-.35, -.72, .62]) }) };

export function save() { return { o: st.focus, D: st.D, az: st.az, el: st.el, pan: st.pan.slice() }; }
export function fly(o, to = {}, { push = true, instant = false } = {}) {
  if (!P(o)) return false; const f = to.D ? { D: to.D, dir: to.dir || st.dir } : frameFor(o);
  if (push && st.focus) { st.hist.push(save()); if (st.hist.length > 40) st.hist.shift(); }
  const B = add(P(o), to.pan || [0, 0, 0]);
  if (instant || !st.focus) { st.focus = o; st.off = [0, 0, 0]; st.pan = to.pan || [0, 0, 0]; st.D = f.D; setDir(f.dir); st.flight = null; return true; }
  const A = sub(st.F, P(st.focus)), w0 = st.D, w1 = f.D, u1 = len(sub(B, st.F)), rho = 1.15, r2 = rho * rho;
  const fl = { from: st.focus, A, to: o, pan: to.pan || [0, 0, 0], w0, w1, d0: st.dir, d1: f.dir, s: 0, u1 };
  if (u1 < 1e-3 * Math.min(w0, w1)) { fl.pure = 1; fl.S = Math.abs(Math.log(w1 / w0)) / rho; }
  else {
    const b0 = (w1 * w1 - w0 * w0 + r2 * r2 * u1 * u1) / (2 * w0 * r2 * u1), b1 = (w1 * w1 - w0 * w0 - r2 * r2 * u1 * u1) / (2 * w1 * r2 * u1);
    fl.r0 = -Math.asinh(b0); fl.r1 = -Math.asinh(b1); fl.S = (fl.r1 - fl.r0) / rho; fl.rho = rho;
  }
  fl.T = clamp(1.1 + fl.S * .16, 1.4, 6.5); if (matchMedia('(prefers-reduced-motion:reduce)').matches) fl.T = .01;
  fl.t = 0; st.flight = fl; st.lz = 0; st.vaz = st.vel = 0; return true;
}
export function cancel() { // any touch interrupts, and you keep the view you have
  st.onland = null;  const f = st.flight; if (!f) return; const near = len(sub(st.F, P(f.to))) < len(sub(st.F, P(f.from))) || f.k > .5; st.focus = near ? f.to : f.from; st.pan = sub(st.F, P(st.focus)); st.off = [0, 0, 0]; setDir(st.dir); st.flight = null;
}
export function refocus(o) { if (o === st.focus || !P(o)) return; st.off = sub(st.F, P(o)); st.pan = [0, 0, 0]; st.focus = o; }
export function back() { const h = st.hist.pop(); if (h) fly(h.o, { D: h.D, dir: dirOf(h.az, h.el), pan: h.pan }, { push: false }); return !!h; }
export const zoom = (k, n) => { cancel(); st.lz += k; st.aim = k < 0 && n || null; };
export function rotate(dx, dy) { cancel(); const k = .0052; st.az -= dx * k; st.el = clamp(st.el + dy * k, -1.54, 1.54); st.vaz = -dx * k; st.vel = dy * k; }
export function panBy(dx, dy, h) { cancel(); const k = st.D * .8284 / h, r = norm(cross([0, 0, 1], st.dir)), u = cross(st.dir, r); st.pan = add(st.pan, add(mul(r, -dx * k), mul(u, dy * k))); }

export function step(dt, held) {
  const f = st.flight;
  if (f) {
    f.t += dt; const x = clamp(f.t / f.T, 0, 1), k = x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2; f.k = k; const a = add(P(f.from) || P(f.to), f.A), b = add(P(f.to), f.pan);
    let g, D; if (f.pure) { D = f.w0 * (f.w1 / f.w0) ** k; g = k; }
    else { const s = k * f.S, c = Math.cosh(f.r0); D = f.w0 * c / Math.cosh(f.rho * s + f.r0); const q = f.w0 / (f.rho * f.rho) * (c * Math.tanh(f.rho * s + f.r0) - Math.sinh(f.r0)); g = clamp(q / f.u1, 0, 1);
      // measured from the far end the numbers stay exact when landing on something tiny
      if (g > .5) { const s2 = (1 - k) * f.S, c1 = Math.cosh(f.r1); g = 1 - clamp(f.w1 / (f.rho * f.rho) * (Math.sinh(f.r1) - c1 * Math.tanh(-f.rho * s2 + f.r1)) / f.u1, 0, 1); f.rest = f.w1 / (f.rho * f.rho) * (Math.sinh(f.r1) - c1 * Math.tanh(-f.rho * s2 + f.r1)); D = f.w1 * c1 / Math.cosh(-f.rho * s2 + f.r1); } else f.rest = null; }
    if (f.rest != null) { const v = norm(sub(a, b)); st.F = add(b, mul(v, Math.max(f.rest, 0))); } else st.F = add(mul(a, 1 - g), mul(b, g));
    const kd = clamp(k * 1.05, 0, 1), an = Math.acos(clamp(dot(f.d0, f.d1), -1, 1)); st.dir = an < .01 ? f.d1 : norm(add(mul(f.d0, Math.sin((1 - kd) * an)), mul(f.d1, Math.sin(kd * an)))); st.D = D;
    if (x >= 1) { st.focus = f.to; st.pan = f.pan.slice(); st.off = [0, 0, 0]; st.D = f.w1; setDir(f.d1); st.flight = null; st.F = b; const h = st.onland; st.onland = null; h?.(); }
    return;
  }
  const o = st.focus; let base = P(o); if (!base) { const up = o.parent && P(o.parent) ? o.parent : get('Sun'); st.focus = up; base = P(up); st.pan = [0, 0, 0]; st.D = Math.max(st.D, up.r * 5); }
  // zoom glides, and slows as you near a surface
  const z = st.lz * (1 - Math.exp(-dt * 9)); st.lz -= z;
  if (z < 0 && st.aim) { const d = dirOf(st.az, st.el), a = Math.acos(clamp(dot(d, st.aim), -1, 1)), k = 1 - Math.exp(z); if (a > 1e-4) setDir(norm(add(mul(d, Math.sin((1 - k) * a)), mul(st.aim, Math.sin(k * a))))); } const surf = st.focus.kind === 'site' || st.focus.span ? 0 : st.focus.r, lo = st.focus.span ? st.focus.span / 1000 * .7 : st.focus.kind === 'site' ? st.focus.parent.r * .06 : st.focus.r * 1.12;
  let h = Math.max(st.D - surf, lo * .01) * Math.exp(z); st.D = clamp(surf + h, Math.max(lo, surf + surf * .12), MAXD); if (st.focus.name === 'Earth' && z < 0 && st.D < st.focus.r * 1.17) st.low?.(); if (st.D <= lo * 1.001 && st.lz < 0) st.lz = 0;
  if (!held) { st.az += st.vaz; st.el = clamp(st.el + st.vel, -1.54, 1.54); const k = Math.exp(-dt * 5); st.vaz *= k; st.vel *= k; }
  st.off = mul(st.off, Math.exp(-dt * 5)); st.dir = dirOf(st.az, st.el); st.F = add(add(P(st.focus), st.off), st.pan);
  // zooming out hands you over to the bigger thing you are leaving
  const par = st.focus.parent; if (par && P(par) && st.D > 25 * len(sub(P(st.focus), P(par))) && z > 0) refocus(par);
  if (len(st.pan) > st.D * 40) st.pan = mul(st.pan, .9);
}
export function place(o, D, dir) { st.flight = null; st.onland = null; st.focus = o; st.D = D; st.off = [0, 0, 0]; st.pan = [0, 0, 0]; st.lz = 0; st.vaz = st.vel = 0; setDir(dir); st.dir = dirOf(st.az, st.el); st.F = P(o); }
