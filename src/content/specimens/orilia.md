---
name: Orilia
order: 1
signal: Rainfall
reading: rain
place: Forest Park, Portland
action: A soft chamber swells through the narrow rim of a rigid pore.
inner: chambers
innerName: air chambers
exoskeleton: 'A slim body of three uneven folds, in ivory ribs of two weights: a few heavy trunks, with fine ribs and wide windows between them. A few rounded ports open in it. Four frames stand from it as the bones of a hand do, an upper pair and a lower; two horns bow out from its top; and rows of pearls stand along its heavier ribs.'
innerBody: 'Bladders pressed together, coral behind each port and amber, rose and plum between. Gold nuclei lie in the creases where they meet, and tufts of green cilia sway on their crowns. The bladders share what fills them, so the chamber that leads takes the pressure first and the next has only what is left. Small violet fungi stand in patches on the bone, and fine threads hang from the undersides of its ribs, as moss hangs in the park. Four sheets of the same tissue are hung from the frames on its skeleton, pleated as a fan is and pierced, with rows of black beads following the free edge, and a fold runs out along each at every beat.'
response: Rain over the park raises the pressure. An hour's rain presses at once; a wet week keeps a little pressure in. The pressure itself is the work's own invention, not a measurement. The fungi fruit by how much water the ground in the park holds this hour, from pins in dry ground to open caps in wet. The threads lengthen in damp air, and when there is mist in the park there is mist about the body.
encounter: With pressure to spare, a lobe reaches for a strand or an open channel. If its neighbour cannot take it, it narrows and draws back.
carries: water
needs: [food, spores]
reaches: drop
gives: { kind: fungus, on: shell, colour: '#7a68c8', count: 18, size: 0.07 }
look:
  blob: '#d8684a'
  tints: ['#c8553a', '#d9963a', '#7c3f72', '#b44a63']
  elements:
    - { kind: nuclei, on: creases, colour: '#f2d27a', count: 190, size: 0.034 }
    - { kind: cilia, on: crowns, colour: '#5fc9b8', count: 190, size: 0.16 }
    - { kind: fungus, on: shell, colour: '#7a68c8', count: 70, size: 0.07, by: wet }
    - { kind: drape, on: shell, colour: '#8fae6a', tip: '#e8f0e4', count: 150, size: 0.18, by: damp }
    - { kind: mist, on: air, colour: '#dfe9ee', count: 240, size: 0.085, by: mist }
    - { kind: membranes, on: edge, colour: '#c9bfae', tip: '#f6efe9', band: '#15161b', count: 4, size: 1.4, slack: 1.18, pores: 0.45, rows: 12 }
recipe:
  seed: 7
  cells: 70
  grade: 0.1
  rib: 0.023
  flat: 1.8
  web: 0.7
  inner: 0
  ports: 3
  spikes: 0.07
  reach: 0.3
  veined: 0.8
  mixed: 1.3
  pearls: 0.9
  pore: 1
  crests: 4
  crest: 1.15
  fingers: 6
  sheet: 1
  mesh: 3
  curl: 0
  horns: 2
  res: 256
  form:
    stretch: [0.55, 1.15, 0.6]
    lobes: 3
    fold: 0.2
    bump: 0.08
    taper: 0
    twist: 0.35
    bend: 0
    open: 0
    mirror: 0.85
---
