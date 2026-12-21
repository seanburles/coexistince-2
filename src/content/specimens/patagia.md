---
name: "Patágia"
order: 20
signal: "The tide at Malé"
reading: "level"
kind: "sheeted"
from: "male"
place: "Malé, Maldives"
action: "At every beat a fold runs out along its four sheets, from where each is held to its free edge. They stream harder as the wind rises at Malé, and its chambers press out through its windows as the tide comes in there."
inner: "chambers"
view: [0.99, 0.12, 0.05]
innerName: "pressure chambers"
exoskeleton: "Hung with sheets: a slender body with wide windows, horns at its ends, and four frames standing from it as the bones of a hand do, an upper pair and a lower. From the ends of the fingers of each frame a thin sheet of its own tissue is held out: pleated as a fan is, pierced in rows, beaded along its free edge, and drawn out at each rib into a curled thread. Polyps stand on its ribs. Its bone is finished as blown glass: clear where it faces you, with fine dark canes running up it. It was made from Malé, Maldives."
innerBody: "Pressure chambers, burnt orange and ochre with wine between them, their pigment kept in ringed spots, as a sea slug keeps it. Straw-yellow beads lie in the creases and cyan hairs stand on the crowns. Twelve long tendrils, pale aqua and lit cyan along their length, trail from it out through the skeleton. Four thin sheets of its own tissue, pale, pearly and pierced, are held out on its frames, and olive vines with straw-yellow tips grow out through its pores."
response: "Its body answers to the tide at Malé. Where that usually stands, it is at rest. Above it, its chambers stand out through the windows of its skeleton; below it, it draws back inside. Its sheets stream and flutter by the wind at Malé this hour, and damp air holds them curled. Its tendrils follow the swell off Malé: about two thirds out in a flat sea, all the way out in waves of four metres, and they sway wider the higher it runs. It has sheets because Malé is a windswept shore in the tropics, and tendrils because the sea is about it. Its maker gave it chambers, where Malé would have made a mantle, and named its build. The readings are real. How far it moves by them is the work’s own rule, not a measurement."
encounter: "It carries moisture and is short of charge and spores. It gives what it carries to a body that is short of it, and takes what it is short of in return."
carries: "water"
needs: ["charge", "spores"]
harmed: []
reaches: "drop"
hunts: false
gives: { kind: "nuclei", on: "shell", colour: "#d8ca5b", count: 24, size: 0.03 }
scale: 1.2044
look:
  tints: ["#cb582c", "#c99518", "#74215b", "#b13745"]
  core: "#650f61"
  gel: "#a8ddd9"
  bone: "blown"
  boneTint: "#a8dbe6"
  skin: "spotted"
  elements:
    - { kind: "nuclei", on: "creases", colour: "#d8ca5b", count: 155, size: 0.03, by: "tide" }
    - { kind: "cilia", on: "crowns", colour: "#0dc6e2", count: 222, size: 0.1326, by: "damp" }
    - { kind: "vines", on: "wall", colour: "#4a5d33", tip: "#d8ca5b", count: 10, size: 0.0231, by: "warm" }
    - { kind: "mist", on: "air", colour: "#dfe9ee", count: 240, size: 0.085, by: "mist" }
    - { kind: "mist", on: "air", colour: "#d2a66a", count: 200, size: 0.06, by: "haze" }
    - { kind: "cilia", on: "shell", colour: "#d8ca5b", tip: "#a8ddd9", count: 396, size: 0.1274, thick: 0.06, bead: true, by: "swell" }
    - { kind: "arms", on: "crowns", colour: "#a8ddd9", tip: "#0dc6e2", count: 12, size: 2.285, thick: 0.011, arm: "tendril", least: 0.6, by: "swell" }
    - { kind: "membranes", on: "edge", colour: "#86bbc7", tip: "#f0efe6", count: 4, size: 1.2127, slack: 1.231, pores: 0.8912, rows: 5, band: "#15161b" }
recipe:
  seed: 1010001783
  cells: 26
  grade: -0.1107
  rib: 0.0284
  flat: 1.2
  web: 0.6
  inner: 0
  ports: 3
  spikes: 0
  reach: 0.3915
  crown: 0.0958
  order: 0
  mixed: 0.6804
  steady: true
  veined: 0.685
  pore: 1
  pearls: 0.6707
  crests: 4
  crest: 1.0964
  fingers: 5
  sheet: 1
  mesh: 3
  curl: 0
  horns: 4
  res: 256
  form:
    stretch: [0.3702, 1.0122, 0.4307]
    lobes: 0
    fold: 0
    bump: 0.049
    taper: -0.0749
    twist: 0
    bend: 0.2385
    open: 0
    dimple: -0.3142
    even: true
    mirror: 0.8954
design:
  place: "male"
  turn: 10000004
  push: { spiky: 0, lacy: 0, shell: 0, armour: 0, finned: 0, flat: 0, long: 0, twist: 0, bulbs: 0, limbs: 0, thorny: 0, veined: 0, veiled: 0, pearled: 0, fanned: 0, horned: 0, sheeted: 0 }
  nudge: { size: 0, folds: 0, open: 0, thick: 0, height: 0, width: 0, spines: 0, lean: 0, depth: 0 }
  ties: []
  surface: { polish: 0, clear: 0, glass: 0, slime: 0, wet: 0, colour: 0 }
  growths: {  }
  grow: { hairs: 0, vines: 0, threads: 0, arms: 0, armLong: 0, armThick: 0 }
  arm: null
  pick: { shape: "sheeted" }
  inner: "chambers"
  bone: null
  hue: null
  temper: { bold: 0, hardy: 0 }
  mass: { place: "male", measure: "seaLevel" }
  reach: null
  weather: { day: 355, rain: 0, week: 31.6, humidity: 71, wind: 18.6, temperature: 28.1, daylight: 11.8793, moon: 0.8934, soil: null, sun: 1, visibility: 31.02, lowCloud: 2, humidityDays: 73.2917, windDays: 19.4396, rainMonth: 281.7, temperatureMonth: 28.37, waves: 0.92, seaTrend: 0.01, smoke: 28.3, dust: 1, gust: 24.8, cloud: 22, uv: 0.4, seaTemperature: 29.1, river: null, riverFlow: null }
  read: "2026-12-21T02:01:44.307Z"
---
