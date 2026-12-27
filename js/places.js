// Places on Earth that travel with spaceIT, so searching works even where outside services are blocked.
// Towns: GeoNames (CC BY 4.0). Landmarks: added by hand, name | where | lat | lon.
const LAND = `Taj Mahal|Agra, India|27.1751|78.0421
Gateway of India|Mumbai, India|18.9220|72.8347
India Gate|New Delhi, India|28.6129|77.2295
Red Fort|Delhi, India|28.6562|77.2410
Qutub Minar|Delhi, India|28.5245|77.1855
Golden Temple|Amritsar, India|31.6200|74.8765
Hawa Mahal|Jaipur, India|26.9239|75.8267
Charminar|Hyderabad, India|17.3616|78.4747
Mysore Palace|Mysuru, India|12.3052|76.6552
Statue of Unity|Gujarat, India|21.8380|73.7191
Deekshabhoomi|Nagpur, India|21.1281|79.0669
Futala Lake|Nagpur, India|21.1539|79.0436
Ambazari Lake|Nagpur, India|21.1290|79.0400
Sitabuldi Fort|Nagpur, India|21.1477|79.0835
Eiffel Tower|Paris, France|48.8584|2.2945
Louvre Museum|Paris, France|48.8606|2.3376
Notre-Dame|Paris, France|48.8530|2.3499
Big Ben|London, UK|51.5007|-0.1246
Tower Bridge|London, UK|51.5055|-0.0754
Buckingham Palace|London, UK|51.5014|-0.1419
Stonehenge|Wiltshire, UK|51.1789|-1.8262
Colosseum|Rome, Italy|41.8902|12.4922
Vatican, St Peter’s Basilica|Vatican City|41.9022|12.4539
Leaning Tower of Pisa|Pisa, Italy|43.7230|10.3966
Sagrada Família|Barcelona, Spain|41.4036|2.1744
Brandenburg Gate|Berlin, Germany|52.5163|13.3777
Neuschwanstein Castle|Bavaria, Germany|47.5576|10.7498
Acropolis|Athens, Greece|37.9715|23.7257
Hagia Sophia|Istanbul, Türkiye|41.0086|28.9802
Red Square|Moscow, Russia|55.7539|37.6208
Great Pyramid of Giza|Giza, Egypt|29.9792|31.1342
Petra|Jordan|30.3285|35.4444
Burj Khalifa|Dubai, UAE|25.1972|55.2744
Palm Jumeirah|Dubai, UAE|25.1124|55.1390
Masjid al-Haram|Mecca, Saudi Arabia|21.4225|39.8262
Great Wall of China, Badaling|Beijing, China|40.3598|116.0200
Forbidden City|Beijing, China|39.9163|116.3972
Mount Everest|Nepal and China|27.9881|86.9250
K2|Pakistan and China|35.8808|76.5155
Mount Fuji|Japan|35.3606|138.7274
Shibuya Crossing|Tokyo, Japan|35.6595|139.7005
Tokyo Tower|Tokyo, Japan|35.6586|139.7454
Angkor Wat|Siem Reap, Cambodia|13.4125|103.8670
Marina Bay Sands|Singapore|1.2834|103.8607
Petronas Towers|Kuala Lumpur, Malaysia|3.1579|101.7116
Borobudur|Java, Indonesia|-7.6079|110.2038
Sydney Opera House|Sydney, Australia|-33.8568|151.2153
Uluru|Australia|-25.3444|131.0369
Statue of Liberty|New York, USA|40.6892|-74.0445
Times Square|New York, USA|40.7580|-73.9855
Central Park|New York, USA|40.7829|-73.9654
Empire State Building|New York, USA|40.7484|-73.9857
White House|Washington, USA|38.8977|-77.0365
Golden Gate Bridge|San Francisco, USA|37.8199|-122.4783
Alcatraz|San Francisco, USA|37.8270|-122.4230
Hollywood Sign|Los Angeles, USA|34.1341|-118.3215
Grand Canyon|Arizona, USA|36.0544|-112.1401
Yosemite Valley|California, USA|37.7456|-119.5936
Yellowstone, Grand Prismatic|Wyoming, USA|44.5251|-110.8382
Mount Rushmore|South Dakota, USA|43.8791|-103.4591
Las Vegas Strip|Nevada, USA|36.1147|-115.1728
Apple Park|Cupertino, USA|37.3349|-122.0090
Area 51|Nevada, USA|37.2350|-115.8111
Niagara Falls|Canada and USA|43.0799|-79.0747
CN Tower|Toronto, Canada|43.6426|-79.3871
Chichén Itzá|Yucatán, Mexico|20.6843|-88.5678
Machu Picchu|Peru|-13.1631|-72.5450
Christ the Redeemer|Rio de Janeiro, Brazil|-22.9519|-43.2105
Amazon River mouth|Brazil|-0.5000|-50.0000
Iguazu Falls|Argentina and Brazil|-25.6953|-54.4367
Table Mountain|Cape Town, South Africa|-33.9628|18.4098
Mount Kilimanjaro|Tanzania|-3.0674|37.3556
Victoria Falls|Zambia and Zimbabwe|-17.9243|25.8572
Sahara Desert, Eye of the Sahara|Mauritania|21.1240|-11.4010
Dead Sea|Israel and Jordan|31.5590|35.4732
Bermuda|Atlantic Ocean|32.3078|-64.7505
Mariana Trench|Pacific Ocean|11.3493|142.1996
South Pole|Antarctica|-89.9900|0.0000
North Pole|Arctic Ocean|89.9900|0.0000`;
export const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'.]/g, '').replace(/[^a-z0-9\u0100-\uffff]+/g, ' ').trim();
const clampZ = area => Math.max(3.2, Math.min(13, 13.3 - Math.log2(Math.sqrt(area) + 1)));
export const countries = () => D?.countries || [];
let D = null, busy = null, src; export const setSource = f => src = f;
export function load() {
  return busy ||= src().then(j => {
    const rows = j.places.split('\n'), n = rows.length, key = Array(n), lat = new Float32Array(n), lon = new Float32Array(n), pop = new Int32Array(n), v = new Float32Array(n * 3);
    rows.forEach((r, i) => { const c = r.split('\t'), a = c[3] * Math.PI / 180, o = c[4] * Math.PI / 180; key[i] = ' ' + plain(c[0]) + (c[1] ? '| ' + plain(c[1]) : '') + '|'; lat[i] = c[3]; lon[i] = c[4]; pop[i] = c[5]; v[3 * i] = Math.cos(a) * Math.cos(o); v[3 * i + 1] = Math.sin(a); v[3 * i + 2] = Math.cos(a) * Math.sin(o); });
    const land = LAND.split('\n').map(l => { const [name, sub, la, lo] = l.split('|'); return { name, sub, lat: +la, lon: +lo, zoom: /Mount|K2|Desert|Trench|Pole|River|Canyon|Sea|Bermuda/.test(name) ? 11.5 : 16.2, k: ' ' + plain(name) + '|' }; });
    const countries = j.countries.map(([name, la, lo, area, cap, pop, own, alt]) => { const a = la * Math.PI / 180, o = lo * Math.PI / 180; return { name, sub: own ? 'Country' : 'Territory', lat: la, lon: lo, zoom: clampZ(area), area, cap, pop, own, country: 1, k: ' ' + plain(name) + '| ' + alt.split('|').map(plain).join('| ') + '|', v: [Math.cos(a) * Math.cos(o), Math.sin(a), Math.cos(a) * Math.sin(o)] }; }).sort((a, b) => b.area - a.area);
    return D = { rows, n, key, lat, lon, pop, v, land, countries, regions: j.regions };
  }).catch(e => { busy = null; throw e; });
}
const say = c => c[1] && /[\u0100-\u017f\u1e00-\u1eff]/.test(c[0]) && !/[^\u0000-\u024f\u1e00-\u1eff‘’]/.test(c[0]) ? c[1] : c[0];
const at = i => { const c = D.rows[i].split('\t'), p = D.pop[i]; return { name: say(c), sub: D.regions[c[2]], lat: D.lat[i], lon: D.lon[i], pop: p, k: D.key[i], zoom: p > 3e6 ? 11.6 : p > 2e5 ? 12.6 : p > 2e4 ? 13.8 : 14.6 }; };
export function find(raw, max = 7) { // "nagpur", "nagpur india", "springfield, illinois"
  if (!D) return []; const [a, ...rest] = raw.split(','), q = plain(a), where = plain(rest.join(' ')); if (q.length < 2) return [];
  const fit = (k, q) => k.includes(' ' + q + '|') ? 0 : k.startsWith(' ' + q) || k.includes('| ' + q) ? 1 : k.includes(' ' + q) ? 2 : 9, out = [];
  for (const p of D.land) { const s = fit(p.k, q); if (s < 9) out.push([s - .4, 0, p]); } for (const p of D.countries) { const s = fit(p.k, q); if (s < 2) out.push([s - .7, 0, p]); }
  const scan = (q, where, add) => { const hit = [[], [], []]; let c0 = 0; for (let i = 0; i < D.n && hit[0].length + hit[1].length < 400; i++) { const k = D.key[i]; if (!k.includes(' ' + q)) continue; const s = fit(k, q); if (s > 2) continue; if (where && !(' ' + plain(D.regions[D.rows[i].split('\t')[2]])).includes(' ' + where)) continue; hit[s].push(i); if (++c0 > 4000) break; } hit.forEach((h, s) => h.slice(0, 8).forEach(i => out.push([s + add, -D.pop[i], at(i)]))); };
  scan(q, where, 0); const w = q.split(' '); if (!where && w.length > 1) for (let k = w.length - 1; k > 0; k--) scan(w.slice(0, k).join(' '), w.slice(k).join(' '), .2);
  const seen = new Set(); return out.sort((x, y) => x[0] - y[0] || x[1] - y[1]).map(x => x[2]).filter(p => { const k = p.name + p.lat.toFixed(1) + p.lon.toFixed(1); return !seen.has(k) && seen.add(k); }).slice(0, max);
}
export function around(c, ang, max) { // biggest places within an angle of a point; c is a unit vector on the ground [prime meridian, north, east]
  if (!D) return []; const out = [], k = Math.cos(ang), v = D.v; for (let i = 0; i < D.n && out.length < max; i++) if (v[3 * i] * c[0] + v[3 * i + 1] * c[1] + v[3 * i + 2] * c[2] > k) out.push(i);
  return out.map(i => ({ i, name: say(D.rows[i].split('\t')), v: [v[3 * i], v[3 * i + 1], v[3 * i + 2]], pop: D.pop[i], get place() { return at(i); } }));
}
export function nearest(lat, lon) { // the closest town, or a bigger city if one is nearly as close
  if (!D) return {}; const a = lat * Math.PI / 180, o = lon * Math.PI / 180, x = Math.cos(a) * Math.cos(o), y = Math.sin(a), z = Math.cos(a) * Math.sin(o), v = D.v; let i0 = 0, d0 = -2, i1 = 0, d1 = -2;
  for (let i = 0; i < D.n; i++) { const d = v[3 * i] * x + v[3 * i + 1] * y + v[3 * i + 2] * z; if (d > d0) { d0 = d; i0 = i; } if (d > d1 && D.pop[i] > 3e5) { d1 = d; i1 = i; } }
  const km = d => Math.acos(Math.min(1, d)) * 6371, k0 = km(d0), k1 = km(d1), big = k1 < Math.max(260, k0 * 2.2); return { place: at(big ? i1 : i0), km: big ? k1 : k0 };
}
