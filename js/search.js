// Search: names first, then a small set of plain-English questions.
import { W, S, P, get, satObj } from './world.js';
import { len, sub, LY } from './math.js';

const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'*]/g, '').replace(/[^a-z0-9+.]+/g, ' ').trim();
const ALIAS = { 'international space station': 'iss space station', 'james webb space telescope': 'jwst webb', 'hubble space telescope': 'hst', tiangong: 'css chinese space station', '67p': 'churyumov gerasimenko rosetta', 'nancy grace roman space telescope': 'roman', 'rigil kentaurus': 'alpha centauri a', toliman: 'alpha centauri b', kamooalewa: 'kamo oalewa', 'sagittarius a': 'sgr a galactic center centre', 'mars reconnaissance orbiter': 'mro', 'lunar reconnaissance orbiter': 'lro', 'tesla roadster': 'starman elon', moon: 'luna', 'solar 1': 'swfo', shenlong: 'chinese spaceplane', 'x 37b': 'spaceplane', 'europa clipper': 'clipper' };
const RANK = { planet: 0, star: 5, moon: 2, dwarf: 2, station: 1, craft: 2, site: 3, hidden: 3, bh: 3, comet: 4, asteroid: 4, exo: 6, sat: 8 };
let idx = null; export const dirty = () => idx = null;
function index() {
  idx = W.all.filter(o => o.kind !== 'sat').map(o => { const n = plain(o.name); return { o, n, a: plain((ALIAS[n] || '') + ' ' + (o.alt || []).join(' ')), t: plain(o.type || '') }; });
}
const E = () => P(get('Earth')), by = f => (a, b) => f(a) - f(b);
const kind = k => W.all.filter(o => o.kind === k);
const dist = o => len(sub(P(o), E()));

