// Buildings, roads, ground photos and ground height for one spot on Earth, in metres around a starting point.
// Buildings: Overture Maps (OpenStreetMap, Google Open Buildings, Microsoft). Roads and names: OpenFreeMap. Photos: Esri. Height: Mapzen terrain tiles.
import { PMTiles } from 'pmtiles'; import { VectorTile, classifyRings } from '@mapbox/vector-tile'; import { PbfReader } from 'pbf';
const C = 40075016.686, Z = 14, N = 2 ** Z, OFM = 'https://tiles.openfreemap.org/planet';
export const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/';
export const merc = (lat, lon) => { const r = lat * Math.PI / 180; return [(lon + 180) / 360, (1 - Math.asinh(Math.tan(r)) / Math.PI) / 2]; };
export const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
let pm, ofm;
export async function overture() { // the building file moves with each monthly release, so ask which is newest
  return pm ||= (async () => { const j = await (await fetch('https://stac.overturemaps.org/catalog.json')).json(), url = `https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles/${j.latest}/buildings.pmtiles`, p = new PMTiles(url); p.url = url; await p.getHeader(); return p; })().catch(e => { pm = null; throw e; });
}
const tiles = async () => ofm ||= (await (await fetch(OFM)).json()).tiles[0];
const image = (src) => new Promise((y, n) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => y(i); i.onerror = n; i.src = src; });

// how many floors to give a building nobody has measured: from the size of its footprint
export function guess(area, seed) { const f = area < 30 ? 1 : area < 80 ? 1 + (seed > .55) : area < 260 ? 2 + (seed > .45) + (seed > .85) : area < 900 ? 3 + (seed > .4) + (seed > .8) : area < 3000 ? 3 + (seed > .6) : 2; return f * 3.2; }

