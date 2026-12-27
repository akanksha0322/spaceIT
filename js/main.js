import { AU, LY, C, DAY, add, sub, mul, len, dot, cross, norm, clamp, fmtKm, fmtTime, nf } from './math.js';
import { W, S, P, get, build, setTime, addSats, refreshSats, mergeSats, addStars, addExo, addBH, satsValid, satState, satObj } from './world.js';
import * as G from './render.js';
import { st, fly, step, zoom, rotate, panBy, cancel, back, refocus, frameFor, SYSTEM, setWide, place } from './nav.js';
import * as Dive from './dive.js';
import { street, setHooks, enter, flyTo, leave, zoomBy, cities, address, altOf, reach, goWalk, tryKey } from './street.js';
import * as Places from './places.js';
import { INSIDE, ISRC, profile } from './interiors.js';
import { search, LISTS, dirty } from './search.js';
import { SRC } from './catalogue.js';
import * as Snd from './sound.js';
import * as Sky from './overhead.js';
import * as Launch from './launches.js';
import * as Exo from './exo-panel.js';
import * as Memo from './memo.js';
import { about, GROUPS } from './purpose.js';

const $ = id => document.getElementById(id), stage = $('stage'), canvas = $('view');
const load = async p => { const r = window.SPACEIT_DATA?.[p]; return r || (await fetch(p)).json(); };
const phone = () => innerWidth <= 820;
const el = (t, a = {}, ...kids) => { const e = document.createElement(t); for (const k in a) k === 'on' ? e.addEventListener('click', a[k]) : k === 'text' ? e.textContent = a[k] : k in e && k !== 'style' ? e[k] = a[k] : e.setAttribute(k, a[k]); e.append(...kids.filter(k => k != null)); return e; };
let ready = false, sel = null, hover = null, live = true, playing = true, toastT;
function toast(s) { $('toast').textContent = s; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, 4200); }
const prog = (p, t) => { $('load-b').style.width = p + '%'; if (t) $('load-t').textContent = t; };

// ---- start
async function start() {
  try { G.init(canvas); } catch { $('load-t').textContent = 'This browser has 3D graphics turned off, so the map can’t draw.'; return; }
  setTime(Date.now()); prog(12);
  const [els, tracks, starsD, names, flybys] = await Promise.all([load('data/elements.json'), load('data/tracks.json'), load('data/stars.json'), load('data/star-names.json'), load('data/flybys.json')]);
  prog(55); build(els, tracks, flybys); addStars(starsD, names); addBH(els.blackHoles); G.buildSky(); G.buildStars(); size();
  const h = decodeURIComponent(location.hash.slice(1)), o = W.byId[h];
  setWide(() => Math.max(1, .95 / Math.min(innerWidth / innerHeight, 1.4)) * (phone() ? 1.05 : 1));
  fly(get('Earth'), {}, { instant: true }); if (o && !o.nopos && o !== get('Earth')) fly(o, {}, { instant: true });
  if (!o) st.D *= 1.15; prog(80); crumbs(); ready = true; last = performance.now(); requestAnimationFrame(loop);
  setTimeout(() => { $('load').classList.add('gone'); setTimeout(() => $('load').remove(), 800); }, 350); if (o) open(o);
  // the heavier catalogues arrive after the first view is up
  load('data/satellites.json').then(r => { addSats(r); G.buildSats(); dirty(); if (!o && h) late(h); live && refresh(); }).catch(() => toast('Satellite data didn’t load.'));
  load('data/belts.json').then(G.buildBelts).catch(() => { });
  load('data/borders.json').then(G.buildBorders).catch(() => { });
  Launch.load(() => load('data/launches.json'), () => { if (!$('panel').hidden && pk === 'launches' && !$('panel').querySelector('.next, .back')) Launch.panel(); });
  Launch.quick(Launch.LIVE + 'exoplanets.json').catch(() => load('data/exoplanets.json')).then(r => { addExo(r); Exo.ready(); G.buildHosts(); dirty(); if (!o && h) late(h); }).catch(() => toast('Exoplanet data didn’t load.'));
}
let lateDone; const late = h => { const o = W.byId[h]; if (o && !lateDone && !o.nopos) { lateDone = 1; go(o); } };
// fresh orbits straight from CelesTrak where the browser allows it. The built-in copy is used otherwise.
async function refresh() {
  try { mergeSats(await Launch.quick(Launch.LIVE + 'satellites.json', 25000)); G.buildSats(); dirty(); } catch { }
  if (Date.now() - W.satsUpdated < 6 * 36e5) return;
  try { const r = await fetch('https://celestrak.org/NORAD/elements/gp.php?GROUP=stations&FORMAT=json'); refreshSats(await r.json()); } catch { }
}

// ---- loop
let last = 0, uiT = 0, sndT = 0, held = false, hush = 0, gOn = false; const RATES = [1, 60, 600, 3600, 21600, DAY / 1000, 604800, 2592000, 31557600]; let ri = 0, sign = 1;
const TMIN = Date.UTC(1960, 0, 1), TMAX = Date.UTC(2050, 11, 31);
function loop(now) {
  const dt = Math.min((now - last) / 1000, .1); last = now;
  if (live) setTime(Date.now()); else if (playing) { const t = clamp(W.t + dt * 1000 * RATES[ri] * sign, TMIN, TMAX); if (t === TMIN || t === TMAX) { playing = false; timeUI(); } setTime(t); }
  st.rate = live ? 1 : playing ? RATES[ri] * sign : 0; Dive.tick(dt); hush = Dive.dive.on || street.on ? hush + dt : 0; if (now - sndT > 140) { sndT = now; const dv = Dive.dive.on && Dive.state(); Snd.tick({ flight: st.flight, focus: st.focus, dive: !!dv, depth: dv ? clamp(dv.u / dv.n, 0, 1) : 0, street: street.on, km: street.on ? altOf() : 0 }); }
  if (hush > .8 || gOn) return requestAnimationFrame(loop);
  step(dt, held); G.frame(st, dt); labels(); const cu = G.cutState(); if (cu && !st.flight && st.focus !== cu.o) G.setCut(null);
  if (now - uiT > 120) {  uiT = now; timeText(); scaleText(); liveFacts(); if (st.D !== cD || st.focus !== cF) crumbs(); }
  requestAnimationFrame(loop);
}
Memo.start(() => ready && !Dive.dive.on && !Dive.dive.busy && !street.busy && !document.body.classList.contains('walking') && !document.querySelector('dialog[open]') && !(phone() && !$('panel').hidden) && $('results').hidden);
window.SPACEIT = { Memo, Launch, Exo, exo: i => Exo.panel(LX, i), satCount: () => satCount(), LX: () => LX, Snd, Sky, about, sky: p => { skyPanel(p); }, who: () => { whoPanel(); }, st, W, S, G, get, fly, setTime, go: n => go(get(n)), Dive, street, visit: p => visit(p), jumpIn: n => jumpIn(get(n)), slice: n => slice(get(n)), pickLayer, moment: i => moment(MOMENTS[i]), adv: ms => setTime(W.t + ms), tick: dt => { Dive.tick(dt); step(dt, false); G.frame(st, dt); labels(); timeText(); scaleText(); liveFacts(); crumbs(); }, stop: () => { loop = () => { }; }, pause: t => { live = false; playing = false; setTime(t); timeUI(); }, open: o => open(o) };

// ---- layout
function size() { document.body.classList.toggle('open', !$('panel').hidden); const w = innerWidth, h = innerHeight, on = !$('panel').hidden; G.resize(w, h, on && !phone() ? 180 : 0, on && phone() ? Math.round(h * .2) : 0); }
addEventListener('resize', () => { if (get('Sun')) size(); });

