// Earth from about 1,000 km up, down to single houses. MapLibre draws it on its own canvas,
// and hands back to the space view when you zoom out far enough.
import { clamp, nf } from './math.js';
const CDN = 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.1/dist/maplibre-gl';
const OFM = 'https://tiles.openfreemap.org', SAT = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const $ = id => document.getElementById(id), C = 40075016.686, FOV = 45;
export const street = { on: false, map: null, mode: 'sat', busy: false };
let hooks = {}, lib, el, bar, alt, leaving = false, ready;
export const setHooks = h => hooks = h;

const FONT = ['Noto Sans Bold'], REG = ['Noto Sans Regular'], NAME = ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name']];
const halo = { 'text-color': '#ffffff', 'text-halo-color': 'rgba(6,10,20,.85)', 'text-halo-width': 1.5 };
const by = (...a) => ['interpolate', ['exponential', 1.6], ['zoom'], ...a];
function satStyle() {
  return { version: 8, projection: { type: 'globe' }, glyphs: OFM + '/fonts/{fontstack}/{range}.pbf',
    sources: {
      sat: { type: 'raster', tiles: [SAT], tileSize: 256, maxzoom: 19, attribution: 'Powered by <a href="https://www.esri.com">Esri</a>. Imagery: Esri, Vantor, Earthstar Geographics, and the GIS User Community' },
      ofm: { type: 'vector', url: OFM + '/planet' },
      dem: { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 14, attribution: '<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Terrain credits</a>' } },
    sky: { 'sky-color': '#5d9be0', 'horizon-color': '#cfe2f5', 'fog-color': '#dbe7f2', 'fog-ground-blend': .8, 'horizon-fog-blend': .6, 'sky-horizon-blend': .7, 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 7, .8, 11, 0] },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': '#0b1a30' } },
      { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-fade-duration': 200 } },
      { id: 'road-small', type: 'line', source: 'ofm', 'source-layer': 'transportation', minzoom: 14, filter: ['in', ['get', 'class'], ['literal', ['minor', 'service', 'track', 'path']]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 14, 0, 15, .3, 18, .22], 'line-width': by(14, .6, 18, 7) } },
      { id: 'road-main', type: 'line', source: 'ofm', 'source-layer': 'transportation', minzoom: 9, filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary', 'secondary', 'tertiary']]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['match', ['get', 'class'], ['motorway', 'trunk'], '#ffd27a', '#ffffff'], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 9, .15, 12, .5, 17, .32], 'line-width': by(9, .5, 13, 1.8, 18, 16) } },
      { id: 'b3d', type: 'fill-extrusion', source: 'ofm', 'source-layer': 'building', minzoom: 14.5, filter: ['!=', ['get', 'hide_3d'], true], paint: { 'fill-extrusion-color': ['interpolate', ['linear'], ['get', 'render_height'], 0, '#d9d4cb', 60, '#c6cad2', 250, '#a9b8cf'], 'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 14.5, 0, 15.2, ['get', 'render_height']], 'fill-extrusion-base': ['interpolate', ['linear'], ['zoom'], 14.5, 0, 15.2, ['get', 'render_min_height']], 'fill-extrusion-opacity': ['interpolate', ['linear'], ['zoom'], 18, .86, 19.2, .12] } },
      { id: 'n-road', type: 'symbol', source: 'ofm', 'source-layer': 'transportation_name', minzoom: 13, layout: { 'symbol-placement': 'line', 'text-field': NAME, 'text-font': REG, 'text-size': by(13, 11, 18, 16), 'text-max-angle': 35 }, paint: halo },
      { id: 'n-poi', type: 'symbol', source: 'ofm', 'source-layer': 'poi', minzoom: 15.5, filter: ['<=', ['get', 'rank'], 25], layout: { 'text-field': NAME, 'text-font': REG, 'text-size': 12, 'text-max-width': 9 }, paint: { ...halo, 'text-color': '#ffe3ad' } },
      { id: 'n-small', type: 'symbol', source: 'ofm', 'source-layer': 'place', minzoom: 10, filter: ['in', ['get', 'class'], ['literal', ['village', 'suburb', 'neighbourhood', 'quarter', 'hamlet']]], layout: { 'text-field': NAME, 'text-font': REG, 'text-size': by(10, 11, 16, 16) }, paint: { ...halo, 'text-color': '#e3ebfb' } },
      { id: 'n-city', type: 'symbol', source: 'ofm', 'source-layer': 'place', minzoom: 3, maxzoom: 14, filter: ['in', ['get', 'class'], ['literal', ['city', 'town']]], layout: { 'text-field': NAME, 'text-font': FONT, 'symbol-sort-key': ['get', 'rank'], 'text-size': by(3, 11, 12, 21), 'text-max-width': 8 }, paint: halo },
      { id: 'n-country', type: 'symbol', source: 'ofm', 'source-layer': 'place', maxzoom: 6, filter: ['==', ['get', 'class'], 'country'], layout: { 'text-field': NAME, 'text-font': FONT, 'text-size': by(2, 12, 6, 19), 'text-max-width': 7 }, paint: { ...halo, 'text-color': '#dbe6ff' } }],
    terrain: { source: 'dem', exaggeration: 1 } };
}
const px = () => innerHeight / 2 / Math.tan(FOV * Math.PI / 360);
export const zoomFor = (km, lat) => Math.log2(C * Math.cos(lat * Math.PI / 180) * px() / (512 * km * 1000));
export const altOf = () => { const m = street.map, c = m.getCenter(); return C * Math.cos(c.lat * Math.PI / 180) * px() / (512 * 2 ** m.getZoom()) / 1000 * Math.cos(m.getPitch() * Math.PI / 180); };

// may this page reach the map servers at all? Asked once, quietly
let can = null; export const reach = () => can ||= Promise.race([fetch(OFM + '/planet').then(r => r.ok), new Promise(r => setTimeout(() => r(false), 9000))]).catch(() => false).then(ok => { street.can = ok; if (!ok) setTimeout(() => can = null, 60000); return ok; });
async function loadLib() {
  if (lib) return lib;
  // find out first whether this page may reach the map servers at all
  if (!await reach()) throw Error('blocked');
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = CDN + '.css'; document.head.append(css);
  await new Promise((y, n) => { const s = document.createElement('script'); s.src = CDN + '.js'; s.onload = y; s.onerror = n; document.head.append(s); }); return lib = window.maplibregl;
}
export async function enter({ lat, lon, km, bearing = 0 }, target) {
  if (street.on) { if (target) flyTo(target); return true; } if (street.busy) { street.next = target; return true; } street.busy = true; street.next = target; if (street.can) hooks.toast?.('Loading streets…');
  try {
    await loadLib(); el = $('map'); bar = $('mapbar'); el.hidden = false;
    const view = { center: [lon, clamp(lat, -84, 84)], zoom: zoomFor(km, lat), bearing, pitch: 0 };
    if (!street.map) {
      const m = street.map = new lib.Map({ container: el, style: satStyle(), ...view, maxPitch: 80, maxZoom: 19.8, minZoom: 1, attributionControl: { compact: true }, canvasContextAttributes: { antialias: true }, fadeDuration: 150 });
      m.setVerticalFieldOfView?.(FOV); m.on('error', e => { const t = e.error?.message || ''; if (/Failed to fetch|NetworkError/.test(t)) hooks.toast?.('Some map pieces didn’t load. Check your connection.'); });
      ready = new Promise(r => { m.once('load', r); setTimeout(r, 6000); });
      el.addEventListener('wheel', e => { if (e.deltaY < 0) deeper(-e.deltaY * (e.deltaMode ? 30 : 1) * (e.ctrlKey ? 4 : 1)); else dig = 0; }, { capture: true, passive: true });
      let pd = 0; const gap = e => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); el.addEventListener('touchmove', e => { if (e.touches.length !== 2) return; const d = gap(e); if (pd && d > pd) deeper((d - pd) * 4); pd = d; }, { capture: true, passive: true }); el.addEventListener('touchend', () => pd = 0, { passive: true });
      m.on('move', () => { if (!street.on || leaving) return; const k = altOf(); readout(k); if (k > 1500 && !street.flying) leave(); });
    } else { street.map.resize(); street.map.jumpTo(view); ready = new Promise(r => { street.map.once('idle', r); setTimeout(r, 2500); }); }
    await ready; if (!street.busy) return false; street.on = true; leaving = false; street.busy = false; document.body.classList.add('street'); el.classList.add('in'); bar.hidden = false; buildBar(); readout(altOf()); hooks.onenter?.();
    if (street.next) flyTo(street.next); else street.map.easeTo({ zoom: view.zoom + 1.1, bearing: 0, duration: 1600 }); street.next = null; return true;
  } catch (e) { street.busy = false; if (el) el.hidden = !street.on; const t = street.next; street.next = null; hooks.blocked?.(e, t); return false; }
}
export function flyTo({ lat, lon, zoom = 16.3, pitch = 55, name }) { street.place = name || ''; hooks.onplace?.(street.place); const m = street.map; m.stop(); m.scrollZoom.disable(); street.flying = true; const mine = street.fid = (street.fid || 0) + 1, c = m.getCenter(), far = Math.hypot(c.lat - lat, (c.lng - lon) * Math.cos(lat * Math.PI / 180));
  m.once('moveend', () => { if (street.fid === mine) { street.flying = false; m.scrollZoom.enable(); } }); m.flyTo({ center: [lon, lat], zoom, pitch: zoom > 13 ? pitch : zoom > 10 ? 30 : 0, bearing: zoom > 13 ? -18 : 0, curve: 1.5, duration: far < .2 ? 2200 : far < 5 ? 3600 : 5600 }); }
