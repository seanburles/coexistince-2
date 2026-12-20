---
name: Lamíria
order: 6
signal: 'The week''s rain'
reading: rainWeek
kind: plated
from: atacama
place: 'Forest Park, Portland'
action: 'A plate lifts at its seam, and what is under it shows through the gap.'
inner: chambers
innerName: storage chambers
exoskeleton: 'Not a net but armour: some forty plates, one to a cell, each raised to a boss at its middle, with a seam between it and the next and a tie under every place where three meet. It is one piece all the same. Three frames stand from it as the bones of a hand do, two above its middle and one below.'
innerBody: 'Bladders pressed together under the plates, violet and rose with a deep blue between, and pale pink beads in the creases where they meet. Green hairs stand on their crowns, threads hang from the bone, and blue brackets stand on it where it is wet. Three sheets of the same tissue are hung from the frames on its armour, pleated and pierced, and a fold runs out along each at every beat.'
response: 'The rain of the last seven days over the park fills its store: a dry week leaves it low and shut to its seams, a wet one full. The store is the work''s own invention, not a measurement.'
encounter: 'With its store full it lets a drop of itself out through a seam to whatever is short of moisture. In a dry week it has nothing to spare, and keeps shut.'
carries: water
needs: [food, charge]
harmed: [spores]
reaches: drop
gives: { kind: nuclei, on: shell, colour: '#ffafad', count: 26, size: 0.03 }
look:
  blob: '#aa58c1'
  tints: ['#aa58c1', '#ed6d99', '#104294', '#754cbe']
  core: '#003f6e'
  gel: '#d4d5a7'
  bone: gristle
  boneTint: '#f0cfae'
  skin: cells
  elements:
    - { kind: nuclei, on: creases, colour: '#ffafad', count: 207, size: 0.0301, by: wet }
    - { kind: cilia, on: crowns, colour: '#8fc453', count: 163, size: 0.1268, by: damp }
    - { kind: vines, on: wall, colour: '#34622b', tip: '#ffafad', count: 7, size: 0.0268, by: warm }
    - { kind: drape, on: shell, colour: '#6b9451', tip: '#d4d5a7', count: 225, size: 0.3229, by: damp }
    - { kind: mist, on: air, colour: '#dfe9ee', count: 240, size: 0.085, by: mist }
    - { kind: fungus, on: shell, colour: '#4374de', count: 49, size: 0.1016, form: shelf, by: wet }
    - { kind: membranes, on: edge, colour: '#cfc4b4', tip: '#f6f0ea', count: 3, size: 1.3, slack: 1.2, pores: 0.6, rows: 5 }
recipe:
  seed: 8126
  cells: 41
  grade: 0.313
  rib: 0.0217
  flat: 2.5324
  web: 0.4
  inner: 0
  ports: 0
  spikes: 0
  reach: 0.4082
  crown: -0.9226
  order: 0.9052
  mixed: 1.2153
  plan: plates
  gap: 0.1088
  crests: 3
  crest: 1.1
  fingers: 5
  sheet: 1
  mesh: 3
  curl: 0
  pore: 1
  res: 256
  form:
    stretch: [0.9662, 1.2191, 0.9819]
    taper: -0.0422
    lobes: 3
    fold: 0.1124
    bump: 0.1297
    twist: 0.4637
    bend: 0.1652
    open: 0
---
