// Turns one Launch Library record into the few fields spaceIT shows. Used by the site and by the daily update job.
const cut = s => { s = (s || '').replace(/\s+/g, ' ').trim(); if (s.length <= 480) return s; const c = s.slice(0, 480), i = Math.max(c.lastIndexOf('. '), c.lastIndexOf('! ')); return i > 160 ? c.slice(0, i + 1) : c.replace(/\s\S*$/, '') + '…'; };
const BIG = /Human|Lunar|Planetary|Astrophysics|Heliophysics|Robotic|Tourism/;
export function slim(r) {
  const m = r.mission || {}, p = r.pad || {}, o = p.location || {}, c = r.rocket?.configuration || {}, st = r.rocket?.spacecraft_stage || [], name = (r.name || '').split(' | ');
  const v = [...(r.vid_urls || []), ...(m.vid_urls || [])].map(x => x.url).find(u => /^https:\/\/(www\.)?(youtube\.com|youtu\.be|x\.com|twitter\.com|plus\.nasa\.gov|www\.nasa\.gov)\//.test(u));
  return { id: r.id, n: (m.name || name[1] || r.name || '').replace(/ TBD\??$/, ''), r: c.full_name || c.name || name[0], t: Date.parse(r.net), p: r.net_precision?.name || 'Year', s: r.status?.abbrev || 'TBD', by: r.launch_service_provider?.name, ty: m.type, d: cut(m.description), o: m.orbit?.name, pad: p.name, loc: o.name || '', la: +p.latitude, lo: +p.longitude, v,
    c: st.map(q => ({ n: q.spacecraft?.spacecraft_config?.name || q.spacecraft?.name, to: q.destination, w: (q.launch_crew || []).map(k => k.astronaut?.name).filter(Boolean) })).filter(q => q.n), g: (r.program || []).map(x => x.name), big: BIG.test(m.type || '') || (r.program || []).some(x => /Artemis|Gaganyaan|Chandrayaan|Commercial Crew/.test(x.name)) ? 1 : 0 };
}
