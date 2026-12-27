// Earth from about 1,000 km up, down to single houses. MapLibre draws it on its own canvas,
// and hands back to the space view when you zoom out far enough.
import { clamp, nf } from './math.js';
import { TOMTOM } from './keys.js';
const CDN = 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.1/dist/maplibre-gl';
const OFM = 'https://tiles.openfreemap.org', SAT = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const $ = id => document.getElementById(id), C = 40075016.686, FOV = 45;
export const street = { on: false, map: null, mode: 'sat', busy: false, year: 0, traffic: false };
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
      { id: 'line-state', type: 'line', source: 'ofm', 'source-layer': 'boundary', minzoom: 3.5, maxzoom: 11, filter: ['all', ['==', ['get', 'admin_level'], 4], ['!=', ['get', 'maritime'], 1]], paint: { 'line-color': '#ffffff', 'line-opacity': .28, 'line-width': 1, 'line-dasharray': [2, 2] } },
      { id: 'line-case', type: 'line', source: 'ofm', 'source-layer': 'boundary', filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]], layout: { 'line-join': 'round' }, paint: { 'line-color': '#1a1206', 'line-opacity': .45, 'line-blur': 1.5, 'line-width': by(2, 2.5, 8, 7) } },
      { id: 'line-land', type: 'line', source: 'ofm', 'source-layer': 'boundary', filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1], ['!=', ['get', 'disputed'], 1]], layout: { 'line-join': 'round' }, paint: { 'line-color': '#ffe3ad', 'line-opacity': 1, 'line-width': by(2, 1.3, 5, 2.3, 8, 3.4) } },
      { id: 'line-dispute', type: 'line', source: 'ofm', 'source-layer': 'boundary', filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1], ['==', ['get', 'disputed'], 1]], paint: { 'line-color': '#ffe3ad', 'line-opacity': 1, 'line-width': by(2, 1.2, 5, 2, 8, 3), 'line-dasharray': [2.5, 2] } },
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
      m.setVerticalFieldOfView?.(FOV); m.on('error', e => { if (street.then || /^(wb|tt)/.test(e.sourceId || '')) return; const t = e.error?.message || ''; if (/Failed to fetch|NetworkError/.test(t)) hooks.toast?.('Some map pieces didn’t load. Check your connection.'); });
      ready = new Promise(r => { m.once('load', r); setTimeout(r, 6000); }); m.on('style.load', dress); m.on('moveend', photoDate); for (const e of ['moveend', 'idle']) m.on(e, lift); m.on('sourcedata', e => { if (e.sourceId === 'dem') lift(); });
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
  thenNow(false); street.on = street.flying = false; street.map.scrollZoom.enable(); document.body.classList.remove('street'); bar.hidden = true; el.classList.remove('in'); hooks.onleave?.({ lat: c.lat, lon: c.lng, km: Math.max(k, 1500), jump }); setTimeout(() => { if (!street.on && !street.busy) el.hidden = true; leaving = false; }, 650);
}
function readout(k) { if (alt) alt.textContent = k < 1 ? nf(Math.round(k * 100) * 10, 0) + ' m up' : nf(k, k < 20 ? 1 : 0) + ' km up'; }
function buildBar() {
  bar.textContent = ''; const mk = (t, f, on, to = bar) => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => f(b); if (on != null) b.setAttribute('aria-pressed', on); to.append(b); return b; };
  mk('Back to space', () => { thenNow(false); street.map.easeTo({ pitch: 0, bearing: 0, zoom: zoomFor(1600, street.map.getCenter().lat), duration: 1800 }); setTimeout(() => leave(), 1850); }).className = 'main';
  mk('Walk here', () => goWalk()).className = 'hot'; street.bThen = mk('Then and now', () => thenNow(!street.then), !!street.then); street.bTraf = mk('Traffic', () => street.traffic ? traffic(false) : askTraffic(), street.traffic);
  mk('Street map', b => { const k = street.mode === 'sat' ? 'map' : 'sat'; street.mode = k; b.setAttribute('aria-pressed', k === 'map'); if (k === 'map') thenNow(false); street.map.setStyle(k === 'sat' ? satStyle() : OFM + '/styles/liberty', { diff: false }); if (k === 'map') street.map.once('style.load', () => { try { street.map.setProjection({ type: 'globe' }); } catch { } }); }, street.mode === 'map');
  if (hooks.under) mk('Go underground', hooks.under); if (hooks.sky) mk('What’s above', hooks.sky);
  const more = document.createElement('div'); more.className = 'more'; more.hidden = true; mk('More', b => { more.hidden = !more.hidden; b.setAttribute('aria-expanded', !more.hidden); const q = b.getBoundingClientRect(); more.style.left = Math.min(innerWidth - 178, q.left) + 'px'; more.style.bottom = innerHeight - q.top + 10 + 'px'; });
  const shut = f => () => { more.hidden = true; f(); }; mk('Tilt', shut(() => { const p = street.map.getPitch(); street.map.easeTo({ pitch: p > 20 ? 0 : 62, duration: 900 }); }), null, more); mk('North up', shut(() => street.map.easeTo({ bearing: 0, duration: 700 })), null, more); if (hooks.google) mk('Google 3D', shut(hooks.google), null, more);
  document.getElementById('more-box')?.remove(); more.id = 'more-box'; document.body.append(more); street.map.on('mousedown', () => more.hidden = true); alt = document.createElement('span'); bar.append(alt);
}

