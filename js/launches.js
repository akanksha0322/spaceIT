// Upcoming rocket launches: which rocket, from where, when, who is on board, and the big missions ahead.
import { slim } from './launch-slim.js';
export const LIVE = 'https://raw.githubusercontent.com/akanksha0322/spaceIT/live/'; // refreshed once a day by .github/workflows/daily.yml
export const quick = async (u, ms = 7000) => { const r = await fetch(u, { signal: AbortSignal.timeout(ms) }); if (!r.ok) throw Error(r.status); return r.json(); };
const LL = 'https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=40&mode=list&hide_recent_previous=true';
const H = 36e5, D = 24 * H; export const data = { l: [], at: 0, fresh: 0 };
const exact = l => /^(Second|Minute|Hour)$/.test(l.p), gone = l => /Success|Fail/i.test(l.s) || l.t < Date.now() - (exact(l) ? 1.5 * H : l.p === 'Day' ? 1.5 * D : 3 * D);
export const all = () => data.l.filter(l => !gone(l)), byId = id => data.l.find(l => l.id === id);
// where the makers of a mission have said something newer than Launch Library
const NEWER = { 'Gaganyaan-4': [Date.UTC(2028, 11, 31), 'India’s first flight with astronauts. In December 2026 the Indian government said it is planned for 2028, after three test flights without people.'] };
const take = j => { if (!(j?.l?.length) || j.at < data.at) return; data.l = j.l; for (const l of data.l) { const q = NEWER[l.n]; if (q && l.p === 'Year' && l.t < q[0]) { l.t = q[0]; l.d = q[1]; } } data.at = j.at; data.n = j.n; data.l.sort((a, b) => a.t - b.t); };
// newest times straight from Launch Library, at most once every half hour per visitor
function patch(rows) { for (const r of rows) { const l = byId(r.id), q = slim(r); if (l) { l.t = q.t; l.p = q.p; l.s = q.s; } else if (q.t < Date.now() + 40 * D) data.l.push(q); } data.l.sort((a, b) => a.t - b.t); }
let wait; export function load(bundled, then) {
  return wait ||= (async () => {
    try { take(await bundled()); then(); } catch { }
    try { take(await quick(LIVE + 'launches.json')); } catch { }
    let c = null; try { c = JSON.parse(localStorage.getItem('spaceit-ll') || 'null'); } catch { }
    if (!(c && Date.now() - c.at < H / 2)) try { const j = await quick(LL, 12000); c = { at: Date.now(), r: j.results.map(({ id, name, net, net_precision, status }) => ({ id, name, net, net_precision, status })) }; try { localStorage.setItem('spaceit-ll', JSON.stringify(c)); } catch { } } catch { }
    if (c?.r && c.at > data.at) { patch(c.r); data.fresh = c.at; } then();
  })();
}
// ---- words
const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], two = n => String(n).padStart(2, '0');
export function when(l, short) {
  const d = new Date(l.t), u = [d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()], y = u[0];
  if (exact(l)) { const h = d.getHours(); return d.getDate() + ' ' + M[d.getMonth()] + (d.getFullYear() !== new Date().getFullYear() && !short ? ' ' + d.getFullYear() : '') + (short ? '' : ', ' + (l.p === 'Hour' ? 'around ' : '') + (h % 12 || 12) + ':' + two(d.getMinutes()) + (h < 12 ? ' am' : ' pm')); }
  if (l.p === 'Day') return u[2] + ' ' + M[u[1]] + (short ? '' : ' ' + y); if (l.p === 'Month') return (short ? '' : 'Sometime in ') + M[u[1]] + ' ' + y;
  const q = { 'Quarter 1': 'Jan to Mar', 'Quarter 2': 'Apr to Jun', 'Quarter 3': 'Jul to Sep', 'Quarter 4': 'Oct to Dec', 'Year Half 1': 'Jan to Jun', 'Year Half 2': 'Jul to Dec' }[l.p]; if (q) return q + ' ' + y;
  return l.p === 'Year' ? (short ? '' : 'Sometime in ') + y : l.p === 'Fiscal Year' ? 'by Sep ' + y : 'No date yet';
}
export const sure = l => l.s === 'Go' && exact(l) ? ['go', 'Confirmed', 'The launch company has confirmed this time. Weather or a fault can still move it.'] : l.s === 'Hold' ? ['maybe', 'On hold', 'The countdown is paused.'] : /Flight/.test(l.s) ? ['go', 'Flying now', 'It has lifted off.'] : exact(l) || l.p === 'Day' ? ['maybe', 'Likely', 'There is a target date, but it isn’t confirmed yet.'] : ['guess', 'Rough guess', 'No exact date yet. Plans this far out often slip.'];
export const site = l => (l.loc || '').split(',')[0].replace(/ (SFB|SFS)$/, '').replace(/^Rocket Lab Launch Complex \d.*/, 'Mahia, New Zealand').replace(/^Satish Dhawan.*/, 'Sriharikota, India') || 'Place not announced';
export const land = l => (l.loc || '').replace("People's Republic of China", 'China').replace('Russian Federation', 'Russia').replace('Republic of Kazakhstan', 'Kazakhstan');
// where a mission is heading, and what to fly to in spaceIT
export function dest(l) {
  const n = l.n, s = l.c?.[0]?.to || '', o = l.o || '';
  if (/Dragonfly/.test(n)) return ['Titan, Saturn’s moon', 'Titan']; if (/ExoMars|Rosalind/.test(n) || /Mars/.test(o)) return ['Mars', 'Mars']; if (/Venus/.test(n + o)) return ['Venus', 'Venus'];
  if (/Space Station/.test(s)) return ['The Space Station', 'International Space Station']; if (/Tiangong/.test(s + n)) return ['China’s Tiangong station', 'Tiangong']; if (/Haven/.test(s)) return ['The Haven-1 station', null];
  if (/RAMSES/.test(n)) return ['Asteroids Apophis and Phaethon', 'Apophis']; if (/Asteroid/.test(o)) return ['The asteroids', null]; if (/Lunar/.test(o)) return ['The Moon', 'Moon']; if (/L2/.test(o)) return ['1.5 million km from Earth', null]; if (/Helio/.test(o)) return ['Deep space', null]; if (/Sub/.test(o)) return ['Up and back down', null];
  return [/Geosta/.test(o) ? 'High orbit, 35,786 km up' : /Medium/.test(o) ? 'Medium Earth orbit' : /Polar|Sun-S/.test(o) ? 'Low orbit over the poles' : /Low/.test(o) ? 'Low Earth orbit' : /Ellip/.test(o) ? 'Stretched orbit around Earth' : 'Not announced', null];
}
const people = l => /Human|Tourism/.test(l.ty || '') && !/HLS|Haven-1$|Starlab|Gateway|Argonaut/.test(l.n) || l.c?.some(c => c.w.length), beyond = l => !!dest(l)[1] && !/Space Station|Tiangong/.test(dest(l)[0]) || /Deep space|1\.5 million|asteroids/i.test(dest(l)[0]), india = l => /India/.test(l.loc) || /ISRO|Indian/.test(l.by || '');
const GROUPS = [['All', () => true], ['With people', people], ['Moon and beyond', beyond], ['India', india]];
export const big = () => all().filter(l => l.big && l.p !== 'Decade');
export const pads = () => { const by = {}, lim = Date.now() + 75 * D; for (const l of all()) if (l.t < lim && isFinite(l.la) && isFinite(l.lo) && l.pad) { const k = Math.round(l.la) + ',' + Math.round(l.lo); by[k] ||= l; } return Object.values(by).slice(0, 14); };
const plain = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
export function find(raw) { // for the search box
  const q = plain(raw); if (q.length < 3) return null; const l = all();
  if (/\b(launch|launches|launching|rockets?|lift ?off|taking off|countdown)\b/.test(q) || /upcoming|(next|future|big) missions?/.test(q)) { const w = q.replace(/\b(next|upcoming|future|big|rocket|rockets|launch|launches|launching|missions?|when|is|the|are|what|soon|lift ?off|taking|off|countdown|schedule|from|in|of|today|this|week|to)\b/g, ' ').trim().split(/ +/).filter(Boolean), m = w.length ? l.filter(x => w.every(k => plain([x.n, x.r, x.loc, x.by, dest(x)[0]].join(' ')).includes(k))) : l; return { all: 1, l: (m.length ? m : l).slice(0, 6) }; }
  return { l: l.filter(x => (' ' + plain(x.n)).includes(' ' + q)).slice(0, 3) };
}
// ---- the panel
let X, T; export const init = x => X = x;
const count = t => { let s = Math.floor((t - Date.now()) / 1000); const up = s < 0; s = Math.abs(s); return [up, Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60]; };
function ticker(l) {
  const { el } = X, box = el('div', { className: 'tick', role: 'timer', 'aria-live': 'off' }), n = ['days', 'hours', 'min', 'sec'].map(k => { const b = el('b'); box.append(el('div', {}, b, el('small', { text: k }))); return b; }), note = el('p', { className: 'late', hidden: true });
  const run = () => { const [up, ...v] = count(l.t); v.forEach((x, i) => { const s = i ? two(x) : String(x); if (n[i].textContent !== s) n[i].textContent = s; }); box.hidden = up; note.hidden = !up; if (up) note.textContent = 'The planned time has passed. The result shows up here soon after.'; }; run(); clearInterval(T); T = setInterval(() => box.isConnected && !X.panel.hidden ? run() : clearInterval(T), 1000); return el('div', {}, box, note);
}
const chip = l => { const [c, t] = sure(l); return X.el('span', { className: 'sure ' + c, text: t }); };
const crew = l => (l.c || []).flatMap(c => c.w);
const line = l => X.el('button', { className: 'row lrow', on: () => show(l) }, X.el('i', { style: '--c:' + { go: '#5fe0a0', maybe: '#ffd27a', guess: '#8d9ab5' }[sure(l)[0]] }), X.el('span', {}, X.el('b', { text: l.n }), X.el('em', { text: [l.r?.replace(/ \(.*\)$/, '').replace(' Block 5', ''), site(l)].filter(Boolean).join(' · ') })), X.el('small', { text: when(l, 1) }));
function acts(l, first) {
  const { el } = X, a = el('div', { className: 'acts' }); if (l.v && l.t < Date.now() + 14 * D) a.append(el('a', { className: 'btn' + (first ? ' main' : ''), href: l.v, target: '_blank', rel: 'noopener', text: 'Watch it live' }));
  if (isFinite(l.la) && isFinite(l.lo)) { a.append(el('button', { text: 'Pad from above', on: () => X.globe(l) })); if (X.streets()) a.append(el('button', { text: 'Pad up close', on: () => X.down(l) })); } return a;
}
const src = () => { const { el } = X, at = Math.max(data.fresh, data.at); return el('p', { className: 'src' }, 'Source: ', el('a', { href: 'https://thespacedevs.com/llapi', target: '_blank', rel: 'noopener', text: 'Launch Library 2 by The Space Devs' }), '. Times are in your time zone.' + (at ? ' Checked ' + new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) + '.' : '')); };
let tab = 0, grp = 0;
export function panel(t = tab) {
  const { el } = X, p = X.fresh(); tab = t; X.panelIs('launches'); const l = all();
  p.append(X.xBtn(), el('p', { className: 'k', text: 'Launches' }), el('h1', { text: t ? 'Big missions ahead' : 'What’s launching next' }), el('div', { className: 'tabs', role: 'tablist' }, ...['Coming up', 'Big missions'].map((n, i) => el('button', { text: n, role: 'tab', 'aria-selected': String(i === t), on: () => panel(i) })))); X.size();
  if (!l.length) { p.append(el('p', { text: 'The launch list didn’t load. Check your connection and open this again.' })); return; }
  if (t) {
    p.append(el('p', { text: 'Crewed flights, Moon landers, planet probes and new space telescopes. The Space Shuttle retired in 2011, so people now fly on Dragon, Soyuz, Shenzhou, Starliner and Orion, with India’s Gaganyaan on the way.' })); let y = 0;
    for (const m of big()) { const q = new Date(m.t).getUTCFullYear(); if (q !== y) p.append(el('h2', { text: String(y = q) })); const c = crew(m), r = line(m); r.querySelector('em').textContent = 'To: ' + dest(m)[0] + (c.length ? ' · ' + c.length + (c.length > 1 ? ' people' : ' person') : ''); p.append(r); }
    p.append(src()); return;
  }
  const n = l.find(exact) || l[0]; p.append(el('div', { className: 'next' }, el('div', { className: 'nh' }, el('b', { text: n.n }), chip(n)), exact(n) ? ticker(n) : null, el('p', { text: when(n) + '. ' + (n.r || '') + ' from ' + site(n) + '.' }), acts(n, 1), el('button', { className: 'more-l', text: 'What this mission does', on: () => show(n) })));
  const chips = el('div', { className: 'chips' }), box = el('div'); p.append(chips, box, src());
  const draw = () => { chips.replaceChildren(...GROUPS.map(([k], i) => el('button', { className: i === grp ? 'on' : '', text: k, on: () => { grp = i; draw(); } }))); const f = l.filter(x => (grp || x !== n) && GROUPS[grp][1](x)), now = Date.now(), G = [['Next 7 days', x => exact(x) && x.t < now + 7 * D], ['Next 30 days', x => x.t < now + 30 * D && (exact(x) || x.p === 'Day')], ['Later', () => true]], used = new Set(); box.textContent = ''; let k = 0; for (const [h, q] of G) { const r = f.filter(x => !used.has(x) && q(x)); r.forEach(x => used.add(x)); const s = r.slice(0, 70 - k); k += s.length; if (s.length) box.append(el('h2', { text: h }), ...s.map(line)); } if (!k) box.append(el('p', { text: 'Nothing on the list right now.' })); }; draw();
}
export function show(l) {
  const { el } = X, p = X.fresh(); X.panelIs('launches'); const [, st, why] = sure(l), d = dest(l), dl = el('dl'), a = (k, v) => v && dl.append(el('dt', { text: k }), el('dd', { text: v })), c = l.c || [];
  p.append(X.xBtn(), el('button', { className: 'back', text: '‹ All launches', on: () => panel(tab) }), el('p', { className: 'k', text: l.ty === 'Government/Top Secret' ? 'Government, details secret' : l.ty || 'Launch' }), el('h1', { text: l.n })); if (exact(l)) p.append(ticker(l)); if (l.d) p.append(el('p', { text: l.d }));
  p.append(acts(l, 1), el('div', { className: 'tag ' + (sure(l)[0] === 'go' ? '' : 'ill') }, el('span', {}, el('b', { text: st + '.' }), ' ' + why)));
  a('When', when(l)); a('Rocket', l.r); a('Launched by', l.by); a('Spacecraft', c.map(x => x.n).join(', ')); a('On board', crew(l).join(', ') || (people(l) && c.length ? 'Crew not announced yet' : '')); a('Going to', d[0]); a('Pad', l.pad === 'Unknown Pad' ? '' : l.pad); a('Place', land(l)); p.append(el('h2', { text: 'Details' }), dl);
  if (d[1] && X.has(d[1])) p.append(el('h2', { text: 'Fly to' }), el('div', { className: 'chips' }, el('button', { text: 'Where it’s going: ' + d[1], on: () => X.go(d[1]) }))); p.append(src()); X.size();
}
