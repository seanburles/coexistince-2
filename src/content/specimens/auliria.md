---
name: Auliria
order: 3
signal: Lunar phase
reading: moon
place: The sky
action: A filament curls around a neighbouring rib, holds, then lets go.
inner: core
innerName: grasping filaments
exoskeleton: A hollow crown with a second wall inside it. Junctions round the far edge are drawn out into spines, each on a tent of the ribs that met there.
innerBody: An indigo core held in the middle of the two walls, which draws itself in and lets go. Vines are rooted in it. Each leaves through an opening of the inner wall and one of the outer, then goes over one rib and under the next, with a bud at every turn. Pale hairs stand on the core.
response: The lit part of the moon sets how far the vines are grown. Near the new moon they stop at their own openings. Near the full moon they are out along the ribs. It is worked out from the date, and shown as calculated.
encounter: It looks for a neighbour with bare ribs and slack in its tissue, works round to its open side, holds it, and lets it go. From a neighbour that has no use for what it carries, it takes what is there without being offered it, and finds out afterwards whether that was any good to it.
carries: charge
needs: [spores, food]
harmed: [water]
reaches: vines
hunts: true
gives: { kind: suckers, on: shell, colour: '#f0c25e', tip: '#8f7ae0', count: 16, size: 0.035 }
look:
  blob: '#e3b65c'
  tints: ['#3b2f8c', '#bfe6e2']
  bone: pearl
  elements:
    - { kind: vines, on: core, colour: '#35a89c', tip: '#f0c25e', count: 10, size: 0.03, by: moon }
    - { kind: cilia, on: core, colour: '#8f7ae0', tip: '#f3a0b4', count: 70, size: 0.13 }
    - { kind: nuclei, on: core, colour: '#f0c25e', count: 26, size: 0.03 }
recipe:
  seed: 11
  cells: 110
  grade: 0.25
  rib: 0.026
  flat: 2
  web: 0.6
  inner: 0.66
  ports: 0
  spikes: 0.2
  reach: 0.4
  res: 256
  form:
    stretch: [1, 0.94, 1]
    lobes: 0
    fold: 0
    bump: 0.09
    taper: 0
    twist: 0
    bend: 0
    open: 0
rare:
  share: 0.1
  when: "moon"
  over: 0.9
  more: 0.3
  says: "About one Auliria in ten grown here is of a winged form: slimmer, with four frames that hold out films of its own tissue. While the moon is more than nine tenths lit, three in ten are. An aphid colony does the same: most of its young are wingless, some are born with wings, and more of those when it is time to leave."
  exoskeleton: "A slim hollow crown with a second wall inside it, its net of two weights: a few heavy trunks, with fine ribs between them. Four frames stand from it as the bones of a hand do, an upper pair and a lower, and horns stand from its two ends, bowed out and back as the arms of a lyre are. Pearls stand on its ribs, and a few of its junctions are still drawn out into spines."
  innerBody: "An indigo core held in the middle of the two walls, which draws itself in and lets go. Vines are rooted in it. Each leaves through an opening of the inner wall and one of the outer, then goes over one rib and under the next, with a bud at every turn. Pale hairs stand on the core. Four thin films of the same tissue are hung from the frames on its skeleton, nearly whole and clear enough to see through."
  recipe: {"seed":11,"cells":70,"grade":0.25,"rib":0.026,"flat":2,"web":0.6,"inner":0.66,"ports":0,"spikes":0.08,"reach":0.4,"veined":0.9,"mixed":1.35,"pearls":0.6,"pore":1,"crests":4,"crest":1.4,"fingers":5,"sheet":1,"mesh":3,"curl":0,"horns":4,"res":256,"form":{"stretch":[0.6,1.2,0.6],"lobes":0,"fold":0,"bump":0.09,"taper":0,"twist":0,"bend":0,"open":0,"mirror":0.8}}
  look: {"blob":"#e3b65c","tints":["#3b2f8c","#bfe6e2"],"bone":"pearl","elements":[{"kind":"vines","on":"core","colour":"#35a89c","tip":"#f0c25e","count":10,"size":0.03,"by":"moon"},{"kind":"cilia","on":"core","colour":"#8f7ae0","tip":"#f3a0b4","count":70,"size":0.13},{"kind":"nuclei","on":"core","colour":"#f0c25e","count":26,"size":0.03},{"kind":"membranes","on":"edge","colour":"#b8c4d6","tip":"#f1f3f8","count":4,"size":1.6,"slack":1.28,"pores":0.15,"rows":3}]}
---
