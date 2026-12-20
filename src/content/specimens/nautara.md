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
exoskeleton: 'A tube wound flat on itself, as a nautilus is, each turn wider than the last by one ratio: near the golden ratio twice over. Fifteen walls divide its narrow part into chambers, each a wheel of spokes with one thread run through all their middles. Its mouth is left whole. Its net is of two weights, heavy trunks with fine ribs between them, and pearls stand on its ribs.'
innerBody: 'Bladders in a row down the tube, violet and rose and deep blue, largest at the mouth. Pink beads lie between them, green hairs stand at the mouth, threads hang from the outer turn, and blue brackets stand along it. Small sheets of the same tissue are let out through its wall, pleated and pierced, and a fold runs out along each at every beat.'
response: 'How much of the sky over the park is covered. Under an overcast its chambers are full and it rides low; under a clear sky they are emptied and it rides high. How full they are is the work''s own invention.'
encounter: 'Riding low and full, it lets a drop of itself out at the mouth of the coil. Riding high and empty it has room, and takes what comes.'
carries: charge
needs: [food, water]
reaches: drop
gives: { kind: nuclei, on: shell, colour: '#feafaf', count: 24, size: 0.03 }
look:
  blob: '#a85ac1'
  tints: ['#a85ac1', '#eb6e9b', '#0d4293', '#734dbd']
  core: '#003f6c'
  gel: '#d4d4a8'
  bone: gilled
  boneTint: '#e9dca6'
  skin: cells
  elements:
    - { kind: nuclei, on: creases, colour: '#feafaf', count: 115, size: 0.0344, by: wet }
    - { kind: cilia, on: crowns, colour: '#92c454', count: 175, size: 0.1737, by: damp }
    - { kind: vines, on: wall, colour: '#34622b', tip: '#feafaf', count: 6, size: 0.0245, by: warm }
    - { kind: drape, on: shell, colour: '#6b9451', tip: '#d4d4a8', count: 267, size: 0.3694, by: damp }
    - { kind: mist, on: air, colour: '#dfe9ee', count: 240, size: 0.085, by: mist }
    - { kind: fungus, on: shell, colour: '#4175dd', count: 46, size: 0.0813, form: shelf, by: wet }
    - { kind: membranes, on: wall, colour: '#c9c3a6', tip: '#f5f1e6', count: 3, size: 0.8, slack: 1.18, pores: 0.6, rows: 4 }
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
  mixed: 1.3
  septa: 15
  order: 0
  veined: 0.9
  veil: 0.35
  pore: 0.5
  pearls: 0.6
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
