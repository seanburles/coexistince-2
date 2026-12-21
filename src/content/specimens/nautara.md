---
name: Náutara
order: 9
signal: 'Cloud cover'
reading: cloud
kind: coil
from: male
place: 'Forest Park, Portland'
action: 'One chamber fills behind another along the coil, and the whole of it tips.'
inner: chambers
innerName: ballast chambers
exoskeleton: 'A tube wound flat on itself, as a nautilus is, each turn wider than the last by one ratio: near the golden ratio twice over. Fifteen walls divide its narrow part into chambers, each a wheel of spokes with one thread run through all their middles. Its mouth is left whole.'
innerBody: 'Bladders in a row down the tube, gold and pale blue with green and periwinkle among them, largest at the mouth, and the net of their cell walls drawn pale on them. Mint beads lie between them, periwinkle hairs stand at the mouth, threads hang from the outer turn, and blue brackets stand along it.'
response: 'How much of the sky over the park is covered. Under an overcast its chambers are full and it rides low; under a clear sky they are emptied and it rides high. How full they are is the work''s own invention.'
encounter: 'Riding low and full, it lets a drop of itself out at the mouth of the coil. Riding high and empty it has room, and takes what comes.'
carries: charge
needs: [food, water]
reaches: drop
gives: { kind: nuclei, on: shell, colour: '#9af0c8', count: 24, size: 0.03 }
look:
  blob: '#cdc066'
  tints: ['#cdc066', '#b8d8fd', '#5bae68', '#97a8f9']
  core: '#058a59'
  gel: '#e3f0fe'
  bone: gilled
  boneTint: '#dfe6ee'
  skin: network
  soft: true
  elements:
    - { kind: nuclei, on: creases, colour: '#9af0c8', count: 115, size: 0.0344, by: wet }
    - { kind: cilia, on: crowns, colour: '#b3b7fb', count: 175, size: 0.1737, by: damp }
    - { kind: vines, on: wall, colour: '#34622b', tip: '#feafaf', count: 6, size: 0.0245, by: warm }
    - { kind: drape, on: shell, colour: '#6b9451', tip: '#d4d4a8', count: 267, size: 0.3694, by: damp }
    - { kind: mist, on: air, colour: '#dfe9ee', count: 240, size: 0.085, by: mist }
    - { kind: fungus, on: shell, colour: '#4175dd', count: 46, size: 0.0813, form: shelf, by: wet }
recipe:
  seed: 7419
  cells: 179
  grade: 0.3647
  rib: 0.0213
  flat: 2.3789
  web: 0.8726
  inner: 0
  ports: 0
  spikes: 0.0959
  reach: 0.08
  crown: -0.7883
  mixed: 1.2546
  septa: 15
  order: 0
  res: 256
  form:
    stretch: [0.3013, 1.5, 0.281]
    taper: 0
    lobes: 0
    fold: 0.2633
    bump: 0.0467
    twist: 0
    bend: 0
    open: 0.1339
    coil: 4.6966
    coilGrow: 0.147
    coilRise: 0
---