// ground heights can arrive after the camera has. Without this the camera can end up below the ground, looking at nothing
let lifting = 0; function lift() { const m = street.map; if (lifting || !m?.terrain || m.isMoving()) return; let e; try { e = m.terrain.getElevationForLngLatZoom(m.getCenter(), m.transform.tileZoom); } catch { return; } if (isFinite(e) && Math.abs(e - m.getCenterElevation()) > 1.5) { lifting = 1; m.setCenterElevation(e); lifting = 0; } }

// ---- everything drawn on top of the base map. Runs again whenever the style changes
const small = () => innerWidth <= 820; let ovReady;
async function dress() {
  const m = street.map, sat = street.mode === 'sat'; if (street.traffic) addTraffic(); if (sat && street.year) showYear(street.year);
  if (!sat || small()) return; try { // far more buildings than the base map has, once you are close
    const { overture } = await import('./citydata.js'); await overture(); if (!ovReady) { ovReady = 1; lib.addProtocol('ovb', async (q, a) => { const [z, x, y] = q.url.slice(6).split('/').map(Number), t = await (await overture()).getZxy(z, x, y, a.signal); return { data: t ? t.data : new ArrayBuffer(0) }; }); }
    if (street.mode !== 'sat' || m.getSource('ovb') || !m.getLayer('b3d')) return; const num = k => ['to-number', ['get', k], 0], h = ['case', ['>', num('height'), 2], num('height'), ['>', num('num_floors'), 0], ['*', 3.2, num('num_floors')], 6.4], z = v => ['interpolate', ['linear'], ['zoom'], 15.2, 0, 15.8, v];
    m.addSource('ovb', { type: 'vector', tiles: ['ovb://{z}/{x}/{y}'], minzoom: 14, maxzoom: 14, attribution: '<a href="https://overturemaps.org">Overture Maps Foundation</a>, Google, Microsoft' });
    for (const [id, l, f] of [['b3d-o', 'building', ['!=', ['get', 'has_parts'], true]], ['b3d-p', 'building_part', true]]) m.addLayer({ id, type: 'fill-extrusion', source: 'ovb', 'source-layer': l, minzoom: 15.2, filter: ['all', f, ['!=', ['get', 'is_underground'], true]], paint: { ...satStyle().layers.find(x => x.id === 'b3d').paint, 'fill-extrusion-color': ['interpolate', ['linear'], h, 0, '#d9d4cb', 60, '#c6cad2', 250, '#a9b8cf'], 'fill-extrusion-height': z(h), 'fill-extrusion-base': z(num('min_height')) } }, 'line-state');
    m.setLayerZoomRange('b3d', 14.5, 15.2); tidy();
  } catch { }
}
// buildings and roads on the map are today's, so they step aside for older photos
function tidy() { const m = street.map, off = street.year || street.split; for (const l of ['b3d', 'b3d-o', 'b3d-p', 'road-small', 'road-main']) if (m.getLayer(l)) m.setLayoutProperty(l, 'visibility', off ? 'none' : 'visible'); }

// ---- walk
async function goWalk() {
  const m = street.map, c = m.getCenter(); if (m.getZoom() < 12) return hooks.toast?.('Zoom in to a town first, then walk.'); thenNow(false); hooks.toast?.('Building the street…');
  try { const w = await import('./walk.js'); street.walking = true; await w.start({ lat: c.lat, lon: c.lng, bearing: m.getBearing(), name: street.place || '' }, { toast: hooks.toast, small: small(), onclose: p => { street.walking = false; if (p) m.jumpTo({ center: [p.lon, p.lat], zoom: 17.6, pitch: 60, bearing: p.bearing ?? m.getBearing() }); } }); } catch { street.walking = false; hooks.toast?.('The walking view didn’t load. Check your connection.'); }
}
export { goWalk };

