# spaceIT

An interactive 3D map of space. Start at Earth, zoom out to the Solar System, nearby stars and the Milky Way, or scroll straight down to a street and then to the planet's core.

**Open it: https://akanksha0322.github.io/spaceIT/**

- 8 planets, their big moons, dwarf planets, asteroids and comets, and 6,488 planets around other stars
- About 17,000 live satellites, with NASA's own 3D models for the well-known ones
- Real flight paths for Voyager, Cassini, New Horizons, Juno and more
- Upcoming launches: a countdown, the rocket, who is on board, where it is going, and the launch pad on the globe and up close
- Big missions ahead: crewed flights, Moon landers, planet probes and space telescopes
- A section for planets around other stars: newest, most like Earth, nearest, hottest, strangest
- Dive inside planets, or slice them open
- See which satellites are above any city right now, what each one does, and which place each satellite is over
- Real space sounds: black holes, Mars wind, Jupiter, Saturn, the Sun and more
- Walk around at eye level, in between real buildings, by day or night
- Then and now: every photo map version since 2014, with the date each photo was taken, and a split screen
- Live traffic with your own free TomTom key, and every country border
- Search 172,000 towns and every country, down to streets and buildings

## Run it yourself

No build step. Serve the folder and open it:

    python3 -m http.server 8000

## Daily update

`.github/workflows/daily.yml` runs once a day. It collects new launches, planets and satellites with `scripts/update.mjs` and saves them on the `live` branch, which the site reads. If a source is down, the last good copy stays. To run it by hand: Actions, Update live data, Run workflow. GitHub pauses scheduled jobs after 60 days with no changes to the repo and emails you first; one click turns it back on. If you copy this repo, change the address at the top of `js/launches.js`.

## The quotes

The ringed planet in the corner shows a quote about memory by itself: the first a few seconds after opening, then one every 5 to 8 minutes. Pointing at the planet shows one straight away. Clicking the quote or the planet opens Thine. To change the quotes, the timing or the link, edit the top of `js/memo.js`.

## Live traffic for everyone

Visitors are asked for their own TomTom key. To give everyone traffic, put your key in `js/keys.js` and limit it to your web address in the TomTom dashboard.

## Good to know

- Walking uses real building outlines. Many heights are guessed from the size of the building, and the app says so. Windows, wall colours, trees and lamps are drawn.
- Borders that countries disagree about are dashed. They show who controls what on the ground, not any government's official map.

- Interiors, black holes and planets around other stars are illustrations based on published data. They are labelled in the app.
- Launch dates change often. Each one is marked confirmed, likely or a rough guess.
- Satellite positions refresh from CelesTrak. Dots are drawn far bigger than the real satellites. Orbits of craft around other planets were fetched on 23 December 2026 and drift within days.

## Credits

- Models: NASA 3D Resources, simplified. NASA does not endorse this project
- Positions: JPL Horizons (NASA/JPL-Caltech), CelesTrak, Astronomy Engine
- Planet maps: Solar System Scope, CC BY 4.0, resized. Moons and small worlds: NASA, JPL, USGS and mission teams, via Wakusei Planets
- Earth close up: NASA Blue Marble. Street photos: Esri and its imagery partners
- Streets and buildings: OpenStreetMap contributors, OpenMapTiles, OpenFreeMap. Heights: Mapzen and AWS terrain tiles
- Places: GeoNames, CC BY 4.0. Countries: mledoze/countries, ODbL. City search: Open-Meteo. Addresses: Nominatim
- Launches: Launch Library 2 by The Space Devs
- Stars: HYG database, CC BY-SA 4.0. Exoplanets: NASA Exoplanet Archive. Black holes: published papers, collected by Hoshi Stars
- Sounds: black holes and Uranus by NASA/CXC/SAO/K. Arcand and SYSTEM Sounds (M. Russo, A. Santaguida). Earth, Jupiter's chorus and shock wave: original space audio recordings provided courtesy of NASA and The University of Iowa, https://space-audio.org/, CC BY 4.0. Mars: NASA/JPL-Caltech and the SuperCam and InSight teams. Sun: SOHO/MDI, A. Kosovichev. Others: NASA. Clips were shortened and levelled
- Walking and close-up buildings: Overture Maps Foundation, from OpenStreetMap (ODbL), Google Open Buildings (CC BY 4.0) and Microsoft (ODbL)
- Old photos: Esri World Imagery Wayback. Borders: Natural Earth and OpenStreetMap. Traffic: TomTom
