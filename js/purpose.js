// What each family of satellites is for. Used when a satellite has no entry of its own in catalogue.js.
// [name pattern, type, what it does, group]
import { KINDS } from './catalogue.js';
const NET = 'net', NAV = 'nav', WX = 'wx', IMG = 'img', COM = 'com', SCI = 'sci', MIL = 'mil', CREW = 'crew', TEST = 'test';
export const GROUPS = { known: 'Well known', crew: 'Crew and cargo', wx: 'Weather', img: 'Watching Earth', nav: 'Navigation', net: 'Internet', com: 'TV, phone, data', sci: 'Science', mil: 'Military', test: 'Tests and other' };
const BIGCOM = 'Relays TV, phone calls or data from high above the equator.';
export const FAMS = [
  [/^STARLINK/, 'Internet satellite', 'Beams SpaceX’s Starlink internet to dishes on the ground.', NET],
  [/^ONEWEB/, 'Internet satellite', 'Beams internet to ships, planes and remote places for Eutelsat OneWeb.', NET],
  [/^KUIPER|^LEO EXPRESS/, 'Internet satellite', 'Part of Amazon’s internet network, first called Project Kuiper.', NET],
  [/^QIANFAN/, 'Internet satellite', 'Part of Qianfan (“Thousand Sails”), an internet network from Shanghai.', NET],
  [/^HULIANWANG/, 'Internet satellite', 'Part of China’s national satellite internet network.', NET],
  [/^RASSVET/, 'Internet satellite', 'Part of a Russian satellite internet network.', NET],
  [/^O3B|^VIASAT|^HYLAS|^KA-SAT/, 'Internet satellite', 'Sends broadband internet to places cables don’t reach.', NET],
  [/^SPACEMOBILE|^BLUEBIRD|^BLUEWALKER|^LYNK/, 'Phone satellite', 'Talks straight to ordinary mobile phones where there is no tower.', NET],
  [/^NAVSTAR/, 'GPS satellite', 'Sends the timing signals your phone uses to find where it is.', NAV],
  [/^BEIDOU/, 'Navigation satellite', 'Part of BeiDou, China’s version of GPS.', NAV],
  [/^GSAT0/, 'Navigation satellite', 'Part of Galileo, Europe’s version of GPS.', NAV],
  [/^IRNSS|^NVS/, 'Navigation satellite', 'Part of NavIC, India’s own version of GPS.', NAV],
  [/^QZS/, 'Navigation satellite', 'Makes GPS more accurate over Japan.', NAV],
  [/^CENTISPACE/, 'Navigation satellite', 'Sharpens satellite navigation signals. Run by a Chinese company.', NAV],
  [/^COSMOS.*\((7|8)\d\d/, 'Navigation satellite', 'Part of GLONASS, Russia’s version of GPS.', NAV],
  [/^NOAA|^METOP|^FENGYUN|^METEOSAT|^GOES|^HIMAWARI|^ELEKTRO|^METEOR-M|^SUOMI|^INSAT|^MSG|^MTG|^GEO-KOMPSAT|^ARKTIKA|^EWS/, 'Weather satellite', 'Watches clouds, storms and temperature for weather forecasts.', WX],
  [/^DMSP/, 'Weather satellite', 'Watches the weather for the US military.', WX],
  [/^YUNHAI|^TIANMU|^YUNYAO|^GNOMES|^TOMORROW|^FORMOSAT-7|^COSMIC|^LEMUR/, 'Weather satellite', 'Measures the air for weather forecasts.', WX],
  [/^CYGFM/, 'Hurricane satellite', 'Measures the wind inside hurricanes.', WX],
  [/^SENTINEL/, 'Earth watching satellite', 'Tracks land, sea and air for Copernicus, Europe’s Earth-watching programme.', IMG],
  [/^FLOCK|^SKYSAT|^PELICAN/, 'Earth photo satellite', 'Photographs Earth for the company Planet Labs.', IMG],
  [/^ICEYE|^CAPELLA|^UMBRA|^QPS|^STRIX|^RCM|^RADARSAT|^COSMO-SKYMED|^CSG|^RISAT|^TERRASAR|^TANDEM|^SAOCOM|^PIESAT|^LUDI TANCE|^PAZ/, 'Radar imaging satellite', 'Maps the ground with radar, so it can see at night and through cloud.', IMG],
  [/^CARTOSAT|^EOS-|^RESOURCESAT|^OCEANSAT/, 'Earth watching satellite', 'Maps land and sea for ISRO, India’s space agency.', IMG],
  [/^HAIYANG/, 'Ocean satellite', 'Watches the sea for China: waves, wind and water colour.', IMG],
  [/^GHGSAT/, 'Gas leak satellite', 'Spots methane leaking from pipelines, mines and landfills.', IMG],
  [/^FIRESAT|^FOREST|^WILDFIRE/, 'Fire-spotting satellite', 'Looks for wildfires from orbit.', IMG],
  [/^GAOFEN|^JILIN|^NUSAT|^GLOBAL-?\s?\d|^GRUS|^SUPERVIEW|^WORLDVIEW|^LEGION|^GEOEYE|^PLEIADES|^SPOT|^ARIRANG|^KOMPSAT|^DEIMOS|^ZIYUAN|^TIANHUI|^KANOPUS|^IRIDE|^NEONSAT|^ZHUHAI|^HJ-|^DMC|^CORVUS|^NINGXIA|^LANDSAT|^ALSAT|^RAPIDEYE|^GOKTURK|^THEOS|^KHALIFASAT|^RESURS|^PROBA-V|^TIANYAN|^ZORKIY/, 'Earth photo satellite', 'Takes detailed photos of the ground.', IMG],
  [/^IRIDIUM/, 'Phone satellite', 'Carries calls and messages from satellite phones anywhere on Earth.', COM],
  [/^GLOBALSTAR/, 'Phone satellite', 'Carries satellite calls and messages, including emergency texts from iPhones.', COM],
  [/^ORBCOMM|^TIANQI|^KINEIS|^CONNECTA|^SATELIOT|^FOSSASAT|^ASTROCAST|^GONETS|^APRIZESAT|^HEAD|^GEESAT/, 'Messaging satellite', 'Collects short messages from sensors, trackers and vehicles.', COM],
  [/^SITRO-AIS|^AAC-AIS|^NORSAT/, 'Ship-tracking satellite', 'Listens for the radio beacons ships send, so they can be tracked at sea.', COM],
  [/^TDRS|^TIANLIAN|^LUCH/, 'Relay satellite', 'Passes signals between other spacecraft and the ground.', COM],
  [/^SXM|^SIRIUS|^XM-/, 'Radio satellite', 'Broadcasts SiriusXM radio to cars in North America.', COM],
  [/^GSAT|^CMS-/, 'Communications satellite', 'Relays TV, phone calls and data for India.', COM],
  [/^INMARSAT|^THURAYA/, 'Phone satellite', 'Connects ships, planes and satellite phones from high above the equator.', COM],
  [/^(INTELSAT|SES|EUTELSAT|ASTRA|GALAXY|ZHONGXING|CHINASAT|DIRECTV|ECHOSTAR|JCSAT|ASIASAT|KOREASAT|TURKSAT|APSTAR|ABS|BSAT|YAMAL|NSS|NIMIQ|EXPRESS|TELSTAR|AMAZONAS|ARABSAT|BADR|HELLAS|ANIK|THAICOM|THOR|STAR ONE|AMOS|MEASAT|HISPASAT|TIANTONG|AMC|HORIZONS|JUPITER|SKY|NILESAT|TURKMEN|AZERSPACE|BANGABANDHU|PAKSAT|VINASAT|SUPERBIRD|OPTUS|ES.HAIL|AL YAH|HOTBIRD|QUETZSAT|SATMEX|ARSAT|VENESAT|MERAH|TELKOM|NUSANTARA|PALAPA|LAOSAT|BELINTERSAT|SGDC|WILDBLUE|SPACEWAY|TERRESTAR|SKYTERRA|LMI|N-STAR|BULGARIASAT|KAZSAT|SYRACUSE)/, 'Communications satellite', BIGCOM, COM],
  [/^AEHF|^WGS|^MUOS|^UFO|^SKYNET|^MERIDIAN|^MILSTAR|^SICRAL|^XTAR/, 'Military communications satellite', 'Carries calls and data for armed forces.', MIL],
  [/^SBIRS|^DSP/, 'Missile warning satellite', 'Watches for the heat of missile launches for the US military.', MIL],
  [/^SDA|^PRAETORIAN|^TRANCHE/, 'Military satellite', 'Part of a US network that tracks missiles and relays data.', MIL],
  [/^USA|^NROL/, 'US military satellite', 'The US doesn’t say what this one does.', MIL],
  [/^YAOGAN/, 'Government imaging satellite', 'China says it surveys land and crops. Outside experts think it also watches for the military.', MIL],
  [/^COSMOS/, 'Russian government satellite', 'Cosmos is the name Russia gives mostly to military satellites. Many jobs aren’t published.', MIL],
  [/^HAWK|^BRO|^KSM|^GJZ/, 'Radio-listening satellite', 'Finds ships and other radio sources by the signals they give off.', MIL],
  [/^SKYKRAFT/, 'Air traffic satellite', 'Tests tracking planes from orbit.', TEST],
  [/^ION SCV|^VIGORIDE/, 'Space tug', 'Carries small satellites and drops them off in orbit.', TEST],
  [/^TRANSPORTER|^BANDWAGON/, 'Newly launched object', 'Came from a shared SpaceX launch and hasn’t been identified in the public list yet.', TEST],
  [/^CALSPHERE|^LCS|^LAGEOS|^STARLETTE|^STELLA|^LARES|^AJISAI/, 'Calibration sphere', 'A plain ball in orbit. Radars and lasers aim at it to check their accuracy.', SCI],
  [/^SHIYAN|^SHIJIAN|^SJ-|^TJS|^CHUANGXIN/, 'Technology test satellite', 'Tests new equipment. China says little about what it does.', TEST],
  [/^AEROCUBE|^STPSAT|^TYVAK|^YAM|^CANX|^STARLING|^BLACKJACK|^CHECKMATE/, 'Technology test satellite', 'Tries out new equipment in orbit.', TEST],
  [/^THEMIS|^MMS|^SWARM|^SMAP|^ICESAT|^GRACE|^CLUSTER|^PROBA|^TEVEL|^IONOSFERA|^SWOT|^NISAR|^OCO|^PACE|^CLOUDSAT|^CALIPSO|^SMOS|^CRYOSAT|^AEOLUS|^EARTHCARE|^HINODE|^IRIS|^SWIFT|^FERMI|^NUSTAR|^XMM|^CHANDRA|^INTEGRAL|^TESS|^AGILE|^ASTROSAT|^XPOSAT|^CHEOPS|^EINSTEIN|^SVOM|^HXMT|^DAMPE|^DAQI/, 'Science satellite', 'Gathers data for scientists.', SCI]
];
const guess = t => /crew|cargo/i.test(t) ? CREW : /weather|hurricane|rain|snow/i.test(t) ? WX : /navig|gps/i.test(t) ? NAV : /internet|starlink/i.test(t) ? NET : /commun/i.test(t) ? COM : /imag|photo|sea level/i.test(t) ? IMG : /science|aurora|magnetic|telescope|observatory/i.test(t) ? SCI : TEST;
// what a satellite is for, without creating a map object for it
export function about(s) {
  if (s.ab) return s.ab; const o = s.obj, k = KINDS.find(k => k[0].test(s.name)), f = FAMS.find(f => f[0].test(s.name));
  const type = o && o.kind === 'station' ? o.type : f ? f[1] : k ? k[1] : 'Satellite', text = o && o.kind === 'station' ? o.text : f ? f[2] : k?.[4] || '';
  const known = o && o.kind === 'station';
  return s.ab = { type, text: (/retired/.test(o?.type || '') ? 'Retired. ' : '') + text || (s.mm > .9 && s.mm < 1.1 ? 'Hangs over one spot on the equator. Most satellites up there relay TV and data, but we don’t have this one’s exact job.' : 'We don’t have details on this one’s job.'), group: /space station/i.test(type) ? CREW : f ? f[3] : guess(type), known };
}
