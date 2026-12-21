---
name: Orilia
order: 1
signal: Rainfall
reading: rain
place: Forest Park, Portland
action: A soft chamber swells through the narrow rim of a rigid pore.
inner: chambers
innerName: air chambers
exoskeleton: A compact body of five uneven folds, in thick ivory ribs. A few wide, rounded ports open on one side; everywhere else the pores are small and close.
innerBody: Bladders pressed together, mint and pale pink behind the ports, with sea blue and orchid between, and pale vessels standing on them. Pale blue nuclei lie in the creases where they meet, and tufts of pink cilia sway on their crowns. The bladders share what fills them, so the chamber that leads takes the pressure first and the next has only what is left. Small violet fungi stand in patches on the bone, and fine threads hang from the undersides of its ribs, as moss hangs in the park.
response: Rain over the park raises the pressure. An hour's rain presses at once; a wet week keeps a little pressure in. The pressure itself is the work's own invention, not a measurement. The fungi fruit by how much water the ground in the park holds this hour, from pins in dry ground to open caps in wet. The threads lengthen in damp air, and when there is mist in the park there is mist about the body.
encounter: With pressure to spare, a lobe reaches for a strand or an open channel. If its neighbour cannot take it, it narrows and draws back.
carries: water
needs: [food, spores]
reaches: drop
gives: { kind: fungus, on: shell, colour: '#7a68c8', count: 18, size: 0.07 }
look:
  blob: '#6bd5b4'
  tints: ['#6bd5b4', '#febde9', '#16a9c7', '#de91c7']
  skin: veined
  soft: true
  elements:
    - { kind: nuclei, on: creases, colour: '#b1e3ff', count: 190, size: 0.034 }
    - { kind: cilia, on: crowns, colour: '#fb9bc8', count: 190, size: 0.16 }
    - { kind: fungus, on: shell, colour: '#7a68c8', count: 70, size: 0.07, by: wet }
    - { kind: drape, on: shell, colour: '#8fae6a', tip: '#e8f0e4', count: 150, size: 0.18, by: damp }
    - { kind: mist, on: air, colour: '#dfe9ee', count: 240, size: 0.085, by: mist }
recipe:
  seed: 7
  cells: 190
  grade: 0.1
  rib: 0.023
  flat: 1.8
  web: 0.7
  inner: 0
  ports: 3
  spikes: 0.07
  reach: 0.3
  res: 256
  form:
    stretch: [1, 0.86, 1]
    lobes: 5
    fold: 0.3
    bump: 0.08
    taper: 0
    twist: 0.35
    bend: 0
    open: 0
rare:
  share: 0.1
  when: "wind"
  over: 0.5
  more: 0.3
  says: "About one Orilia in ten grown here is of a winged form: slimmer, with four frames that hold out sheets of its own tissue. While the wind in the park is at 20 km/h or more, three in ten are. An aphid colony does the same: most of its young are wingless, some are born with wings, and more of those when it is time to leave."
  exoskeleton: "A slim body of three uneven folds, in ivory ribs of two weights: a few heavy trunks, with fine ribs and wide windows between them. A few rounded ports open in it. Four frames stand from it as the bones of a hand do, an upper pair and a lower; two horns bow out from its top; and rows of pearls stand along its heavier ribs."
  innerBody: "Bladders pressed together, mint and pale pink behind the ports, with sea blue and orchid between, and pale vessels standing on them. Pale blue nuclei lie in the creases where they meet, and tufts of pink cilia sway on their crowns. The bladders share what fills them, so the chamber that leads takes the pressure first and the next has only what is left. Small violet fungi stand in patches on the bone, and fine threads hang from the undersides of its ribs, as moss hangs in the park. Four thin sheets of the same tissue are held out from the frames on its skeleton: pleated as a fan is, pierced in rows, and beaded along their free edges."
  recipe: {"seed":7,"cells":70,"grade":0.1,"rib":0.023,"flat":1.8,"web":0.7,"inner":0,"ports":3,"spikes":0.07,"reach":0.3,"veined":0.8,"mixed":1.3,"pearls":0.9,"pore":1,"crests":4,"crest":1.15,"fingers":6,"sheet":1,"mesh":3,"curl":0,"horns":2,"res":256,"form":{"stretch":[0.55,1.15,0.6],"lobes":3,"fold":0.2,"bump":0.08,"taper":0,"twist":0.35,"bend":0,"open":0,"mirror":0.85}}
  look: {"blob":"#6bd5b4","tints":["#6bd5b4","#febde9","#16a9c7","#de91c7"],"skin":"veined","soft":true,"elements":[{"kind":"nuclei","on":"creases","colour":"#b1e3ff","count":190,"size":0.034},{"kind":"cilia","on":"crowns","colour":"#fb9bc8","count":190,"size":0.16},{"kind":"fungus","on":"shell","colour":"#7a68c8","count":70,"size":0.07,"by":"wet"},{"kind":"drape","on":"shell","colour":"#8fae6a","tip":"#e8f0e4","count":150,"size":0.18,"by":"damp"},{"kind":"mist","on":"air","colour":"#dfe9ee","count":240,"size":0.085,"by":"mist"},{"kind":"membranes","on":"edge","colour":"#cdbfd0","tip":"#f4f1ee","count":4,"size":1.4,"slack":1.18,"pores":0.45,"rows":12}]}
---