// ---- labels and picking
const pool = []; let marks = [], towns = [], townT = 0;
function labels() {
  const out = [], { D, camKm } = G.cam(), L = G.layers, foc = st.focus, far = len(camKm), E = get('Earth');
  const push = (o, p, pr, cls = '', r = 0) => { const s = G.project(p); if (!s || s[0] < -20 || s[0] > G.R.w + 20 || s[1] < -20 || s[1] > G.R.h + 20) return; out.push({ o, x: s[0], y: s[1], pr: o === sel ? pr + 500 : o === hover ? pr + 400 : pr, cls, r }); };
  const block = [foc, foc.parent].filter(b => b && b.r > 50 && b.kind !== 'site');
  const hid = (p, me) => block.some(b => b !== me && b.rpx > 4 && G.hiddenBy(p, b));
  for (const o of G.shown) {
    const k = o.kind, big = o.rpx > 40; if (o === foc && (big || k === 'bh') && !st.flight) continue; const p = P(o); if (hid(p, o)) continue;
    const base = { star: 100, planet: 95, dwarf: 40, moon: 30 + Math.min(o.r / 150, 18), comet: 22, asteroid: 20, exo: 60, bh: 90 }[k];
    if (['asteroid', 'comet', 'dwarf'].includes(k) && o !== sel && o !== foc && (D < 4e7 && o.dist > 40 * D || k !== 'dwarf' && D > 2.5e9)) continue; push(o, p, base, o.rpx > 5 ? 'none' : '', o.rpx);
  }
  if (far < 3e4 * AU) {
    if (L.craft) for (const o of W.all) {
      const k = o.kind; if (k !== 'craft' && k !== 'station' && !(k === 'sat' && (o === sel || o === foc))) continue; if (o === foc && D < o.r * 60) continue;
      const p = P(o); if (!p) continue; const ds = len(sub(p, camKm)); if (D < 4e6 && ds > 60 * D && !o.now && o !== sel && o !== foc) continue; const par = o.parent, sep = par ? G.pxOf(len(sub(p, P(par))), ds) : 99;
      if (o !== sel && (sep < 14 || (o.status === 'Ended' && D > 1e6 && !o.orbiter && D > 3e10) || (k === 'station' && D < 60 && o !== foc) || (o.minor && G.R.bigSats && !o.big && o !== foc))) continue; if (hid(p, o)) continue;
      push(o, p, k === 'station' ? o.minor ? 46 : 85 : o.status === 'Ended' ? 14 : o.orbiter ? 34 : 38, 'ring');
    }
    if (L.sites) for (const o of W.all) if (o.kind === 'site' && o.parent.rpx > 90) { const p = P(o), n = o.normal(); if (dot(n, norm(sub(camKm, p))) < .06) continue; if (o === foc && o.model && D < o.parent.r * .75) continue; push(o, p, o.type === 'Space Shuttle' ? 60 : o.model ? 58 : o.type.includes('Crewed') ? 52 : 32, o.type === 'Space Shuttle' ? 'ring' : ''); }
  } else {
    if (!G.shown.includes(get('Sun'))) push(get('Sun'), [0, 0, 0], 200);
  }
  if (far > .3 * LY || D > .2 * LY) {
    const fl = mul(camKm, 1 / LY);
    if (L.stars && far < 9000 * LY) for (const o of S.names) { if (G.shown.includes(o) || foc.rpx > 25 && hid(o.pos, o)) continue; const d = len(sub(o.pos, camKm)) / LY, v = o.mags + 5 * Math.log10(d / 32.6156); const near = 26 - d * .5; const pr = Math.max(48 - v * 7, near + (o.name.startsWith('Gliese') || o.name.startsWith('GJ') ? -14 : 8)); if (pr > 12 || o === sel) push(o, o.pos, pr); }
    if (L.exo && D < 60 * LY) for (const o of S.hosts) { if (!o.host || G.shown.includes(o)) continue; const d = len(sub(o.pos, G.cam().F)); if (d < 20 * LY || o === sel) push(o, o.pos, 16 - d / LY * .4); }
    if (L.bh) for (const o of S.bh) if (!G.shown.includes(o) && (D > 150 * LY || o === sel)) push(o, o.pos, o.m > 1e5 ? 150 : 45 - o.ly / 1000, 'ring');
  } else if (L.stars && D > 3e10) for (const o of S.names) if (o.mag < 1.3) push(o, o.pos, 8 - o.mag, 'none');
  if (L.labels && foc.r > 0 && (foc === E || foc.parent === E && foc.kind === 'site') && len(sub(camKm, P(E))) < E.r * 1.75) {
    Places.load().catch(() => { }); const now = performance.now(); if (now - townT > 260) { townT = now; const h = len(sub(camKm, P(E))) - E.r; towns = Places.around(G.over(), clamp(h / E.r * .9, .05, .6), 90); } const [a, n, e] = basisE(), pe = P(E);
    towns.forEach((t, i) => { const q = add(add(mul(a, t.v[0]), mul(n, t.v[1])), mul(e, t.v[2])); if (dot(q, norm(sub(camKm, add(pe, mul(q, E.r))))) < .15) return; t.kind = 'town'; t.color = '#ffffff'; push(t, add(pe, mul(q, E.r)), 70 - i * .4); });
  }
  if (L.labels && (foc === E || foc.parent === E && foc.pin) && !G.cutState()) { // every country by name, the big ones first
    const h = len(sub(camKm, P(E))) / E.r; if (h < 7) { Places.load().catch(() => { }); const [a, n, e] = basisE(), pe = P(E), min = 2.3e5 * Math.max(0, h - 1.12) ** 2; for (const t of Places.countries()) { if (t.area < min) break; if (pinned === foc && foc.name === t.name) continue; const q = add(add(mul(a, t.v[0]), mul(n, t.v[1])), mul(e, t.v[2])), g = add(pe, mul(q, E.r)); if (dot(q, norm(sub(camKm, g))) < .2) continue; t.kind = 'town'; t.color = '#ffe3ad'; push(t, g, 78 + Math.log10(t.area), 'land'); } }
  }
  if (G.layers.pads && foc.r > 0 && (foc === E || foc.parent === E && foc.pin) && !G.cutState() && Math.abs(W.t - Date.now()) < 90 * DAY && len(sub(camKm, P(E))) < E.r * 14) { const [a, n, e] = basisE(), pe = P(E); for (const l of Launch.pads()) { const c = l.la / 57.29578, d = l.lo / 57.29578, q = l._v ||= [Math.cos(c) * Math.cos(d), Math.sin(c), Math.cos(c) * Math.sin(d)], w = add(add(mul(a, q[0]), mul(n, q[1])), mul(e, q[2])), g = add(pe, mul(w, E.r)); if (dot(w, norm(sub(camKm, g))) < .12) continue; const k = l._o ||= { kind: 'pad', color: '#ffb27a', l }; k.name = Launch.site(l) + ', ' + Launch.when(l, 1); push(k, g, pk === 'launches' ? 300 : 88, 'ring pad'); } }
  beams(push);
  const cu = G.cutState(); if (cu && cu.g.visible) { out.length = 0; for (const q of cu.pts) push({ name: q.l.name, color: '#ffffff', cut: q.i }, add(P(cu.o), q.p), q.i === cu.pts.length - 1 ? 400 : 300 - q.i); }
  out.sort((a, b) => b.pr - a.pr); marks = out; const used = [], max = phone() ? 24 : 46; let n = 0; const show = L.labels;
  for (const m of out) {
    if (n >= max) break; if (!show && m.o !== sel && m.o !== hover) { m.hide = 1; continue; } const w = m.o.name.length * 7.2 + 20, x0 = m.x - 8, y0 = m.y - 10; let hit = m.o !== sel && (m.y < 92 || m.y > G.R.h - (phone() ? 128 : 92)); if (!hit) for (const u of used) if (x0 < u[2] && x0 + w > u[0] && y0 < u[3] && y0 + 20 > u[1]) { hit = true; break; }
    if (hit) { m.hide = 1; continue; } used.push([x0, y0, x0 + w, y0 + 20]); let e = pool[n]; if (!e) { e = document.createElement('div'); $('labels').append(e); pool.push(e); }
    const c = 'lb ' + m.cls + (m.o === sel ? ' sel' : '') + (m.pr < 30 && m.o !== sel ? ' soft' : ''); if (e._c !== c) e.className = e._c = c; if (e._n !== m.o) { e.textContent = m.o.name; e._n = m.o; e.style.setProperty('--c', m.o.color === '#fff' ? '#dfe8ff' : m.o.color || '#fff'); }
    e.style.transform = `translate(${(m.x + (m.cls === 'none' ? Math.min(m.r * .75, 300) : 0)).toFixed(1)}px,${(m.y - 9 + (m.cls === 'none' ? Math.min(m.r * .4, 200) : 0)).toFixed(1)}px)`; e.hidden = false; n++;
  }
  for (let i = n; i < pool.length; i++) pool[i].hidden = true;
}
function pick(x, y, deep) {
  let best = null, bd = 1e9; for (const m of marks) { const d = Math.hypot(m.x - x, m.y - y), r = Math.max(m.r || 0, 0); let s = d < r ? d * .2 : d - r; const lw = m.hide ? 0 : m.o.name.length * 7 + 14, ox = m.cls === 'none' ? Math.min(m.r * .75, 300) : 0; if (x > m.x + ox - 4 && x < m.x + ox + lw && Math.abs(y - m.y - (ox ? Math.min(m.r * .4, 200) : 0)) < 11) s = Math.min(s, 3); if (s < 15 && s - m.pr * .02 < bd) { bd = s - m.pr * .02; best = m.o; } }
  if (deep && best?.stub) return satObj(best.stub);
  if (deep && !best && G.layers.sats) { const s = G.pickSat(x, y); if (s) best = satObj(s); }
  if (deep && !best && G.layers.exo && len(G.cam().camKm) > .5 * LY) { let d0 = 11; for (const h of S.hosts) { const s = G.project(h.pos); if (s) { const d = Math.hypot(s[0] - x, s[1] - y); if (d < d0) { d0 = d; best = h; } } } }
  if (deep && !best) { const f = st.focus, b = f.rpx > 20 ? f : f.parent?.rpx > 20 ? f.parent : null, s = b && G.project(P(b)); if (s && Math.hypot(s[0] - x, s[1] - y) < b.rpx) best = b; }
  return best;
}

