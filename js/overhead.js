// Which satellites are above a place, and which place is under a satellite.
import { propagate, gstime, eciToEcf, eciToGeodetic, geodeticToEcf, ecfToLookAngles } from 'satellite.js';
import { W, satRec, satsValid } from './world.js';
import * as Places from './places.js';
const R = Math.PI / 180;
function eci(s, t) { let r; try { r = propagate(satRec(s), new Date(t)); } catch { return null; } const p = r?.position; return p && isFinite(p.x) && Math.hypot(p.x, p.y, p.z) > 6400 ? p : null; }
export const DIRS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
export const dirName = az => DIRS[Math.round(az / 45) % 8];
export function lookAt(s, ob, t, g = gstime(new Date(t))) { const p = eci(s, t); if (!p) return null; const l = ecfToLookAngles(ob, eciToEcf(p, g)); return { el: l.elevation / R, az: (l.azimuth / R + 360) % 360, km: l.rangeSat, p }; }
export const observer = (lat, lon) => ({ latitude: lat * R, longitude: lon * R, height: .1 });

// every satellite above the horizon of a place. Done in small pieces so the map keeps moving
export async function above(lat, lon, alive = () => true) {
  if (!satsValid()) return null; const ob = observer(lat, lon), out = [], t = W.t, g = gstime(new Date(t)); let c = performance.now();
  for (const s of W.sats) { const l = lookAt(s, ob, t, g); if (l && l.el > 0) out.push({ s, el: l.el, az: l.az, km: l.km }); if (performance.now() - c > 9) { await new Promise(r => setTimeout(r)); if (!alive()) return null; c = performance.now(); } }
  return out.sort((a, b) => b.el - a.el);
}
// the ground under a satellite, and the nearest town worth naming
export function below(s) {
  if (!satsValid()) return null; const p = eci(s, W.t); if (!p) return null; const q = eciToGeodetic(p, gstime(new Date(W.t))), lat = q.latitude / R, lon = ((q.longitude / R + 540) % 360) - 180, n = Places.nearest(lat, lon); return { lat, lon, h: q.height, ...n };
}
export function say(b) { // "right over Nagpur, India", "310 km south-west of Perth, Australia"
  if (!b?.place) return ''; const n = b.place.name + (b.place.sub ? ', ' + b.place.sub.split(', ').pop() : ''), k = b.km; if (k < 30) return 'Right over ' + n;
  const y = Math.sin((b.lon - b.place.lon) * R) * Math.cos(b.lat * R), x = Math.cos(b.place.lat * R) * Math.sin(b.lat * R) - Math.sin(b.place.lat * R) * Math.cos(b.lat * R) * Math.cos((b.lon - b.place.lon) * R), d = dirName((Math.atan2(y, x) / R + 360) % 360), km = k < 100 ? Math.round(k) : Math.round(k / 10) * 10;
  return km.toLocaleString('en-US') + ' km ' + d + ' of ' + n;
}
function sunAt(t) { // direction of the Sun, good to a hundredth of a degree or so
  const n = t / 864e5 + 2440587.5 - 2451545, L = (280.46 + .9856474 * n) * R, g = (357.528 + .9856003 * n) * R, l = L + (1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * R, e = 23.439 * R; return { x: Math.cos(l), y: Math.cos(e) * Math.sin(l), z: Math.sin(e) * Math.sin(l) };
}
// next times a satellite passes over a place in the coming two days
export function passes(s, lat, lon, max = 3) {
  const ob = observer(lat, lon), out = [], step = 30e3; let cur = null; const oe = geodeticToEcf(ob), on = Math.hypot(oe.x, oe.y, oe.z);
  for (let t = W.t; t < W.t + 48 * 36e5 && out.length < max; t += step) {
    const l = lookAt(s, ob, t); if (!l) return out;
    if (l.el > 10) { cur ||= { from: t, top: 0 }; if (l.el > cur.top) { cur.top = l.el; cur.t = t; cur.az = l.az; const u = sunAt(t), k = l.p.x * u.x + l.p.y * u.y + l.p.z * u.z, off = Math.hypot(l.p.x - k * u.x, l.p.y - k * u.y, l.p.z - k * u.z), q = eciToEcf(u, gstime(new Date(t))); cur.lit = k > 0 || off > 6378; cur.dark = (q.x * oe.x + q.y * oe.y + q.z * oe.z) / on < -.1; } cur.to = t; }
    else if (cur) { if (cur.top > 20) out.push(cur); cur = null; }
  }
  return out;
}
