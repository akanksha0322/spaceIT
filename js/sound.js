// Sounds of space. Real recordings and signals from NASA missions, plus two soft effects made here (flying and falling).
// Nothing plays until the first click or key press, and the speaker button turns it all off.
const A = f => window.SPACEIT_ASSETS?.[f] || f;
export const HOW = { mic: 'Real sound, recorded by a microphone', wave: 'Real signal, played as sound', data: 'Data turned into sound' };
const IOWA = 'NASA and the University of Iowa, space-audio.org, CC BY 4.0', CH = 'NASA/CXC/SAO/K. Arcand, SYSTEM Sounds (M. Russo, A. Santaguida)', MARS = 'NASA/JPL-Caltech';
// key: [title, how, what you hear, credit, object to fly to]
export const CLIPS = {
  perseus: ['Black hole in the Perseus galaxy cluster', 'wave', 'Pressure waves this black hole sends through the hot gas around it. The real note is far too low to hear, so NASA raised it 57 and 58 octaves.', CH],
  m87: ['Black hole M87*, and its jet', 'data', 'X-ray, visible and radio views of the giant black hole and its jet, each given its own range of notes.', CH],
  sgra: ['Black hole at the centre of our galaxy', 'data', 'The first image of Sagittarius A*, read like a radar sweep. Brighter parts are louder. Faster, closer material sounds higher.', CH, 'Sagittarius A*'],
  v404: ['Black hole V404 Cygni', 'data', 'Rings of X-ray light bouncing off dust around the black hole, played from the centre outwards.', CH, 'V404 Cygni'],
  sun: ['The Sun, humming', 'wave', 'The whole Sun swells and shrinks as sound waves bounce around inside it. This is 40 days of that, sped up 42,000 times.', 'SOHO/MDI, A. Kosovichev, Stanford. SOHO is a project of ESA and NASA', 'Sun'],
  earth: ['Earth’s dawn chorus', 'wave', 'Radio waves made by electrons in the belts around Earth. Played as sound, they chirp like birds.', IOWA, 'Earth'],
  whistler: ['Lightning, heard from space', 'wave', 'Radio pulses from lightning on Earth. High notes travel faster than low ones, so each flash becomes a falling whistle.', IOWA, 'Earth'],
  mars: ['Wind on Mars', 'mic', 'Recorded by the Perseverance rover on its fourth Martian day, February 2021. It is muffled because the mast was still folded down.', MARS + '/LANL/CNES/CNRS/ISAE-Supaéro', 'Mars'],
  rover: ['Perseverance driving on Mars', 'mic', 'Metal wheels crunching over rock, March 2021.', MARS, 'Perseverance'],
  helicopter: ['Ingenuity flying on Mars', 'mic', 'The little helicopter’s blades, heard by the rover. Other noise was filtered out and the hum made louder.', MARS + '/LANL/CNES/CNRS/ISAE-Supaéro', 'Perseverance'],
  quake: ['A quake on Mars', 'wave', 'Felt by the InSight lander on 25 July 2019, then sped up so you can hear it.', MARS + '/CNES/IPGP/Imperial College London', 'InSight'],
  jupiter: ['Jupiter’s chorus', 'wave', 'Radio waves from electrons spiralling through Jupiter’s radiation belts.', IOWA, 'Jupiter'],
  lightning: ['Lightning on Jupiter', 'wave', 'Radio whistles from lightning in Jupiter’s clouds, picked up by Voyager.', 'NASA', 'Jupiter'],
  bowshock: ['Crossing Jupiter’s shock wave', 'wave', 'A spacecraft hitting the place where the solar wind slams into Jupiter’s magnetic field.', IOWA, 'Voyager 1'],
  ganymede: ['Flying past Ganymede', 'wave', 'Juno’s radio receiver during its close pass on 7 June 2021, shifted down so you can hear it. The pitch jumps when Juno crosses into another part of the moon’s magnetic field.', 'NASA/JPL-Caltech/SwRI/University of Iowa', 'Ganymede'],
  saturn: ['Saturn’s radio song', 'wave', 'Radio waves linked to Saturn’s auroras, recorded by Cassini and shifted down so you can hear them.', 'NASA', 'Saturn'],
  enceladus: ['Enceladus', 'wave', 'A signal Cassini picked up near Saturn’s icy moon, turned into sound by NASA.', 'NASA', 'Enceladus'],
  uranus: ['Uranus and its ring', 'data', 'A telescope picture read from left to right. The cello is the ring, the high notes are X-rays.', 'NASA/CXC/SAO, SYSTEM Sounds', 'Uranus'],
  kepler: ['A flickering star', 'data', 'The changing light of star KIC 7671081B, seen by the Kepler telescope.', 'NASA', 'Kepler'],
  sputnik: ['Sputnik 1', 'wave', 'The beep of the first satellite, 1957.', 'NASA']
};
const OWN = { Juno: 'ganymede', Cassini: 'saturn' }; for (const k of ['quake', 'rover', 'kepler', 'enceladus', 'uranus', 'saturn', 'ganymede', 'bowshock', 'jupiter', 'mars', 'earth', 'sun', 'v404', 'sgra']) OWN[CLIPS[k][4]] = k;
export const clipFor = o => !o ? null : OWN[o.name] || (o.kind === 'bh' ? 'perseus' : null);