// ---- then and now: Esri keeps every past version of its photo map, back to 2014
let years, map2, tbox, dq = 0; const NOWY = () => years[years.length - 1];
async function loadYears() { if (years) return years; const j = await (await fetch('https://s3-us-west-2.amazonaws.com/config.maptiles.arcgis.com/waybackconfig.json')).json(), by = {}; for (const k in j) { const d = j[k].itemTitle.slice(-11, -1), y = +d.slice(0, 4); if (!by[y] || by[y].d < d) by[y] = { y, d, url: 'wb://' + j[k].itemURL.match(/tile\/(\d+)\//)[1] + '/{z}/{x}/{y}', meta: j[k].metadataLayerUrl }; } return years = Object.values(by).sort((a, b) => a.y - b.y); }
// some versions have no photo this close for a place. Then the wider photo is enlarged, instead of leaving a hole
const WB = 'https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/'; let wbOn;
async function wbTile({ url }, a) {
  const [rel, z, x, y] = url.slice(5).split('/').map(Number); let last; for (let d = 0; d < 6 && z - d > 0; d++) {
    let b; try { const q = await fetch(`${WB}${rel}/${z - d}/${y >> d}/${x >> d}`, { signal: a.signal }); if (!q.ok) continue; b = await q.blob(); } catch (e) { if (a.signal.aborted) throw e; last = e; continue; }
    if (!d) return { data: await b.arrayBuffer() }; const n = 2 ** d, s = 256 / n, im = await createImageBitmap(b), c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, (x % n) * s, (y % n) * s, s, s, 0, 0, 256, 256); return { data: await (await new Promise(r => c.toBlob(r, 'image/jpeg', .92))).arrayBuffer() };
  } throw last || Error('no photo');
}
const past = Y => ({ type: 'raster', tiles: [Y.url], tileSize: 256, maxzoom: 19, attribution: 'Esri World Imagery Wayback' });
function showYear(y) {
  const m = street.map; street.year = y; for (const Y of years) { const id = 'wb' + Y.y, on = Y.y === y && !street.split; if (on && !m.getSource(id)) { m.addSource(id, past(Y)); m.addLayer({ id, type: 'raster', source: id, paint: { 'raster-fade-duration': 250 } }, m.getLayer('road-small') ? 'road-small' : undefined); } if (m.getLayer(id)) { if (on) m.moveLayer(id, 'road-small'); m.setPaintProperty(id, 'raster-opacity', on ? 1 : 0); } }
  if (map2) { const Y = years.find(q => q.y === (y || years[0].y)); if (map2._y !== Y.y) { map2._y = Y.y; if (map2.getSource('p')) map2.getSource('p').setTiles([Y.url]); } } tidy(); photoDate();
}
async function photoDate() { // when was the photo under the middle of the screen really taken?
  if (!street.then || !tbox) return; const me = ++dq, c = street.map.getCenter(), z = Math.round(street.map.getZoom() + 1), Y = street.year ? years.find(q => q.y === street.year) : street.split ? years[0] : NOWY(), out = tbox.querySelector('.when'); out.textContent = 'Checking when this photo was taken…';
  const one = async (Y, l) => { try { const j = await (await fetch(`${Y.meta}/${l}/query?f=json&where=1%3D1&outFields=SRC_DATE2&geometry=${c.lng.toFixed(5)},${c.lat.toFixed(5)}&returnGeometry=false&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects`, { signal: AbortSignal.timeout(6000) })).json(); return j.features?.[0]?.attributes?.SRC_DATE2; } catch { } };
  const ask = async Y => { const d = (await Promise.all([23 - z, 24 - z, 25 - z, 26 - z, 27 - z].filter(l => l >= 0 && l < 14).map(l => one(Y, l)))).find(Boolean); return d && new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); };
  const [a, b] = await Promise.all([ask(Y), street.split ? ask(NOWY()) : 0]); if (me !== dq || !street.then) return; out.textContent = street.split ? `Left: ${a ? 'taken ' + a : 'date not listed'}. Right: ${b ? 'taken ' + b : 'date not listed'}.` : a ? 'Photo taken ' + a : 'Esri doesn’t list the date of this photo'; }
async function thenNow(on) {
  if (!on) { if (!street.then) return; street.then = false; split(false); street.year = 0; if (years && street.mode === 'sat') showYear(0); tbox?.remove(); tbox = null; street.bThen?.setAttribute('aria-pressed', false); return; }
  if (street.mode !== 'sat') { hooks.toast?.('Switch the street map off first. Old photos only work on the photo view.'); return; }
  try { await loadYears(); } catch { return hooks.toast?.('Old photos didn’t load. Check your connection.'); }
  if (!wbOn) { wbOn = 1; lib.addProtocol('wb', wbTile); }
  street.then = true; street.bThen?.setAttribute('aria-pressed', true); const m = street.map; tbox = document.createElement('div'); tbox.id = 'years'; const a = years[0].y, z = NOWY().y;
  tbox.innerHTML = `<div class="yr"><b></b><span class="when"></span></div><div class="ysl"><button class="pl" title="Play through the years"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></button><input type="range" min="${a}" max="${z}" step="1" value="${a}" aria-label="Year"><button class="sp" aria-pressed="false">Split screen</button></div><p>Year = the version of the map. The photo itself can be older.</p>`;
  document.body.append(tbox); const s = tbox.querySelector('input'), t = tbox.querySelector('b'), set = y => { s.value = y; t.textContent = street.split ? `${y} | now` : y >= z ? 'Now' : y; showYear(y >= z && !street.split ? 0 : y); }; street.setYear = set; s.oninput = () => { play(0); set(+s.value); }; let tm = 0; const play = v => { clearInterval(tm); tm = 0; tbox?.querySelector('.pl').classList.toggle('on', !!v); if (v) { let y = +s.value >= z ? a : +s.value; set(y); tm = setInterval(() => { if (!street.then) return clearInterval(tm); if (++y > z) return play(0); set(y); }, 1900); } }; tbox.querySelector('.pl').onclick = () => play(!tm);
  tbox.querySelector('.sp').onclick = e => { play(0); const v = !street.split; e.target.setAttribute('aria-pressed', v); split(v); s.max = v ? z - 1 : z; set(v ? Math.min(+s.value, z - 1) : +s.value); }; if (m.getPitch() > 35) m.easeTo({ pitch: 0, duration: 700 }); set(a);
}
function split(on) {
  const el2 = $('map2'), h = $('swipe'); if (!on) { street.split = false; el2.hidden = h.hidden = true; if (map2) { map2.remove(); map2 = null; } return; }
  street.split = true; el2.hidden = h.hidden = false; const m = street.map, view = () => ({ center: m.getCenter(), zoom: m.getZoom(), bearing: m.getBearing(), pitch: m.getPitch() }), Y = years.find(q => q.y === street.year) || years[0], base = satStyle();
  map2 = new lib.Map({ container: el2, interactive: false, attributionControl: false, maxPitch: 80, maxZoom: 19.8, ...view(), style: { ...base, sources: { p: past(Y), dem: base.sources.dem }, layers: [base.layers[0], { id: 'p', type: 'raster', source: 'p' }] } }); map2._y = Y.y; map2.setVerticalFieldOfView?.(FOV); const me = map2, sync = () => { if (map2 !== me) return m.off('move', sync); me.jumpTo(view()); }; m.on('move', sync); map2.once('load', sync);
  const at = x => { const k = clamp(x / innerWidth, .04, .96) * 100; el2.style.clipPath = `inset(0 ${100 - k}% 0 0)`; h.style.left = k + '%'; }; at(innerWidth / 2); h.onpointerdown = e => { h.setPointerCapture(e.pointerId); h.onpointermove = e => at(e.clientX); }; h.onpointerup = h.onpointercancel = () => h.onpointermove = null;
}

// ---- live traffic from TomTom, with your own free key
let tt; const tkey = () => { try { return localStorage.getItem('spaceit-tomtom-key') || TOMTOM; } catch { return TOMTOM; } };
const turl = k => `https://api.tomtom.com/traffic/map/4/tile/flow/relative0/{z}/{x}/{y}.png?tileSize=512&key=${encodeURIComponent(k)}&t=${Math.floor(Date.now() / 6e4)}`;
function addTraffic() { const m = street.map; if (m.getSource('tt')) return; m.addSource('tt', { type: 'raster', tiles: [turl(tkey())], tileSize: 512, maxzoom: 22, attribution: 'Traffic © TomTom' }); m.addLayer({ id: 'tt', type: 'raster', source: 'tt', paint: { 'raster-opacity': .92 } }, m.getLayer('b3d') ? 'b3d' : undefined); }
function traffic(on) { const m = street.map; street.traffic = on; street.bTraf?.setAttribute('aria-pressed', on); clearInterval(tt); $('legend').hidden = !on; if (on) { addTraffic(); tt = setInterval(() => { if (street.on && !document.hidden) m.getSource('tt')?.setTiles([turl(tkey())]); }, 12e4); } else if (m.getSource('tt')) { m.removeLayer('tt'); m.removeSource('tt'); } }
export async function tryKey(k) { let r; try { r = await fetch(turl(k).replace('{z}/{x}/{y}', '12/2947/1804')); } catch { return 'net'; } if (!r.ok) return r.status === 429 ? 'busy' : 'bad'; return ''; }
async function askTraffic() { const k = tkey(); if (k) { const e = await tryKey(k); if (!e) return traffic(true); if (e === 'net') return hooks.toast?.('Traffic didn’t load. Check your connection.'); if (e === 'busy') return hooks.toast?.('TomTom’s free daily limit is used up. Try again tomorrow.'); } hooks.traffic?.(() => traffic(true)); }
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