export const LISTS = {
  planets: ['Planets', () => kind('planet')], dwarfs: ['Dwarf planets', () => kind('dwarf')], moons: ['Moons', () => kind('moon')], small: ['Asteroids and comets', () => [...kind('asteroid'), ...kind('comet')]],
  live: ['In Earth orbit', () => [...kind('station').filter(o => !o.minor), ...crewShips(), ...kind('hidden').filter(o => o.type.includes('orbit') && o.parent.name === 'Earth')]],
  sats: ['Satellites, NASA’s own models', () => kind('station').filter(o => o.minor || o.name === 'Hubble Space Telescope').sort((a, b) => a.type.includes('retired') - b.type.includes('retired') || a.name.localeCompare(b.name))],
  craft: ['Spacecraft', () => kind('craft').sort(by(o => ({ Active: 0, Cruising: 1, Passive: 2, Ended: 3 }[o.status])))],
  shuttles: ['Space Shuttles', () => [...kind('site').filter(o => o.type === 'Space Shuttle'), ...kind('hidden').filter(o => o.type.includes('Shuttle'))]],
  sites: ['Landing and launch sites', () => kind('site').filter(o => o.type !== 'Space Shuttle')],
  stars: ['Nearest stars', () => S.names.slice().sort(by(o => o.ly)).slice(0, 60)],
  bh: ['Black holes', () => S.bh.slice().sort(by(o => o.ly))],
  exo: ['Nearest planets around other stars', () => S.planets.slice().sort(by(o => o.ly)).slice(0, 80)]
};
export const crewShips = () => W.sats.filter(s => /^(CREW DRAGON|SOYUZ-MS|SHENZHOU-\d+ \(|PROGRESS-MS|CYGNUS|TIANZHOU)/.test(s.name)).map(satObj);

function ask(q) {
  const near = /near|clos/.test(q), big = /big|larg|giant/.test(q), small = /small|tini/.test(q);
  if (/black hole/.test(q)) return ['Black holes, nearest first', S.bh.slice().sort(by(o => o.ly))];
  const m = q.match(/moons? (?:of|around|orbiting) (\w+)|(\w+?)s? (?:\w+ )?moons?$/), pn = m && (m[1] || m[2]), pl = pn && W.all.find(o => o.kind !== 'moon' && (plain(o.name) === pn || plain(o.name) + 's' === pn));
  if (/moon/.test(q) && (pl || big || small)) { const l = kind('moon').filter(o => !pl || o.parent === pl).sort(by(o => small ? o.r : -o.r)); if (l.length) return [(small ? 'Smallest' : 'Largest') + ' moons' + (pl ? ' of ' + pl.name : ''), l]; }
  if (/earth.?like|habitable|life|similar to earth|another earth/.test(q)) return ['Roughly Earth-sized and mild, nearest first. Nobody knows yet if any has air or life.', S.planets.filter(o => o.re && o.re >= .7 && o.re <= 1.7 && o.teq && o.teq > 190 && o.teq < 320).sort(by(o => o.ly)).slice(0, 40)];
  if (/new(est)?|recent|latest/.test(q) && /planet/.test(q)) return ['Newest planets around other stars', S.planets.slice().sort((a, b) => (b.pub || String(b.yr)).localeCompare(a.pub || String(a.yr)) || a.ly - b.ly).slice(0, 60)];
  if (/two suns|two stars|binary/.test(q)) return ['Planets with two suns, nearest first', S.planets.filter(o => o.cb).sort(by(o => o.ly)).slice(0, 60)];
  if (/hot/.test(q) && /planet/.test(q)) return ['Hottest known planets', S.planets.filter(o => o.teq).sort(by(o => -o.teq)).slice(0, 40)];
  if (/exoplanet|planets? around|other stars|super.?earth|gas giants?/.test(q)) { const f = /super/.test(q) ? 1 : /gas giant/.test(q) ? 3 : -1; return ['Planets around other stars, nearest first', S.planets.filter(o => f < 0 || o.cls === f).sort(by(o => o.ly)).slice(0, 60)]; }
  if (/star/.test(q) && (near || /^stars?$/.test(q))) return ['Nearest stars', S.names.slice().sort(by(o => o.ly)).slice(0, 40)];
  if (/planet/.test(q) && near) return ['Planets, nearest to Earth right now', kind('planet').filter(o => o.name !== 'Earth').sort(by(dist))];
  if (/planet/.test(q) && (big || small)) return [big ? 'Largest planets' : 'Smallest planets', kind('planet').sort(by(o => big ? -o.r : o.r))];
  if (/shuttle/.test(q)) return ['Space Shuttles', LISTS.shuttles[1]()];
  if (/^(real )?satellites?$|^nasa satellites?$/.test(q)) return LISTS.sats[1]().length ? [LISTS.sats[0], LISTS.sats[1]()] : null;
  if (/far|distant/.test(q) && /craft|probe|human|space/.test(q)) return ['Most distant spacecraft', kind('craft').filter(P).sort(by(o => -dist(o)))];
  if (/stations?$|astronaut|in orbit|in space now|who is/.test(q)) return LISTS.live[1]().length ? ['In Earth orbit', LISTS.live[1]()] : null;
  for (const [re, k] of [[/^planets?$/, 'planets'], [/^dwarf/, 'dwarfs'], [/^moons?$/, 'moons'], [/^asteroids?|^comets?/, 'small'], [/^spacecrafts?$|^probes?$|^missions?$/, 'craft'], [/landing|launch site/, 'sites']]) if (re.test(q)) return [LISTS[k][0], LISTS[k][1]()];
  return null;
}
export function search(raw) {
  const q = plain(raw); if (!q) return null; if (!idx) index();
  const out = []; for (const e of idx) {
    let s = 99; if (e.n === q) s = 0; else if (e.a.split(' ').includes(q) || (e.a && (' ' + e.a + ' ').includes(' ' + q + ' '))) s = 1; else if (e.n.startsWith(q)) s = 2; else if ((' ' + e.n).includes(' ' + q)) s = 3; else if (q.length > 2 && e.n.includes(q)) s = 5; else if (q.length > 3 && e.n.replace(/ /g, '').startsWith(q.replace(/ /g, ''))) s = 2; else if (q.length > 2 && (e.a.includes(q))) s = 6;
    if (s < 99) out.push([s * 10 + (e.o.minor ? 4 : RANK[e.o.kind]) + e.n.length / 100, e.o]);
  }
  out.sort((a, b) => a[0] - b[0]); const names = out.map(x => x[1]);
  if (names.length < 30 && q.length > 2) { const r = q.toUpperCase(), d = r.replace(/ /g, '-'); let c = 0; for (const s of W.sats) if ((!s.obj || s.obj.kind === 'sat') && (s.name.includes(r) || s.name.includes(d) || String(s.norad) === r)) { names.push(satObj(s)); if (++c > 20) break; } }
  const a = ask(q); const exact = out[0] && out[0][0] < 20;
  if (a && !exact) return { title: a[0], items: a[1].slice(0, 60) };
  return { title: '', items: names.slice(0, 40) };
}
