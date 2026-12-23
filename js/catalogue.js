// Hand-written text and facts. Numbers for planets come from the JPL pages in SRC.
export const SRC = {
  phys: ['JPL planetary physical parameters', 'https://ssd.jpl.nasa.gov/planets/phys_par.html'],
  moons: ['JPL satellite discovery list', 'https://ssd.jpl.nasa.gov/sats/discovery.html'],
  hz: ['JPL Horizons', 'https://ssd.jpl.nasa.gov/horizons/'],
  sbdb: ['JPL Small-Body Database', 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html'],
  exo: ['NASA Exoplanet Archive', 'https://exoplanetarchive.ipac.caltech.edu/'],
  ct: ['CelesTrak orbital data', 'https://celestrak.org/NORAD/elements/'],
  hyg: ['HYG star database', 'https://github.com/astronexus/HYG-Database'],
  iss: ['NASA station visiting vehicles', 'https://www.nasa.gov/international-space-station/space-station-visiting-vehicles/'],
  ports: ['ISS port status', 'https://orbitalradar.com/satellites/iss-modules'],
  deep: ['Deep space tracker', 'https://orbitalradar.com/deep-space'],
  mis: ['Current missions list', 'https://starliner.net/now/missions'],
  shut: ['Shuttle locations', 'https://aerocorner.com/blog/how-many-space-shuttles-were-there/'],
  x37: ['X-37B catalogue entry', 'https://orbitalradar.com/satellite/65271'],
  shen: ['The Register on Shenlong', 'https://www.theregister.com/offbeat/2026/12/09/us-satellites-sneak-a-peek-inside-chinas-secretive-spaceplane/5315575'],
  bh: ['Hoshi black hole catalogue (published papers)', 'https://www.npmjs.com/package/@johnmorrisdotca/hoshi-stars'],
  places: ['GeoNames', 'https://www.geonames.org/'],
  bm: ['NASA Blue Marble', 'https://visibleearth.nasa.gov/collection/1484/blue-marble'],
  models: ['NASA 3D resources', 'https://science.nasa.gov/3d-resources/'],
  sss: ['Solar System Scope textures, CC BY 4.0', 'https://www.solarsystemscope.com/textures/']
};

// name, mean radius km, mass 1e24 kg, rotation days, orbit years, gravity, moons, oblateness, colour, type, text, look
export const PLANETS = [
  ['Mercury', 2439.4, .330103, 58.6462, .2408467, 3.70, 0, 0, '#a39b94', 'Rocky planet', 'The smallest planet and the closest to the Sun. No real air, so days roast and nights freeze.', 'Grey-brown and cratered, with bright rays around young craters.'],
  ['Venus', 6051.8, 4.86731, -243.018, .61519726, 8.87, 0, 0, '#e6cf9a', 'Rocky planet', 'Almost Earth-sized, but wrapped in thick acid clouds. It is the hottest planet, and it spins backwards.', 'You are seeing the cloud tops. The surface is hidden from view.'],
  ['Earth', 6371.0084, 5.97217, .99726968, 1.0000174, 9.80, 1, .00335, '#6fa8ff', 'Rocky planet', 'Home. The only world known to have life, and the only one with oceans on its surface today.', 'Real satellite map, with a separate cloud layer and city lights on the night side. The clouds are not today’s weather.'],
  ['Mars', 3389.5, .641691, 1.02595676, 1.8808476, 3.71, 2, .00589, '#e07a4f', 'Rocky planet', 'A cold desert with the tallest volcano known, Olympus Mons. Two NASA rovers are working on it now.', 'Rust-red dust over darker rock, with bright polar ice.'],
  ['Jupiter', 69911, 1898.125, .41354, 11.862615, 24.79, 115, .0649, '#e0b88c', 'Gas giant', 'The largest planet. It has no solid surface, and its Great Red Spot is a storm wider than Earth.', 'Cream and rust cloud bands. The globe is visibly squashed because it spins in under 10 hours.'],
  ['Saturn', 58232, 568.317, .44401, 29.447498, 10.44, 293, .098, '#e8d3a0', 'Gas giant', 'Famous for rings made of countless pieces of water ice. It has more known moons than any other planet.', 'Pale gold bands, with real ring brightness and gaps. The rings and globe cast shadows on each other.'],
  ['Uranus', 25362, 86.8099, -.71833, 84.016846, 8.87, 29, .0229, '#a9e2e4', 'Ice giant', 'Tipped on its side, so each pole gets decades of sunlight, then decades of dark.', 'Nearly featureless pale cyan, from methane in the air. Its thin dark rings are left out for now.'],
  ['Neptune', 24622, 102.4092, .67125, 164.79132, 11.15, 16, .0171, '#7fb0f5', 'Ice giant', 'The most distant planet, with some of the fastest winds in the Solar System.', 'The map is bluer than real life. In true colour it looks closer to Uranus.']
];

// name, radius km, parent, sidereal period in days, texture, text
export const MOONS = [
  ['Phobos', 11.1, 'Mars', .31891023, 'phobos', 'Mars’s larger moon. It circles faster than Mars spins and is slowly falling inward.'],
  ['Deimos', 6.2, 'Mars', 1.2624407, 'deimos', 'Mars’s small outer moon.'],
  ['Io', 1821.5, 'Jupiter', 0, 'io', 'The most volcanic place known. Jupiter’s pull keeps its inside molten.'],
  ['Europa', 1560.8, 'Jupiter', 0, 'europa', 'An icy shell that very likely hides a salty ocean. Europa Clipper is on its way there.'],
  ['Ganymede', 2631.2, 'Jupiter', 0, 'ganymede', 'The largest moon in the Solar System, bigger than Mercury.'],
  ['Callisto', 2410.3, 'Jupiter', 0, 'callisto', 'One of the most heavily cratered surfaces known.'],
  ['Amalthea', 83.5, 'Jupiter', .49817943, '', 'A small red moon inside Io’s orbit.'],
  ['Himalia', 69.8, 'Jupiter', 250.56, '', 'The largest of Jupiter’s irregular outer moons.'],
  ['Mimas', 198.2, 'Saturn', .9424218, 'mimas', 'Known for one giant crater, Herschel, almost a third of its width.'],
  ['Enceladus', 252.1, 'Saturn', 1.370218, 'enceladus', 'Sprays water from cracks at its south pole, fed by an ocean under the ice.'],
  ['Tethys', 531.1, 'Saturn', 1.887802, 'tethys', 'Mostly water ice, split by a huge canyon.'],
  ['Dione', 561.4, 'Saturn', 2.736915, 'dione', 'Bright ice cliffs streak across one side.'],
  ['Rhea', 763.8, 'Saturn', 4.518212, 'rhea', 'Saturn’s second-largest moon.'],
  ['Titan', 2574.7, 'Saturn', 15.945421, 'titan', 'The only moon with a thick atmosphere. It has lakes and rain of liquid methane.'],
  ['Hyperion', 135, 'Saturn', 21.276609, '', 'A tumbling, sponge-like moon.'],
  ['Iapetus', 734.5, 'Saturn', 79.3215, 'iapetus', 'Two-toned: one side dark as coal, the other bright as snow.'],
  ['Phoebe', 106.5, 'Saturn', 550.31, 'phoebe', 'Orbits backwards. Probably captured from the outer Solar System.'],
  ['Miranda', 235.8, 'Uranus', 1.413479, 'miranda', 'A patchwork surface with some of the tallest cliffs known.'],
  ['Ariel', 578.9, 'Uranus', 2.520379, 'ariel', 'The brightest of Uranus’s large moons.'],
  ['Umbriel', 584.7, 'Uranus', 4.144177, 'umbriel', 'The darkest of Uranus’s large moons.'],
  ['Titania', 788.4, 'Uranus', 8.705872, 'titania', 'Uranus’s largest moon.'],
  ['Oberon', 761.4, 'Uranus', 13.463239, 'oberon', 'The outermost of Uranus’s large moons.'],
  ['Proteus', 210, 'Neptune', 1.122315, '', 'Dark and lumpy, close in around Neptune.'],
  ['Triton', 1352.6, 'Neptune', 5.876854, 'triton', 'Orbits backwards, so it was probably captured. Nitrogen geysers have been seen on it.'],
  ['Nereid', 170, 'Neptune', 360.1362, '', 'Follows one of the most stretched orbits of any moon.'],
  ['Charon', 606, 'Pluto', 6.38723, 'charon', 'Half as wide as Pluto. The two always show each other the same face.']
];

// name, radius, type, rotation days, texture, colour, text, real imagery?
export const SMALL = [
  ['Pluto', 1188.3, 'Dwarf planet', -6.3872, 'pluto', '#d9b99b', 'Counted as the ninth planet until 2006. New Horizons flew past in 2015 and found its pale, heart-shaped plain.', 1],
  ['Ceres', 469.7, 'Dwarf planet', .37809042, 'ceres', '#9a948c', 'The largest object in the asteroid belt. Bright spots in one crater are salt.', 1],
  ['Eris', 1200, 'Dwarf planet', 1.079, '', '#e8e6e2', 'About Pluto’s size but heavier. Finding it led to Pluto being reclassified.', 0],
  ['Makemake', 714, 'Dwarf planet', .937, '', '#c99a7a', 'A bright, reddish, icy world beyond Neptune.', 0],
  ['Haumea', 715, 'Dwarf planet', .1631, '', '#dcdcdc', 'Spins once in about four hours, which has stretched it into an egg shape. It has a ring.', 0],
  ['Sedna', 498, 'Dwarf planet candidate', .428, '', '#c0563c', 'One of the most remote orbits known. A single lap takes more than 10,000 years.', 0],
  ['Quaoar', 545, 'Dwarf planet candidate', .7367, '', '#b98a6e', 'A mid-sized icy world with rings further out than theory expected.', 0],
  ['Gonggong', 615, 'Dwarf planet candidate', .93, '', '#b5553f', 'A dark red icy world with one known moon.', 0],
  ['Orcus', 455, 'Dwarf planet candidate', .55, '', '#a9a9ae', 'Sometimes called the anti-Pluto: a similar orbit, on the opposite side.', 0],
  ['Vesta', 261, 'Asteroid', .2226, 'vesta', '#b8b0a4', 'The brightest asteroid seen from Earth. NASA’s Dawn orbited it in 2011.', 1],
  ['Pallas', 256, 'Asteroid', .3256, '', '#8f8f93', 'The third-largest asteroid, on a steeply tilted orbit.', 0],
  ['Psyche (asteroid)', 111, 'Asteroid', .1748, '', '#a29a90', 'A metal-rich asteroid. NASA’s Psyche spacecraft is due there in August 2029.', 0],
  ['Bennu', .245, 'Asteroid', .179, '', '#5c5a58', 'A rubble pile. OSIRIS-REx brought pieces of it back to Earth in 2023.', 0],
  ['Apophis', .17, 'Asteroid', 1.27, '', '#8a8078', 'Will pass closer than our TV satellites on 13 April 2029. It will miss.', 0],
  ['Eros', 8.4, 'Asteroid', .2196, '', '#a08a74', 'The first asteroid a spacecraft ever orbited and landed on.', 0],
  ['Didymos', .39, 'Asteroid', .094, '', '#8d8a86', 'Its small moon Dimorphos was struck by NASA’s DART in 2022. ESA’s Hera is there now.', 0],
  ['Kamooalewa', .02, 'Asteroid', .0196, '', '#94887a', 'A tiny companion that circles the Sun alongside Earth. Tianwen-2 collected samples there in December 2026.', 0],
  ['Arrokoth', 9.1, 'Kuiper Belt object', .663, '', '#a8674c', 'The most distant object ever visited up close, by New Horizons in 2019.', 0],
  ['Halley', 5.5, 'Comet', 2.2, '', '#9fb7c9', 'Returns about every 76 years. Next close pass: 2061.', 0],
  ['67P', 1.7, 'Comet', .517, '', '#8f979c', 'ESA’s Rosetta orbited it, and Philae landed on it in 2014.', 0],
  ['Encke', 2.4, 'Comet', .46, '', '#93a2ac', 'One of the shortest comet orbits, about 3.3 years.', 0],
  ['Hale-Bopp', 30, 'Comet', .47, '', '#b9cbd8', 'The great comet of 1997. It won’t be back for more than 2,000 years.', 0]
];

// name, agency, status, model file, span in metres, text
export const CRAFT = [
  ['Voyager 1', 'NASA', 'Active', 'voyager', 18, 'The most distant thing humans have built. Launched in 1977, now in interstellar space. Engineering data resumed on 8 December 2026.'],
  ['Voyager 2', 'NASA', 'Active', 'voyager', 18, 'The only craft to have visited Uranus and Neptune. In interstellar space since 2018.'],
  ['New Horizons', 'NASA', 'Active', 'newhorizons', 2.7, 'Flew past Pluto in 2015 and Arrokoth in 2019. Still heading outward.'],
  ['Pioneer 10', 'NASA', 'Ended', 'pioneer', 8, 'First craft through the asteroid belt and past Jupiter. Silent since 2003.'],
  ['Pioneer 11', 'NASA', 'Ended', 'pioneer', 8, 'First craft to fly past Saturn. Silent since 1995.'],
  ['Juno', 'NASA', 'Active', 'juno', 20, 'In polar orbit around Jupiter since 2016.'],
  ['Europa Clipper', 'NASA', 'Cruising', 'clipper', 30.5, 'Swung past Earth on 3 December 2026. Reaches Jupiter in April 2030 to study Europa.'],
  ['JUICE', 'ESA', 'Cruising', '@juice', 27, 'On its way to Jupiter’s icy moons. Arrives July 2031.'],
  ['Lucy', 'NASA', 'Cruising', '@lucy', 15.8, 'Touring the Trojan asteroids that share Jupiter’s orbit. First Trojan in August 2027.'],
  ['Psyche', 'NASA', 'Cruising', '@psyche', 24.8, 'Heading for a metal-rich asteroid. Arrives August 2029.'],
  ['OSIRIS-APEX', 'NASA', 'Cruising', 'osiris', 6.2, 'Brought Bennu samples home in 2023. Now heading for Apophis in 2029.'],
  ['Hera', 'ESA', 'Active', '', 11.5, 'At asteroid Didymos, studying the crater from NASA’s DART impact.'],
  ['Hayabusa2', 'JAXA', 'Cruising', '', 6, 'Returned samples of asteroid Ryugu in 2020. Next stop: 1998 KY26 in July 2031.'],
  ['Tesla Roadster', 'SpaceX', 'Passive', '@car', 12, 'Elon Musk’s car, launched on the first Falcon Heavy in 2018. Position is a prediction, nobody is tracking it by radio.'],
  ['BepiColombo', 'ESA / JAXA', 'Active', '', 30, 'In orbit around Mercury since 21 November 2026. Science starts in April 2027.'],
  ['Parker Solar Probe', 'NASA', 'Active', 'parker', 3, 'Flies closer to the Sun than anything before it, about 6.1 million km from the surface.'],
  ['Solar Orbiter', 'ESA', 'Active', '', 18, 'Taking pictures of the Sun’s poles. Its Venus flyby on 24 December 2026 tilts its orbit further.'],
  ['STEREO-A', 'NASA', 'Active', 'stereo', 11, 'Watches the Sun from an orbit just inside Earth’s.'],
  ['SOHO', 'ESA / NASA', 'Active', 'soho', 9.5, 'Has watched the Sun since 1995 and found thousands of comets.'],
  ['DSCOVR', 'NOAA / NASA', 'Active', 'dscovr', 5, 'Early warning for solar storms, between Earth and the Sun.'],
  ['ACE', 'NASA', 'Active', 'ace', 8.3, 'Samples the solar wind before it reaches Earth. Launched in August 1997.'],
  ['Wind', 'NASA', 'Active', 'wind', 14, 'Studying the solar wind since November 1994. Its wire antennas are far longer than the model shows.'],
  ['TESS', 'NASA', 'Active', 'tess', 3.9, 'Looks for planets passing in front of nearby stars. Loops from high above Earth out to the Moon’s distance and back every 13.7 days.'],
  ['IMAP', 'NASA', 'Active', '', 2.4, 'Maps the edge of the Sun’s bubble in space.'],
  ['SOLAR-1', 'NOAA', 'Active', '', 5, 'Space weather observatory, launched as SWFO-L1.'],
  ['Aditya-L1', 'ISRO', 'Active', '', 6, 'India’s first solar observatory.'],
  ['James Webb Space Telescope', 'NASA / ESA / CSA', 'Active', 'jwst', 21, 'The largest space telescope ever launched, 1.5 million km from Earth on the side away from the Sun.'],
  ['Euclid', 'ESA', 'Active', '', 4.7, 'Mapping billions of galaxies to study dark matter and dark energy.'],
  ['Nancy Grace Roman Space Telescope', 'NASA', 'Active', 'roman', 12.7, 'NASA’s newest observatory, launched 30 August 2026.'],
  ['MMX', 'JAXA', 'Cruising', '', 12, 'Going to Mars’s moon Phobos to bring back a sample. Reaches Mars in August 2027.'],
  ['Gaia', 'ESA', 'Ended', '', 10, 'Measured the positions of nearly two billion stars. Retired in 2025.'],
  ['Kepler', 'NASA', 'Ended', 'kepler', 4.7, 'Found thousands of planets around other stars. Retired in 2018.'],
  ['Spitzer', 'NASA', 'Ended', 'spitzer', 4.5, 'Infrared telescope, retired in 2020.'],
  ['Cassini', 'NASA / ESA / ASI', 'Ended', 'cassini', 11, 'Orbited Saturn from 2004 to 2017. Set the date before July 2004 to see it on its way there.'],
  ['Mars Reconnaissance Orbiter', 'NASA', 'Active', 'mro', 13.6, 'The sharpest camera at Mars, there since 2006.'],
  ['Mars Express', 'ESA', 'Active', '', 12, 'Europe’s first Mars orbiter, there since 2003.'],
  ['ExoMars Trace Gas Orbiter', 'ESA', 'Active', '', 17.5, 'Sniffs out rare gases and relays data from the rovers.'],
  ['Hope', 'UAE', 'Active', '', 7, 'The Emirates’ weather satellite for Mars.'],
  ['Mars Odyssey', 'NASA', 'Ended', 'odyssey', 9, 'Mission ended 7 December 2026 after 25 years, when its fuel ran out. It is still in orbit.'],
  ['Lunar Reconnaissance Orbiter', 'NASA', 'Active', 'lro', 4.3, 'Has mapped the Moon since 2009.'],
  ['Danuri', 'KARI', 'Active', '', 6.3, 'South Korea’s first Moon orbiter.'],
  ['Chandrayaan-2', 'ISRO', 'Active', '', 12, 'India’s Moon orbiter, there since 2019.']
];

// body, name, lat, lon, kind, text, model
export const SITES = [
  ['Earth', 'Space Shuttle Discovery', 38.911, -77.444, 'Space Shuttle', 'Flew 39 missions, more than any other orbiter. Retired to the Smithsonian’s Udvar-Hazy Center in Virginia. A move to Houston has been proposed, but it was still in Virginia in November 2026.', 'shuttle'],
  ['Earth', 'Space Shuttle Atlantis', 28.5236, -80.682, 'Space Shuttle', 'Flew the last Shuttle mission in July 2011. On display at Kennedy Space Center, Florida.', 'shuttle'],
  ['Earth', 'Space Shuttle Endeavour', 34.0157, -118.287, 'Space Shuttle', 'The last orbiter built. At the California Science Center in Los Angeles.', 'shuttle'],
  ['Earth', 'Space Shuttle Enterprise', 40.7645, -73.9996, 'Space Shuttle', 'The test orbiter. It glided and landed but never went to space. At the Intrepid Museum in New York.', 'shuttle'],
  ['Earth', 'Kennedy Space Center', 28.6084, -80.6043, 'Launch site', 'Launch Complex 39: Apollo, the Shuttle, and now SpaceX and Artemis.'],
  ['Earth', 'Baikonur Cosmodrome', 45.965, 63.305, 'Launch site', 'Sputnik and Yuri Gagarin launched from here. Soyuz crews still do.'],
  ['Earth', 'Jiuquan Launch Center', 40.958, 100.291, 'Launch site', 'Where China’s Shenzhou crews launch.'],
  ['Earth', 'Satish Dhawan Space Centre', 13.72, 80.23, 'Launch site', 'India’s launch site at Sriharikota: Chandrayaan, Mangalyaan and Aditya-L1.'],
  ['Earth', 'Guiana Space Centre', 5.236, -52.768, 'Launch site', 'Europe’s spaceport in Kourou. James Webb launched here.'],
  ['Earth', 'Starbase', 25.997, -97.157, 'Launch site', 'SpaceX’s Starship site in Texas.'],
  ['Moon', 'Apollo 11', .674, 23.473, 'Crewed landing', '20 July 1969. Neil Armstrong and Buzz Aldrin made the first Moon landing.', 'lem'],
  ['Moon', 'Apollo 12', -3.012, -23.422, 'Crewed landing', 'November 1969. Landed within walking distance of the Surveyor 3 probe.', 'lem'],
  ['Moon', 'Apollo 14', -3.645, -17.471, 'Crewed landing', 'February 1971. Alan Shepard hit two golf balls here.', 'lem'],
  ['Moon', 'Apollo 15', 26.132, 3.634, 'Crewed landing', 'July 1971. First use of the lunar rover.', 'lem'],
  ['Moon', 'Apollo 16', -8.973, 15.5, 'Crewed landing', 'April 1972. First landing in the lunar highlands.', 'lem'],
  ['Moon', 'Apollo 17', 20.191, 30.772, 'Crewed landing', 'December 1972. The last time people walked on the Moon.', 'lem'],
  ['Moon', 'Chandrayaan-3', -69.37, 32.32, 'Robotic landing', 'August 2023. India’s first Moon landing, close to the south pole.'],
  ['Moon', 'Chang’e 4', -45.44, 177.6, 'Robotic landing', 'January 2019. First landing on the far side.'],
  ['Moon', 'Chang’e 6', -41.64, -153.99, 'Robotic landing', 'June 2024. Brought back the first far-side samples.'],
  ['Mars', 'Perseverance', 18.44, 77.4, 'Rover, active', 'Exploring the rim of Jezero Crater since 2021, collecting rock samples. Marker shows the general area.', 'percy'],
  ['Mars', 'Curiosity', -4.7, 137.4, 'Rover, active', 'Climbing Mount Sharp in Gale Crater since 2012. Marker shows the general area.', 'curiosity'],
  ['Mars', 'Viking 1', 22.27, -47.95, 'Lander, ended', '1976. The first long-lasting mission on the surface of Mars.', 'viking'],
  ['Mars', 'Opportunity', -1.95, -5.53, 'Rover, ended', 'Planned for 90 days, lasted almost 15 years.', 'mer'],
  ['Mars', 'InSight', 4.5, 135.62, 'Lander, ended', 'Listened to marsquakes from 2018 to 2022.', 'insight'],
  ['Mars', 'Zhurong', 25.07, 109.93, 'Rover, ended', 'China’s first Mars rover, landed in 2021.'],
  ['Titan', 'Huygens', -10.6, 167.7, 'Lander, ended', 'January 2005. The most distant landing ever made.'],
  ['Venus', 'Venera 13', -7.55, -56.31, 'Lander, ended', '1982. Survived 127 minutes and sent colour photos.']
];

// norad, name, kind, model, span m, text, sources
export const STATIONS = [
  [25544, 'International Space Station', 'Space station', 'iss', 109, 'Crewed without a break since November 2000. It goes round Earth about every 93 minutes.', ['iss', 'ports', 'ct'],
    [['On board', '7 people (22 Dec 2026)'], ['Docked', 'Crew Dragon Grace, Soyuz MS-29, Cygnus NG-25, Progress MS-34, MS-35 and MS-36']]],
  [48274, 'Tiangong', 'Space station', 'tiangong', 55, 'China’s space station. Shenzhou-24 arrived on 25 November 2026 with the first international crew on a Chinese flight.', ['ct'],
    [['Docked', 'Shenzhou-24. Cargo ship Tianzhou-10 is also in the catalogue']]],
  [20580, 'Hubble Space Telescope', 'Space telescope', 'hubble', 13.3, 'In orbit since 1990, when Shuttle Discovery launched it. Five Shuttle crews came back to repair and upgrade it.', ['ct'], []]
];

// norad, name, what it is, model, longest side of the model in metres, text, note about the model (when it isn't exactly this one)
export const NOTABLE = [
  [27424, 'Aqua', 'Earth science satellite', 'aqua', 16.7, 'NASA’s water watcher: oceans, clouds, vapour, snow and ice. Launched in May 2002.'],
  [28376, 'Aura', 'Earth science satellite', 'aura', 15, 'Follows the ozone layer and air pollution. Launched in July 2004.'],
  [25994, 'Terra', 'Earth science satellite', 'terra', 9, 'Photographed the whole planet nearly every day from its launch in December 1999.'],
  [39084, 'Landsat 8', 'Earth imaging satellite', 'landsat8', 12, 'Photographs all of Earth’s land every 16 days. Launched in February 2013.'],
  [49260, 'Landsat 9', 'Earth imaging satellite', 'landsat9', 12, 'Twin of Landsat 8, launched in September 2021. Together they cover the land every 8 days.'],
  [25682, 'Landsat 7', 'Earth imaging satellite, retired', 'landsat7', 9, 'Photographed Earth’s land from 1999 until it was retired in 2025.'],
  [39574, 'GPM Core Observatory', 'Rain and snow satellite', 'gpm', 13, 'Carries a radar that sees inside storms in 3D. NASA and JAXA, launched in February 2014.'],
  [46984, 'Sentinel-6 Michael Freilich', 'Sea level satellite', 's6', 5.8, 'Measures the height of the sea to a few centimetres. NASA and European partners, launched in November 2020.'],
  [41240, 'Jason-3', 'Sea level satellite', 'jason2', 9.7, 'Measures sea height from 1,300 km up. Launched in January 2016.', 'This is NASA’s model of Jason-2, which it was built to match.'],
  [43613, 'ICESat-2', 'Ice satellite', 'icesat2', 10, 'Measures ice sheets, forests and oceans by timing 10,000 laser pulses a second. Launched in September 2018.'],
  [40059, 'OCO-2', 'Carbon dioxide satellite', 'oco2', 9, 'Maps where carbon dioxide enters and leaves the air. Launched in July 2014.'],
  [43476, 'GRACE-FO 1', 'Gravity satellite', 'grace', 3.1, 'One of a pair that weighs Earth’s water and ice by feeling tiny changes in gravity. Launched in May 2018.', 'This is NASA’s model of the original GRACE, nearly identical.'],
  [43477, 'GRACE-FO 2', 'Gravity satellite', 'grace', 3.1, 'The other half of the GRACE-FO pair, chasing its twin about 220 km apart.', 'This is NASA’s model of the original GRACE, nearly identical.'],
  [43013, 'NOAA-20', 'Weather satellite', 'npp', 12, 'Feeds the world’s weather forecasts from a pole-to-pole orbit. Launched in November 2017.', 'This is NASA’s model of its forerunner Suomi NPP, built on the same frame.'],
  [41866, 'GOES-16', 'Weather satellite', 'goes', 14, 'First of NOAA’s newest weather watchers, hanging 35,800 km above the equator. Launched in November 2016.'],
  [51850, 'GOES-18', 'Weather satellite', 'goes', 14, 'Watches the western US and the Pacific for NOAA. Launched in March 2022.'],
  [60133, 'GOES-19', 'Weather satellite', 'goes', 14, 'Watches the eastern US and the Atlantic for NOAA, and the Sun too. Launched in June 2024.'],
  [19548, 'TDRS-3', 'NASA relay satellite', 'tdrs', 17.4, 'Passes calls and data between spacecraft and the ground. Shuttle Discovery carried it up in September 1988.'],
  [21639, 'TDRS-5', 'NASA relay satellite', 'tdrs', 17.4, 'Passes data between spacecraft and the ground. Shuttle Atlantis carried it up in August 1991.'],
  [22314, 'TDRS-6', 'NASA relay satellite', 'tdrs', 17.4, 'Passes data between spacecraft and the ground. Shuttle Endeavour carried it up in January 1993.'],
  [23613, 'TDRS-7', 'NASA relay satellite', 'tdrs', 17.4, 'Passes data between spacecraft and the ground. Shuttle Discovery carried it up in July 1995.'],
  [25867, 'Chandra X-ray Observatory', 'Space telescope', 'chandra', 19.5, 'Sees exploded stars and black holes in X-rays. Shuttle Columbia carried it up in July 1999.'],
  [33053, 'Fermi Gamma-ray Space Telescope', 'Space telescope', 'fermi', 15, 'Watches the most violent events in the universe in gamma rays. Launched in June 2008.'],
  [29479, 'Hinode', 'Sun telescope', 'hinode', 10, 'Japan’s Sun watcher, built with NASA, the UK and ESA. Launched in September 2006.'],
  [36395, 'Solar Dynamics Observatory', 'Sun telescope', 'sdo', 6.2, 'Takes a picture of the Sun about once a second. Launched in February 2010.'],
  [40482, 'MMS 1', 'Magnetic field satellite', 'mms', 28, 'One of four that fly in a pyramid to study Earth’s magnetic bubble. Launched in March 2015. Its wire antennas are much longer than the model shows.'],
  [30580, 'THEMIS A', 'Aurora satellite', 'themis', 7, 'Studies what sets off the northern lights. Launched in February 2007. Its wire antennas are longer than the model shows.'],
  [41887, 'CYGNSS FM1', 'Hurricane satellite', 'cygnss', 1.7, 'One of eight small satellites that measure wind inside hurricanes using GPS signals bouncing off the sea. Launched in December 2016.'],
  [27651, 'SORCE', 'Sunlight satellite, retired', 'sorce', 3.4, 'Measured how much sunlight reaches Earth, from 2003 to 2020.'],
  [29107, 'CloudSat', 'Cloud radar satellite, retired', 'cloudsat', 5, 'The first radar in space built to slice through clouds. Launched in April 2006.'],
  [22076, 'TOPEX/Poseidon', 'Sea level satellite, retired', 'topex', 11.5, 'Started the modern record of sea level rise. NASA and France, 1992 to 2006.'],
  [26619, 'Earth Observing-1', 'Earth imaging satellite, retired', 'eo1', 6, 'A test bed for new cameras, from 2000 to 2017.'],
  [25789, 'QuikSCAT', 'Ocean wind satellite, retired', 'quikscat', 5.5, 'Measured winds over the sea with a spinning radar dish. Launched in June 1999.'],
  [37673, 'Aquarius (SAC-D)', 'Ocean salt satellite, retired', 'aquarius', 6, 'Mapped how salty the sea is. NASA and Argentina, 2011 to 2015.'],
  [26033, 'ACRIMSAT', 'Sunlight satellite, retired', 'acrimsat', 1.8, 'Measured the Sun’s energy output from 1999 to 2013.']
];

// every other satellite: what we know from its name. test, type, model, metres, text, note
const SSL = 'This is NASA’s model of a Loral 1300, the frame it is built on. Its dishes and panels may differ.';
export const KINDS = [
  [/^SOYUZ-MS/, 'Crew ship', 'soyuz', 10.7, 'Carries crews to the Space Station.', 'NASA’s model of the 1975 Soyuz. Today’s ship has the same layout.'],
  [/^PROGRESS-MS/, 'Cargo ship', 'soyuz', 10.7, 'Carries food, fuel and supplies to the Space Station.', 'Shown as a 1975 Soyuz, the crewed ship it was developed from.'],
  [/^SHENZHOU-\d+ \(/, 'Crew ship', 'soyuz', 17, 'Carries crews to Tiangong.', 'Shown as a Soyuz. Shenzhou has a similar three-part layout but is bigger, with two pairs of panels on some versions.'],
  [/^CREW DRAGON/, 'Crew ship', '@dragon', 8.1, 'SpaceX’s capsule for carrying crews to the Space Station.', ''],
  [/^CYGNUS/, 'Cargo ship', '@cygnus', 9, 'Carries supplies to the Space Station.', ''],
  [/^STARLINK/, 'Starlink satellite', '@starlink', 30, 'SpaceX internet satellite: a flat body with long solar panels.', 'The size varies a lot between Starlink versions.'],
  [/^NAVSTAR/, 'GPS satellite', '@gps', 17, 'One of the GPS satellites your phone uses to find itself. It circles at 20,200 km, twice a day.', ''],
  [/^GSAT0|^BEIDOU/, 'Navigation satellite', '@gps', 15, '', ''],
  [/^GOES 17|^GOES 1[6-9]/, 'Weather satellite', 'goes', 14, 'NOAA weather satellite above the equator.'],
  [/^MMS [2-4]/, 'Magnetic field satellite', 'mms', 28, 'One of four that fly in a pyramid to study Earth’s magnetic bubble.'],
  [/^THEMIS/, 'Aurora satellite', 'themis', 7, 'Studies what sets off the northern lights.'],
  [/^CYGFM/, 'Hurricane satellite', 'cygnss', 1.7, 'One of the CYGNSS satellites, which measure wind inside hurricanes.'],
  [/^(JCSAT-1[456]|INTELSAT (20|34) |ECHOSTAR 1[79]|SXM-[89]|TELSTAR 1[89]V|ASIASAT [689]|STAR ONE D1|AMAZONAS 3$)/, 'Communications satellite', 'ssl', 27, 'Relays TV, radio or internet from 35,800 km above the equator.', SSL],
  [/^FLOCK/, 'Planet imaging CubeSat', 'cube2', .3, 'A shoebox-sized satellite from Planet Labs that photographs Earth.', 'NASA’s model of a generic CubeSat. The real one is longer and has fold-out wings.'],
  [/^LEMUR/, 'Weather CubeSat', 'cube2', .3, 'A shoebox-sized satellite from Spire that tracks ships, planes and weather.', 'NASA’s model of a generic CubeSat. The real one is longer and has fold-out wings.']
];

// things with no public position: panel only
export const HIDDEN = [
  ['X-37B', 'Spaceplane, in orbit', 'Earth', 'The US Space Force’s uncrewed mini-shuttle, on its eighth mission since August 2025. Its orbit isn’t published, so spaceIT can’t place it on the map.', ['x37']],
  ['Shenlong', 'Spaceplane, in orbit', 'Earth', 'China’s uncrewed reusable spaceplane, up since February 2026. Another satellite photographed it with its bay doors open in November 2026. We have no confirmed orbit data for it.', ['shen']],
  ['Tianwen-1', 'Orbiter, active', 'Mars', 'China’s Mars orbiter, there since 2021. JPL doesn’t publish its position.', ['deep']],
  ['Space Shuttle Challenger', 'Space Shuttle, lost', 'Earth', 'Lost with its crew of seven shortly after launch on 28 January 1986.', []],
  ['Space Shuttle Columbia', 'Space Shuttle, lost', 'Earth', 'The first Shuttle to reach orbit, in 1981. Lost with its crew of seven during re-entry on 1 February 2003.', []]
];

export const STAR_TEXT = {
  'Proxima Centauri': 'The nearest star to the Sun: a small, dim red dwarf with planets of its own.',
  'Rigil Kentaurus': 'Alpha Centauri A, a near twin of the Sun, circled by the slightly smaller Toliman.',
  'Toliman': 'Alpha Centauri B, the smaller partner of Rigil Kentaurus.',
  'Sirius': 'The brightest star in the night sky, partly because it is so close.',
  'Betelgeuse': 'A red supergiant in Orion near the end of its life. It will explode one day, though probably not soon.',
  'Polaris': 'The North Star. It sits almost exactly above Earth’s north pole.',
  'Vega': 'Once the standard for measuring star brightness, and a future North Star.',
  "Barnard's Star": 'The fastest-moving star across our sky, and one of the closest.'
};
