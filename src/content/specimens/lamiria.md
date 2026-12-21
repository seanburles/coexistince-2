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
exoskeleton: 'Not a net but armour: some forty plates, one to a cell, each raised to a boss at its middle, with a seam between it and the next and a tie under every place where three meet. It is one piece all the same.'
innerBody: 'Bladders pressed together under the plates, dusty lilac marked with blue-ringed spots, with slate blue between, and pale pink beads in the creases where they meet. Straw-coloured hairs stand on their crowns, threads hang from the bone, and blue brackets stand on it where it is wet.'
response: 'The rain of the last seven days over the park fills its store: a dry week leaves it low and shut to its seams, a wet one full. The store is the work''s own invention, not a measurement.'
encounter: 'With its store full it lets a drop of itself out through a seam to whatever is short of moisture. In a dry week it has nothing to spare, and keeps shut.'
carries: water
needs: [food, charge]
harmed: [spores]
reaches: drop
gives: { kind: nuclei, on: shell, colour: '#facbe3', count: 26, size: 0.03 }
look:
  blob: '#b8b8e9'
  tints: ['#b8b8e9', '#e7c8eb', '#6a9fc4', '#98aedc']
  core: '#307f9d'
  gel: '#f7ede0'
  bone: gristle
  boneTint: '#c6e6d2'
  skin: spotted
  soft: true
  elements:
    - { kind: nuclei, on: creases, colour: '#facbe3', count: 207, size: 0.0301, by: wet }
    - { kind: cilia, on: crowns, colour: '#c5c186', count: 163, size: 0.1268, by: damp }
    - { kind: vines, on: wall, colour: '#34622b', tip: '#ffafad', count: 7, size: 0.0268, by: warm }
    - { kind: drape, on: shell, colour: '#6b9451', tip: '#d4d5a7', count: 225, size: 0.3229, by: damp }
    - { kind: mist, on: air, colour: '#dfe9ee', count: 240, size: 0.085, by: mist }
    - { kind: fungus, on: shell, colour: '#4374de', count: 49, size: 0.1016, form: shelf, by: wet }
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
