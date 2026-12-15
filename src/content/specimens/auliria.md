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
encounter: It looks for a neighbour with bare ribs and slack in its tissue, holds it, and lets it go. Nothing passes between them.
look:
  tints: ['#3b2f8c', '#bfe6e2']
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
---
