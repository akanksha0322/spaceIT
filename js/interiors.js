// What is inside each world. Density and temperature come from published models;
// gravity and pressure are then calculated from them, layer by layer, down to the centre.
// styles: air, ground, rock, soft (hot flowing rock), metal (liquid), crystal (solid metal), ice, water, gas, plasma
export const ISRC = {
  prem: ['Earth: PREM reference model (1981)', 'https://doi.org/10.1016/0031-9201(81)90046-7'],
  mars: ['Mars: Bi et al., Nature 2025', 'https://doi.org/10.1038/s41586-025-09361-9'],
  moon: ['Moon: Briaud et al., Nature 2023', 'https://doi.org/10.1038/s41586-023-05935-7'],
  merc: ['Mercury: Margot et al., 2018', 'https://arxiv.org/pdf/1806.02024'],
  rocky: ['Rocky planet interiors review, 2024', 'https://arxiv.org/html/2411.10577v1'],
  giants: ['Jupiter and Saturn: Helled and Stevenson, 2024', 'https://arxiv.org/abs/2403.11657'],
  ice: ['Uranus and Neptune: Morf and Helled, 2025', 'https://arxiv.org/abs/2510.00175'],
  europa: ['Europa: NASA Juno ice measurement, 2026', 'https://www.jpl.nasa.gov/news/nasas-juno-measures-thickness-of-europas-ice-shell'],
  titan: ['Titan: NASA Cassini reanalysis, 2025', 'https://www.jpl.nasa.gov/news/nasa-study-suggests-saturns-moon-titan-may-not-have-global-ocean/'],
  sun: ['Sun: standard solar model, Bahcall et al., 2005', 'https://arxiv.org/abs/astro-ph/0412440'],
  moons: ['Planet and icy moon interiors review', 'https://link.springer.com/article/10.1007/s10712-021-09677-x']
};
// layer: [name, inner radius km, density top, density bottom (g/cm3), temp top, temp bottom (K), style, colour A, colour B, what it is, what happens to you, curve]
const L = (name, ri, d0, d1, t0, t1, style, a, b, text, you, curve = 1) => ({ name, ri, d0, d1, t0, t1, style, a, b, text, you, curve });
export const INSIDE = {
  Mercury: { M: .330103, src: ['merc', 'rocky'], sky: { h: 60, P0: 0, style: 'space', a: '#000000', b: '#0a0a0c', name: 'Above Mercury', text: 'No air to slow you down and no blue sky, just black space and grey rock rushing up.', you: 'You are in a vacuum. Without a suit you would black out in about 15 seconds.' }, ground: ['#8c8680', '#4f4a46'], layers: [
    L('Crust', 2399, 2.9, 2.95, 440, 750, 'rock', '#6f6862', '#8d8378', 'A thin shell of old volcanic rock, about 40 km thick and battered by craters.', 'Solid rock. You would need a drill, not a parachute.'),
    L('Mantle', 2024, 3.2, 3.5, 750, 1900, 'soft', '#7a3a22', '#b8562a', 'Surprisingly thin. Mercury has far less rock than you would expect for its size, and nobody is fully sure why.', 'Hot enough to melt you, long before you reach the bottom.', .7),
    L('Liquid outer core', 1000, 6.7, 7.6, 1900, 2250, 'metal', '#d8772c', '#f0b04c', 'A sea of molten iron. The whole core fills about 83% of the planet’s radius. Its churning makes Mercury’s weak magnetic field.', 'You are swimming in liquid iron. Briefly.'),
    L('Solid inner core', 0, 8.6, 9.1, 2250, 2400, 'crystal', '#e8c98a', '#fff0cc', 'Probably solid iron, squeezed too hard to melt.', 'Weightless now, and crushed.')] },
  Venus: { M: 4.86731, src: ['rocky'], uncertain: 'No lander has ever recorded venusquakes, so everything below the surface is a best guess based on Earth.', sky: { h: 90, P0: 9.2e6, H: 15.9, T: [[0, 737], [30, 495], [50, 348], [60, 263], [90, 170]], style: 'air', a: '#c98a3a', b: '#f3dfae', name: 'Acid clouds', text: 'Thick clouds of sulphuric acid, then a dim orange haze all the way to the ground. The air is so dense that you slow to a gentle fall.', you: 'Acid first, then heat that melts lead, then pressure like being 900 metres under the sea.' }, ground: ['#b5702c', '#6e3f1a'], layers: [
    L('Crust', 6027, 2.85, 2.95, 737, 1200, 'rock', '#7a4020', '#a65a28', 'Volcanic rock, already hot at the surface.', 'The surface is hotter than an oven. The rock below is worse.'),
    L('Upper mantle', 5300, 3.35, 4.0, 1300, 1950, 'soft', '#a03c16', '#d8641e', 'Hot rock that flows slowly, over millions of years. It feeds Venus’s volcanoes.', 'You are now part of the rock.', .6),
    L('Lower mantle', 3200, 4.35, 5.45, 1950, 3700, 'soft', '#c44a14', '#f08a2c', 'Denser rock, squeezed into tighter crystals.', 'Pressure here is over a million times Earth’s air.'),
    L('Iron core', 0, 9.9, 12.4, 4000, 5200, 'metal', '#f2a23a', '#ffe29a', 'Iron, probably at least partly liquid. Venus has no magnetic field of its own, and that is still a puzzle.', 'White-hot iron from every side.')] },
  Earth: { M: 5.97217, src: ['prem'], sky: { h: 100, P0: 101325, H: 7.6, T: [[0, 288], [11, 217], [20, 217], [47, 270], [80, 190], [100, 195]], style: 'air', a: '#2f6fd0', b: '#a9d0f5', name: 'Atmosphere', text: 'You start at the edge of space, 100 km up. Most of the air is in the last 10 km.', you: 'Too thin to breathe until the final few kilometres.' }, ground: ['#3f7a45', '#2b5fa8'], layers: [
    L('Crust', 6346, 2.65, 2.95, 288, 900, 'rock', '#5a4a3c', '#8a6f52', 'The part we live on. Thinner than an apple’s skin, by comparison. The deepest hole ever drilled got only 12 km down.', 'It gets about 25 °C hotter with every kilometre. By 5 km you are cooking.'),
    L('Upper mantle', 5711, 3.38, 3.99, 1100, 1900, 'soft', '#7d3a18', '#c25a1e', 'Solid rock that still flows, a few centimetres a year. This is what moves the continents.', 'Glowing hot rock. Diamonds form around here.', .5),
    L('Lower mantle', 3480, 4.38, 5.57, 1900, 3700, 'soft', '#b2431a', '#ea7a28', 'More than half of Earth’s volume. Strange, dense minerals that only exist at this pressure.', 'Over a million times normal air pressure.'),
    L('Liquid outer core', 1221.5, 9.9, 12.17, 4100, 5400, 'metal', '#f08a24', '#ffc95a', 'An ocean of molten iron and nickel, bigger than Mars. Its motion makes the magnetic field that protects us.', 'Nearly as hot as the surface of the Sun by the bottom.'),
    L('Solid inner core', 0, 12.76, 13.09, 5400, 5700, 'crystal', '#ffd98a', '#fff6dc', 'A ball of solid iron. It is hot enough to be liquid, but the pressure won’t let it melt.', 'You weigh nothing at the centre. Everything pulls on you equally from all sides.')] },
  Moon: { M: .07346, src: ['moon'], sky: { h: 45, P0: 0, style: 'space', a: '#000', b: '#08080a', name: 'Above the Moon', text: 'No air, no sound. The ground just gets bigger.', you: 'Vacuum. Keep the suit on.' }, ground: ['#8d8a86', '#5a5855'], layers: [
    L('Crust', 1697, 2.55, 2.9, 250, 520, 'rock', '#77736e', '#9a958d', 'About 40 km of broken, dusty rock. Thicker on the far side.', 'Solid rock, and bone dry.'),
    L('Mantle', 560, 3.3, 3.42, 520, 1600, 'rock', '#5c4a3e', '#8a5a3a', 'Mostly solid, cooler and stiffer than Earth’s. Moonquakes start deep in here.', 'Hot, dark and solid.', .8),
    L('Soft zone', 362, 3.42, 3.5, 1600, 1700, 'soft', '#9a4a20', '#c8672a', 'Partly melted rock wrapped around the core.', 'Like thick, glowing toffee.'),
    L('Liquid outer core', 258, 6.4, 6.7, 1700, 1720, 'metal', '#dd7f30', '#f5b552', 'A small layer of molten iron.', 'Liquid metal.'),
    L('Solid inner core', 0, 7.8, 7.85, 1720, 1750, 'crystal', '#e9c88a', '#fff0cf', 'Solid iron about 500 km across. Confirmed in 2023.', 'The still centre of the Moon.')] },
  Mars: { M: .641691, src: ['mars'], sky: { h: 90, P0: 636, H: 11.1, T: [[0, 215], [40, 165], [90, 140]], style: 'air', a: '#b98a62', b: '#e0bd98', name: 'Thin air', text: 'Butterscotch sky. The air is about 160 times thinner than Earth’s, so a parachute alone won’t save you.', you: 'You would pass out in seconds. The air is almost all carbon dioxide.' }, ground: ['#b5562c', '#7a3518'], layers: [
    L('Crust', 3339, 2.7, 2.95, 215, 750, 'rock', '#7c3b20', '#a4552e', 'Rusty volcanic rock, roughly 50 km thick. There is water ice in the top of it.', 'Freezing at first, then steadily hotter.'),
    L('Mantle', 1825, 3.42, 4.0, 900, 1900, 'soft', '#8f3a18', '#c65a22', 'Slow-moving hot rock. It once fed the largest volcanoes in the Solar System.', 'Molten-hot rock.', .7),
    L('Molten rock layer', 1675, 4.05, 4.12, 1950, 2100, 'metal', '#d4521a', '#f28a34', 'A layer of liquid rock lying on top of the core, spotted from marsquakes.', 'Lava, but squeezed.'),
    L('Liquid outer core', 613, 6.0, 6.9, 2100, 2350, 'metal', '#e8862c', '#f8bf5e', 'Molten iron mixed with lighter elements. It no longer makes a global magnetic field.', 'Liquid iron everywhere.'),
    L('Solid inner core', 0, 7.6, 7.9, 2350, 2400, 'crystal', '#f0cf90', '#fff2d2', 'Found in 2025 by re-reading NASA InSight’s quake data. About 1,200 km across.', 'The heart of Mars. Zero gravity.')] },
  Jupiter: { M: 1898.125, src: ['giants'], gas: 1, uncertain: 'The deep layers blend into each other. The boundaries here are approximate.', T: [[1, 165], [.9981, 426], [.98, 1300], [.95, 2100], [.9, 3400], [.86, 4500], [.8, 6000], [.6, 10500], [.5, 13000], [.3, 17000], [0, 20000]], rho: [[1, .00016], [.9986, .0009], [.99, .018], [.98, .06], [.95, .21], [.9, .45], [.85, .73], [.8, 1.08], [.7, 1.62], [.6, 2.2], [.5, 2.8], [.4, 3.35], [.3, 3.85], [.2, 4.2], [0, 4.6]], sky: { h: 160, P0: 1e5, H: 27, T: [[0, 165], [50, 112], [160, 165]], style: 'air', a: '#8a6a4c', b: '#e8d2b0', name: 'Upper haze', text: 'Thin, cold haze above the clouds. You are falling at over 170,000 km/h by the time you hit thicker air.', you: 'There is no oxygen here, only hydrogen and helium.' }, layers: [
    L('Cloud decks', 69811, 0, 0, 0, 0, 'air', '#b98a5e', '#f0dfc2', 'Three layers of cloud: ammonia, then ammonium compounds, then water. Lightning here is far stronger than on Earth.', 'It is comfortable for a moment: room temperature, at several times Earth’s pressure. Then it isn’t.'),
    L('Hydrogen ocean', 60120, 0, 0, 0, 0, 'gas', '#5a3f34', '#a06a48', 'No surface, ever. The gas just gets thicker until it behaves like a liquid. NASA’s Galileo probe lasted 58 minutes and only got about 150 km in.', 'Crushed, then cooked. There is nothing to land on.'),
    L('Helium rain', 55930, 0, 0, 0, 0, 'metal', '#7a4a34', '#d08a50', 'Helium probably separates out here and falls as rain through the hydrogen.', 'Droplets of liquid helium in glowing liquid hydrogen.'),
    L('Metallic hydrogen', 34950, 0, 0, 0, 0, 'metal', '#a8602c', '#f0a850', 'Squeezed so hard that hydrogen conducts electricity like a metal. This makes Jupiter’s enormous magnetic field.', 'Millions of times Earth’s air pressure.'),
    L('Fuzzy core', 0, 0, 0, 0, 0, 'plasma', '#e09a48', '#fff0c8', 'Not a neat solid ball. Rock and ice are dissolved into the hydrogen, blurred across about half the planet.', 'Hotter than the Sun’s surface, and weightless.')] },
  Saturn: { M: 568.317, src: ['giants'], gas: 1, uncertain: 'The deep layers blend into each other. The boundaries here are approximate.', T: [[1, 134], [.9966, 330], [.97, 900], [.9, 2100], [.8, 3500], [.66, 5500], [.6, 6500], [.4, 9500], [0, 12500]], rho: [[1, .00019], [.9966, .0009], [.98, .012], [.95, .055], [.9, .15], [.8, .36], [.7, .64], [.65, .84], [.6, 1.12], [.5, 1.7], [.4, 2.4], [.3, 3.2], [.2, 3.9], [.1, 4.4], [0, 4.6]], sky: { h: 250, P0: 1e5, H: 59, T: [[0, 134], [90, 83], [250, 140]], style: 'air', a: '#8f7c54', b: '#efe0b4', name: 'Golden haze', text: 'A deep golden haze hides the clouds. The rings arch across the sky above you.', you: 'Freezing hydrogen and winds up to 1,800 km/h.' }, layers: [
    L('Cloud decks', 58034, 0, 0, 0, 0, 'air', '#b59a62', '#f2e4be', 'Ammonia clouds on top, water clouds far below.', 'Nothing to stand on, and nothing to breathe.'),
    L('Hydrogen ocean', 38430, 0, 0, 0, 0, 'gas', '#574a34', '#a48a58', 'Hydrogen gas slowly thickening into liquid. Saturn is so light for its size that it would float in water.', 'The pressure gets you before the heat does.'),
    L('Metallic hydrogen', 34940, 0, 0, 0, 0, 'metal', '#a87838', '#eab95e', 'A thinner metal-like layer than Jupiter’s, with helium raining through it.', 'Liquid metal hydrogen.'),
    L('Fuzzy core', 0, 0, 0, 0, 0, 'plasma', '#d8a050', '#fff2cc', 'Waves in Saturn’s rings gave this away: a huge, blurry core of rock, ice and hydrogen, more than half the planet wide.', 'White-hot, and silent.')] },
  Uranus: { M: 86.8099, src: ['ice'], gas: 1, uncertain: 'One of the least understood planets. Estimates for the centre run from 6,000 to over 20,000 K, and it may hold more rock than ice.', T: [[1, 76], [.993, 330], [.95, 1100], [.85, 2100], [.75, 2800], [.4, 4800], [.2, 5600], [0, 6000]], rho: [[1, .00042], [.993, .0035], [.98, .025], [.95, .10], [.9, .25], [.85, .46], [.8, .78], [.76, 1.15], [.72, 1.7], [.6, 2.3], [.4, 3.25], [.2, 4.4], [0, 5.2]], sky: { h: 150, P0: 1e5, H: 27.7, T: [[0, 76], [50, 53], [150, 90]], style: 'air', a: '#5aa6b4', b: '#c2ecec', name: 'Methane haze', text: 'Pale blue-green haze, with some of the coldest air of any planet.', you: 'Minus 200 °C. It also smells of rotten eggs, from hydrogen sulphide.' }, layers: [
    L('Clouds', 25185, 0, 0, 0, 0, 'air', '#6cb8c4', '#d4f2f0', 'Methane clouds, then hydrogen sulphide, then water far down.', 'You freeze solid first.'),
    L('Hydrogen and helium', 19100, 0, 0, 0, 0, 'gas', '#2e5a6c', '#5f9fae', 'Gas squeezed until it acts like a liquid.', 'Crushing, dark, and getting hot.'),
    L('Hot, dense mix', 5070, 0, 0, 0, 0, 'water', '#1c4a78', '#4d8fc0', 'Water, ammonia, methane and rock under extreme pressure. Diamonds may form here and sink like rain.', 'Electrically charged hot water, denser than rock.'),
    L('Core', 0, 0, 0, 0, 0, 'soft', '#a05a30', '#e8a058', 'Probably rock and metal, with no sharp edge.', 'The quiet middle of a planet lying on its side.')] },
  Neptune: { M: 102.4092, src: ['ice'], gas: 1, uncertain: 'Only one spacecraft has ever visited. The layers are educated guesses, and it may hold more rock than ice.', T: [[1, 72], [.993, 330], [.95, 1200], [.85, 2300], [.75, 3100], [.4, 5400], [.2, 6500], [0, 7000]], rho: [[1, .00045], [.993, .0037], [.98, .03], [.95, .12], [.9, .31], [.85, .58], [.8, 1.0], [.77, 1.4], [.73, 2.15], [.6, 2.95], [.4, 4.1], [.2, 5.4], [0, 6.3]], sky: { h: 140, P0: 1e5, H: 20, T: [[0, 72], [50, 52], [140, 130]], style: 'air', a: '#2f62c0', b: '#9cc6f4', name: 'Supersonic winds', text: 'Methane haze and winds up to about 2,000 km/h, among the fastest measured on any planet.', you: 'Torn sideways faster than a fighter jet.' }, layers: [
    L('Clouds', 24450, 0, 0, 0, 0, 'air', '#3f78d0', '#bcd8f8', 'White methane ice clouds over deeper, darker ones.', 'Frozen at about minus 200 °C.'),
    L('Hydrogen and helium', 18960, 0, 0, 0, 0, 'gas', '#1c3a78', '#4270b8', 'Gas thickening into hot liquid.', 'The light is gone. So are you.'),
    L('Hot, dense mix', 4920, 0, 0, 0, 0, 'water', '#143a80', '#3f7fd0', 'Superheated water, ammonia, methane and rock. Diamond rain may fall here too.', 'Hot, charged fluid, denser than rock.'),
    L('Core', 0, 0, 0, 0, 0, 'soft', '#a85c2c', '#f0a85c', 'Rock and metal, roughly the mass of Earth in many models.', 'The bottom of the last planet.')] },
  Sun: { M: 1988410, src: ['sun'], gas: 1, sun: 1, T: [[1, 5772], [.9993, 9000], [.99, 90000], [.95, 310000], [.9, 6e5], [.8, 1.37e6], [.713, 2.2e6], [.5, 3.9e6], [.25, 8e6], [.1, 1.3e7], [0, 1.57e7]], rho: [[1, 2e-7], [.9993, 2e-6], [.99, 3e-4], [.95, .007], [.9, .027], [.8, .09], [.713, .19], [.6, .5], [.5, 1.33], [.4, 3.9], [.3, 12], [.25, 20], [.2, 36], [.1, 88], [0, 151]], sky: { h: 6000, P0: 1e4, H: 280, T: [[0, 5772], [500, 4400], [2000, 8000], [2300, 4e5], [6000, 1.2e6]], style: 'plasma', a: '#a03408', b: '#ff9a3c', name: 'Solar atmosphere', text: 'Oddly, the outer atmosphere is hundreds of times hotter than the surface. Nobody has fully explained why.', you: 'You are vapour. Let’s say you brought a very good suit.' }, layers: [
    L('Visible surface', 695200, 0, 0, 0, 0, 'plasma', '#e06a10', '#ffc04a', 'Not a real surface, just where the gas turns see-through. The bubbles are each about as wide as France.', 'About 5,500 °C.'),
    L('Churning zone', 496000, 0, 0, 0, 0, 'plasma', '#d8560c', '#ffb038', 'Hot gas rises, cools at the top and sinks again, like boiling soup.', 'Half a million degrees, and rising.'),
    L('Radiation zone', 173900, 0, 0, 0, 0, 'plasma', '#f0901c', '#ffe08a', 'So dense that light takes many thousands of years to bounce its way out.', 'Surrounded by trapped light.'),
    L('Core', 0, 0, 0, 0, 0, 'plasma', '#ffd45a', '#ffffff', 'Hydrogen fuses into helium here. The Sun turns about 4 million tonnes of matter into energy every second.', 'Nearly 16 million °C. This is where sunlight begins.')] },
  Io: { M: .08932, src: ['moons'], uncertain: 'Core size and make-up are not pinned down yet.', sky: { h: 60, P0: 0, style: 'space', a: '#000', b: '#14100a', name: 'Above Io', text: 'Volcanic plumes rise hundreds of kilometres past you, with Jupiter filling the sky.', you: 'Jupiter’s radiation would kill you within a day or so.' }, ground: ['#d8c060', '#a86a2a'], layers: [
    L('Sulphur crust', 1796, 2.8, 3.0, 110, 1300, 'rock', '#8a7a30', '#c8a840', 'Cold on top, dotted with lava lakes.', 'Frost on the surface, lava just below.', .5),
    L('Hot mantle', 800, 3.2, 3.35, 1400, 1700, 'soft', '#b03c10', '#f0761e', 'Jupiter kneads this rock like dough, and that heat drives hundreds of volcanoes.', 'Partly molten rock.'),
    L('Iron core', 0, 5.6, 6.6, 1700, 1900, 'metal', '#f09a34', '#ffd880', 'Iron, probably mixed with sulphur.', 'Molten metal, no gravity.')] },
  Europa: { M: .048, src: ['europa', 'moons'], uncertain: 'The ice was measured in one region. Below that, the ocean and core are strong inferences, not direct sightings.', sky: { h: 50, P0: 0, style: 'space', a: '#000', b: '#06080c', name: 'Above Europa', text: 'Bright, cracked ice from horizon to horizon.', you: 'Vacuum, extreme cold and Jupiter’s radiation.' }, ground: ['#d9d2c2', '#9a7a5c'], layers: [
    L('Ice shell', 1531.8, .92, .94, 100, 268, 'ice', '#a9cfe6', '#eaf6ff', 'About 29 km thick where NASA’s Juno measured it. Hard as rock at the top, warmer and softer below.', 'Entombed in ice at minus 170 °C.'),
    L('Salty ocean', 1435, 1.02, 1.1, 270, 274, 'water', '#062a4c', '#1a6a98', 'Pitch black, and probably more water than all of Earth’s oceans. One of the best places to look for life.', 'Close to freezing, under 29 km of ice.'),
    L('Rocky mantle', 520, 3.3, 3.5, 280, 1500, 'rock', '#4f4038', '#8a5a40', 'There may be hot springs where this meets the ocean.', 'Solid rock again.', .7),
    L('Iron core', 0, 6.0, 6.6, 1500, 1700, 'metal', '#d8803a', '#f8c070', 'Probably iron. Size uncertain.', 'The centre of an ocean world.')] },
  Ganymede: { M: .14819, src: ['moons'], uncertain: 'Layer thicknesses are estimates.', sky: { h: 60, P0: 0, style: 'space', a: '#000', b: '#07080a', name: 'Above Ganymede', text: 'The largest moon of all, half dark and ancient, half pale and grooved.', you: 'No air.' }, ground: ['#9a9088', '#5f5850'], layers: [
    L('Ice shell', 2481, .93, .96, 110, 255, 'ice', '#9fc0d4', '#e2f0f8', 'About 150 km of ice.', 'Deep-frozen.'),
    L('Hidden ocean', 2381, 1.1, 1.18, 258, 265, 'water', '#08304e', '#22709a', 'Hubble spotted signs of this salty sea from how Ganymede’s auroras rock back and forth.', 'Dark, cold and salty.'),
    L('High-pressure ice', 1800, 1.28, 1.36, 265, 310, 'ice', '#6f9ab8', '#c8e2f2', 'Water squeezed into a different kind of ice, one that sinks.', 'Ice that is not even cold.'),
    L('Rocky mantle', 620, 3.2, 3.45, 400, 1600, 'rock', '#4c4038', '#94603e', 'Ordinary rock, warm and dry.', 'Solid rock.', .7),
    L('Iron core', 0, 6.6, 7.4, 1650, 1800, 'metal', '#e08a3c', '#fbc878', 'At least partly liquid. It gives Ganymede its own magnetic field, the only moon known to have one.', 'Liquid iron, zero gravity.')] },
  Callisto: { M: .10759, src: ['moons'], uncertain: 'Callisto seems to have never fully separated into layers.', sky: { h: 60, P0: 0, style: 'space', a: '#000', b: '#060607', name: 'Above Callisto', text: 'Craters on top of craters. Almost nothing has changed here for 4 billion years.', you: 'No air.' }, ground: ['#6e6256', '#3a332c'], layers: [
    L('Dirty ice crust', 2270, .98, 1.05, 125, 250, 'ice', '#7c8a92', '#c2d0d6', 'Ice mixed with dust and rock.', 'Frozen in.'),
    L('Possible ocean', 2220, 1.1, 1.15, 252, 258, 'water', '#0a2c44', '#205f80', 'A thin salty ocean might be hiding here.', 'If it exists, you are the first to see it.'),
    L('Ice and rock mix', 0, 1.75, 2.45, 260, 700, 'rock', '#4e4640', '#7e746a', 'A blend that gets rockier with depth. There may be no metal core at all.', 'No molten core. Just quiet, warm rock and ice.')] },
  Titan: { M: .13452, src: ['titan', 'moons'], uncertain: 'For years this was drawn as a global ocean. A 2025 study of Cassini data points to slush instead. Scientists still disagree.', sky: { h: 200, P0: 146700, H: 21, T: [[0, 94], [40, 71], [80, 140], [200, 178]], style: 'air', a: '#a8641e', b: '#eab060', name: 'Orange smog', text: 'Thick orange haze. The air is so dense and the gravity so weak that you could fly by flapping strapped-on wings.', you: 'You don’t need a pressure suit here, just oxygen and very warm clothes.' }, ground: ['#a8783c', '#5a3a1c'], layers: [
    L('Ice shell', 2405, .93, .96, 94, 255, 'ice', '#a89a80', '#e6e0d0', 'Water ice as hard as rock, with methane rivers and lakes on top.', 'Minus 179 °C at the surface.'),
    L('Slush and warm pockets', 2080, 1.18, 1.32, 255, 290, 'water', '#2a4a5c', '#7aa8b8', 'Layers of slushy ice with pockets of meltwater, some possibly as warm as 20 °C.', 'Some pockets could be pleasant swimming.'),
    L('Rocky core', 0, 2.45, 2.65, 300, 900, 'rock', '#5a4636', '#96704e', 'Low-density rock, probably soaked with water.', 'The centre of Titan. Warm rock, no iron core that we know of.')] },
  Enceladus: { M: .000108022, src: ['moons'], sky: { h: 40, P0: 0, style: 'space', a: '#000', b: '#080a0e', name: 'Above Enceladus', text: 'The whitest world we know. Geysers at the south pole spray past you into space.', you: 'No air. The spray is water ice, and quite harmless.' }, ground: ['#f0f6fa', '#b0c8d8'], layers: [
    L('Ice shell', 231, .92, .93, 75, 272, 'ice', '#bfe0f2', '#ffffff', 'About 20 km on average, much thinner at the south pole.', 'Frozen, but not for long.'),
    L('Global ocean', 190, 1.01, 1.03, 273, 280, 'water', '#06365c', '#2a86b4', 'Cassini flew through its spray and found salt, organic molecules and phosphorus. All the basics for life.', 'Cold salt water. This is where we would look for life.'),
    L('Porous rocky core', 0, 2.35, 2.4, 290, 370, 'rock', '#5a5048', '#94745a', 'Water seeps through the rock and heats up, driving hot springs on the seafloor.', 'Barely any gravity even at the surface. Here, none.')] },
  Triton: { M: .02139, src: ['moons'], uncertain: 'Only Voyager 2 has visited, for a few hours in 1989. Treat this as a sketch.', sky: { h: 50, P0: 1.4, H: 14, T: [[0, 38], [50, 90]], style: 'space', a: '#000', b: '#0a0a10', name: 'Above Triton', text: 'Pinkish nitrogen frost, with dark geyser streaks.', you: 'Minus 235 °C, and almost no air.' }, ground: ['#d4c2b4', '#8f9a9a'], layers: [
    L('Ice shell', 1200, .95, 1.0, 38, 250, 'ice', '#b4c4d0', '#eef4f8', 'Nitrogen frost over water ice.', 'Among the coldest places ever measured.'),
    L('Possible ocean', 1060, 1.05, 1.12, 250, 262, 'water', '#0a2c4a', '#28709c', 'Heat from its capture by Neptune may have kept an ocean liquid.', 'If it is there.'),
    L('Rock and metal', 0, 3.2, 3.7, 300, 1300, 'rock', '#4c423c', '#8e6448', 'A large rocky interior.', 'The middle of a captured world.', .7)] },
  Pluto: { M: .0130246, src: ['moons'], uncertain: 'Worked out from its density and from cracks seen by New Horizons.', sky: { h: 80, P0: 1.1, H: 50, T: [[0, 40], [30, 107], [80, 80]], style: 'space', a: '#000', b: '#101626', name: 'Blue haze', text: 'Thin blue layers of haze, lit from behind by a very small Sun.', you: 'Minus 230 °C.' }, ground: ['#cbb096', '#7a5440'], layers: [
    L('Ice shell', 1000, .95, .97, 40, 250, 'ice', '#c0c8d0', '#f2f4f6', 'Water ice as strong as rock, topped with nitrogen glaciers.', 'Deep-frozen.'),
    L('Possible ocean', 900, 1.0, 1.05, 250, 262, 'water', '#0a2a48', '#2a6a94', 'Cracks across the surface suggest an ocean that is slowly freezing.', 'Dark, cold water, 5 billion km from the Sun.'),
    L('Rocky core', 0, 3.2, 3.5, 280, 1000, 'rock', '#4a413a', '#866248', 'Rock kept warm by natural radioactivity.', 'You made it to the middle of Pluto.', .7)] }
};