export function place(lat0, lon0) {
  const [mx, my] = merc(lat0, lon0), X0 = mx * N, Y0 = my * N, S = C * Math.cos(lat0 * Math.PI / 180) / N; const D = { S, lat0, lon0 };
  D.toLL = (x, z) => { const X = (X0 + x / S) / N, Y = (Y0 + z / S) / N; return { lon: X * 360 - 180, lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * Y))) * 180 / Math.PI }; };
  D.toXZ = (lat, lon) => { const m = merc(lat, lon); return [(m[0] * N - X0) * S, (m[1] * N - Y0) * S]; };
  D.tileAt = (x, z, zoom) => { const k = 2 ** (zoom - Z); return [Math.floor((X0 + x / S) * k), Math.floor((Y0 + z / S) * k)]; };
  D.tileBox = (tx, ty, zoom) => { const k = 2 ** (zoom - Z), s = S / k; return [(tx / k - X0) * S, (ty / k - Y0) * S, s]; };

  // ---- ground height: smoothed, because raw height data has bumps where buildings stand
  let hg = null, hx = 0, hz = 0, hs = 1, hn = 0;
  D.loadHeight = async () => {
    const [tx, ty] = D.tileAt(0, 0, Z), n = 256, w = n * 3, a = new Float32Array(w * w), cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d', { willReadFrequently: true }); let got = 0;
    await Promise.all([...Array(9)].map(async (_, i) => { const dx = i % 3, dy = i / 3 | 0; let im; try { im = await image(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${tx + dx - 1}/${ty + dy - 1}.png`); } catch { return; } g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, n, n).data; got++; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = 4 * (y * n + x); a[(dy * n + y) * w + dx * n + x] = Math.max(-5, d[k] * 256 + d[k + 1] + d[k + 2] / 256 - 32768); } }));
    if (got < 9) return; let b = a; const r = 5; for (let pass = 0; pass < 2; pass++) for (const st of [1, w]) { const o = new Float32Array(w * w); for (let i = 0; i < w; i++) { const s0 = st === 1 ? i * w : i; let sum = 0; for (let k = -r; k <= r; k++) sum += b[s0 + Math.max(0, Math.min(w - 1, k)) * st]; for (let k = 0; k < w; k++) { o[s0 + k * st] = sum / (2 * r + 1); sum += b[s0 + Math.min(w - 1, k + r + 1) * st] - b[s0 + Math.max(0, k - r) * st]; } } b = o; }
    const [bx, bz] = D.tileBox(tx - 1, ty - 1, Z); hx = bx; hz = bz; hs = S / n; hn = w; hg = b; const base = D.H(0, 0); for (let i = 0; i < b.length; i++) b[i] -= base;
  };
  D.H = (x, z) => { if (!hg) return 0; const u = Math.max(0, Math.min(hn - 1.001, (x - hx) / hs - .5)), v = Math.max(0, Math.min(hn - 1.001, (z - hz) / hs - .5)), i = u | 0, j = v | 0, fu = u - i, fv = v - j, k = j * hn + i; return (hg[k] * (1 - fu) + hg[k + 1] * fu) * (1 - fv) + (hg[k + hn] * (1 - fu) + hg[k + hn + 1] * fu) * fv; };

  // ---- vector tiles
  const line = (g, ox, oz, k) => g.map(p => [ox + p.x * k, oz + p.y * k]);
  D.loadTile = async (tx, ty) => {
    const T = { b: [], roads: [], names: [], pois: [], water: [], known: 0 }, [ox, oz] = D.tileBox(tx, ty, Z), inside = (x, z) => x >= ox && z >= oz && x < ox + S && z < oz + S;
    const [ov, of] = await Promise.all([overture().then(p => p.getZxy(Z, tx, ty)).catch(() => null), tiles().then(u => fetch(u.replace('{z}', Z).replace('{x}', tx).replace('{y}', ty))).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)]);
    const V = of && new VectorTile(new PbfReader(new Uint8Array(of))), O = ov?.data && new VectorTile(new PbfReader(new Uint8Array(ov.data)));
    const add = (L, part) => { if (!L) return; const k = S / L.extent;
      for (let i = 0; i < L.length; i++) {
        const f = L.feature(i), p = f.properties; if (f.type !== 3 || p.is_underground || p.hide_3d || !part && p.has_parts) continue;
        for (const poly of classifyRings(f.loadGeometry())) {
          let r = line(poly[0], ox, oz, k); if (r.length > 1 && r[0][0] === r.at(-1)[0] && r[0][1] === r.at(-1)[1]) r.pop(); if (r.length < 3) continue;
          let A = 0, cx = 0, cz = 0; for (let a = 0; a < r.length; a++) { const q = r[(a + 1) % r.length]; A += r[a][0] * q[1] - q[0] * r[a][1]; cx += r[a][0]; cz += r[a][1]; } A /= 2; if (Math.abs(A) < 5) continue; if (A < 0) { r.reverse(); A = -A; } cx /= r.length; cz /= r.length; if (!inside(cx, cz)) continue;
          const holes = poly.slice(1).map(h => { const q = line(h, ox, oz, k); q.pop(); return q; }).filter(h => h.length > 2), seed = hash(Math.round(cx * 3) % 977, Math.round(cz * 3) % 991);
          const h = +p.height || (+p.num_floors ? p.num_floors * 3.2 : 0) || (p.render_height && p.render_height !== 5 ? +p.render_height : 0), known = h > 2; if (known) T.known++;
          let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of r) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
          T.b.push({ r, holes, A, cx, cz, seed, h: known ? h : guess(A, seed), known, lo: +p.min_height || +p.render_min_height || 0, col: p.facade_color, roof: p.roof_color, name: p['@name'], x0, z0, x1, z1 });
        }
      } };
    if (O) { add(O.layers.building); add(O.layers.building_part, 1); } else if (V) add(V.layers.building);
    if (V) {
      const L = V.layers.transportation, k = S / 4096; if (L) for (let i = 0; i < L.length; i++) { const f = L.feature(i), p = f.properties; if (f.type !== 2 || p.brunnel === 'tunnel' || /ferry|aerialway/.test(p.class)) continue; for (const g of f.loadGeometry()) if (g.length > 1) T.roads.push({ l: line(g, ox, oz, k), c: p.class, one: p.oneway, bridge: p.brunnel === 'bridge', sub: p.subclass }); }
      const M = V.layers.transportation_name; if (M) for (let i = 0; i < M.length; i++) { const f = M.feature(i), p = f.properties, n = p['name:en'] || p.name_en || p.name; if (n) for (const g of f.loadGeometry()) T.names.push({ n, l: line(g, ox, oz, k) }); }
      const Q = V.layers.poi; if (Q) for (let i = 0; i < Q.length; i++) { const f = Q.feature(i), p = f.properties, n = p['name:en'] || p.name_en || p.name; if (!n) continue; const g = f.loadGeometry()[0][0], x = ox + g.x * k, z = oz + g.y * k; if (inside(x, z)) T.pois.push({ n, c: p.class, x, z }); }
      const Wt = V.layers.water; if (Wt) for (let i = 0; i < Wt.length; i++) { const f = Wt.feature(i); if (f.type === 3 && f.properties.brunnel !== 'tunnel') for (const poly of classifyRings(f.loadGeometry())) T.water.push(poly.map(r => { const q = line(r, ox, oz, k); q.pop(); return q; })); }
    }
    return T;
  };
  // ---- ground photo of one zoom-17 tile, sharper the deeper `z` goes. Null when no photo exists that close
  D.photo = async (tx, ty, z, cv) => { const k = 2 ** (z - 17), im = await Promise.all([...Array(k * k)].map((_, i) => image(`${ESRI}${z}/${ty * k + (i / k | 0)}/${tx * k + i % k}?blankTile=false`).catch(() => null))); if (im.some(x => !x)) return null; cv ||= document.createElement('canvas'); cv.width = cv.height = 256 * k; const g = cv.getContext('2d', { willReadFrequently: z < 19 }); im.forEach((x, i) => g.drawImage(x, (i % k) * 256, (i / k | 0) * 256)); return cv; };
  return D;
}
