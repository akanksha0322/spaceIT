# spaceIT

An interactive 3D map of space. Start at Earth, zoom out to the Solar System, nearby stars and the Milky Way, or scroll straight down to a street and then to the planet's core.

**Open it: https://akanksha0322.github.io/spaceIT/**

- 8 planets, their big moons, dwarf planets, asteroids and comets, and 6,488 planets around other stars
- About 17,000 live satellites, with NASA's own 3D models for the well-known ones
- Real flight paths for Voyager, Cassini, New Horizons, Juno and more
- Dive inside planets, or slice them open
- See which satellites are above any city right now, what each one does, and which place each satellite is over
- Real space sounds: black holes, Mars wind, Jupiter, Saturn, the Sun and more
- Search 172,000 towns and every country, down to streets and buildings

## Run it yourself

No build step. Serve the folder and open it:

    python3 -m http.server 8000

## Good to know

- Interiors, black holes and planets around other stars are illustrations based on published data. They are labelled in the app.
- Satellite positions refresh from CelesTrak. Orbits of craft around other planets were fetched on 23 December 2026 and drift within days.

## Credits

- Models: NASA 3D Resources, simplified. NASA does not endorse this project
- Positions: JPL Horizons (NASA/JPL-Caltech), CelesTrak, Astronomy Engine
- Planet maps: Solar System Scope, CC BY 4.0, resized. Moons and small worlds: NASA, JPL, USGS and mission teams, via Wakusei Planets
- Earth close up: NASA Blue Marble. Street photos: Esri and its imagery partners
- Streets and buildings: OpenStreetMap contributors, OpenMapTiles, OpenFreeMap. Heights: Mapzen and AWS terrain tiles
- Places: GeoNames, CC BY 4.0. Countries: mledoze/countries, ODbL. City search: Open-Meteo. Addresses: Nominatim
- Stars: HYG database, CC BY-SA 4.0. Exoplanets: NASA Exoplanet Archive. Black holes: published papers, collected by Hoshi Stars
- Sounds: black holes and Uranus by NASA/CXC/SAO/K. Arcand and SYSTEM Sounds (M. Russo, A. Santaguida). Earth, Jupiter's chorus and shock wave: original space audio recordings provided courtesy of NASA and The University of Iowa, https://space-audio.org/, CC BY 4.0. Mars: NASA/JPL-Caltech and the SuperCam and InSight teams. Sun: SOHO/MDI, A. Kosovichev. Others: NASA. Clips were shortened and levelled