const lerp = (a, b, t) => a + (b - a) * t;
const pick = (tab, x, log) => { for (let i = 1; i < tab.length; i++) if (x >= tab[i][0] === (tab[1][0] < tab[0][0]) || i === tab.length - 1) { const [x0, a] = tab[i - 1], [x1, b] = tab[i], t = Math.min(1, Math.max(0, (x - x0) / (x1 - x0))); return log ? a * (b / a) ** t : lerp(a, b, t); } };
const G = 6.6743e-11;
const cache = {};
// profile(name, R km) -> { layers, at(r km) -> { layer, T, P (Pa), g } }
export function profile(name, R) {
  if (cache[name]) return cache[name]; const I = INSIDE[name]; if (!I) return null;
  let top = R; const layers = I.layers.map(l => { const o = { ...l, ro: top }; top = l.ri; return o; });
  const lay = r => layers.find(l => r >= l.ri) || layers[layers.length - 1];
  const rho = r => { if (I.rho) return pick(I.rho, r / R, true) * 1000; const l = lay(r), t = (l.ro - r) / (l.ro - l.ri); return lerp(l.d0, l.d1, t) * 1000; };
  const temp = r => { if (I.T) return pick(I.T, r / R, true); const l = lay(r), t = (l.ro - r) / (l.ro - l.ri); return lerp(l.t0, l.t1, t ** l.curve); };
  const n = 6000, rs = new Float64Array(n + 1), m = new Float64Array(n + 1), P = new Float64Array(n + 1);
  for (let i = 0; i <= n; i++) rs[i] = R * (I.gas ? 1 - (1 - i / n) ** 1.6 : i / n); // finer steps near the top of gas worlds
  for (let i = 1; i <= n; i++) { const a = rs[i - 1] * 1000, b = rs[i] * 1000; m[i] = m[i - 1] + 4 / 3 * Math.PI * (b ** 3 - a ** 3) * rho((rs[i] + rs[i - 1]) / 2); }
  const k = I.M * 1e24 / m[n]; // small correction so the total mass is exactly right
  const gAt = i => rs[i] ? G * m[i] * k / (rs[i] * 1000) ** 2 : 0; P[n] = I.sky.P0;
  for (let i = n; i > 0; i--) P[i - 1] = P[i] + rho((rs[i] + rs[i - 1]) / 2) * k * (gAt(i) + gAt(i - 1)) / 2 * (rs[i] - rs[i - 1]) * 1000;
  const at = r => {
    if (r >= R) { const h = r - R, s = I.sky; return { layer: -1, T: s.T ? pick([...s.T], h) : null, P: s.H ? s.P0 * Math.exp(-h / s.H) : s.P0, g: G * I.M * 1e24 / (r * 1000) ** 2 }; }
    let lo = 0, hi = n; while (hi - lo > 1) { const c = (lo + hi) >> 1; rs[c] <= r ? lo = c : hi = c; } const t = (r - rs[lo]) / (rs[hi] - rs[lo]);
    const p0 = Math.max(P[lo], 1), p1 = Math.max(P[hi], 1); return { layer: layers.indexOf(lay(r)), T: temp(r), P: p0 * (p1 / p0) ** t, g: lerp(gAt(lo), gAt(hi), t) };
  };
  return cache[name] = { ...I, R, layers, at, fit: k, name };
}
