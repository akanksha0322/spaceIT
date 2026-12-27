// Runs once a day on GitHub. Collects fresh launches, planets around other stars and satellite orbits,
// and writes them to ./out. If a source is down, yesterday's copy is kept.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
const code = await readFile(new URL('../js/launch-slim.js', import.meta.url), 'utf8'), { slim } = await import('data:text/javascript,' + encodeURIComponent(code));
const repo = process.env.GITHUB_REPOSITORY || 'akanksha0322/spaceIT', out = process.argv[2] || 'out'; await mkdir(out, { recursive: true });
const get = async (u, t = 120000) => { const r = await fetch(u, { signal: AbortSignal.timeout(t), headers: { 'User-Agent': `spaceIT (github.com/${repo})` } }); if (!r.ok) throw Error(r.status + ' ' + u.slice(0, 80)); return r.json(); };
const rows = l => '[\n' + l.map(r => JSON.stringify(r)).join(',\n') + '\n]', log = {};
async function job(file, make) {
  let s; try { s = await make(); log[file] = 'fresh'; } catch (e) { log[file] = 'kept old copy: ' + e.message; for (const b of ['live', 'main/data']) { try { const r = await fetch(`https://raw.githubusercontent.com/${repo}/${b}/${file}`); if (r.ok) { s = await r.text(); break; } } catch { } } }
  if (s) await writeFile(`${out}/${file}`, s);
}
await job('launches.json', async () => {
  let u = 'https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=100&mode=detailed&hide_recent_previous=true', all = [], n = 0; for (let i = 0; i < 7 && u; i++) { let j; try { j = await get(u); } catch (e) { if (!all.length) throw e; break; } n = j.count; all.push(...j.results); u = j.next; }
  const l = all.map(slim).filter(x => x.t).sort((a, b) => a.t - b.t), near = l.slice(0, 90), far = l.slice(90).filter(x => x.big); if (near.length < 10) throw Error('too few launches'); return JSON.stringify({ at: Date.now(), n, l: [...near, ...far] });
});
await job('exoplanets.json', async () => {
  const q = 'select pl_name,hostname,ra,dec,sy_dist,pl_rade,pl_bmasse,pl_orbper,pl_orbsmax,disc_year,discoverymethod,pl_eqt,pl_insol,st_teff,st_rad,disc_facility,disc_pubdate,cb_flag from pscomppars', j = await get('https://exoplanetarchive.ipac.caltech.edu/TAP/sync?format=json&query=' + encodeURIComponent(q));
  if (j.length < 6400) throw Error('too few planets'); const f = (v, n) => v == null ? null : +(+v).toFixed(n);
  return rows(j.map(r => [r.pl_name, r.hostname, f(r.ra, 4), f(r.dec, 4), r.sy_dist == null ? null : f(r.sy_dist * 3.261563777, 2), f(r.pl_rade, 2), f(r.pl_bmasse, 2), f(r.pl_orbper, 4), f(r.pl_orbsmax, 4), r.disc_year || 0, r.discoverymethod, f(r.pl_eqt, 0), f(r.pl_insol, 2), f(r.st_teff, 0), f(r.st_rad, 2), r.disc_facility, r.disc_pubdate, r.cb_flag ? 1 : 0]));
});
await job('satellites.json', async () => {
  const j = await get('https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=json'); if (j.length < 10000) throw Error('too few satellites'); const g = (v, n) => +(+v).toFixed(n);
  return rows(j.map(r => [r.OBJECT_NAME, +r.NORAD_CAT_ID, Math.round(Date.parse(r.EPOCH.replace(/Z?$/, 'Z')) / 1000), g(r.MEAN_MOTION, 8), g(r.ECCENTRICITY, 7), g(r.INCLINATION, 4), g(r.RA_OF_ASC_NODE, 4), g(r.ARG_OF_PERICENTER, 4), g(r.MEAN_ANOMALY, 4), +r.BSTAR]));
});
await writeFile(`${out}/status.json`, JSON.stringify({ at: new Date().toISOString(), ...log }, null, 1)); console.log(log);