// ---- selecting
export function go(o, how) {
  if (!o) return; if (Dive.dive.on) Dive.stop(); if (street.on || street.busy) leave(true); G.setCut(null); if (o.nopos) { open(o); if (o.parent && st.focus !== o.parent) fly(o.parent); return; }
  if (!P(o)) { toast(o.sat ? 'Satellite positions are only good close to today’s date. Press Live to come back.' : o.name + ' has no recorded position on this date.'); open(o); return; }
  open(o); fly(o, how); try { history.replaceState(null, '', '#' + o.id); } catch { }
}
let pk = null;
function close() { sel = null; sky = who = pk = null; $('panel').hidden = true; size(); }
const srcs = o => { if (o.src) return o.src; const k = o.kind; if (k === 'planet') return ['phys', 'moons', 'sss']; if (k === 'moon') return ['hz']; if (k === 'craft') return ['hz', 'deep', ...(o.model && o.model[0] !== '@' ? ['models'] : [])]; if (k === 'site') return o.type === 'Space Shuttle' ? ['shut', 'models'] : []; if (k === 'dwarf') return ['phys', 'hz']; return k === 'star' ? ['hz', 'sss'] : ['hz', 'sbdb']; };
function facts(o) {
  const f = [], a = (k, v) => v != null && v !== '' && f.push([k, v]);
  const days = d => { d = Math.abs(d); return d < 2 ? nf(d * 24, 1) + ' hours' : d < 900 ? nf(d, 1) + ' days' : nf(d / 365.25, d < 9000 ? 2 : 0) + ' years'; };
  if (o.agency) a('Agency', o.agency); if (o.status) a('Status', o.status);
  if (['planet', 'dwarf', 'asteroid', 'comet', 'moon'].includes(o.kind) || o.sun) { a('Diameter', fmtKm(o.r * 2)); if (o.kind === 'planet' && o.name !== 'Earth') a('Compared to Earth', nf(o.r / 6371.0084, 2) + ' × as wide'); }
  if (o.mass) a('Mass', o.mass.toFixed(o.mass < 1 ? 3 : 1) + ' × 10²⁴ kg'); if (o.g) a('Surface gravity', o.g.toFixed(1) + ' m/s²'); if (o.rot && o.kind !== 'exo') a('Spins once in', days(o.rot) + (o.rot < 0 ? ' (backwards)' : ''));
  if (o.period && !o.sun && o.kind !== 'exo') a('One orbit', days(o.period)); if (o.moons != null) a('Known moons', String(o.moons));
  if (o.kind === 'star' && !o.sun) { a('Distance', nf(o.ly, o.ly < 100 ? 2 : 0) + ' light-years'); a('Star class', o.sp); a('Surface temperature', 'about ' + nf(Math.round(o.teff / 50) * 50, 0) + ' °C'.replace('°C', 'K')); a('Size, estimated', nf(o.rs, o.rs < 1 ? 2 : 1) + ' × the Sun'); if (o.lum) a('Brightness, true', nf(o.lum, o.lum < 1 ? 4 : 1) + ' × the Sun'); if (o.mag != null) a('Brightness in our sky', 'magnitude ' + o.mag); if (o.alt?.length) a('Also called', o.alt.slice(0, 3).join(', ')); }
  if (o.kind === 'exo') { a('Distance', nf(o.ly, 1) + ' light-years'); a('Width', o.re != null ? nf(o.re, 2) + ' × Earth' : 'not measured'); a('Mass', o.me != null ? nf(o.me, 2) + ' × Earth' : 'not measured'); if (o.per) a('One year lasts', days(o.per)); if (o.teq) a('Estimated temperature', nf(o.teq - 273, 0) + ' °C' + (o.teqGiven ? '' : ' (worked out from starlight)')); a('Found', o.yr + ', ' + o.how.toLowerCase()); a('By', o.fac); }
  if (o.kind === 'bh') { a('Distance', nf(o.ly, 0) + ' light-years'); a('Mass', (o.m > 1e5 ? nf(o.m / 1e6, 2) + ' million' : o.ms) + ' × the Sun'); a('Width of the edge', fmtKm(o.r * 2)); if (o.mate) a('Companion star', o.mate); if (o.m < 1e5) a('Found', o.yr); }
  if (o.sat) { const s = o.sat, A = (398600.4418 / (s.mm * 2 * Math.PI / 86400) ** 2) ** (1 / 3); a('Orbit', nf(A * (1 - s.e) - 6378, 0) + ' to ' + nf(A * (1 + s.e) - 6378, 0) + ' km up'); a('Goes round in', nf(1440 / s.mm, 0) + ' minutes'); a('Tilt', nf(s.i, 1) + '°'); a('Catalogue no.', String(s.norad)); a('Orbit data from', new Date(s.ep).toISOString().slice(0, 10)); }
  if (o.facts) o.facts.forEach(x => a(...x)); if (o.kind === 'site') { a('On', o.parent.name); a('Location', nf(Math.abs(o.lat), 2) + '° ' + (o.lat < 0 ? 'S' : 'N') + ', ' + nf(Math.abs(o.lon), 2) + '° ' + (o.lon < 0 ? 'W' : 'E')); }
  return f;
}
function look(o) {
  if (o.kind === 'exo') return ['ill', 'Illustration.', ' Nobody has photographed this planet’s surface. This look is worked out from its size and temperature.'];
  if (o.kind === 'bh') return ['ill', 'Illustration.', o.m > 1e5 ? ' The shape is based on theory. The real 2022 image shows only a blurry ring.' : ' Real black holes this size are far too small to photograph. Not all have a bright disc.'];
  if (o.kind === 'star' && !o.sun) return ['ill', 'Illustration.', ' The colour is right for its temperature. The surface detail is made up.'];
  if (o.kind === 'craft' || o.kind === 'station' || o.kind === 'sat' || o.kind === 'site' && o.model) {
    if (o.nopos) return null; const m = o.model || '@box', own = m[0] === '@' || m === 'tiangong';
    if (m === '@box') return ['ill', 'Stand-in model.', ' The position is real. NASA has no 3D model of this one, so the shape is a generic satellite.'];
    if (own) return ['ill', 'Simplified model.', ' Real position. Drawn for spaceIT, because NASA has no 3D model of it. ' + (o.note || '')];
    if (o.note) return ['ill', 'NASA 3D model, close match.', ' ' + o.note]; return ['', 'NASA’s own 3D model.', o.kind === 'site' ? ' Shown much larger than life so you can see it.' : ' Real position. The way it is facing is approximate.'];
  }
  if (['dwarf', 'asteroid', 'comet', 'moon'].includes(o.kind) && !o.tex) return ['ill', 'Illustration.', ' There is no detailed map in spaceIT for this one yet, so the surface is made up.'];
  if (o.tex) return ['', o.name === 'Saturn' || o.name === 'Uranus' || o.name === 'Neptune' ? 'Map based on spacecraft images.' : 'Real imagery map.', ' ' + (o.look || 'Made from spacecraft photos.')]; return null;
}
let liveEls = null;
function open(o) {
  sel = o; sky = who = pk = null; const p = $('panel'); p.textContent = ''; p.classList.remove('big'); p.scrollTop = 0; closePops();
  p.append(el('button', { className: 'x', title: 'Close', on: close, innerHTML: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>' }), el('p', { className: 'k', text: o.type }), el('h1', { text: o.name }));
  if (o.text) p.append(el('p', { text: o.text }));
  const ck = Snd.clipFor(o); if (ck) p.append(listen(ck, o));
  if (INSIDE[o.name]) p.append(el('div', { className: 'acts' }, el('button', { className: 'main', text: 'Jump inside', on: () => jumpIn(o) }), el('button', { text: 'Slice it open', on: () => slice(o) })));
  if (street.can !== false && (o.name === 'Earth' || o.kind === 'site' && o.parent.name === 'Earth')) p.append(el('div', { className: 'acts' }, el('button', { text: o.name === 'Earth' ? 'Go down to the streets' : 'See it at street level', on: () => o.name === 'Earth' ? toStreet() : visit({ lat: o.lat, lon: o.lon, zoom: 16.2, name: o.name }) })));
  if (o.pin && street.can === false) p.append(el('div', { className: 'acts' }, el('button', { className: 'main', text: 'Go inside Earth from here', on: () => dig() })), el('div', { className: 'tag' }, el('span', {}, el('b', { text: 'Closest view here.' }), ' This link can’t load outside maps, so streets need the spaceIT.html file or a hosted copy.')));
  if (o.name === 'Earth' || o.pin) p.append(el('div', { className: 'acts' }, el('button', { text: o.pin ? 'Satellites above here' : 'Satellites above a city', on: () => skyPanel(o.pin ? o : null) }), o.pin ? null : el('button', { text: 'Satellites and their cities', on: whoPanel })));
  if (o.sat) p.append(el('div', { className: 'acts' }, el('button', { className: 'main', text: 'See the place below', on: () => { const b = Sky.below(o.sat); if (!b?.place) return toast('Town names are still loading. Try again in a second.'); if (b.km < 60) return visit(b.place); visit({ lat: b.lat, lon: b.lon, zoom: 7.5, name: 'Under ' + o.name }); toast(Sky.say(b)); } })));
  const l = look(o); if (l) p.append(el('div', { className: 'tag ' + l[0] }, el('span', {}, el('b', { text: l[1] }), l[2])));
  liveEls = null; if (!o.nopos && o.kind !== 'site' && !(['star', 'exo', 'bh'].includes(o.kind) && !o.sun)) {
    const d = el('dl'); liveEls = { o }; const r = (k, t) => { const v = el('dd'); d.append(el('dt', { text: t }), v); liveEls[k] = v; };
    if (o.name !== 'Earth') r('e', o.sat ? 'From Earth’s centre' : 'From Earth'); if (!o.sun && !o.sat && o.name !== 'Moon') r('s', 'From the Sun'); if (o.name !== 'Earth' && !o.sat && o.name !== 'Moon') r('l', 'Signal takes'); if (o.sat) { r('h', 'Height now'); r('w', 'Above'); r('g', 'Position'); Places.load().catch(() => { }); } r('v', o.sat ? 'Speed' : o.parent?.sun && o.kind === 'craft' ? 'Speed, seen from the Sun' : 'Speed around ' + (o.parent?.sun ? 'the Sun' : o.parent?.name)); if (o.sun) { d.lastChild.remove(); d.lastChild.remove(); delete liveEls.v; }
    p.append(el('h2', { text: live ? 'Right now' : 'On this date' }), d);
  }
  const f = facts(o); if (f.length) { const d = el('dl'); f.forEach(([k, v]) => d.append(el('dt', { text: k }), el('dd', { text: v }))); p.append(el('h2', { text: 'Facts' }), d); }
  const rel = related(o); if (rel.length) p.append(el('h2', { text: 'Fly to' }), el('div', { className: 'chips' }, ...rel.map(([t, x, h]) => el('button', { text: t, on: () => h ? h() : go(x) }))));
  const s = srcs(o); if (s.length) { const q = el('p', { className: 'src' }, 'Sources: '); s.forEach((k, i) => q.append(i ? ', ' : '', el('a', { href: SRC[k][1], target: '_blank', rel: 'noopener', text: SRC[k][0] }))); p.append(q); }
  p.hidden = false; p.style.animation = 'none'; p.offsetWidth; p.style.animation = ''; size(); liveFacts();
}
$('panel').addEventListener('scroll', e => { if (phone() && e.target.scrollTop > 8) e.target.classList.add('big'); });
// ---- inside a planet
function jumpIn(o) { if (street.on) leave(true); G.setCut(null); const go2 = () => { if (!Dive.start(o.name, o.r, n => { hush = 0; open(get(n)); fly(get(n), {}, { push: false }); })) toast('This browser can’t draw the dive.'); }; const f = frameFor(o); fly(o, { D: o.r * (o.ob ? 1.35 : 1.3), dir: f.dir }); st.flight.T = Math.min(st.flight.T, st.focus === o ? 1.5 : 4); st.onland = go2; close(); }
const hot = T => Math.max(0, Math.min(1, (T - 750) / 2600)) * .9;
function slice(o) {
  const run = () => { const q = profile(o.name, o.r); G.setCut(o, q.layers.map(l => ({ ...l, glow: hot(q.at((l.ro + l.ri) / 2).T) }))); layerPanel(o, q); };
  if (st.focus === o && !st.flight) { const f = frameFor(o); fly(o, { D: Math.max(f.D * .92, 0), dir: st.dir }, { push: false }); run(); } else { fly(o); st.onland = run; }
}
function layerPanel(o, q) {
  const p = $('panel'); sel = o; sky = who = null; liveEls = null; p.textContent = ''; p.classList.remove('big'); p.scrollTop = 0; const T = r => Dive.fmtT(q.at(r).T);
  p.append(el('button', { className: 'x', title: 'Close', on: () => { G.setCut(null); open(o); }, innerHTML: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>' }), el('p', { className: 'k', text: 'Sliced open' }), el('h1', { text: 'Inside ' + (o.name === 'Moon' || o.sun ? 'the ' : '') + o.name }), el('div', { className: 'acts' }, el('button', { className: 'main', text: 'Jump inside', on: () => jumpIn(o) }), el('button', { text: 'Close it up', on: () => { G.setCut(null); open(o); } })),
    el('div', { className: 'tag ill' }, el('span', {}, el('b', { text: 'Illustration.' }), ' Layer sizes and temperatures come from published models. The look is drawn.' + (q.uncertain ? ' ' + q.uncertain : ''))));
  q.layers.forEach((l, i) => p.append(el('button', { className: 'lay', on: () => pickLayer(i) }, el('i', { style: `background:linear-gradient(${l.b},${l.a})` }), el('b', { text: l.name }), el('small', { text: nf(l.ro - l.ri, 0) + ' km' }), el('p', { text: l.text + ' ' + T(l.ro * .99999) + ' at the top, ' + T(l.ri + .001) + ' at the bottom.' }))));
  const s = el('p', { className: 'src' }, 'Sources: '); q.src.forEach((k, i) => s.append(i ? ', ' : '', el('a', { href: ISRC[k][1], target: '_blank', rel: 'noopener', text: ISRC[k][0] }))); p.append(s); p.hidden = false; size();
}
function pickLayer(i) { G.selectCut(i); const c = G.cutState(); $('panel').querySelectorAll('.lay').forEach((x, k) => x.classList.toggle('on', c && c.sel === k)); $('panel').querySelectorAll('.lay')[i]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }

// ---- Earth's streets
function hitEarth(x, y) { const E = get('Earth'), r = G.ray(x, y), o = sub(G.cam().camKm, P(E)), b = dot(o, r), c = dot(o, o) - E.r * E.r, k = b * b - c; if (k < 0) return null; const n = norm(add(o, mul(r, -b - Math.sqrt(k)))), B = basisE(); return { lat: Math.asin(dot(n, B[1])) * 57.29578, lon: Math.atan2(dot(n, B[2]), dot(n, B[0])) * 57.29578 }; }
const normalAt = (lat, lon) => { const [a, n, e] = basisE(), f = lat / 57.29578, l = lon / 57.29578; return add(add(mul(a, Math.cos(f) * Math.cos(l)), mul(n, Math.sin(f))), mul(e, Math.cos(f) * Math.sin(l))); };
function here() { // what the space camera is looking at, as a map view
  const b = basisE(), d = st.dir, lat = Math.asin(dot(d, b[1])), lon = Math.atan2(dot(d, b[2]), dot(d, b[0])), e = norm(cross(b[1], d)), n = cross(d, e), u = sub([0, 0, 1], mul(d, d[2])); return { lat: lat * 57.29578, lon: lon * 57.29578, km: st.D - get('Earth').r, bearing: Math.atan2(dot(u, e), dot(u, n)) * 57.29578 };
}
let noMap = 0;
function toStreet(target) { const E = get('Earth'); if (street.on) return target && flyTo(target); if (st.focus !== E || st.flight || st.D > E.r * 1.2 || target) { const d = target ? normalAt(target.lat, target.lon) : st.focus === E ? st.dir : frameFor(E).dir; fly(E, { D: E.r * 1.15, dir: d }); st.flight.T = Math.min(st.flight.T, 3.6); st.onland = () => enter(here(), target); } else enter(here(), target); close(); }
const visit = p => { if (Dive.dive.on) Dive.stop(); G.setCut(null); if (street.on) return flyTo(p); if (street.can === false) return pin(p); toStreet(p); };
function walkIn(p) { if (street.can === false) return visit(p); visit({ ...p, zoom: 16.8 }); const t0 = Date.now(), T = setInterval(() => { if (Date.now() - t0 > 40000 || Dive.dive.on) return clearInterval(T); if (street.on && !street.flying && Date.now() - t0 > 1500) { clearInterval(T); goWalk(); } }, 250); }
let pinned = null;
function pin(p, quiet) {
  const E = get('Earth'), f = p.lat / 57.29578, l = p.lon / 57.29578; if (pinned) W.all.splice(W.all.indexOf(pinned), 1);
  pinned = { name: p.name || 'Dropped pin', kind: 'site', type: p.sub || 'Place on Earth', pin: 1, lat: p.lat, lon: p.lon, zoom: p.zoom, parent: E, r: E.r * .02, color: '#ff7a5c', id: 'pin', near: clamp(p.area ? Math.sqrt(p.area) * 1.55 : p.zoom < 12.2 ? 620 : 470, 440, 5200), src: ['places', 'bm'], normal: () => normalAt(p.lat, p.lon), text: (p.cap ? 'Capital: ' + p.cap + '. ' : '') + (p.pop ? 'About ' + nf(+p.pop.toPrecision(2), 0) + ' people live here.' : '') };
  pinned.loc = () => mul(pinned.normal(), E.r); W.all.push(pinned); sel = pinned; if (quiet) { } else if (!phone()) open(pinned); else { $('panel').hidden = true; size(); } fly(pinned);
}
// keep zooming at the surface and you go through it, on any world we can show the inside of
let pushed = 0, pushT = 0;
function groundAt(x, y) { const o = st.focus; if (!(o.rpx > 90) || !['planet', 'moon', 'dwarf'].includes(o.kind)) return null; const r = G.ray(x, y), q = sub(G.cam().camKm, P(o)), b = dot(q, r), k = b * b - dot(q, q) + o.r * o.r; return k < 0 ? null : norm(add(q, mul(r, -b - Math.sqrt(k)))); }
function zin(k, aim) {
  let o = st.focus; const now = Date.now(), at = o.kind === 'site' ? o : null;
  // over a pinned place or a landing site: keep going and you reach its streets, or the ground opens
  if (at && k < 0 && !st.flight && INSIDE[o.parent.name] && st.D < o.parent.r * .0606 && !street.on && !street.busy && !Dive.dive.on) { o = o.parent; if (o.name === 'Earth' && street.can !== false) return visit({ lat: at.lat, lon: at.lon, zoom: at.zoom || 15.5, name: at.name }); }
  if (k < 0 && INSIDE[o.name] && !st.flight && !Dive.dive.on && !street.on && !street.busy && !G.cutState() && st.D < (at ? o.r * .0606 : o.r * 1.125)) {
    if (now - pushT > 5000) pushed = 0; pushT = now; if (!pushed && !Dive.dive.on) toast('Keep scrolling to go inside ' + (o.sun ? 'the Sun' : o.name === 'Moon' ? 'the Moon' : o.name)); pushed -= k;
    if (pushed > .8) { pushed = 0; const n = o.name; close(); $('toast').hidden = true; if (!Dive.start(n, o.r, () => { hush = 0; st.lz = 0; fly(get(n), {}, { push: false }); }, .45, { scroll: 1 })) toast('This browser can’t draw the dive.'); else toast('Scroll to go deeper. Scroll back to come out.'); } return;
  }
  zoom(k, aim);
}
function dig() { const E = get('Earth'); close(); Dive.start('Earth', E.r, () => { hush = 0; st.lz = 0; fly(pinned || E, {}, { push: false }); }, .45); }
function under() { const E = get('Earth'); $('toast').hidden = true; if (Dive.start('Earth', E.r, () => { hush = 1; }, 1.02, { scroll: 1, min: 1, back: 'Back to the surface' })) toast('Scroll to go deeper. Scroll back to come out.'); }
setHooks({
  toast, under, google: () => gDialog(), traffic: done => tDialog(done), sky: () => { const c = street.map.getCenter(); skyPanel({ lat: c.lat, lon: c.lng, name: street.place || '' }); }, onenter: () => { hush = 0; close(); $('toast').hidden = true; },
  onleave: v => { const E = get('Earth'); place(E, Math.max(E.r + v.km, E.r * 1.24), normalAt(v.lat, v.lon)); hush = 0; last = performance.now(); if (!v.jump) { zoom(.55); } },
  blocked: (e, target) => { noMap = Date.now(); if (target) pin(target); }
});
st.low = () => { if (!street.on && !street.busy && !Dive.dive.on && street.can !== false && Date.now() - noMap > 60000 && !G.cutState()) enter(here()); };
function gDialog() {
  const d = $('gkey'); d.textContent = ''; let k = ''; try { k = localStorage.getItem('spaceit-google-key') || ''; } catch { }
  const i = el('input', { id: 'gk', type: 'password', placeholder: 'Paste your key', value: k, autocomplete: 'off' });
  const run = async () => { const key = i.value.trim(); if (!key) return i.focus(); try { localStorage.setItem('spaceit-google-key', key); } catch { } d.close(); toast('Loading Google’s 3D cities…'); const c = street.map.getCenter(), at = { lat: c.lat, lon: c.lng, km: altOf() }; try { const g = await import('./google.js'); gOn = true; const s = g.openGoogle(at, key, { onclose: () => { gOn = false; }, onerror: () => toast('Google didn’t accept that key. Check that the Map Tiles API is turned on for it.') }); $('g-close').onclick = s.close; } catch { gOn = false; toast('Google’s 3D cities didn’t load.'); } };
  d.append(el('div', { className: 'gform' }, el('h2', { text: 'Google’s real 3D cities' }), el('p', { text: 'Photo-real buildings, the same kind Google Earth shows. This needs your own Google Maps Platform key with the Map Tiles API turned on. Google charges you for heavy use, so set a budget limit in your Google account.' }), el('label', { htmlFor: 'gk', text: 'Google Maps key' }), i, el('p', { className: 'src', text: 'The key stays in this browser. spaceIT only sends it to Google.' }), el('div', { className: 'acts' }, el('button', { className: 'main', text: 'Open 3D city', on: run }), el('button', { text: 'Not now', on: () => d.close() })))); d.showModal();
}
function tDialog(done) {
  const d = $('tkey'), c = street.map.getCenter(); d.textContent = ''; const i = el('input', { id: 'tk', type: 'password', placeholder: 'Paste your key', autocomplete: 'off' }), note = el('p', { className: 'src', text: 'The key stays in this browser. spaceIT only sends it to TomTom.' });
  const run = async () => { const k = i.value.trim(); if (!k) return i.focus(); note.textContent = 'Checking the key…'; const e = await tryKey(k); if (e) { note.textContent = e === 'net' ? 'TomTom didn’t answer. Check your connection.' : e === 'busy' ? 'This key has used up its free limit for now.' : 'TomTom didn’t accept that key. Check that you copied all of it and that this web address is allowed for the key.'; return; } try { localStorage.setItem('spaceit-tomtom-key', k); } catch { } d.close(); done(); };
  i.addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
  d.append(el('div', { className: 'gform' }, el('h2', { text: 'Live traffic' }), el('p', {}, 'Live traffic comes from TomTom and needs a key. It’s free for normal use and doesn’t ask for a card. ', el('a', { href: 'https://developer.tomtom.com/', target: '_blank', rel: 'noopener', text: 'Get a key from TomTom' }), ', then paste it here.'), el('label', { htmlFor: 'tk', text: 'TomTom key' }), i, note, el('div', { className: 'acts' }, el('button', { className: 'main', text: 'Show traffic', on: run }), el('button', { text: 'Not now', on: () => d.close() })), el('p', { className: 'src' }, 'No key? ', el('a', { href: `https://www.google.com/maps/@?api=1&map_action=map&center=${c.lat.toFixed(5)},${c.lng.toFixed(5)}&zoom=${Math.round(clamp(street.map.getZoom() + 1, 3, 20))}&layer=traffic`, target: '_blank', rel: 'noopener', text: 'See this spot’s traffic in Google Maps' }), '.'))); d.showModal();
}
function related(o) {
  const r = [], kids = W.all.filter(x => x.parent === o && x.kind !== 'sat');
  if (o.parent && !(o.sun)) r.push([o.parent.name, o.parent]);
  if (o.sun) return ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Parker Solar Probe', 'Solar Orbiter'].map(n => [n, get(n)]);
  if (o.planets) return o.planets.map(x => [x.name, x]);
  if (o.kind === 'exo') return [...r, ...o.parent.planets.filter(x => x !== o).slice(0, 8).map(x => [x.name, x])];
  r.push(...kids.filter(x => !x.nopos && P(x)).sort((a, b) => ({ station: 0, moon: 1, craft: 2, site: 3 }[a.kind] ?? 4) + (a.minor ? 1.5 : 0) - ({ station: 0, moon: 1, craft: 2, site: 3 }[b.kind] ?? 4) - (b.minor ? 1.5 : 0)).slice(0, 14).map(x => [x.name, x]));
  if (o.kind === 'craft' && !o.orbiter && W.tracks[o.name]) { const T = { 'Voyager 1': ['Jupiter', 'Saturn'], 'Voyager 2': ['Jupiter', 'Saturn', 'Uranus', 'Neptune'], 'New Horizons': ['Pluto', 'Arrokoth'], 'Europa Clipper': ['Europa', 'Jupiter'], JUICE: ['Ganymede', 'Jupiter'], Psyche: ['Psyche (asteroid)'], 'OSIRIS-APEX': ['Apophis', 'Bennu'], Hera: ['Didymos'], MMX: ['Phobos'], Cassini: ['Saturn'] }[o.name] || []; r.push(['Whole path', o, () => path(o)], ...T.map(n => [n, get(n)])); }
  if (o.orbiter) r.push(['See its orbit', o, () => fly(o.parent, { D: o.name === 'Juno' ? 7e6 : o.el.a * 5, dir: st.dir })]);
  if (o.kind === 'station' || o.kind === 'sat') r.push(['See it over Earth', o, () => { const d = norm(sub(P(o), P(o.parent))); fly(o.parent, { D: Math.max(2.4e4, len(sub(P(o), P(o.parent))) * 2.6), dir: d }); }]);
  return r;
}
function path(o) { const t = W.tracks[o.name]; if (t.ref !== get('Sun')) { fly(t.ref, { D: 7e6, dir: st.dir }); return; } let m = 0; const n = Math.min(t.p.length / 3, Math.ceil((W.jd - t.jd) / t.step) + 1); for (let i = 0; i < n; i++) m = Math.max(m, Math.hypot(t.p[3 * i], t.p[3 * i + 1], t.p[3 * i + 2])); st.focus === o ? 0 : 0; pathOf = o; fly(get('Sun'), { D: m * 2.7, dir: [.5, -.55, .67].map(x => x) }); st.keepTrail = o; }
let pathOf = null;
function liveFacts() {
  const L = liveEls; if (!L || $('panel').hidden) return; const o = L.o, p = P(o), set = (k, v) => { if (L[k] && L[k]._t !== v) L[k].textContent = L[k]._t = v; }; if (!p) { for (const k of 'eslhgvw') set(k, 'unknown'); return; }
  const E = P(get('Earth')), de = len(sub(p, E)); set('e', fmtKm(de)); set('s', fmtKm(len(p))); set('l', fmtTime(de / C));
  if (o.sat) { const s = satState(o.sat); if (s) { set('h', nf(len(s[0]) - 6371, 0) + ' km'); set('v', nf(len(s[1]) * 3600, 0) + ' km/h'); const b = basisE(), v = norm(s[0]), la = Math.asin(dot(v, b[1])) * 57.29578, lo = Math.atan2(dot(v, b[2]), dot(v, b[0])) * 57.29578; set('g', Math.abs(la).toFixed(1) + '° ' + (la < 0 ? 'S' : 'N') + ', ' + Math.abs(lo).toFixed(1) + '° ' + (lo < 0 ? 'W' : 'E')); if (performance.now() - (L.wt || 0) > 900) { L.wt = performance.now(); set('w', Sky.say(Sky.below(o.sat)) || 'finding the nearest town…'); } } return; }
  if (L.v && L.vt !== W.t) { L.vt = W.t; const t = W.t, q = o.parent ? sub(p, P(o.parent)) : p, bigStep = o.kind === 'craft' && !o.orbiter || o.kind === 'planet' ? 3600 : 60; setTime(t + bigStep * 1000); const p2 = P(o), q2 = p2 && (o.parent ? sub(p2, P(o.parent)) : p2); setTime(t); if (q2) set('v', nf(len(sub(q2, q)) / bigStep * 3600, 0) + ' km/h'); }
}
import { basis } from './world.js'; const basisE = () => basis(get('Earth'));

// ---- breadcrumb and readouts
let cD, cF, cKey;
function crumbs() {
  cD = st.D; cF = st.focus; const f = st.flight?.to || st.focus, D = st.D, chain = [], solar = len(G.cam().camKm) < 3e4 * AU && f.kind !== 'bh' && !(f.kind === 'star' && !f.sun) && f.kind !== 'exo';
  chain.push(['Milky Way', () => { const g = SYSTEM.galaxy(); fly(g.o, g); }, D > 4000 * LY]); const inS = f.sun || solar || W.all && (() => { let x = f; while (x.parent) x = x.parent; return x.sun; })();
  if (inS || D > .3 * LY) chain.push(['Nearby stars', () => { const g = SYSTEM.stars(); fly(g.o, g); }, D <= 4000 * LY && D > .3 * LY && (f.sun || !inS)]);
  if (inS || D > 4000 * LY) { chain.push(['Solar System', () => { const g = SYSTEM.solar(); fly(g.o, g); }, D <= .3 * LY && f.sun]); const up = []; let x = f; while (inS && x && !x.sun) { up.unshift(x); x = x.parent; } up.forEach((o, i) => chain.push([o.name, () => go(o), i === up.length - 1])); }
  else { const up = []; let x = f; while (x) { up.unshift(x); x = x.parent; } if (!(f.kind === 'bh' && D > 4000 * LY)) up.forEach((o, i) => chain.push([o.name, () => go(o), i === up.length - 1])); }
  const key = chain.map(c => c[0] + (c[2] ? '*' : '')).join('/'); if (key === cKey) return; cKey = key; const b = $('crumbs'); b.textContent = ''; const list = phone() && chain.length > 4 ? chain.slice(-4) : chain; list.forEach(([t, on, a], i) => { if (i) b.append(el('s', { text: '/' })); b.append(el('button', { text: t, on, className: a ? 'on' : '' })); });
  $('z-back').disabled = !st.hist.length;
}
function scaleText() {
  const f = st.flight?.to || st.focus, d = st.flight ? Math.max(len(sub(G.cam().camKm, P(f))) - (f.r || 0), 0) : f.kind === 'site' || f.span ? st.D : Math.max(st.D - (f.r || 0), 0), n = f.name; $('s-dist').textContent = fmtKm(d) + (f.r > 1 && f.kind !== 'site' && d < f.r * 60 ? ' above ' + n : ' from ' + (f.sun ? 'the Sun' : n));
  let t = ''; const D = st.D, far = len(G.cam().camKm); if (far > 2500 * LY) t = 'The galaxy’s shape is an illustration'; else if (G.R.trueScale && far < 3e4 * AU) t = 'True sizes. Most planets are too small to see from here'; else if (G.R.maxEnlarge > 1.5 && far < 3e4 * AU && D > 3e7) t = 'Planets drawn up to ' + nf(+G.R.maxEnlarge.toPrecision(2), 0) + ' × bigger so you can see them. Distances are true'; else if (f.kind === 'exo' || f.planets) t = 'Orbit tilt and planet looks are illustrated'; if (f.name === 'Earth' && G.layers.sats && W.sats?.length && D < 2.2e5) t = nf(W.sats.length, 0) + ' active satellites at their real positions. Sizes aren’t to scale'; if (!satsValid() && W.sats.length && st.D < 3e5 && (f.name === 'Earth' || f.parent?.name === 'Earth')) t = 'Satellites are hidden: their positions are only good near today'; $('s-note').textContent = t;
}
const two = n => String(n).padStart(2, '0');
function timeText() { const d = new Date(W.t), s = d.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()] + ' ' + d.getFullYear() + '  ' + two(d.getHours()) + ':' + two(d.getMinutes()) + (st.rate && Math.abs(st.rate) <= 60 && !phone() ? ':' + two(d.getSeconds()) : ''); if ($('t-date')._t !== s) $('t-date').textContent = $('t-date')._t = s; if (document.activeElement !== $('t-slide') || playing) $('t-slide').value = W.t / DAY; }
const RN = ['real time', '1 min a second', '10 min a second', '1 hour a second', '6 hours a second', '1 day a second', '1 week a second', '1 month a second', '1 year a second'];
function timeUI() { $('t-live').classList.toggle('on', live); $('t-rate').textContent = live ? 'real time' : !playing ? 'paused' : (sign < 0 ? 'back, ' : '') + RN[ri]; $('t-play').innerHTML = `<svg viewBox="0 0 24 24"><path d="${playing ? 'M8 5v14M16 5v14' : 'M7 5v14l12-7z'}"/></svg>`; if (sel && !$('panel').hidden) { const h = $('panel').querySelector('h2'); if (h && /now|date/.test(h.textContent)) h.textContent = live ? 'Right now' : 'On this date'; } }
$('t-play').onclick = () => { if (live) { live = false; playing = false; } else playing = !playing; timeUI(); };
$('t-live').onclick = () => { live = true; playing = true; ri = 0; sign = 1; timeUI(); };
$('t-fast').onclick = () => { if (live || !playing) { playing = true; if (live) { live = false; ri = 1; sign = 1; } } else if (sign < 0) { if (ri === 0) sign = 1; else ri--; } else ri = Math.min(ri + 1, RATES.length - 1); timeUI(); };
$('t-slow').onclick = () => { if (live || !playing) { playing = true; if (live) { live = false; ri = 1; sign = -1; } } else if (sign > 0) { if (ri === 0) sign = -1; else ri--; } else ri = Math.min(ri + 1, RATES.length - 1); timeUI(); };
$('t-slide').oninput = e => { live = false; playing = false; const day = new Date(W.t); setTime(clamp(+e.target.value * DAY + (day.getTime() % DAY + DAY) % DAY, TMIN, TMAX)); timeUI(); };
$('t-date').onclick = () => { const i = $('t-pick'), d = new Date(W.t); i.value = d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()) + 'T' + two(d.getHours()) + ':' + two(d.getMinutes()); i.hidden = false; $('t-date').hidden = true; i.focus(); try { i.showPicker(); } catch { } };
$('t-pick').onchange = e => { const t = new Date(e.target.value).getTime(); if (t >= TMIN && t <= TMAX) { live = false; playing = false; setTime(t); timeUI(); } };
$('t-pick').onblur = () => { $('t-pick').hidden = true; $('t-date').hidden = false; };

// ---- pointer
const ptr = new Map(); let moved = 0, pinch = 0, mid = null, lastTap = 0;
const local = e => [e.clientX, e.clientY];
stage.addEventListener('pointerdown', e => { if (!ready) return; stage.setPointerCapture(e.pointerId); ptr.set(e.pointerId, local(e)); moved = 0; held = true; closePops(); $('results').hidden = true; if (document.activeElement !== canvas) document.activeElement?.blur?.(); if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; moved = 99; } });
stage.addEventListener('pointermove', e => {
  if (!ready) return; const p = local(e), q = ptr.get(e.pointerId); if (!q) { const o = pick(...p); if (o !== hover) { hover = o; stage.classList.toggle('over', !!o); } return; }
  ptr.set(e.pointerId, p); const dx = p[0] - q[0], dy = p[1] - q[1]; moved += Math.abs(dx) + Math.abs(dy); if (moved < 5) return; stage.classList.add('drag');
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (pinch > 10 && d > 10) zin(-Math.log(d / pinch) * 1.5); panBy(m[0] - mid[0], m[1] - mid[1], innerHeight); pinch = d; mid = m; return; }
  if (e.buttons & 2 || e.shiftKey) panBy(dx, dy, innerHeight); else { const near = st.focus.r && !st.focus.span && st.focus.kind !== 'site' ? clamp((st.D - st.focus.r) / (st.focus.r * 2.4), .06, 1) : 1; rotate(dx * near, dy * near); }
});
const up = e => { if (!ptr.delete(e.pointerId)) return; if (!ptr.size) { held = false; stage.classList.remove('drag'); } if (moved < 5 && e.type === 'pointerup' && e.button === 0) { const o = pick(e.clientX, e.clientY, true); if (o?.cut != null) pickLayer(o.cut); else if (G.cutState()) { } else if (o?.kind === 'pad') { Launch.show(o.l); LX.globe(o.l); } else if (o?.kind === 'town') visit(o.place || o); else if (o) { if (o === sel && o === st.focus && !st.flight) open(o); else go(o); } else if (!$('panel').hidden) close(); } };
stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up); stage.addEventListener('dblclick', e => { const E = get('Earth'); if (!ready || st.focus !== E || st.flight || !(E.rpx > 60) || G.cutState()) return; const h = hitEarth(e.clientX, e.clientY); if (h) visit({ ...h, zoom: 9.5 }); });
stage.addEventListener('contextmenu', e => e.preventDefault());
stage.addEventListener('wheel', e => { e.preventDefault(); if (!ready) return; const k = clamp(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) * (e.ctrlKey ? .012 : .0028); if (st.flight && st.onland) return; if (k < 0 && !st.flight) { const f = st.focus, o = pick(e.clientX, e.clientY); if (o && o.cut == null && o.kind !== 'town' && o.kind !== 'pad' && o !== f && !o.nopos && P(o) && !(f.rpx > 60 && ['station', 'sat', 'site', 'craft'].includes(o.kind)) && !(f.kind === 'site' && o.kind !== 'site')) refocus(o); } zin(k, k < 0 ? groundAt(e.clientX, e.clientY) : null); }, { passive: false });
addEventListener('keydown', e => {
  if (Dive.dive.on) { if (/^m$/i.test(e.key)) $('z-snd').click(); else if (e.key === 'Escape') Dive.stop(); else if (e.key.startsWith('Arrow')) { e.preventDefault(); Dive.seek(Dive.state().u + (/Down|Right/.test(e.key) ? .08 : -.08)); } return; }
  if (street.walking) return; if (street.on && !e.target.matches('input')) { if (e.key === 'Escape') leave(); return; }
  if (e.target.matches('input') || e.metaKey || e.ctrlKey) { if (e.key === 'Escape') e.target.blur(); return; } const k = e.key; if (k === '/') { e.preventDefault(); $('q').focus(); } else if (k === '+' || k === '=') zin(-.6); else if (k === '-') zoom(.5); else if (k === 'Escape') { closePops(); close(); } else if (k === 'm' || k === 'M') $('z-snd').click(); else if (k === ' ' && !e.target.matches('button')) { e.preventDefault(); $('t-play').click(); }
  else if (k.startsWith('Arrow') && !e.target.matches('button')) { e.preventDefault(); rotate(k === 'ArrowLeft' ? 24 : k === 'ArrowRight' ? -24 : 0, k === 'ArrowUp' ? 24 : k === 'ArrowDown' ? -24 : 0); }
});
$('z-in').onclick = () => street.on ? zoomBy(1) : zin(-.8); $('z-out').onclick = () => street.on ? zoomBy(-1) : zoom(.8); $('z-back').onclick = () => { if (street.on) return leave(); back(); close(); }; $('z-reset').onclick = () => fly(st.focus); $('brand').onclick = () => go(get('Earth'));
$('z-snd').onclick = () => { Snd.unlock(); Snd.toggle(); toast(Snd.sound.on ? 'Sound on' : 'Sound off'); if (Snd.sound.on) { const k = Snd.clipFor(st.focus); if (k && !street.on && !Dive.dive.on) Snd.play(k); } };
$('z-full').onclick = () => { const r = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); r?.catch?.(() => toast('Full screen isn’t available here.')); if (!r) toast('Full screen isn’t available here.'); };

