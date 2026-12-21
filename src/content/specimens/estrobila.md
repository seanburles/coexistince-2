---
name: Estróbila
order: 7
signal: 'Height of the sun'
reading: sun
kind: scaled
from: manaus
place: 'Forest Park, Portland'
action: 'A scale lifts from the one below it, and lets go what was under it.'
inner: chambers
innerName: seed chambers
exoskeleton: 'Scaled, as a cone is. Its scales stand a golden angle apart, which lays them in two sets of spirals that cross, and the counts of the two sets are always neighbours in the Fibonacci numbers. Each scale lies over the ones behind it.'
innerBody: 'Bladders of yellow-green and pale blue, with green and lilac among them, mint beads in the creases, and ringed periwinkle hairs on their crowns. Dark vines run over the wall and green threads hang from the scales.'
response: 'The height of the sun over the park, worked out from the hour and the day: shut at the end of dusk, and wide open with the sun thirty degrees up. How far the scales gape is the work''s own invention.'
encounter: 'By day, open, it lets a cloud of small swimmers go to whatever is short of spores. At night it is shut and has room: that is when it can be given to.'
carries: spores
needs: [water, charge]
reaches: swarm
gives: { kind: cilia, on: shell, colour: '#b8b4fc', tip: '#97f0cf', count: 20, size: 0.14, thick: 0.1, ringed: true }
look:
  blob: '#c6c26d'
  tints: ['#c6c26d', '#c8d2fc', '#54ae72', '#bc9cea']
  core: '#148963'
  gel: '#e5effe'
  bone: chitin
  boneTint: '#dcd096'
  skin: cells
  soft: true
  elements:
    - { kind: nuclei, on: creases, colour: '#97f0cf', count: 244, size: 0.0329, by: wet }
    - { kind: cilia, on: crowns, colour: '#b8b4fc', count: 146, size: 0.1816, by: damp, ringed: true }
    - { kind: vines, on: wall, colour: '#0a6634', tip: '#c8d060', count: 15, size: 0.0215, by: warm }
    - { kind: drape, on: shell, colour: '#449c50', tip: '#a6dde0', count: 211, size: 0.3203, by: damp }
    - { kind: mist, on: air, colour: '#dfe9ee', count: 240, size: 0.085, by: mist }
recipe:
  seed: 2665
  cells: 89
  grade: 0.1378
  rib: 0.023
  flat: 2.1607
  web: 0.45
  inner: 0
  ports: 0
  spikes: 0
  reach: 0.4036
  crown: -0.9351
  mixed: 0.9542
  plan: scales
  res: 256
  form:
    stretch: [0.8763, 1.225, 0.7308]
    taper: -0.3711
    lobes: 0
    fold: 0
    bump: 0.0355
    twist: 0.3855
    bend: 0.1094
    open: 0
---
