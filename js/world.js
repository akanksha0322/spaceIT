// Everything that exists, and where it is at a given time.
import * as A from 'astronomy-engine';
import { json2satrec, propagate } from 'satellite.js';
import { AU, LY, DAY, rad, add, sub, mul, cross, norm, eq2ecl, radec, kepler, onEllipse, orbitNormal, track, hash } from './math.js';
import { about } from './purpose.js';
import { PLANETS, MOONS, SMALL, CRAFT, SITES, STATIONS, NOTABLE, KINDS, HIDDEN, STAR_TEXT } from './catalogue.js';

export const W = { t: Date.now(), jd: 0, stamp: 0, all: [], byId: {}, sats: [], tracks: {}, time: null, satsUpdated: 0 };
const slug = s => s.toLowerCase().replace(/[’'*()]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function reg(o) {
  o.id ??= slug(o.name); if (W.byId[o.id]) o.id += '-' + o.kind; W.byId[o.id] = o; W.all.push(o); return o;
}
export function setTime(t) {
  if (t === W.t && W.time) return;
  W.t = t; W.jd = t / DAY + 2440587.5; W.jdt = W.jd + 69.2 / 86400; // JPL tables run on dynamical time, 69 s ahead of clocks
  W.time = A.MakeTime(new Date(t)); W.stamp++;
}
// absolute position in km, or null when it is unknown at this date
export function P(o) {
  if (o.st === W.stamp) return o.P;
  o.st = W.stamp; const l = o.loc ? o.loc() : [0, 0, 0], b = o.parent ? P(o.parent) : [0, 0, 0];
  return o.P = l && b ? add(b, l) : null;
}
const V = v => mul(eq2ecl([v.x, v.y, v.z]), AU);

// of-date equator -> ecliptic J2000, for Earth's spin and satellite positions
let eqdStamp = -1, eqd;
function EQD() {
  if (eqdStamp < 0 || Math.abs(W.jd - eqdStamp) > .5) { eqd = A.Rotation_EQD_EQJ(W.time).rot; eqdStamp = W.jd; }
  return eqd;
}
const fromEQD = v => { const m = EQD(); return eq2ecl([0, 1, 2].map(i => m[0][i] * v[0] + m[1][i] * v[1] + m[2][i] * v[2])); };

// [prime meridian, north pole, 90 degrees east] as ecliptic unit vectors
export function basis(o) {
  if (o.bst === W.stamp) return o.B;
  o.bst = W.stamp; let pm, n;
  if (o.name === 'Earth') {
    const g = A.SiderealTime(W.time) * 15 * rad; n = fromEQD([0, 0, 1]); pm = fromEQD([Math.cos(g), Math.sin(g), 0]);
  } else if (o.axis) {
    const r = A.RotationAxis(o.axis, W.time); n = norm(eq2ecl([r.north.x, r.north.y, r.north.z]));
    const z = eq2ecl([0, 0, 1]), q = norm(cross(z, n)), m = cross(n, q), w = r.spin * rad;
    pm = add(mul(q, Math.cos(w)), mul(m, Math.sin(w)));
  } else if (o.locked) {
    P(o); const l = norm(mul(o.loc(), -1)), h = o.normal ? o.normal() : [0, 0, 1];
    const e = norm(cross(h, l)); n = norm(cross(l, e)); pm = l;
  } else {
    n = o.pole || [0, 0, 1]; const q = norm(cross(Math.abs(n[2]) > .99 ? [0, 1, 0] : [0, 0, 1], n)), m = cross(n, q), w = 2 * Math.PI * ((W.jd - 2451545) / (o.rot || 1) % 1);
    pm = add(mul(q, Math.cos(w)), mul(m, Math.sin(w)));
  }
  return o.B = [pm, n, cross(n, pm)];
}

const N = {}; export const get = n => N[n];
const near = (o, own) => () => { // close to a planet, use the finer planet-relative data
  for (const f of o.fly || []) { const q = track(f, W.jdt); if (q) { o.now = f; const b = add(P(f.at), q); return o.parent ? sub(b, P(o.parent)) : b; } }
  o.now = null; return own();
};
export function build(el, tracks, flybys = []) {
  const sun = N.Sun = reg({ name: 'Sun', kind: 'star', type: 'Star', r: 695700, color: '#ffd9a0', axis: 'Sun', tex: 'sun', sun: 1, teff: 5772,
    text: 'Our star. It holds 99.8% of all the mass in the Solar System, and its light takes about 8 minutes to reach us.', look: 'Real solar map with a drawn glow. The surface is not live.' });
  for (const [name, r, mass, rot, yr, g, moons, ob, color, type, text, look] of PLANETS)
    N[name] = reg({ name, kind: 'planet', type, r, mass, rot, yr, g, moons, ob, color, text, look, parent: sun, axis: name, tex: name.toLowerCase(), period: yr * 365.25636, loc: () => V(A.HelioVector(name, W.time)) });
  N.Moon = reg({ name: 'Moon', kind: 'moon', type: 'Moon of Earth', r: 1737.4, color: '#cfccc6', parent: N.Earth, axis: 'Moon', tex: 'moon', period: 27.321661, loc: () => V(A.GeoMoon(W.time)),
    text: 'The only other world people have walked on. Twelve astronauts landed between 1969 and 1972.', look: 'Real NASA map. The Moon always keeps this face towards Earth.' });
  for (const [name, r, type, rot, tex, color, text, real] of SMALL) {
    const e = el.bodies[name]; if (!e) continue;
    N[name] = reg({ name, kind: type.startsWith('Dwarf') ? 'dwarf' : type === 'Comet' ? 'comet' : 'asteroid', type, r, rot, tex, color, text, real, parent: sun, el: e, period: 360 / e.n,
      axis: name === 'Pluto' ? 'Pluto' : null, stretch: name === 'Haumea' ? [1.5, .72, 1.05] : null, loc: () => kepler(e, W.jdt) });
  }
  const gal = { Io: 'io', Europa: 'europa', Ganymede: 'ganymede', Callisto: 'callisto' }; let gs = -1, gm;
  const JM = () => { if (gs !== W.stamp) { gm = A.JupiterMoons(W.time); gs = W.stamp; } return gm; };
  for (const [name, r, par, per, tex, text] of MOONS) {
    const e = { ...el.moons[name] }; if (per) e.n = 360 / per;
    const g = gal[name];
    N[name] = reg({ name, kind: 'moon', type: 'Moon of ' + par, r, tex, text, color: '#cfc8bd', parent: N[par], locked: 1, period: 360 / e.n, el: e,
      loc: g ? () => V(JM()[g]) : () => kepler(e, W.jdt), normal: () => orbitNormal(e) });
  }
  for (const [n, ref, jd, step, p] of tracks) W.tracks[n] = { ref: ref === 'earth' ? N.Earth : sun, jd, step, p };
  for (const [name, agency, status, model, span, text] of CRAFT) {
    const tr = W.tracks[name], or = el.orbiters[name], o = { name, kind: 'craft', type: 'Spacecraft', agency, status, model, span, r: span / 2000, text, color: status === 'Ended' ? '#8a93a6' : '#9fc0ff' };
    if (or) Object.assign(o, { parent: N[{ mars: 'Mars', moon: 'Moon', jupiter: 'Jupiter', mercury: 'Mercury' }[or.parent]], el: or, orbiter: 1 });
    // near a flyby or arrival the craft belongs to a planet; before that it follows its track around the Sun
    const inOrbit = () => or && Math.abs(W.jd - or.jd) < (name === 'Juno' ? 60 : 30);
    o.loc = () => {
      if (inOrbit()) return kepler(or, W.jdt);
      const p = tr && track(tr, W.jdt); if (!p) return null;
      return o.parent && o.parent !== tr.ref ? sub(add(p, P(tr.ref)), P(o.parent)) : p;
    };
    if (!or) o.parent = tr.ref;
    N[name] = reg(o);
  }
  const tw = N.Kamooalewa; if (tw) N['Tianwen-2'] = reg({ name: 'Tianwen-2', kind: 'craft', type: 'Spacecraft', agency: 'CNSA', status: 'Active', span: 18, r: .009, color: '#9fc0ff', parent: tw, loc: () => [.3, .1, .1],
    text: 'China’s asteroid sample mission. It collected its first samples from Kamo’oalewa on 5 December 2026. JPL has no track for it, so it is drawn at the asteroid.' });
  for (const [body, name, lat, lon, type, text, model] of SITES) {
    const b = N[body], f = lat * rad, l = lon * rad, s = { name, kind: 'site', type, text, model, lat, lon, parent: b, r: b.r * .02, color: type.includes('Shuttle') ? '#ffd27a' : '#ffffff' };
    s.normal = () => { const [p, n, e] = basis(b); return add(add(mul(p, Math.cos(f) * Math.cos(l)), mul(n, Math.sin(f))), mul(e, Math.cos(f) * Math.sin(l))); };
    s.loc = () => mul(s.normal(), b.r); N[name] = reg(s);
  }
  for (const [n, at, jd, step, p] of flybys) { const o = N[n]; if (!o.fly) { o.fly = []; o.loc = near(o, o.loc); } o.fly.push({ at: N[at], jd, step, p }); }
  for (const [name, type, par, text, src] of HIDDEN) reg({ name, kind: 'hidden', type, text, src, parent: N[par], nopos: 1, loc: () => null });
  return N;
}

// ---- satellites
export function addSats(rows) {
  W.sats = rows.map(([name, norad, ep, mm, e, i, om, w, ma, b]) => ({ name, norad, ep: ep * 1000, mm, e, i, om, w, ma, b, rec: null }));
  const by = {}; W.sats.forEach(s => by[s.norad] = s); W.satBy = by; W.satsUpdated = midEpoch();
  for (const [norad, name, type, model, span, text, src, facts] of STATIONS) {
    const s = by[norad]; if (!s) continue;
    s.obj = N[name] = reg({ name, kind: 'station', type, model, span, r: span / 2000, text, src, facts, sat: s, color: '#8fe3ff', parent: N.Earth, loc: () => satPos(s) });
  }
  for (const [norad, name, type, model, span, text, note] of NOTABLE) {
    const s = by[norad]; if (!s) continue;
    s.obj = N[name] = reg({ name, kind: 'station', minor: 1, type, model, span, r: span / 2000, text, note, src: ['ct', 'models'], alt: [s.name], sat: s, color: '#8fe3ff', parent: N.Earth, loc: () => satPos(s) });
  }
}
const midEpoch = () => { const e = W.sats.map(s => s.ep).sort((a, b) => a - b); return e[e.length >> 1]; };
export function refreshSats(rows) { // newer elements, same objects
  let n = 0;
  for (const r of rows) {
    const s = W.satBy?.[r.NORAD_CAT_ID]; if (!s) continue; const ep = Date.parse(r.EPOCH.replace(/Z?$/, 'Z')); if (!(ep > s.ep)) continue;
    Object.assign(s, { ep, mm: +r.MEAN_MOTION, e: +r.ECCENTRICITY, i: +r.INCLINATION, om: +r.RA_OF_ASC_NODE, w: +r.ARG_OF_PERICENTER, ma: +r.MEAN_ANOMALY, b: +r.BSTAR, rec: null }); n++;
    
  }
  W.satsUpdated = midEpoch(); return n;
}
// a whole new list: update what we know, add what was launched since, drop what has come down
export function mergeSats(rows) {
  const seen = new Set(); let add = 0; for (const [name, norad, ep, mm, e, i, om, w, ma, b] of rows) { seen.add(norad); const s = W.satBy[norad], q = { ep: ep * 1000, mm, e, i, om, w, ma, b, rec: null }; if (!s) { W.sats.push(W.satBy[norad] = { name, norad, ...q }); add++; } else { s.name = name; if (q.ep > s.ep) Object.assign(s, q); } }
  W.sats = W.sats.filter(s => seen.has(s.norad) || s.obj); W.satsUpdated = midEpoch(); return add;
}
export const satRec = s => rec(s);
const rec = s => s.rec ||= json2satrec({ OBJECT_NAME: s.name, OBJECT_ID: '', EPOCH: new Date(s.ep).toISOString().replace('Z', ''), MEAN_MOTION: s.mm, ECCENTRICITY: s.e, INCLINATION: s.i, RA_OF_ASC_NODE: s.om, ARG_OF_PERICENTER: s.w, MEAN_ANOMALY: s.ma,
  EPHEMERIS_TYPE: 0, CLASSIFICATION_TYPE: 'U', NORAD_CAT_ID: s.norad, ELEMENT_SET_NO: 999, REV_AT_EPOCH: 1, BSTAR: s.b, MEAN_MOTION_DOT: 0, MEAN_MOTION_DDOT: 0 });
export const satsValid = () => Math.abs(W.t - W.satsUpdated) < 21 * DAY;
export function satState(s) {
  if (!satsValid()) return null;
  let r; try { r = propagate(rec(s), new Date(W.t)); } catch { return null; }
  if (!r || !r.position || !isFinite(r.position.x)) return null;
  return [fromEQD([r.position.x, r.position.y, r.position.z]), fromEQD([r.velocity.x, r.velocity.y, r.velocity.z])];
}
export const satPos = s => satState(s)?.[0] ?? null;
export function satObj(s) {
  if (s.obj) return s.obj; const k = KINDS.find(k => k[0].test(s.name)), geo = s.mm > .9 && s.mm < 1.1;
  const a = about(s), [, , model, span, , note] = k || [0, 0, '@box', geo ? 25 : 8], type = k ? k[1] : a.type, text = k?.[4] || a.text;
  return s.obj = reg({ name: s.name, kind: 'sat', type, model, span, r: span / 2000, text, note, id: 'sat-' + s.norad, sat: s, color: '#8fe3ff', parent: N.Earth, loc: () => satPos(s), src: model[0] === '@' ? ['ct'] : ['ct', 'models'] });
}

// ---- stars, exoplanets, black holes
export const S = { stars: null, names: [], hosts: [], hostBy: {}, planets: [], bh: [] };
export function addStars(chunks, names) {
  S.stars = Float32Array.from(chunks.flat());
  S.names = names.map(([name, i, sp, ly, mag, lum, alt]) => {
    const p = [0, 1, 2].map(k => S.stars[i * 5 + k] * LY), ci = S.stars[i * 5 + 4], teff = Math.round(4600 * (1 / (.92 * ci + 1.7) + 1 / (.92 * ci + .62)));
    const dwarf = /^D|^d?A?DA/.test(sp) && !/^d[MKGF]/.test(sp), rs = dwarf ? .0125 : Math.sqrt(Math.max(lum, 1e-5)) / (teff / 5772) ** 2;
    return N[name] = reg({ name, kind: 'star', type: 'Star', sp, ly, mag, lum, alt, teff, rs, r: 695700 * Math.min(rs, 1500), color: ci < 0 ? '#a9c4ff' : ci < .4 ? '#dbe6ff' : ci < .8 ? '#fff4dc' : ci < 1.3 ? '#ffd9a3' : '#ffb27d', pos: p, loc: () => p, src: ['hyg'], text: STAR_TEXT[name] || '', mags: S.stars[i * 5 + 3] });
  });
}
const kindOf = (r, m, t) => {
  const c = r != null ? (r <= 1.25 ? 0 : r <= 2 ? 1 : r <= 6 ? 2 : 3) : m != null ? (m < 2 ? 0 : m < 10 ? 1 : m < 60 ? 2 : 3) : 3;
  return [['Earth-sized rocky planet', 'Super-Earth', 'Neptune-like planet', 'Gas giant'][c], c];
};
export function addExo(rows) {
  const near = S.names;
  for (const [name, host, ra, dec, ly, re, me, per, au, yr, how, teq, ins, teff, rs, fac, pub, cb] of rows) {
    const y = (W.exo ||= { n: rows.length, y: {} }).y; y[yr] = (y[yr] || 0) + 1; if (ly == null) continue;
    let h = S.hostBy[host];
    if (!h) {
      const p = radec(ra, dec, ly * LY); // reuse a named catalogue star if it is the same one
      const m = near.find(s => Math.abs(s.ly - ly) < .06 * ly + .1 && Math.hypot(...sub(s.pos, p)) < .02 * ly * LY + .05 * LY);
      h = m || reg({ name: host, kind: 'star', type: 'Star with planets', ly, teff: teff || 5000, rs: rs || 1, r: 695700 * (rs || 1), color: '#fff', pos: p, loc: () => p, src: ['exo'], text: '', host: 1 });
      if (teff) h.teff = teff; if (rs) { h.rs = rs; h.r = 695700 * rs; }
      h.planets = []; S.hostBy[host] = h; S.hosts.push(h);
    }
    const [type, cls] = kindOf(re, me), t = teq ?? (ins ? Math.round(278 * ins ** .25) : null), rr = re ?? [1, 1.6, 3.8, 11.5][cls];
    const a = au ?? (per ? ((per / 365.25) ** 2) ** (1 / 3) : 1), ph = hash(name) * 360;
    const e = { a: a * AU, e: 0, i: 8, om: 40, w: 0, ma: ph, jd: 2461397.5, n: 360 / (per || a ** 1.5 * 365.25) };
    const o = reg({ name, kind: 'exo', type, cls, ly, re, me, per, au, yr, how, teq: t, teqGiven: teq != null, ins, fac, pub, cb, r: rr * 6371, color: '#c9b6ff', parent: h, el: e, period: 360 / e.n, src: ['exo'], loc: () => kepler(e, W.jdt), rot: 1 + hash(name + 'r') * 2, seed: hash(name) * 50, text: '' });
    h.planets.push(o); S.planets.push(o);
  }
  for (const h of S.hosts) h.planets.sort((a, b) => a.el.a - b.el.a);
}
export function addBH(rows) {
  for (const [name, ra, dec, ly, m, ms, alt, mate, yr, kind] of rows) {
    const p = radec(ra, dec, ly * LY);
    S.bh.push(N[name] = reg({ name: name.replace('*', '*'), kind: 'bh', type: kind === 2 ? 'Supermassive black hole' : 'Black hole', ly, m, ms, alt: alt ? alt.split(';') : [], mate, yr, r: 2.953 * m, color: '#ffb27a', pos: p, loc: () => p, src: ['bh'],
      text: kind === 2 ? 'The giant black hole at the centre of our galaxy. The Event Horizon Telescope released the first image of its shadow in 2022.' : 'The collapsed core of a dead star. Nothing that crosses its edge, not even light, can get out.' }));
  }
}

// closed orbit line in km around the parent
export function orbitPoints(o, n = 360) {
  if (o.el && o.name !== 'Pluto' || o.el) { const out = []; for (let k = 0; k <= n; k++) out.push(onEllipse(o.el, o.el.e > .8 ? 2 * Math.PI * k / n : 2 * Math.PI * k / n)); return out; }
  const keep = W.t, out = []; for (let k = 0; k <= n; k++) { setTime(keep + o.period * DAY * k / n); out.push(o.loc()); } setTime(keep); W.stamp++; return out;
}