// ---- search box
const sub2 = o => o.kind === 'star' && !o.sun || o.kind === 'exo' || o.kind === 'bh' ? nf(o.ly, o.ly < 100 ? 1 : 0) + ' ly' : o.kind === 'moon' || o.kind === 'planet' || o.kind === 'dwarf' ? o.type.replace('Moon of ', 'Moon, ') : o.kind === 'craft' ? o.status : o.kind === 'site' ? o.parent.name : o.type.split(',')[0];
const row = (o, done) => el('button', { className: 'row', on: () => { done?.(); go(o); } }, el('i', { style: '--c:' + (o.color === '#fff' ? '#dfe8ff' : o.color || '#9aa6bf') }), el('span', { text: o.name }), el('small', { text: sub2(o) }));
let cur = -1;
function results() { const r = $('results'), v = $('q').value.trim(); cur = -1; r.textContent = ''; if (!v) { r.hidden = true; return; } const ab = v.match(ABOVE); if (ab) return aboveRows(ab[1], r, v); const s = search(v), lf = Launch.find(v), end = f => () => { r.hidden = true; $('q').value = ''; $('q').blur(); f(); }; r.hidden = false; r.scrollTop = 0; if (lf?.l.length) { r.append(el('p', { className: 'list-t', text: 'Upcoming launches' }), ...lf.l.map(l => el('button', { className: 'row', on: end(() => Launch.show(l)) }, el('i', { style: '--c:#ffb27a' }), el('span', { text: l.n + ', ' + (l.r || '').replace(' Block 5', '') }), el('small', { text: Launch.when(l, 1) }))), lf.all ? el('button', { className: 'row', on: end(() => Launch.panel(0)) }, el('i', { style: '--c:#ffb27a' }), el('span', { text: 'See every upcoming launch' }), el('small')) : null); if (lf.all) return; } if (!s.items.length) { if (v.length > 1) return places(v, r, 0); r.append(el('p', { className: 'list-t', text: 'Keep typing. Try Titan, nearest black hole, or a street address.' })); return; } if (s.title) r.append(el('p', { className: 'list-t', text: s.title })); s.items.forEach(o => r.append(row(o, () => { r.hidden = true; $('q').value = ''; $('q').blur(); }))); if (v.length > 1) places(v, r, s.items.length); }
const prow = p => el('button', { className: 'row', on: () => { $('results').hidden = true; $('q').value = ''; $('q').blur(); visit(p); } }, el('i', { style: '--c:#5fe0a0' }), el('span', { text: p.name + (p.sub ? ', ' + p.sub : '') }), el('small', { text: 'Earth' }));
const ABOVE = /^(?:what(?:[’']?s| is| are)?|which|satellites?|is|are|the|\s)*\b(?:above|over|overhead)\s+(.{2,}?)\??$/i;
function aboveRows(q, r, v) { r.hidden = false; r.append(el('p', { className: 'list-t', text: 'Satellites above' })); Places.load().then(() => { if ($('q').value.trim() !== v) return; const l = Places.find(q, 6); r.append(...(l.length ? l.map(p => el('button', { className: 'row', on: () => { r.hidden = true; $('q').value = ''; $('q').blur(); skyPanel(p); } }, el('i', { style: '--c:#8fe3ff' }), el('span', { text: p.name + (p.sub ? ', ' + p.sub : '') }), el('small', { text: 'what’s above' }))) : [el('p', { className: 'list-t', text: 'No town by that name.' })])); }, () => { }); }
let pT; Places.setSource(async () => { const j = await load('data/places.json'); if (!j.parts) return j; const p = await Promise.all(Array.from({ length: j.parts }, (_, i) => load(`data/places-${i + 1}.json`))); return { ...j, places: p.join('\n') }; });
function places(v, r, n) {
  clearTimeout(pT); const box = el('div'), exact = n && Places.plain($('results').querySelector('.row span')?.textContent || '') === Places.plain(v), head = n ? [el('p', { className: 'list-t', text: 'Places on Earth' })] : []; r.append(box); let more = [];
  const draw = extra => { const l = Places.find(v, 7), far = (extra || []).filter(c => !l.some(x => Math.abs(x.lat - c.lat) + Math.abs(x.lon - c.lon) < .3)); const all = [...l, ...far]; const find = street.can === false ? null : el('button', { className: 'row', on: async () => { find.lastChild.textContent = 'Searching…'; try { const a = await address(v); box.replaceChildren(el('p', { className: 'list-t', text: a.length ? 'Places on Earth (OpenStreetMap)' : 'No address found. Try adding the city.' }), ...a.map(prow)); } catch { find.lastChild.textContent = 'Address search isn’t available here'; } } }, el('i', { style: '--c:#5fe0a0' }), el('span', { text: 'Find “' + v + '” as an address' }), el('small', { text: 'address' }));
    if (n && l[0] && l[0].k?.includes(' ' + Places.plain(v) + '|') && l[0].pop + (l[0].country ? 1e9 : 3e5) > 5e5 && !exact) r.prepend(box);
    box.replaceChildren(...(all.length ? head : []), ...all.map(prow), ...(find ? [find] : [])); if (!all.length && !n && !find) box.append(el('p', { className: 'list-t', text: 'Nothing by that name. Try a town, a country, or a landmark.' })); };
  Places.load().then(() => $('q').value.trim() === v && draw(more), () => $('q').value.trim() === v && draw(more)); if (!n) box.append(el('p', { className: 'list-t', text: 'Searching…' }));
  if (street.can !== false) pT = setTimeout(async () => { try { more = await cities(v); if ($('q').value.trim() === v && !$('results').hidden) draw(more); } catch { } }, 420);
}
$('q').addEventListener('input', results); $('q').addEventListener('focus', () => { closePops(); Places.load().catch(() => { }); results(); });
$('q').addEventListener('keydown', e => { const rs = [...$('results').querySelectorAll('.row')]; if (e.key === 'Enter') (rs[Math.max(cur, 0)])?.click(); else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); cur = clamp(cur + (e.key === 'ArrowDown' ? 1 : -1), 0, rs.length - 1); rs.forEach((x, i) => x.classList.toggle('on', i === cur)); rs[cur]?.scrollIntoView({ block: 'nearest' }); } else if (e.key === 'Escape') $('results').hidden = true; });
addEventListener('pointerdown', e => { if (!$('searchbox').contains(e.target)) $('results').hidden = true; });

// ---- sound
for (const e of ['pointerup', 'keydown']) addEventListener(e, Snd.unlock, { once: true, capture: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) { Snd.tick({ hidden: 1 }); Snd.stop(200); } });
const EQ = '<svg viewBox="0 0 24 24"><path d="M6 10v4M10 6v12M14 9v6M18 4v16"/></svg>', PLAY = '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';
function listen(k, o) { // the "listen" box on an object's panel
  const c = Snd.CLIPS[k], other = c[4] !== o.name && o.kind === 'bh', b = el('button', { className: 'ls', 'data-ls': k, title: 'Play or stop', on: () => Snd.sound.key === k ? Snd.stop(300) : Snd.hand(k) }), d = el('div', { className: 'tag snd' }, b, el('span', {}, el('b', { text: other ? 'Hear a real black hole: ' + c[0].replace('Black hole in the ', '') : c[0] }), el('em', { text: Snd.HOW[c[1]] + '.' }), ' ' + (other ? 'There is no recording of ' + o.name + ' itself. ' : '') + c[2], el('small', { text: 'Credit: ' + c[3] }))); setTimeout(sndUI); return d;
}
function sndUI(err) {
  const s = Snd.sound; $('z-snd').setAttribute('aria-pressed', s.on); $('z-snd').title = s.on ? 'Turn sound off (M)' : 'Turn sound on (M)'; $('z-snd').innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="' + (s.on ? 'M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11' : 'M16 9.5l5 5M21 9.5l-5 5') + '"/></svg>'; $('z-snd').classList.toggle('play', !!s.key);
  document.querySelectorAll('[data-ls]').forEach(b => { const on = s.key === b.dataset.ls; b.innerHTML = on ? EQ : PLAY; b.classList.toggle('on', on); }); document.querySelectorAll('[data-clip]').forEach(b => { b.lastChild.textContent = s.key === b.dataset.clip ? 'Stop' : 'Play'; }); if (err === 'error') toast('That sound didn’t load.');
}
Snd.onchange(sndUI); sndUI();

