---
name: Maévia
order: 2
signal: Tidal level
reading: tide
place: South Beach, Oregon
action: A bead of gel travels along a strand and divides at a junction.
inner: strands
view: [0.25, 1, 0.55]
innerName: capillary strands
exoskeleton: 'Three uneven arms on one rigid hub, with a hollow between them. The cells run long along each arm and close up at the hub, and one arm carries a turn. Its net is of two weights, heavy trunks with fine ribs between them; some of its cells are closed with a pierced veil, set back behind the ribs; and pearls stand on its ribs.'
innerBody: A few strands of pearl gel, one along each arm, swollen at their nodes and thin between, meeting in a violet core at the hub. Amber nuclei sit round the nodes, rose cilia sway on the core, and beads of gel travel along the strands.
response: The sea level at South Beach sets which way the gel moves. A rising tide drives it toward the tips. A falling one draws it back and leaves room for what a neighbour gives.
encounter: It explores a neighbour with one capillary, and can take up some of Orilia's pressure while it has room.
carries: food
needs: [water, spores]
reaches: strand
gives: { kind: nuclei, on: shell, colour: '#f0b45a', count: 34, size: 0.032 }
look:
  blob: '#4f9bd8'
  core: '#6a3fa0'
  bone: lace
  elements:
    - { kind: nuclei, on: nodes, colour: '#f0b45a', count: 60, size: 0.03 }
    - { kind: cilia, on: core, colour: '#f29ab0', count: 46, size: 0.2 }
recipe:
  seed: 9
  cells: 160
  grade: 0
  rib: 0.021
  flat: 1.9
  web: 0.7
  inner: 0
  ports: 0
  spikes: 0.04
  reach: 0.4
  veined: 0.9
  mixed: 1.3
  veil: 0.45
  pore: 0.5
  pearls: 0.6
  res: 256
  form:
    stretch: [1, 0.5, 1]
    lobes: 3
    fold: 0.62
    bump: 0.07
    taper: 0
    twist: 0.5
    bend: 0.1
    open: 0
---