export const sound = { on: true, ok: false, key: null };
try { sound.on = localStorage.getItem('spaceit-sound') !== 'off'; } catch { }
let cb = () => { }, a = null, ctx, fly, rum, air; export const onchange = f => cb = f;
const VOL = .62;
function fade(x, to, ms, end) { clearInterval(x._f); const v0 = x.volume, t0 = performance.now(); x._f = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms); x.volume = v0 + (to - v0) * k; if (k === 1) { clearInterval(x._f); end?.(); } }, 40); }
export function stop(ms = 900) { const x = a; a = null; if (sound.key) { sound.key = null; cb(); } if (x) fade(x, 0, ms, () => { x.pause(); x.removeAttribute('src'); }); }
export function play(k) {
  if (!CLIPS[k] || !sound.on || !sound.ok) return false; stop(700); const x = a = new Audio(A('sounds/' + k + '.mp3')); x.volume = 0; sound.key = k; cb();
  x.onended = () => { if (a === x) { a = null; sound.key = null; cb(); } }; x.onerror = () => { if (a === x) { a = null; sound.key = null; cb('error'); } };
  x.play().then(() => a === x && fade(x, VOL, 900), () => { if (a === x) { a = null; sound.key = null; cb(); } }); return true;
}
export function toggle(v = !sound.on) { sound.on = v; try { localStorage.setItem('spaceit-sound', v ? 'on' : 'off'); } catch { } if (!v) { stop(250); mix(0, 0, 0); } cb(); }
// browsers only allow sound after a click or key press
export function unlock() { if (sound.ok) return; sound.ok = true; try { make(); } catch { } }
function make() {
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ctx = new C(); const n = ctx.sampleRate * 4, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); let br = 0; for (let i = 0; i < n; i++) { br = (br + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = br * 3.2; } for (let i = 0; i < 4000; i++) d[i] = d[i] * i / 4000 + d[n - 4000 + i] * (1 - i / 4000);
  const ch = (type, f, q) => { const s = ctx.createBufferSource(), w = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; s.loop = true; s.loopEnd = (n - 4000) / ctx.sampleRate; w.type = type; w.frequency.value = f; w.Q.value = q; g.gain.value = 0; s.connect(w).connect(g).connect(ctx.destination); s.start(0, Math.random() * 3); return { w, g }; };
  fly = ch('bandpass', 300, .8); rum = ch('lowpass', 90, .7); air = ch('bandpass', 700, .5);
}
const set = (c, v, f) => { if (!c) return; const t = ctx.currentTime; c.g.gain.setTargetAtTime(v, t, .18); if (f) c.w.frequency.setTargetAtTime(f, t, .2); };
let was = ''; function mix(f, r, w, ff, rf) { const k = [f, r, w, ff, rf].map(x => (x || 0).toFixed(2)).join(); if (k === was) return; was = k; if (ctx?.state === 'suspended' && f + r + w > 0) ctx.resume(); set(fly, f, ff); set(rum, r, rf); set(air, w); }
let last;
// called a few times a second with what the map is doing
export function tick({ flight, focus, dive, depth, street, km, hidden }) {
  if (!sound.on || !sound.ok) return; if (hidden) return mix(0, 0, 0);
  const p = flight ? Math.min(flight.t / flight.T, 1) : 0, sw = flight && flight.T > 1.6 ? Math.sin(Math.PI * p) ** 2 : 0;
  mix(sw * .34, dive ? .5 + depth * .35 : 0, street ? Math.max(.02, Math.min(.12, .02 + km * .0016)) : 0, 160 + 900 * sw, 150 - depth * 80);
  const at = dive || street ? null : flight ? flight.to : focus; if (at === last) return; last = at; const k = clipFor(at);
  if (k) { if (sound.key !== k && !(sound.key && CLIPS[sound.key][4] === at.name)) play(k); } else if (sound.key && !sound.hand) stop(1400); sound.hand = 0;
}
// play from a list: keeps going while you fly to it
export function hand(k) { if (!sound.on) toggle(true); unlock(); sound.hand = 1; return play(k); }