// ---- satellites above a place, and places below satellites
let sky = null, who = null, beamEl; const xBtn = () => el('button', { className: 'x', title: 'Close', on: close, innerHTML: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>' });
const fresh = () => { const p = $('panel'); sel = null; sky = who = pk = null; liveEls = null; closePops(); p.textContent = ''; p.classList.remove('big'); p.scrollTop = 0; p.hidden = false; return p; };
const clock = t => { const d = new Date(t), day = Math.round((new Date(t).setHours(0, 0, 0, 0) - new Date(W.t).setHours(0, 0, 0, 0)) / DAY), h = d.getHours(); return (day === 0 ? 'Today' : day === 1 ? 'Tomorrow' : d.toLocaleDateString('en-US', { weekday: 'long' })) + ' ' + (h % 12 || 12) + ':' + two(d.getMinutes()) + (h < 12 ? ' am' : ' pm'); };
async function skyPanel(place) {
  if (Dive.dive.on) Dive.stop(); G.setCut(null); const p = fresh(); who = null; const me = sky = { g: 'all', list: [], rows: [] };
  p.append(xBtn(), el('p', { className: 'k', text: 'Satellites above' }), el('h1', { text: place?.name || 'Pick a place' })); size();
  await Places.load().catch(() => { }); if (sky !== me) return; if (place && !place.name) { const n = Places.nearest(place.lat, place.lon); place = { ...place, name: n.km < 40 ? n.place.name : 'This spot', sub: n.km < 40 ? n.place.sub : '' }; }
  const inp = el('input', { type: 'search', className: 'find', placeholder: place ? 'Try another city' : 'Type a city', autocomplete: 'off', 'aria-label': 'City' }), res = el('div');
  inp.addEventListener('input', () => { const l = Places.find(inp.value, 5); res.replaceChildren(...l.map(q => el('button', { className: 'row', on: () => skyPanel(q) }, el('i', { style: '--c:#5fe0a0' }), el('span', { text: q.name + (q.sub ? ', ' + q.sub : '') }), el('small')))); }); inp.addEventListener('keydown', e => { if (e.key === 'Enter') res.querySelector('.row')?.click(); });
  const mine = el('button', { text: 'Use my location', on: () => { if (!navigator.geolocation) return toast('This browser can’t share your location.'); navigator.geolocation.getCurrentPosition(g => skyPanel({ lat: g.coords.latitude, lon: g.coords.longitude, name: '' }), () => toast('Location isn’t available. Type a city instead.'), { timeout: 12000 }); } });
  if (!place) { p.append(el('p', { text: 'See every satellite over a city right now, and what each one does.' }), inp, res, el('div', { className: 'chips' }, ...CITIES.slice(0, 10).map(c => el('button', { text: c[0].split(',')[0], on: () => skyPanel({ name: c[0].split(',')[0], lat: c[1], lon: c[2] }) })), mine)); if (!phone()) inp.focus(); return; }
  p.querySelector('h1').textContent = place.name; me.p = place; me.sum = el('p', { text: 'Checking ' + nf(W.sats.length, 0) + ' satellites…' }); me.iss = el('div', { className: 'tag' }); me.chips = el('div', { className: 'chips' }); me.box = el('div'); me.note = el('p', { className: 'src' });
  p.append(me.sum, inp, res, me.iss, me.chips, me.box, me.note, el('p', { className: 'src' }, 'Source: ', el('a', { href: SRC.ct[1], target: '_blank', rel: 'noopener', text: SRC.ct[0] }), '. Height above the ground is how far up to look: 0° is the horizon, 90° is straight up.'));
  if (!street.on) { const E = get('Earth'), n = normalAt(place.lat, place.lon), side = norm(cross([0, 0, 1], n)); fly(E, { D: E.r * (phone() ? 2.3 : 1.7), dir: norm(add(n, mul(cross(n, side), -.1))) }); }
  const iss = W.satBy?.[25544]; if (iss) setTimeout(() => { if (sky !== me) return; const l = Sky.passes(iss, place.lat, place.lon, 14), see = l.find(x => x.lit && x.dark), line = x => clock(x.t) + ' your time, up to ' + Math.round(x.top) + '° high'; me.iss.append(el('span', {}, el('b', { text: 'Space Station. ' }), !l.length ? 'No good pass here in the next two days.' : 'Next pass: ' + line(l[0]) + '. ' + (see === l[0] ? 'You can see it without a telescope if the sky is clear.' : see ? 'The next one you could see with your own eyes: ' + line(see) + '.' : 'It won’t be visible by eye in the next two days.'))); }, 60);
  while (sky === me && !p.hidden) { const l = await Sky.above(place.lat, place.lon, () => sky === me); if (sky !== me) return; if (!l) { me.sum.textContent = 'Satellite positions are only good close to today’s date. Press Live to come back.'; me.list = []; me.box.textContent = ''; } else { me.list = l; skyRows(me); } await new Promise(r => setTimeout(r, 4000)); }
}
function skyRows(me) {
  const l = me.list, high = l.filter(x => x.el >= 60).length, n = {}; for (const x of l) { const a = about(x.s); n[a.group] = (n[a.group] || 0) + 1; if (a.known) n.known = (n.known || 0) + 1; }
  me.sum.textContent = nf(l.length, 0) + ' satellites are above the horizon right now. ' + nf(high, 0) + ' of them are nearly overhead.';
  const keys = ['all', ...Object.keys(GROUPS).filter(k => n[k])]; if (!keys.includes(me.g)) me.g = 'all'; const sig = keys.join(); if (me.sig !== sig) { me.sig = sig; me.chips.replaceChildren(...keys.map(k => el('button', { 'data-k': k, on: () => { me.g = k; skyRows(me); } }))); }
  for (const b of me.chips.children) { const k = b.dataset.k; b.textContent = (k === 'all' ? 'All' : GROUPS[k]) + ' ' + nf(k === 'all' ? l.length : n[k], 0); b.classList.toggle('on', k === me.g); }
  // "All" would be nothing but internet satellites, so famous ones and rarer jobs come first
  const w = x => { const a = about(x.s); return x.el + (a.known || a.group === 'crew' ? 45 : 0) + (x.km < 3200 && x.el > 24 ? 34 : 0) - (/^Retired/.test(a.text) ? 40 : 0) - (a.group === 'net' ? 32 : 0) - (/^We don/.test(a.text) ? 30 : 0); };
  const pickd = (me.g === 'all' ? l.slice().sort((a, b) => w(b) - w(a)) : l.filter(x => { const a = about(x.s); return me.g === 'known' ? a.known : a.group === me.g; })), show = pickd.slice(0, 40); me.top = [...show, ...l].filter((x, i, a) => x.km < 3200 && x.el > 18 && a.indexOf(x) === i).slice(0, 12);
  show.forEach((x, i) => { let r = me.rows[i]; if (!r) { r = me.rows[i] = el('button', { className: 'row three', on: () => { const o = satObj(r._s); go(o); } }, el('i', { style: '--c:#8fe3ff' }), el('span', {}, el('b'), el('u'), el('em'))); me.box.append(r); } const a = about(x.s); r._s = x.s; r.hidden = false; const [b, u, e] = r.children[1].children; b.textContent = nice(x.s); e.textContent = a.text; u.textContent = (x.el > 80 ? 'Straight up' : Math.round(x.el) + '° up, to the ' + Sky.dirName(x.az)) + ', ' + nf(+x.km.toPrecision(3), 0) + ' km away'; });
  for (let i = show.length; i < me.rows.length; i++) me.rows[i].hidden = true; me.note.textContent = pickd.length > 40 ? 'Showing 40 of ' + nf(pickd.length, 0) + '. Tap one to fly to it.' : 'Tap one to fly to it.';
}
const CAPS = { ONEWEB: 'OneWeb', BEIDOU: 'BeiDou', METOP: 'MetOp', SPACEMOBILE: 'SpaceMobile', NAVSTAR: 'GPS Navstar', IRNSS: 'IRNSS', ICEYE: 'ICEYE', INSAT: 'INSAT', JCSAT: 'JCSAT', CYGFM: 'CYGNSS FM', GISAT: 'GISAT', RISAT: 'RISAT', SBIRS: 'SBIRS', KUIPER: 'Amazon Kuiper' };
const nice = s => s.obj && s.obj.kind === 'station' ? s.obj.name : s.name.replace(/\b([A-Z])([A-Z]{4,})(?=\b|\d)/g, (m, a, b) => CAPS[m] || a + b.toLowerCase());
async function whoPanel() {
  if (Dive.dive.on) Dive.stop(); const p = fresh(); sky = null; const me = who = {}; p.append(xBtn(), el('p', { className: 'k', text: 'Live' }), el('h1', { text: 'Satellites and the place below' }), el('p', { text: 'Where the best-known satellites are right now, and what they do.' })); size(); await Places.load().catch(() => { }); if (who !== me) return;
  const all = W.sats.filter(s => s.obj?.kind === 'station' && !/retired/.test(s.obj.type)), ships = W.sats.filter(s => /^(CREW DRAGON|SOYUZ-MS|SHENZHOU-\d+ \()/.test(s.name)), rows = [...all.sort((a, b) => (a.obj.minor || 0) - (b.obj.minor || 0)), ...ships].map(s => { const r = el('button', { className: 'row three', on: () => go(satObj(s)) }, el('i', { style: '--c:#8fe3ff' }), el('span', {}, el('b', { text: nice(s) }), el('u'), el('em', { text: about(s).text }))); r._s = s; return r; }); p.append(...rows, el('p', { className: 'src', text: 'Every other satellite: click its dot near Earth, or search its name.' }));
  while (who === me && !p.hidden) { for (const r of rows) { const t = Sky.say(Sky.below(r._s)) || 'Position unknown on this date'; const u = r.querySelector('u'); if (u.textContent !== t) u.textContent = t; } await new Promise(r => setTimeout(r, 2000)); }
}
// lines from the city up to what is above it
function beams(push) {
  const on = sky?.p && sky.top && !G.cutState() && (st.focus === get('Earth')) && satsValid(); beamEl ||= document.getElementById('beams'); if (!on) { if (beamEl._on) { beamEl._on = 0; beamEl.textContent = ''; } return; } beamEl._on = 1;
  const E = P(get('Earth')), n = normalAt(sky.p.lat, sky.p.lon), g = add(E, mul(n, get('Earth').r)), cam = G.cam().camKm, a = G.project(g), vis = a && dot(n, norm(sub(cam, g))) > .02; let h = '';
  if (vis) { sky.dot ||= { name: sky.p.name, kind: 'town', color: '#ffd27a', place: sky.p }; push(sky.dot, g, 460); for (const x of sky.top) { const q = satState(x.s); if (!q || len(q[0]) > 1.6e4) continue; const w = add(E, q[0]), b = G.project(w); if (!b || G.hiddenBy(w, get('Earth'))) continue; h += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"/>`; x.st ||= { name: nice(x.s), kind: 'town', color: '#8fe3ff', stub: x.s }; push(x.st, w, 420 + x.el * .2, 'ring'); } }
  beamEl.innerHTML = h;
}

// ---- menus
function closePops() { for (const [p, b] of [['explore', 'b-explore'], ['layers', 'b-layers']]) { $(p).hidden = true; $(b).setAttribute('aria-expanded', false); } }
const pop = (p, b, fill) => $(b).onclick = () => { const open = $(p).hidden; closePops(); $('results').hidden = true; if (open) { fill(); $(p).hidden = false; $(b).setAttribute('aria-expanded', true); } };
const MOMENTS = [['Voyager 2 meets Neptune, 1989', 'Voyager 2', 'Neptune', Date.UTC(1989, 7, 24, 18), 16], ['New Horizons passes Pluto, 2015', 'New Horizons', 'Pluto', Date.UTC(2015, 6, 14, 4), 60], ['Voyager 1 passes Saturn, 1980', 'Voyager 1', 'Saturn', Date.UTC(1980, 10, 12, 8), 16], ['Voyager 1 passes Jupiter, 1979', 'Voyager 1', 'Jupiter', Date.UTC(1979, 2, 4, 18), 18], ['Voyager 2 passes Uranus, 1986', 'Voyager 2', 'Uranus', Date.UTC(1986, 0, 24, 6), 16], ['Asteroid Apophis skims Earth, 2029', 'Apophis', 'Earth', Date.UTC(2029, 3, 13, 14), 18]];
function moment([, who, where, t, k]) { closePops(); if (street.on) leave(true); G.setCut(null); live = false; playing = true; ri = 2; sign = 1; setTime(t); timeUI(); const w = get(who), b = get(where), f = w.fly.find(x => x.at === b); open(w); const n = f.p.length / 3, i = Math.floor(n / 2); let v = [f.p[3 * i], f.p[3 * i + 1], f.p[3 * i + 2]]; const a = norm(sub([f.p[3 * i + 60], f.p[3 * i + 61], f.p[3 * i + 62]], v)), h = norm(cross(a, norm(v))); const s = norm(mul(P(b), -1)); const d = norm(add(mul(h, dot(h, s) < 0 ? -1 : 1), mul(s, .5))); fly(b, { D: b.r * k * Math.max(1, .8 / (innerWidth / innerHeight)), dir: d }); }
const VIEWS = [['Inner planets', 'inner'], ['Whole Solar System', 'solar'], ['Nearby stars', 'stars'], ['Milky Way', 'galaxy']];
const CITIES = [['Nagpur', 21.1466, 79.0826], ['Mumbai, Gateway of India', 18.922, 72.8347, 16.2], ['New Delhi, India Gate', 28.6129, 77.2295, 15.8], ['Agra, Taj Mahal', 27.1738, 78.0421, 16.4], ['San Francisco', 37.7936, -122.3965], ['New York, Manhattan', 40.7527, -73.9772], ['Paris, Eiffel Tower', 48.8575, 2.2951, 16.2], ['London, Tower Bridge', 51.5055, -.0785, 16], ['Tokyo, Shibuya', 35.6595, 139.7005, 16.2], ['Dubai, Burj Khalifa', 25.1965, 55.2744, 15.8], ['Mount Everest', 27.9881, 86.925, 12.6], ['Grand Canyon', 36.0995, -112.1125, 12.8]];
const sub1 = (m, t, c, note, items) => el('button', { className: 'row', on: () => { m.textContent = ''; m.append(el('button', { className: 'back', on: menu, text: '‹ ' + t }), el('p', { className: 'list-t', text: note }), ...items().map(([n, f]) => el('button', { className: 'row', on: () => { closePops(); f(); } }, el('i', { style: '--c:' + c }), el('span', { text: n }), el('small')))); m.scrollTop = 0; } }, el('i', { style: '--c:' + c }), el('span', { text: t }), el('small'));
function menu() { const m = $('explore'); m.textContent = ''; m.append(el('button', { className: 'row', on: () => Launch.panel(0) }, el('i', { style: '--c:#ffb27a' }), el('span', { text: 'Upcoming launches' }), el('small')), el('button', { className: 'row', on: () => Launch.panel(1) }, el('i', { style: '--c:#ffb27a' }), el('span', { text: 'Big missions ahead' }), el('small', { text: String(Launch.big().length || '') })), el('button', { className: 'row', on: () => { closePops(); Exo.panel(LX); } }, el('i', { style: '--c:#c9b6ff' }), el('span', { text: 'Planets around other stars' }), el('small', { text: W.exo ? nf(W.exo.n, 0) : '' })), el('p', { className: 'list-t', text: 'Jump to a view' }), ...VIEWS.map(([t, k]) => el('button', { className: 'row', on: () => { closePops(); close(); if (street.on) leave(true); G.setCut(null); const g = SYSTEM[k](); fly(g.o, g); } }, el('i', { style: '--c:#5a83d7' }), el('span', { text: t }), el('small')))); m.append(el('button', { className: 'row', on: () => { m.textContent = ''; m.append(el('button', { className: 'back', on: menu, text: '‹ Replay a moment' }), el('p', { className: 'list-t', text: 'Real flight paths, played at 10 minutes a second.' }), ...MOMENTS.map(x => el('button', { className: 'row', on: () => moment(x) }, el('i', { style: '--c:#ffd27a' }), el('span', { text: x[0] }), el('small')))); } }, el('i', { style: '--c:#ffd27a' }), el('span', { text: 'Replay a moment' }), el('small', { text: String(MOMENTS.length) })), sub1(m, 'Jump inside a planet', '#ff9a50', 'Fall from space to the centre.', () => Object.keys(INSIDE).map(n => [n, () => jumpIn(get(n))])), sub1(m, 'Every country', '#ffe3ad', 'All countries and territories, A to Z.', () => Places.countries().slice().sort((a, b) => a.name.localeCompare(b.name)).map(c => [c.name, () => visit(c)])), sub1(m, 'Walk around a city', '#ffb27a', 'Eye level, in between the buildings.', () => CITIES.slice(0, 10).map(c => [c[0], () => walkIn({ name: c[0], lat: c[1], lon: c[2] })])), sub1(m, 'Visit a city', '#5fe0a0', 'Or search any address.', () => CITIES.map(c => [c[0], () => visit({ name: c[0], lat: c[1], lon: c[2], zoom: c[3] || 15.6 })])), el('p', { className: 'list-t', text: 'Satellites, live' }), el('button', { className: 'row', on: satCount }, el('i', { style: '--c:#8fe3ff' }), el('span', { text: 'How many are up there?' }), el('small', { text: W.sats?.length ? nf(W.sats.length, 0) : '' })), el('button', { className: 'row', on: () => skyPanel() }, el('i', { style: '--c:#8fe3ff' }), el('span', { text: 'What’s above a city' }), el('small')), el('button', { className: 'row', on: () => whoPanel() }, el('i', { style: '--c:#8fe3ff' }), el('span', { text: 'Which city is each one above' }), el('small')), el('p', { className: 'list-t', text: 'Listen' }), el('button', { className: 'row', on: soundList }, el('i', { style: '--c:#ffb27a' }), el('span', { text: 'Sounds of space' }), el('small', { text: String(Object.keys(Snd.CLIPS).length) })), el('p', { className: 'list-t', text: 'Browse' })); for (const k in LISTS) { const n = LISTS[k][1]().length; m.append(el('button', { className: 'row', on: () => list(k) }, el('i', { style: '--c:#a28bdb' }), el('span', { text: LISTS[k][0] }), el('small', { text: k === 'exo' ? nf(6488, 0) : k === 'stars' ? '' : n || '' }))); } }
function soundList() {
  const m = $('explore'); m.textContent = ''; m.append(el('button', { className: 'back', on: menu, text: '‹ Sounds of space' }), el('p', { className: 'list-t', text: 'Space is nearly empty, so most of these are radio or plasma waves played as sound. The Mars ones came from a real microphone.' }));
  for (const [k, c] of Object.entries(Snd.CLIPS)) m.append(el('button', { className: 'row two', 'data-clip': k, on: () => { if (Snd.sound.key === k) return Snd.stop(); Snd.hand(k); const o = c[4] && get(c[4]); if (o && P(o)) { if (street.on || street.busy) leave(true); if (Dive.dive.on) Dive.stop(); go(o); } else toast(c[0] + '. ' + c[2]); } }, el('i', { style: '--c:' + { mic: '#5fe0a0', wave: '#8fb4ff', data: '#ffb27a' }[c[1]] }), el('span', {}, el('b', { text: c[0] }), el('em', { text: Snd.HOW[c[1]] })), el('small', { text: Snd.sound.key === k ? 'Stop' : 'Play' }))); m.scrollTop = 0;
}
function list(k) { const m = $('explore'), [t, f] = LISTS[k]; m.textContent = ''; m.append(el('button', { className: 'back', on: menu, text: '‹ ' + t })); if (k === 'exo') m.append(el('p', { className: 'list-t', text: 'The 80 nearest. Search finds nearly all of them.' })); if (k === 'shuttles') m.append(el('p', { className: 'list-t', text: 'The Shuttle retired in 2011. These are the surviving orbiters and the two that were lost.' })); f().forEach(o => m.append(row(o, closePops))); m.scrollTop = 0; }
// ---- launches and planets around other stars
const LX = { el, toast, fresh, xBtn: () => xBtn(), size, panel: $('panel'), panelIs: k => { pk = k; }, streets: () => street.can !== false, has: n => !!get(n), go: n => go(get(n)), open: o => go(o),
  globe: l => { if (Dive.dive.on) Dive.stop(); if (street.on || street.busy) leave(true); G.setCut(null); pin({ lat: l.la, lon: l.lo, name: l.pad, sub: 'Launch pad', zoom: 15 }, true); }, down: l => { close(); visit({ lat: l.la, lon: l.lo, zoom: 15.4, name: l.pad + ', ' + Launch.site(l) }); } };
Launch.init(LX); $('b-launch').onclick = () => { $('results').hidden = true; if (pk === 'launches' && !$('panel').hidden) return close(); if (Dive.dive.on) Dive.stop(); Launch.panel(); };
function satCount() {
  const p = fresh(), n = W.sats.length, alt = s => (398600.4418 / (s.mm * 2 * Math.PI / 86400) ** 2) ** (1 / 3) - 6378, b = [0, 0, 0]; let sl = 0, late = 0; for (const s of W.sats) { const h = alt(s); b[h < 2000 ? 0 : h > 35000 && h < 37000 ? 2 : 1]++; if (s.name.startsWith('STARLINK')) sl++; late = Math.max(late, s.ep); }
  const d = el('dl'), a = (k, v) => d.append(el('dt', { text: k }), el('dd', { text: v })); a('Starlink', nf(sl, 0)); a('Everyone else', nf(n - sl, 0)); a('Below 2,000 km', nf(b[0], 0)); a('In between', nf(b[1], 0)); a('At about 35,786 km', nf(b[2], 0));
  p.append(xBtn(), el('p', { className: 'k', text: 'Satellites' }), el('h1', { text: nf(n, 0) + ' active satellites' }), el('p', { text: 'That’s a count, not a guess. US Space Force radars and telescopes track every one, and CelesTrak publishes their orbits. spaceIT works out where each one is right now from those.' }), el('div', { className: 'tag' }, el('span', {}, el('b', { text: 'The dots aren’t to scale.' }), ' Most real satellites are only metres across. At true size you couldn’t see a single one from here, so the sky looks far more crowded than it is.')), el('h2', { text: 'Where they are' }), d, el('p', { className: 'src' }, 'Source: ', el('a', { href: SRC.ct[1], target: '_blank', rel: 'noopener', text: SRC.ct[0] }), '. Newest orbit from ' + new Date(late).toISOString().slice(0, 10) + '. Dead satellites, old rockets and debris aren’t shown. Some secret satellites aren’t published.')); size();
}
pop('explore', 'b-explore', () => { Places.load().catch(() => { }); menu(); });
const LN = [['labels', 'Names'], ['orbits', 'Orbits'], ['moons', 'Moons'], ['small', 'Dwarf planets, asteroids, comets'], ['belts', 'Asteroid and Kuiper belts'], ['sats', 'Satellites'], ['craft', 'Spacecraft'], ['trails', 'Spacecraft paths'], ['sites', 'Landing and launch sites'], ['clouds', 'Earth’s clouds'], ['borders', 'Country borders'], ['pads', 'Upcoming launches'], ['stars', 'Stars'], ['exo', 'Stars with known planets'], ['bh', 'Black holes'], ['galaxy', 'Milky Way']];
pop('layers', 'b-layers', () => {
  const m = $('layers'); m.textContent = ''; const t = (name, on, f) => { const b = el('button', { className: 'tog', role: 'switch', on: () => { f(); b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true'); } }, el('span', { text: name }), el('u')); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', !!on); return b; };
  m.append(t('True planet sizes', G.R.trueScale, () => G.R.trueScale = !G.R.trueScale), t('All spacecraft paths', st.showTrails, () => st.showTrails = !st.showTrails), el('hr'), ...LN.map(([k, n]) => t(n, G.layers[k], () => G.layers[k] = G.layers[k] ? 0 : 1)), el('hr'), el('button', { className: 'link', text: 'Sources and credits', on: () => { closePops(); credits(); } }));
});
function credits() {
  const d = $('credits'); d.textContent = ''; const li = (a, b) => el('li', {}, el('b', { text: a + ' ' }), b);
  d.append(el('h2', { text: 'Sources and credits' }), el('ul', {}, li('Positions.', 'Planets are calculated with Astronomy Engine. Moons, asteroids and spacecraft use JPL Horizons data (NASA/JPL-Caltech). Satellites use CelesTrak data.'), li('How exact?', 'Spacecraft and moon data was fetched on 23 December 2026. Craft orbiting other planets drift from their real position within days. Moons stay close for years, but not exact.'), li('Earth up close.', 'NASA Blue Marble imagery. Town names and populations: GeoNames, CC BY 4.0. Country list: mledoze/countries, ODbL.'), li('Planet maps.', 'Solar System Scope, CC BY 4.0, resized. Smaller moons, Pluto, Ceres and Vesta: NASA, JPL, USGS and mission teams, via Wakusei Planets.'), li('3D models.', 'NASA 3D resources, simplified. Craft NASA has no model for (Starlink, GPS, Dragon and others) are drawn for spaceIT. NASA doesn’t endorse spaceIT.'), li('Stars.', 'HYG database (Hipparcos, Yale and Gliese catalogues), CC BY-SA.'), li('Launches.', 'Launch Library 2 by The Space Devs, a volunteer-run list. Dates change often.'), li('Other planets.', 'NASA Exoplanet Archive, ' + nf(W.exo?.n || 6488, 0) + ' confirmed. A few have no measured distance, so they aren’t on the map.'), li('Daily update.', 'New launches, planets and satellites are collected once a day on GitHub. Without a connection, spaceIT uses the copy it came with.'), li('Black holes.', 'Published papers, collected by the Hoshi catalogue.'), li('Inside the planets.', 'Densities and temperatures from published models, linked on each planet. Gravity and pressure are calculated from those.'), li('Sounds.', 'Black holes, Uranus: ' + Snd.CLIPS.sgra[3] + '. Earth, Jupiter’s chorus and shock wave: original space audio recordings provided courtesy of NASA and The University of Iowa, space-audio.org, CC BY 4.0. Mars: NASA/JPL-Caltech and the SuperCam and InSight teams. Sun: SOHO/MDI, A. Kosovichev. Others: NASA. All were shortened and set to a similar loudness. The rush while flying, the rumble inside planets and the wind over streets are made by spaceIT.'), li('Satellites above a city.', 'Worked out from CelesTrak orbits with satellite.js. What each satellite does comes from its operator or its family name. Military jobs are often not published.'), li('Walking.', 'Building outlines: Overture Maps Foundation, made from OpenStreetMap (ODbL), Google Open Buildings (CC BY 4.0) and Microsoft (ODbL). Many buildings have no measured height, so spaceIT guesses from their size and says so. Windows, wall colours, trees and lamps are drawn.'), li('Then and now.', 'Esri World Imagery Wayback. Photo dates come from Esri.'), li('Borders.', 'Natural Earth and OpenStreetMap. Lines that countries disagree about are dashed. They show who controls what on the ground, not any government’s official map.'), li('Traffic.', 'TomTom, using your own key.'), li('Streets.', 'Photos: Esri and its imagery partners. Streets and buildings: OpenStreetMap contributors, OpenMapTiles, OpenFreeMap. Heights: Mapzen and AWS terrain tiles. City names: Open-Meteo and GeoNames. Addresses: Nominatim.')), el('button', { text: 'Close', on: () => d.close() })); d.showModal();
}
addEventListener('hashchange', () => { const o = W.byId[decodeURIComponent(location.hash.slice(1))]; if (o && o !== sel) go(o); });
timeUI(); start(); reach();