export function leave(jump) {
  if (street.busy) { street.busy = false; if (el) el.hidden = true; } if (!street.on || leaving) return; leaving = true; const c = street.map.getCenter(), k = altOf(); street.map.stop();
  street.on = street.flying = false; street.map.scrollZoom.enable(); document.body.classList.remove('street'); bar.hidden = true; el.classList.remove('in'); hooks.onleave?.({ lat: c.lat, lon: c.lng, km: Math.max(k, 1500), jump }); setTimeout(() => { if (!street.on && !street.busy) el.hidden = true; leaving = false; }, 650);
}
function readout(k) { if (alt) alt.textContent = k < 1 ? nf(Math.round(k * 100) * 10, 0) + ' m up' : nf(k, k < 20 ? 1 : 0) + ' km up'; }
function buildBar() {
  bar.textContent = ''; const mk = (t, f, on) => { const b = document.createElement('button'); b.textContent = t; b.onclick = f; if (on != null) b.setAttribute('aria-pressed', on); bar.append(b); return b; };
  mk('Back to space', () => { street.map.easeTo({ pitch: 0, bearing: 0, zoom: zoomFor(1600, street.map.getCenter().lat), duration: 1800 }); setTimeout(() => leave(), 1850); }).className = 'main';
  const s = mk('Satellite', () => mode('sat'), street.mode === 'sat'), m = mk('Street map', () => mode('map'), street.mode === 'map'); mk('Tilt', () => { const p = street.map.getPitch(); street.map.easeTo({ pitch: p > 20 ? 0 : 62, duration: 900 }); });
  mk('North up', () => street.map.easeTo({ bearing: 0, duration: 700 })); if (hooks.under) mk('Go underground', hooks.under); if (hooks.sky) mk('What’s above', hooks.sky); if (hooks.google) mk('Google 3D', hooks.google);
  alt = document.createElement('span'); bar.append(alt);
  function mode(k) { if (street.mode === k) return; street.mode = k; s.setAttribute('aria-pressed', k === 'sat'); m.setAttribute('aria-pressed', k === 'map'); street.map.setStyle(k === 'sat' ? satStyle() : OFM + '/styles/liberty', { diff: false }); if (k === 'map') street.map.once('styledata', () => street.map.setProjection({ type: 'globe' })); }
}
// already as close as the photos go? Keep going and you break through the ground
let dig = 0, digT = 0;
function deeper(k) { if (!street.on || street.map.getZoom() < street.map.getMaxZoom() - .03) { dig = 0; return; } const now = Date.now(); if (now - digT > 5000) dig = 0; digT = now; if (!dig) hooks.toast?.('Keep scrolling to go underground'); dig += k; if (dig > 700) { dig = 0; hooks.under?.(); } }
export const zoomBy = d => d > 0 && street.map.getZoom() > street.map.getMaxZoom() - .03 ? hooks.under?.() : street.map.easeTo({ zoom: street.map.getZoom() + d, duration: 350 });

// ---- finding places. City names come up as you type; full addresses are looked up only when you ask.
let ctrl; export async function cities(q) {
  ctrl?.abort(); ctrl = new AbortController(); const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=5&language=en&name=' + encodeURIComponent(q), { signal: ctrl.signal }); const j = await r.json();
  return (j.results || []).map(p => ({ name: p.name, sub: [p.admin1, p.country].filter(Boolean).join(', '), lat: p.latitude, lon: p.longitude, zoom: p.population > 3e6 ? 11.6 : p.population > 2e5 ? 12.4 : 13.6 }));
}
export async function address(q) {
  const r = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=en&q=' + encodeURIComponent(q)); if (!r.ok) throw Error(r.status); const j = await r.json();
  return j.map(p => { const [n, ...rest] = p.display_name.split(', '), b = p.boundingbox?.map(Number), w = b ? Math.max(b[1] - b[0], (b[3] - b[2]) * .8) : .002; return { name: n, sub: rest.filter(x => !/^\d{5,6}$/.test(x)).slice(-4).join(', '), lat: +p.lat, lon: +p.lon, zoom: clamp(Math.log2(360 / Math.max(w, .0008)) - .3, 4, 17.2) }; });
}
