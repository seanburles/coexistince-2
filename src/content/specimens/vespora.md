---
name: Véspora
order: 4
signal: Humidity & wind
reading: humidity
place: Forest Park, Portland
action: A wave passes from fold to fold along an open seam.
inner: mantle
view: [0.45, 0.25, 1]
innerName: mantle
exoskeleton: A long double wall with a turn along its length, close-celled at one end and open at the other, where the ribs run out into a fringe.
innerBody: One thin violet sheet, wrapped round inside the second wall and left open along a seam, pale-flecked and thin enough to see through. Its edges turn teal and are thrown into folds. Its lip stands out of the shell's open end, and soft fingers stand along every open edge, each with a pale band and an orange bead at its tip. On the sheet itself are short ringed stalks, and small cups that open and close.
response: Humidity in the park sets how long the mantle holds its folds, and a change in the wind changes how fast a wave travels through it.
encounter: A long, light touch can leave a piece of membrane on another shell. A sharp pull lets the fold go.
carries: spores
needs: [charge]
harmed: [water]
reaches: swarm
gives: { kind: cilia, on: shell, colour: '#45c2b4', tip: '#f08a4b', band: '#d9f4ee', bead: true, count: 20, size: 0.15, thick: 0.1 }
look:
  blob: '#3fb8a6'
  tints: ['#7a4fc0', '#5536a6', '#45c2b4', '#f08a4b']
  seam: [0.45, 0, 1]
  elements:
    - { kind: cilia, on: edge, colour: '#45c2b4', tip: '#f08a4b', band: '#d9f4ee', bead: true, count: 110, size: 0.22, thick: 0.1, by: damp }
    - { kind: cilia, on: sheet, colour: '#b99be8', tip: '#f3d9f0', count: 44, size: 0.11, thick: 0.07, ringed: true }
    - { kind: suckers, on: sheet, colour: '#e9c7f0', tip: '#f08a4b', count: 40, size: 0.03 }
    - { kind: nuclei, on: sheet, colour: '#f3d9f0', count: 30, size: 0.013 }
recipe:
  seed: 4
  cells: 170
  grade: -0.45
  rib: 0.02
  flat: 2.1
  web: 0.7
  inner: 0.82
  ports: 0
  spikes: 0.03
  reach: 0.34
  res: 256
  form:
    stretch: [0.62, 1.55, 0.44]
    lobes: 0
    fold: 0
    bump: 0.1
    taper: -0.32
    twist: 0.7
    bend: 0.16
    open: 0.2
rare:
  share: 0.1
  when: "wind"
  over: 0.5
  more: 0.3
  says: "About one Véspora in ten grown here is of a winged form: slimmer, with four frames that hold out sheets of its own tissue. While the wind in the park is at 20 km/h or more, three in ten are. An aphid colony does the same: most of its young are wingless, some are born with wings, and more of those when it is time to leave."
  exoskeleton: "A slim double wall with a turn along its length and wide windows, open at one end, its net of two weights: a few heavy trunks, with fine ribs between them. Four frames stand from it as the bones of a hand do, an upper pair and a lower, no two quite alike, and pearls stand on its ribs."
  innerBody: "One thin violet sheet, wrapped round inside the second wall and left open along a seam, pale-flecked and thin enough to see through. Its edges turn teal and are thrown into folds. Its lip stands out of the shell's open end, and soft fingers stand along every open edge, each with a pale band and an orange bead at its tip. On the sheet itself are short ringed stalks, and small cups that open and close. Four thin sheets of the same tissue are held out from the frames on its skeleton, pale and pierced, and beaded along their free edges."
  view: [0.99,0.12,0.05]
  recipe: {"seed":4,"cells":60,"grade":-0.45,"rib":0.02,"flat":2.1,"web":0.7,"inner":0.82,"ports":0,"spikes":0.03,"reach":0.34,"veined":0.8,"mixed":1.3,"pearls":0.5,"crests":4,"crest":1.25,"fingers":6,"sheet":1,"mesh":3,"curl":0,"pore":1,"uneven":0.9,"res":256,"form":{"stretch":[0.45,1.3,0.4],"lobes":0,"fold":0,"bump":0.1,"taper":-0.32,"twist":0.7,"bend":0.16,"open":0.2,"mirror":0.7}}
  look: {"blob":"#3fb8a6","tints":["#7a4fc0","#5536a6","#45c2b4","#f08a4b"],"seam":[0.45,0,1],"elements":[{"kind":"cilia","on":"edge","colour":"#45c2b4","tip":"#f08a4b","band":"#d9f4ee","bead":true,"count":110,"size":0.22,"thick":0.1,"by":"damp"},{"kind":"cilia","on":"sheet","colour":"#b99be8","tip":"#f3d9f0","count":44,"size":0.11,"thick":0.07,"ringed":true},{"kind":"suckers","on":"sheet","colour":"#e9c7f0","tip":"#f08a4b","count":40,"size":0.03},{"kind":"nuclei","on":"sheet","colour":"#f3d9f0","count":30,"size":0.013},{"kind":"membranes","on":"edge","colour":"#a9c9c0","tip":"#f4eff1","count":4,"size":1.5,"slack":1.2,"pores":0.7,"rows":6}]}
---
