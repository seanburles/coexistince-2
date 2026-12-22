// The outer body: a rigid lattice grown from a recipe.
//
// It is made in three steps, and each is kept because something later needs it.
//   1. A network: cells scattered over a shaped surface, and the ribs between them.
//   2. A field: for every point in space, how far it is from the nearest rib. Ribs that
//      meet are blended, which is what rounds the junctions.
//   3. A skin over the field, which is the mesh that is drawn.
// The field is also what soft tissue will press against, and a skin drawn this way is
// closed, which is what a printed shell needs.

import * as THREE from 'three';
import { ConvexHull } from 'three/addons/math/ConvexHull.js';
import { rng, noise3, type Rand } from './rng';
import { surfaceNets } from './nets';

export interface Form {
  /** how far the body reaches along x, y and z; y is the long axis */
  stretch: [number, number, number];
  /** folds around the long axis, and how deep they go */
  lobes: number;
  fold: number;
  /** slow unevenness of the whole surface */
  bump: number;
  /** narrowing toward one end, a turn along the length, and a lean */
  taper: number;
  twist: number;
  bend: number;
  /** how much of the far end is left open, 0 to 1 */
  open: number;
  /** how much of the near end is left open as well; left out, none. A form open at both ends is a sleeve. */
  base?: number;
  // What follows makes other kinds of body out of the same ball. All of it may be left out.
  /** how far the folds wind round the body as they run along it; left out, a little */
  spiral?: number;
  /** a waist drawn in round the body (above 0) or a belt standing out from it (below), and where along it, -1 to 1 */
  waist?: number;
  waistAt?: number;
  /** how many beads the body is drawn into along its length, and how deep the necks between them go */
  beads?: number;
  bead?: number;
  /** its two ends pressed in (above 0), as an apple's are, or drawn out to points (below), as a spindle's */
  dimple?: number;
  /** limbs standing out from it every way: how many, how far, and how narrow (the higher, the narrower) */
  arms?: number;
  armReach?: number;
  armSharp?: number;
  /** a slow S along its length */
  sway?: number;
  /** one side of it swollen and the other drawn in: how much. Which side is the seed's */
  lop?: number;
  /** squared off, as a pillbox is: its two ends flattened into lids and its side stood up straight between them. 0 is a ball, 1 nearly a drum */
  drum?: number;
  /** its underside pressed nearly flat, as a sand dollar's is: how much of its lower half is taken away, 0 to 1 */
  sole?: number;
  /**
   * Wound round on itself, as a horn or a spring is: how far it turns from its middle to either
   * end, in radians (so twice this from end to end). The body is then a tube, as thick as its
   * `stretch` across, and as long as the winding makes it. Its open end, where it has one, is
   * the wide one.
   */
  coil?: number;
  /** how much wider it is for each radian it turns: 0 is a tube of one thickness, 0.2 a horn */
  coilGrow?: number;
  /** how far each turn stands off from the last along the axis it winds about: 0 is flat; 1 is turns that just touch. Wound nearly once round or more, it is never less than clear, unless it is asked to lie flat (0) and widens fast enough (`coilGrow` 0.14 or more) for each turn to lie outside the last, as a nautilus does */
  coilRise?: number;
  /** a wound body: how far the ball it is made from has become a tube with rounded ends, 0 to 1. Left out, wholly */
  tube?: number;
  /** a beaded body: each bead wrung about the body's length on its own, by so many radians either way of its middle, and let back at the necks */
  wring?: number;
  /** whatever stands off the body (limbs, spines, needles) is swept round its length, the further off the more: radians for each unit it stands off */
  swirl?: number;
  /** it holds what the ball it was made from held, whatever it is drawn into. (A body with limbs, beads, a waist or a swollen side always does; one made by hand does from the first, so that its first limb or bead changes nothing else)  */
  even?: boolean;
  /**
   * Another body to stand in for the ball: how far its wall stands from its middle, every way from it (so it must be
   * a body whose whole wall can be seen from its middle). `r` is `w` by `h` figures, laid out as a chart of the world
   * is: across, the way round its long axis, from -π to π by atan2(z, x), the last column coming round to the first;
   * down, from its far end (+y) to its near one, the first row and the last being the two ends themselves. About 1 on
   * the whole. Everything else of the form is laid over it, as it is over the ball; left out, it is the ball.
   */
  cast?: { w: number; h: number; r: Float32Array };
  /**
   * Mirrored: how far one side of it is the image of the other, as an animal's two sides are, 0 to 1. The glass
   * stands in the plane its length and its lean lie in (x and y), so its two sides are +z and -z. What turns it about
   * its length gives way as it is mirrored, since a thing wrung one way has no image of itself. Left out, not at all.
   * (This is the form's part of it; the wall's is laid out to match: see `network`.)
   */
  mirror?: number;
}

export interface Recipe {
  seed: number;
  /** how many cells the outer wall has */
  cells: number;
  /** how much the cells crowd toward one end, 0 to 1 */
  grade: number;
  /** rib thickness, as a part of the body's size */
  rib: number;
  /** how much wider than deep a rib is; 1 is round */
  flat: number;
  /** how far ribs flow into one another where they meet */
  web: number;
  /** a second wall inside, as a part of the outer one's size; 0 for none */
  inner: number;
  /** large openings the inner body can leave through */
  ports: number;
  /** the share of junctions drawn out into spines, and how far */
  spikes: number;
  reach: number;
  /** where the spines gather: 1 at the top, as peaks; -1 at the base, as roots; 0 or left out, all round */
  crown?: number;
  /** how the cells are laid out: scattered (0 or left out), or toward 1 in the turning rows of a seed head */
  order?: number;
  /** how unlike in size the cells are from one patch of the wall to the next; left out, a little */
  mixed?: number;
  /**
   * How its wall is built. Left out, of cells: a net. `hoops`: a few rings round its length, a rail or two running
   * along it to hold them. `slats`: many fine rings between several rails, so that a row of slots runs between each
   * pair of rails. Whichever it is, it is one piece: every ring is held by a rail, and every rail by a ring.
   */
  plan?: 'cells' | 'hoops' | 'slats' | 'plates' | 'scales' | 'bands' | 'blades' | 'pleats';
  /** hoops, slats and bands: how many rings there are along its length, and how many rails */
  rows?: number;
  rails?: number;
  /**
   * Three walls that are not open work but armour, each still one piece.
   * `plates`: a plate to a cell, raised to a boss at its middle, with a seam between it and each neighbour and a tie
   * under every place where three meet; `gap` is how wide the seams are, as a part of a plate.
   * `scales`: its cells are laid out a golden angle apart, as the scales of a cone are, and joined along the two sets
   * of spirals that makes (their counts are always two neighbouring Fibonacci numbers); a scale is rooted on every
   * crossing, longer than the way to the next, so that each lies over the ones behind it.
   * `bands`: arched bands over its back from end to end, each lapping the one behind it, held by a keel and a rail
   * down either flank; its belly is open. `cover` is how far round a band reaches, 0 to 1.
   */
  gap?: number;
  cover?: number;
  /**
   * Two more that are neither a net nor armour.
   * `blades`: thin fins standing on edge round the body, as the gills of a mushroom stand, `rows` of them, each as
   * tall as `reach` at the waist and less toward the ends, with two wires wound opposite ways over their tips to tie
   * them and a keel under them. `helix` 0 or left out, they are rings, all leaning one way; 1 or 2, one fin or two
   * wound the whole length.
   * `pleats`: the wall folded as a fan is folded, `rows` folds round the body's length, each a ridge. On a wound
   * body they are the ribs of an ammonite. The folds are deepest on its outer side, where a slit of light shows down
   * each valley; its inner side is left open (`cover` is how far round the folds reach), with a lip that follows them.
   */
  helix?: number;
  /** on a body with petals: how much heavier the ribs of its upper side are than its sole's, which closes the cells there to pinholes. Left out, seven tenths as heavy again */
  solid?: number;
  /**
   * A net in the layout of a diatom: a pillbox of two lids (see `form.drum`), each sown with so many cells in the
   * one spiral of a sunflower head (r = R√(i/n), each a golden angle round from the last), the second lid the first
   * turned a golden angle. Thirteen ribs sweep from a ring at the middle of each lid to its shoulder, and spines
   * stand from the shoulder; a belt of cells goes round between the lids.
   */
  valves?: number;
  /**
   * A net in the layout of a sand dollar: its cells are sown in one part in so many of the round and repeated, so
   * the whole is the same seen from so many sides. On its upper side a petal lies along each part, outlined, its
   * cells small and in two rows; between the petals a slot goes through upper side and sole alike, with a lip, and
   * pillars from one lip to the other. A fringe of short spines hangs from its edge.
   */
  petals?: number;
  /** a wound body: how many walls divide the narrow part of it into chambers, each a wheel of spokes, with one thread run through all their middles */
  septa?: number;
  /** veined sails standing from it, a golden angle round from one another and none the mirror of another: how many, and how long */
  wings?: number;
  span?: number;
  /** and how many veins run the length of each (left out, 5; never fewer than 3) */
  veins?: number;
  /** the share of its junctions that carry a needle: one straight spine, standing off as far as `reach`, some far longer than others */
  needles?: number;
  /** its sails are turned along their length, as a propeller's blades are: by so many radians from root to tip */
  furl?: number;
  /**
   * Thorns: solid cones standing on its junctions, broad at the foot and drawn to a point, as a rose's are or a
   * murex's. `thorns` is the share of junctions that carry one. Most are short and a few long: `thorn` is how far the
   * longest stand, `stout` how broad a foot is, in ribs, and `hook` how far the long ones lean over as they rise, which
   * makes horns of them. They stand on any wall, since each is rooted where the wall is solid.
   */
  thorns?: number;
  thorn?: number;
  stout?: number;
  hook?: number;
  /**
   * Made by hand, with weights that are meant to be moved. Each part of its making then draws its chances from a run of
   * its own, and each junction has a lot of its own: so asking for more spines adds spines to the ones it had, and moves
   * no sail, port or strut. Left out, it is made as bodies always were, one run of chances through all of it.
   */
  steady?: boolean;
  /**
   * Openings cut clean through the wall once it is laid, whatever it is built of: each a rounded hollow, given by its
   * middle and its three half-widths in the body's own space. Inside one there is no bone. What a cut leaves joined to
   * nothing is dropped with the other crumbs.
   */
  carve?: { at: [number, number, number]; r: [number, number, number] }[];
  /**
   * A net of two weights of rib, 0 to 1. The wall is parted into a few wide fields of many cells each. The ribs that
   * run between one field and the next are its trunks: heavy, rounder, and drawn smooth where they ran crooked. The ribs
   * within a field are made finer. Nothing is added or taken away, and at 0 it is the net it was.
   */
  veined?: number;
  /**
   * Veils: the share of its cells, 0 to 1, that are closed with fine work: a honeycomb far finer than the net, hung
   * from the ribs round the cell and set back behind them at its middle by `sag` (left out, 0.055), so the ribs stand
   * over it as an outer layer over an inner one. `pore` is how open a veil is. At 1 (or left out) it is a lace of
   * threads from rib to rib; lower, a sheet pierced with pores, small by the ribs and large at its middle; at 0, a
   * sheet. Each cell has a lot of its own, so more veil is added to the veils it had. On a net only.
   */
  veil?: number;
  pore?: number;
  sag?: number;
  /**
   * Pearls: balls standing on the bone. `pearls`, 0 to 1, is how many, and `pearl` how large the largest are, in ribs
   * (left out, 1.7). They come first on its junctions and at the points of its spines; then in rows along its heavier
   * ribs, each row small at its ends and large at its middle, the largest five times the smallest; then in a second
   * and third row beside those. Every one overlaps the bone it stands on, so it is one piece with it.
   */
  pearls?: number;
  pearl?: number;
  /**
   * Crests: fans standing off the body, as a fin's rays stand, or a sea fan. `crests` is how many, `crest` how long
   * (left out, 1). A few rays leave a crest's root and fork as they go, and fork again, until there are `fingers` of
   * them (left out, 9); each is drawn out to a thread. `curl` (0 to 1; left out, a half) is how far they bend over as
   * they go and how tightly their ends are rolled. Between the rays is a sheet, as far along them as `sheet` (0, none,
   * and the crest is a comb; left out, 0.8), its free edge drawn in between each two rays. Its honeycomb is laid in
   * rings about the root, each ring's cells larger than the last's, so its holes are graded from pinholes to windows;
   * and it is as open as a veil is (`pore`): lace, or a sheet whose pores close toward the rays, or whole. `ruffle`
   * (0 to 1; left out, a half) is how much more edge the sheet has than it has room for: at 1, a quarter again. A
   * pearled body's rays each carry a pearl where the sheet ends on them, and small ones stand along its free edge; a
   * whole sheet carries them in rows. No two crests are alike. The first two stand from its upper half and the next
   * two from its lower, and so on by twos. On a mirrored body the two of a pair stand one to each side of the glass,
   * and well out to its sides: so an upper pair and a lower open in nearly the one plane, as the wings of a moth do.
   * `uneven` (0 to 1; left out, a half) is how unlike the two of a pair are: one broad and open, the other narrow and
   * curled over.
   */
  crests?: number;
  crest?: number;
  fingers?: number;
  sheet?: number;
  /**
   * How coarse a crest's sheet is, 1 to 4: its cells are so many times as wide as lace's. Left out, 1: lace. From 2 it
   * is a frame and no longer a sheet. Every ray leaves the root, as the fingers of a hand do, and none forks; the rays
   * are heavier and taper less; and between each two stand a few long windows, closed by bars as heavy as the rays'
   * ends. A frame is what a soft sheet is hung from (see `membranes.ts`): the sheet's ribs go on from the rays' ends.
   */
  mesh?: number;
  curl?: number;
  uneven?: number;
  ruffle?: number;
  /** threads hanging from its lower side, each drawn to nothing and curled at its end: how many. A pearled body's are strung with pearls */
  strings?: number;
  /**
   * Horns: long prongs standing from its two ends, heavy where they leave it and drawn to a hair, each bowed out to its
   * own side and back in toward its end, as the two arms of a lyre are. How many: the first two stand from its upper
   * end and the next two from its lower, and on a mirrored body the two of a pair are images of one another. They are
   * as long as `reach` makes them, times `horn` (left out, 1). A pearled body's are strung with pearls, large at the
   * root and small at the end.
   */
  horns?: number;
  horn?: number;
  form: Form;
  /** how finely the field is sampled along the body's longest side */
  res: number;
}

export interface Field {
  /** distance to the lattice at each sample, negative inside a rib */
  data: Float32Array;
  nx: number; ny: number; nz: number;
  h: number;
  ox: number; oy: number; oz: number;
}

/** What the inner body needs to know of the wall it lives behind. */
export interface Wall {
  /** the middle of each cell, as a direction from the body's middle */
  sites: THREE.Vector3[];
  /** which opening each cell belongs to; cells joined into a port share one */
  group: Int32Array;
  /** the cells that were opened into ports */
  ports: number[];
  /** the middles of the cells of the second wall, where there is one, and how far in it stands */
  inner: THREE.Vector3[];
  depth: number;
  /** the cells that are closed with a veil, where any are: nothing passes through those */
  veiled?: number[];
  /**
   * The rims of its crests, where it has any: for each, where its rays end (x, y, z, one after another, in order across
   * the crest) and the way each is going there; the side of the crest that is its face; and how long the crest is.
   * A soft sheet may be hung along one (see src/body/membranes.ts).
   */
  margins?: { at: number[]; way: number[]; face: [number, number, number]; long: number }[];
  /**
   * What stands in the way of anything let out through a cell: places along its ribs, a twenty-fifth of a unit apart,
   * as they would lie without its spines, needles and thorns, and without its fine work (veils, pearls, the lace of a
   * crest). Four numbers to a place: x, y, z, and what it counts for. A place on a rib that stands off the wall (a fan,
   * a frame, a horn, a thread, a sail) counts whole; one on the wall's own ribs counts a quarter, since the wall is in
   * the way only where it rises steeply, in a deep fold or the next turn of a coil. So its fans and horns are in it,
   * which stand where they stand; and a spine or a pearl, which may be on any junction, is not.
   */
  stands?: Float32Array;
}

export interface Shell {
  geometry: THREE.BufferGeometry;
  /** kept only where the shell was grown on the page itself; a shell grown aside leaves it behind */
  field?: Field;
  wall: Wall;
  counts: { cells: number; ribs: number; points: number; faces: number };
  ms: { network: number; field: number; skin: number; shade: number };
}

interface Node {
  dir: THREE.Vector3;
  /** which wall it sits on: 1 for the outer, less for the inner */
  s: number;
  lift: number;
  tip: boolean;
  gone: boolean;
  deg: number;
  /** where it stands, for one that is not on the wall: a place in the body's own space */
  at?: THREE.Vector3;
  /** it stands on the rib between these two junctions, so far along it from the first (0 to 1), and not at the end of one: the growing reaches it from them */
  host?: [number, number, number];
  /** the growing never starts here: it is fine work, or hangs from the body */
  late?: boolean;
}

interface Rib {
  a: number;
  b: number;
  r: number;
  /** the two cells it runs between */
  l: number;
  q: number;
  cut: boolean;
  /** its thickness at its far end, where that is not its thickness at its near one */
  r2?: number;
  /** how flat it is, where that is not the wall's own measure; and which way its flat side faces, for one that stands off the wall */
  f?: number;
  /** how flat it is at its far end, where that is not how flat it is at its near one */
  f2?: number;
  face?: THREE.Vector3;
  /** it keeps its thickness to both ends: it is part of a plate or a vein, not a rib that gives way where it meets others */
  whole?: boolean;
  /** leaned about its own length by so many radians, so that one edge of it stands off the wall and the other lies on it */
  pitch?: number;
  /** how many pieces it is laid in; left out, seven */
  seg?: number;
  /** it goes round the body's middle line, keeping its place along it, and does not cut across from one end to the other */
  arc?: boolean;
  /** a thorn: it rises nearly evenly and narrows evenly, from its whole thickness at the foot to a point, as a cone does */
  cone?: boolean;
  /**
   * Fine work: a thread of a veil, or (its two ends the one junction) a pearl. It is laid into the field after the ribs
   * are blended, and joined to them with next to no webbing: so a pearl stays a ball, and threads a hair apart stay threads.
   */
  fine?: boolean;
  /** the growing runs along it so many times slower than along a rib: a veil fills in after the ribs that frame it */
  slow?: number;
  /** a pearl that is longer than it is wide, as a drop is (one that is a ball has its two ends the one junction) */
  bead?: boolean;
}

/** One rib as a run of points, each with a thickness, a facing and a flatness. */
interface Line {
  n: number;
  p: Float32Array;
  nrm: Float32Array;
  r: Float32Array;
  fl: Float32Array;
  /** a slab: as thick at its edges as at its middle, and rounded there. A rib is not: it thins to its edges, as a lens does */
  slab: boolean;
  /** fine work (see `Rib.fine`) */
  fine?: boolean;
  /** a pearl */
  bead?: boolean;
}

const SEG = 7;

/**
 * The body's form: how far the wall stands from the middle in each direction, and how the
 * whole is then drawn out, turned and leaned. The inner body is shaped by the same form,
 * which is what keeps it inside its shell.
 */
export function former(form: Form, seed: number) {
  const [sx, sy, sz] = form.stretch;
  const phase = (seed % 97) * 0.37;
  const wind = form.spiral ?? 1.4;
  // its limbs, where it has them: spread evenly every way, and the whole set turned as the seed has it
  const limbs: THREE.Vector3[] = [];
  if (form.arms && form.armReach) {
    const pick = rng(seed + 977), turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(pick() * 6.283, pick() * 6.283, pick() * 6.283));
    for (let i = 0; i < form.arms; i++) {
      const y = form.arms === 1 ? 1 : 1 - (2 * (i + 0.5)) / form.arms, c = Math.sqrt(1 - y * y), a = i * 2.399963;
      limbs.push(new THREE.Vector3(Math.cos(a) * c, y, Math.sin(a) * c).applyQuaternion(turn));
    }
  }
  const sharp = form.armSharp ?? 6;
  // the side it is swollen on, where it is lopsided: somewhere round its middle
  const heavy = (() => { const pick = rng(seed + 613), a = pick() * 6.283; return new THREE.Vector3(Math.cos(a), 0.5 * (pick() - 0.5), Math.sin(a)).normalize(); })();
  // another body standing in for the ball (see `Form.cast`): how far its wall stands, this way from its middle
  const cast = form.cast, chart = cast ? (d: THREE.Vector3) => {
    const { w, h, r } = cast;
    const u = (Math.atan2(d.z, d.x) / 6.283185307 + 0.5) * w, v = (Math.acos(Math.max(-1, Math.min(1, d.y))) / Math.PI) * (h - 1);
    const x0 = Math.floor(u), fx = u - x0, y0 = Math.min(h - 2, Math.floor(v)), fy = v - y0;
    const a = ((x0 % w) + w) % w, b = (a + 1) % w, i = y0 * w, j = i + w;
    return (r[i + a] * (1 - fx) + r[i + b] * fx) * (1 - fy) + (r[j + a] * (1 - fx) + r[j + b] * fx) * fy;
  } : null;
  // (never quite the whole way: no living thing is the same on both its sides)
  const mir = 0.92 * Math.min(1, Math.max(0, form.mirror ?? 0));
  // (its folds are turned to where a fold or a furrow lies on the seam, and wind less round it: so they keep their depth, and are the same on both sides)
  const set = mir ? phase + (Math.round(phase / Math.PI) * Math.PI - phase) * mir : phase, wound0 = mir ? wind * (1 - mir) : wind;
  const core = (d: THREE.Vector3) => {
    const az = Math.atan2(d.z, d.x);
    const band = Math.pow(Math.max(0, 1 - d.y * d.y), 0.6);
    const uneven = 0.72 + 0.28 * noise3(Math.cos(az) * 1.3 + 7, Math.sin(az) * 1.3 + 7, 0.5, seed);
    const lobe = form.lobes > 0 ? Math.cos(form.lobes * az + set + d.y * wound0) * band * uneven : 0;
    let r = 1 + form.fold * lobe + form.bump * noise3(d.x * 1.6 + 11, d.y * 1.6 + 11, d.z * 1.6 + 11, seed + 1);
    if (chart) r *= chart(d);
    if (form.waist) { const t = (d.y - (form.waistAt ?? 0)) / 0.36; r *= 1 - form.waist * Math.exp(-t * t); }
    if (form.dimple) r *= 1 - form.dimple * Math.pow(Math.abs(d.y), 2.5);
    if (form.drum) { const e = 2 + 4 * form.drum; r *= Math.pow(Math.pow(Math.max(0, 1 - d.y * d.y), e / 2) + Math.pow(Math.abs(d.y), e), -1 / e); }
    // (what is to be wound is a tube with rounded ends, not a ball drawn out: it is as thick near its ends as at its middle)
    if (form.coil) { const c2 = d.y * d.y, s2 = 1 - c2; r *= Math.pow(c2 * c2 + s2 * s2, -0.25 * (form.tube ?? 1)); }
    if (form.lop) { const c = d.dot(heavy); r *= 1 + form.lop * (c > 0 ? c * c : -0.4 * c * c); }
    return r;
  };
  // Mirrored, it stands as far from its middle one way as the other way's image does: the mean of the two, come to
  // by degrees. Its limbs are not halved by that: each is given its image, so a limb on one side has its fellow on the other.
  const image = new THREE.Vector3();
  const plain = (d: THREE.Vector3) => {
    let r = core(d);
    if (mir) r += (0.5 * (r + core(image.set(d.x, d.y, -d.z))) - r) * mir;
    if (limbs.length) {
      let most = 0;
      for (const l of limbs) {
        let c = d.dot(l);
        if (mir) { const c2 = d.x * l.x + d.y * l.y - d.z * l.z; if (c2 > c) c += (c2 - c) * mir; }
        if (c > most) most = c;
      }
      r *= 1 + form.armReach! * Math.pow(most, sharp);
    }
    return Math.max(0.2, r);
  };
  // (a body drawn into limbs or beads holds about as much as the ball it was made from, and never reaches out of the room)
  let fit = 1;
  if (form.even || form.waist || form.bead || form.dimple || form.lop || limbs.length || chart) {
    const d = new THREE.Vector3();
    let cube = 0, most = 0;
    for (let i = 0; i < 500; i++) {
      const y = 1 - (2 * (i + 0.5)) / 500, c = Math.sqrt(1 - y * y), a = i * 2.399963, r = plain(d.set(Math.cos(a) * c, y, Math.sin(a) * c));
      cube += r * r * r; most = Math.max(most, r);
    }
    fit = Math.min(1 / Math.cbrt(cube / 500), 1.7 / most);
  }
  // Beads. The body is drawn in across its length at even steps along it, so that between one neck and the next it
  // stands out as a bead: `beads` of them from end to end, the necks `bead` of the way in. (It is the body's width
  // that is drawn in, at a height along it, and not how far it reaches from its middle: so a neck is a true neck,
  // with a round bead on either side of it, however many there are.)
  const strung = form.beads && form.bead ? form.beads : 0, neck = form.bead ?? 0;
  let long = 1;
  const pinch = (u: number) => (strung ? 1 - neck * (0.5 + 0.5 * Math.cos(strung * Math.PI * (u / long + 1))) : 1);
  if (strung) {
    // (it is as long as its ends reach; and with its necks drawn in it holds less, which is made up all over)
    const d = new THREE.Vector3();
    long = Math.max(plain(d.set(0, 1, 0)), plain(d.set(0, -1, 0))) * fit;
    let whole = 0, left = 0;
    for (let i = 0; i < 200; i++) { const y = -1 + (2 * (i + 0.5)) / 200, a = 1 - y * y, k = pinch(y * long); whole += a; left += a * k * k; }
    // (a wound body is left as thick as it was: its turns were set to clear one another at that)
    const up = form.coil ? 1 : Math.min(1.25, Math.cbrt(whole / Math.max(1e-6, left)));
    fit *= up;
    long *= up;
  }
  const radius = (d: THREE.Vector3) => plain(d) * fit;
  // Wound round on itself. Its length is laid along a spiral, which may open as it goes; its thickness
  // grows in the same measure, so every part of it is the same shape as every other, only larger: the way
  // a horn is built, by adding to its wide end. `mid` is how far its middle line stands from the axis it winds
  // about: never less than the body is thick, or it would be wound through itself. Where it goes nearly once
  // round or more, each turn stands off from the last along the axis, far enough to clear it.
  const coil = form.coil ?? 0;
  let mid = 0, widen = 0, small = 1, rise = 0, thick = 0;
  if (coil) {
    thick = Math.max(sx, sz) * 1.19 * (1 + 0.5 * Math.abs(form.fold) + form.bump) * 1.05 + 0.06;
    mid = Math.max(sy / coil, thick / 0.72);
    widen = form.coilGrow ?? 0.1;
    rise = Math.max(form.coilRise ?? 0, coil > 2.75 && !(form.coilRise === 0 && widen >= 0.14) ? 1.22 : 0);
  }
  const wound = (x: number, u: number, z: number, out: THREE.Vector3) => {
    const turn = u * coil, e = Math.exp(widen * turn), g = e * small, far = Math.max(0.03, mid + x) * g;
    // (how far along the axis this turn stands: by as much as the body is thick here, for every turn)
    const off = rise * (thick / Math.PI) * small * (widen > 1e-3 ? (e - 1) / widen : turn);
    return out.set(far * Math.cos(turn), far * Math.sin(turn), z * g + off);
  };
  if (coil) {
    // however it is wound, it is no larger than the room has place for
    const p = new THREE.Vector3(), c = new THREE.Vector3(), pts: THREE.Vector3[] = [];
    for (let i = 0; i < 400; i++) {
      const y = 1 - (2 * (i + 0.5)) / 400, k = Math.sqrt(1 - y * y), a = i * 2.399963, r = plain(p.set(Math.cos(a) * k, y, Math.sin(a) * k));
      pts.push(wound(p.x * r * sx, p.y * r, p.z * r * sz, new THREE.Vector3()));
      c.add(pts[i]);
    }
    c.divideScalar(400);
    small = Math.min(1, 1.5 / Math.max(...pts.map((q) => q.distanceTo(c))));
    // (one only bent, and not yet wound, is no larger than it was straight: it comes to this by degrees)
    if (coil < 0.8) small = 1 + (small - 1) * (coil / 0.8);
  }
  /** a point `rr` out from the middle along `d`, after the form has been applied */
  const put = (d: THREE.Vector3, rr: number, out: THREE.Vector3) => {
    let x = d.x * rr * sx;
    const y = d.y * rr * sy * (form.sole && d.y < 0 ? 1 - form.sole : 1);
    let z = d.z * rr * sz;
    const u = (d.y * rr * sy) / sy;
    const k = (1 + form.taper * u) * pinch(u);
    x *= k; z *= k;
    // (wrung along its length; each bead of it wrung besides, on its own; and what stands off it swept round it)
    let a = form.twist * u;
    if (form.wring && strung) a -= form.wring * Math.sin(strung * Math.PI * (u / long + 1));
    if (form.swirl) { const over = Math.max(0, Math.hypot(d.x, d.z) * rr - 0.85); a += (form.swirl * over * over) / (over + 0.25); }
    if (mir) a *= 1 - mir;
    const ca = Math.cos(a), sa = Math.sin(a);
    const tx = x * ca - z * sa;
    z = x * sa + z * ca;
    x = tx + form.bend * u * u + (form.sway ? form.sway * Math.sin(u * Math.PI) : 0);
    if (coil) return wound(x, u, z, out);
    return out.set(x, y, z);
  };
  const place = (d: THREE.Vector3, s: number, lift: number, out: THREE.Vector3) => put(d, radius(d) * s + lift, out);
  /**
   * Where a point of the wall would be were the body laid out straight, and how much wall there is in all: only
   * for a wound body, whose wall is far longer one way than the other, so that its cells have to be spaced by
   * where they are and not by which way they lie from the middle. And how much larger or smaller the body is at
   * a point than at its middle (1 everywhere, for a body that is not wound).
   */
  const flat = coil ? (d: THREE.Vector3, out: THREE.Vector3) => { const r = radius(d); return out.set(d.x * r * sx, d.y * r * mid * coil, d.z * r * sz); } : null;
  const wall = coil ? 2 * Math.PI * ((sx + sz) / 2) * 1.1 * (2 * mid * coil) * 0.92 + 2 * Math.PI * sx * sz : 4 * Math.PI;
  const scale = (d: THREE.Vector3) => (coil ? small * Math.exp(widen * coil * d.y * radius(d)) : 1);
  /** how much wall it has as it stands, once it is wound and brought down to fit the room */
  const room = wall * small * small;
  /**
   * A wound body is a long tube, and the ways out of its middle are crowded along its length: two points
   * a hand apart on its wall may lie nearly the same way from the middle, or far apart, by where on it
   * they are. So for asking which cell a point is nearest, its ways are first turned onto a ball on which
   * the wall is the same every way, as a chart of the world turns a globe onto a sheet: `round` does
   * that, and `back` undoes it. `fine` is how many times smaller than a ball of one across the tube is.
   * A body that is not wound has neither: its ways are already even.
   */
  type Turn = (d: THREE.Vector3, out: THREE.Vector3) => THREE.Vector3;
  let round: Turn | null = null, back: Turn | null = null;
  const fine = coil ? 2 / (sx + sz) : 1;
  if (coil) {
    const N = 700, ys = new Float32Array(N + 1), ts = new Float32Array(N + 1), across = (sx + sz) / 2, half = mid * coil;
    const edge = (y: number) => { const c2 = y * y, s2 = 1 - c2, b = Math.pow(c2 * c2 + s2 * s2, -0.25); return [Math.sqrt(s2) * b * across, y * b * half]; };
    let t = 0, [c0, v0] = edge(0);
    for (let i = 1; i <= N; i++) {
      const y = Math.sin((i / N) * (Math.PI / 2) * 0.9997), [c1, v1] = edge(y);
      t += Math.hypot(c1 - c0, v1 - v0) / Math.max(1e-5, (c0 + c1) / 2);
      ys[i] = y; ts[i] = t; c0 = c1; v0 = v1;
    }
    const look = (from: Float32Array, to: Float32Array, x: number) => {
      if (x >= from[N]) return to[N];
      let lo = 0, hi = N;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (from[m] <= x) lo = m; else hi = m; }
      const w = from[hi] > from[lo] ? (x - from[lo]) / (from[hi] - from[lo]) : 0;
      return to[lo] + (to[hi] - to[lo]) * w;
    };
    const turned = (d: THREE.Vector3, y2: number, out: THREE.Vector3) => { const k = Math.sqrt(Math.max(0, 1 - y2 * y2) / Math.max(1e-14, 1 - d.y * d.y)); return out.set(d.x * k, y2, d.z * k); };
    // (a long thin tube is charted very near the two ends of the ball: far enough that its mouth is still told from the wall behind it)
    round = (d, out) => turned(d, Math.sign(d.y) * Math.tanh(Math.min(14, look(ys, ts, Math.abs(d.y)))), out);
    back = (d, out) => turned(d, Math.sign(d.y) * look(ts, ys, Math.atanh(Math.min(1 - 1e-13, Math.abs(d.y)))), out);
  }
  return { radius, put, place, flat, wall, room, scale, round, back, fine };
}

/** Points on a ball, kept apart, closer together where the body is to be finer. */
function scatter(n: number, rand: Rand, dense: (d: THREE.Vector3) => number): THREE.Vector3[] {
  const base = Math.sqrt((4 * Math.PI) / n) * 0.82;
  const out: THREE.Vector3[] = [];
  const gap: number[] = [];
  for (let tries = 0; out.length < n && tries < n * 80; tries++) {
    const y = rand() * 2 - 1, a = rand() * Math.PI * 2, c = Math.sqrt(1 - y * y);
    const d = new THREE.Vector3(Math.cos(a) * c, y, Math.sin(a) * c);
    const g = base / Math.sqrt(dense(d));
    let ok = true;
    for (let i = 0; i < out.length; i++) {
      const m = Math.min(g, gap[i]);
      if (out[i].distanceToSquared(d) < m * m) { ok = false; break; }
    }
    if (ok) { out.push(d); gap.push(g); }
  }
  return out;
}

/** As `scatter`, for a wound body: the points are kept apart by where they fall on the wall, laid out straight. */
function scatterOn(n: number, rand: Rand, dense: (d: THREE.Vector3) => number, flat: (d: THREE.Vector3, out: THREE.Vector3) => THREE.Vector3, wall: number): THREE.Vector3[] {
  const base = Math.sqrt(wall / n) * 0.8;
  const out: THREE.Vector3[] = [], at: THREE.Vector3[] = [], gap: number[] = [], p = new THREE.Vector3();
  for (let tries = 0; out.length < n && tries < n * 160; tries++) {
    const y = rand() * 2 - 1, a = rand() * Math.PI * 2, c = Math.sqrt(1 - y * y);
    const d = new THREE.Vector3(Math.cos(a) * c, y, Math.sin(a) * c);
    flat(d, p);
    const g = base / Math.sqrt(dense(d));
    let ok = true;
    for (let i = 0; i < at.length; i++) {
      const m = Math.min(g, gap[i]);
      if (at[i].distanceToSquared(p) < m * m) { ok = false; break; }
    }
    if (ok) { out.push(d); at.push(p.clone()); gap.push(g); }
  }
  return out;
}

/**
 * Points on a ball in the turning rows of a seed head, each a golden angle round from the last:
 * a wall laid out so is all one size of cell, in spirals. `order` (0..1) is how strictly the
 * rows are kept; `grade` crowds them toward one end.
 */
function rows(n: number, rand: Rand, order: number, grade: number): THREE.Vector3[] {
  const out: THREE.Vector3[] = [], loose = (1 - order) * 0.5 * Math.sqrt((4 * Math.PI) / n);
  const turn = rand() * Math.PI * 2;
  for (let i = 0; i < n; i++) {
    let y = 1 - (2 * (i + 0.5)) / n;
    y += 0.42 * grade * (1 - y * y);
    const c = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.399963 + turn;
    out.push(new THREE.Vector3(Math.cos(a) * c + (rand() - 0.5) * loose, y + (rand() - 0.5) * loose, Math.sin(a) * c + (rand() - 0.5) * loose).normalize());
  }
  return out;
}

/** One wall: the cells, the junctions where three cells meet, and the ribs between junctions. */
function wall(sites: THREE.Vector3[], s: number, nodes: Node[], ribs: Rib[], cell0: number, shape?: ReturnType<typeof former>, meet?: number[][]) {
  // (a wound body's cells are found on the ball its wall is even on, and its junctions brought back from there)
  const even = shape?.round ? sites.map((p) => shape.round!(p, new THREE.Vector3())) : sites;
  const hull = new ConvexHull().setFromPoints(even);
  const faceId = new Map<unknown, number>();
  hull.faces.forEach((f, i) => faceId.set(f, i));
  const siteId = new Map<THREE.Vector3, number>();
  even.forEach((p, i) => siteId.set(p, i));
  const n0 = nodes.length;
  for (const f of hull.faces) {
    const dir = f.normal.clone().normalize();
    nodes.push({ dir: shape?.back ? shape.back(dir, dir).normalize() : dir, s, lift: 0, tip: false, gone: false, deg: 0 });
    if (meet) meet.push([cell0 + siteId.get(f.edge.tail().point)!, cell0 + siteId.get(f.edge.head().point)!, cell0 + siteId.get(f.edge.next.head().point)!]);
  }
  hull.faces.forEach((f, i) => {
    let e = f.edge;
    do {
      const j = faceId.get(e.twin.face)!;
      if (j > i) {
        ribs.push({
          a: n0 + i, b: n0 + j, r: 0, cut: false,
          l: cell0 + siteId.get(e.head().point)!, q: cell0 + siteId.get(e.tail().point)!,
        });
      }
      e = e.next;
    } while (e !== f.edge);
  });
}

/**
 * Opens a port: one cell is joined with all the cells round it, into a single wide, rounded
 * opening. The ribs between them are taken away, and no stub is left standing in the gap.
 */
function port(cell: number, ribs: Rib[], joined: [number, number][]): boolean {
  const around = ribs.filter((e) => !e.cut && (e.l === cell || e.q === cell));
  if (around.length < 4) return false;
  const rimmed = new Set<number>();
  for (const e of around) { rimmed.add(e.a); rimmed.add(e.b); }
  for (const e of ribs) {
    if (e.cut || e.l < 0 || !(rimmed.has(e.a) || rimmed.has(e.b))) continue;
    e.cut = true;
    joined.push([e.l, e.q]);
  }
  return true;
}

/**
 * A wall that is not a net of cells: rings round the body's length, and rails along it. Rings a little apart with
 * a rail or two are hoops about a soft body, no two standing quite alike; close rings between several rails are
 * slats. Its ends are closed by the rails coming together, unless the form leaves them open; a closed lower end
 * may run on into a tail. Gives back the middles of the gaps between hoops, which stand for cells to whatever
 * lives inside; for slats, whose gaps are slots, it gives none, and the cells are sown as they are for any wall.
 */
function ringed(R: Recipe, rand: Rand, shape: ReturnType<typeof former>, nodes: Node[], ribs: Rib[]): THREE.Vector3[] | null {
  const slats = R.plan === 'slats';
  const K = Math.max(3, Math.round(R.rows ?? (slats ? 34 : 10))), rails = Math.max(1, Math.round(R.rails ?? (slats ? 7 : 2)));
  const per = Math.max(2, Math.ceil(14 / rails)), M = rails * per;
  const lip = (open: number) => Math.asin(Math.max(-1, Math.min(1, 1 - open * 1.6)));
  const top = R.form.open > 0 ? lip(R.form.open) - 0.03 : 1.22, bottom = R.form.base ? 0.03 - lip(R.form.base) : -1.22;
  const step = (top - bottom) / (K - 1);
  // (a hoop leans, each its own way, and a rail winds a little as it runs; slats are true)
  const tilt = slats ? 0 : (R.mixed ?? 0.5) * 0.42 * step, drift = slats ? 0 : ((rand() - 0.5) * 2.4) / (K - 1);
  const at = (phi: number, az: number) => {
    const y = Math.sin(Math.max(-Math.PI / 2, Math.min(Math.PI / 2, phi))), c = Math.sqrt(Math.max(0, 1 - y * y));
    const d = new THREE.Vector3(Math.cos(az) * c, y, Math.sin(az) * c);
    return shape.back ? shape.back(d, d).normalize() : d;
  };
  const n0 = nodes.length, heights: number[] = [];
  const rail = R.rib * (slats ? 1.35 : 0.8), band = slats ? 0 : -1;
  let lean = rand() * 6.283;
  for (let k = 0; k < K; k++) {
    const phi = bottom + step * (k + (slats || k === 0 || k === K - 1 ? 0 : (rand() - 0.5) * 0.36));
    lean += (rand() - 0.5) * 1.6;
    heights.push(phi);
    // (some rings are heavier than others: among slats every sixth, among hoops as it falls)
    const heavy = slats ? (k % 6 === 0 ? 1.45 : 1) : 0.8 + 0.55 * rand();
    for (let j = 0; j < M; j++) {
      const az = (j / M) * 6.283185 + drift * k;
      nodes.push({ dir: at(phi + tilt * Math.cos(az - lean), az), s: 1, lift: 0, tip: false, gone: false, deg: 0 });
    }
    for (let j = 0; j < M; j++) ribs.push({ a: n0 + k * M + j, b: n0 + k * M + ((j + 1) % M), r: R.rib * heavy, l: 0, q: 0, cut: false });
    if (k > 0) for (let j = 0; j < M; j += per) ribs.push({ a: n0 + (k - 1) * M + j, b: n0 + k * M + j, r: rail, l: band, q: band, cut: false });
  }
  const close = (k: number, up: number, tail: boolean) => {
    const i = nodes.length;
    nodes.push({ dir: at((up * Math.PI) / 2, 0), s: 1, lift: tail ? R.reach * (0.6 + 0.6 * rand()) : 0, tip: tail, gone: false, deg: 0 });
    for (let j = 0; j < M; j += per) ribs.push({ a: n0 + k * M + j, b: i, r: rail, l: band, q: band, cut: false });
  };
  if (!(R.form.open > 0)) close(K - 1, 1, false);
  if (!R.form.base) close(0, -1, R.reach > 0);
  if (slats) return null;
  const sites: THREE.Vector3[] = [];
  for (let k = 0; k + 1 < K; k++) {
    const B = 5 + (k % 2);
    for (let i = 0; i < B; i++) sites.push(at((heights[k] + heights[k + 1]) / 2, ((i + 0.5 * (k % 2)) / B) * 6.283185 + drift * (k + 0.5)));
  }
  if (!(R.form.open > 0)) sites.push(at(Math.PI / 2, 0));
  if (!R.form.base) sites.push(at(-Math.PI / 2, 0));
  return sites;
}

/** Which way the wall faces at a point of it. */
function facing(shape: ReturnType<typeof former>, d: THREE.Vector3, out: THREE.Vector3) {
  const u = new THREE.Vector3().crossVectors(d, Math.abs(d.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize(), v = new THREE.Vector3().crossVectors(d, u);
  const p = shape.place(d, 1, 0, new THREE.Vector3());
  const pu = shape.place(u.multiplyScalar(0.02).add(d).normalize(), 1, 0, new THREE.Vector3()), pv = shape.place(v.multiplyScalar(0.02).add(d).normalize(), 1, 0, new THREE.Vector3());
  out.crossVectors(pu.sub(p), pv.sub(p)).normalize();
  if (out.dot(shape.place(d, 1, 0.02, new THREE.Vector3()).sub(p)) < 0) out.negate();
  return out;
}

const on = (dir: THREE.Vector3, lift = 0): Node => ({ dir, s: 1, lift, tip: false, gone: false, deg: 0 });

/**
 * A wall of plates, as the test of a sea urchin is, or the shell of a tortoise: one to a cell. A plate is laid as a
 * rim and a spoke to each of its corners, all of them broad and flat enough to close over, so it is thickest at its
 * middle, where they all meet: a boss. A plate too large or too long for that to close it is laid in more rims, one
 * within another, as a tortoise's scute shows the rims of its earlier years. Between a plate and each of its neighbours is a seam, which whatever lives
 * inside shows through; and under every place where three plates meet is a tie to all three, which is what makes
 * one piece of them. Gives back those places, which stand for cells to whatever lives inside, and the middles of the
 * plates, which are where a needle may stand.
 */
function plated(R: Recipe, shape: ReturnType<typeof former>, sites: THREE.Vector3[], nodes: Node[], ribs: Rib[], rim: number, low: number) {
  const jn: Node[] = [], je: Rib[] = [];
  wall(sites, 1, jn, je, 0, shape);
  const round: number[][] = sites.map(() => []);
  je.forEach((e, i) => { round[e.l].push(i); round[e.q].push(i); });
  const thin = R.rib * 0.62, q = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(1, 0, 0);
  // Each cell as it lies on the wall itself, flattened where it stands: its corners in order round it, and how far
  // its nearest side is from its middle. The wall is drawn out more one way than another, so this is measured on
  // the wall and not on the ball the cells were sown on; `back` takes a place on the wall to a way from the middle.
  type Cell = { c: number; ring: number[]; pts: [number, number][]; norm: [number, number][]; inr: number; far: number; back: (x: number, y: number) => THREE.Vector3 };
  const cells: Cell[] = [];
  sites.forEach((site, c) => {
    if (site.y > rim || site.y < low || round[c].length < 3) return;
    const es = round[c], ring = [je[es[0]].a], used = new Set<number>([es[0]]);
    for (let cur = je[es[0]].b; cur !== ring[0]; ) {
      ring.push(cur);
      const next = es.find((i) => !used.has(i) && (je[i].a === cur || je[i].b === cur));
      if (next === undefined) break;
      used.add(next);
      cur = je[next].a === cur ? je[next].b : je[next].a;
    }
    const t1 = new THREE.Vector3().crossVectors(site, Math.abs(site.y) < 0.9 ? up : side).normalize(), t2 = new THREE.Vector3().crossVectors(site, t1);
    const at = shape.place(site, 1, 0, new THREE.Vector3());
    const e1 = shape.place(q.copy(site).addScaledVector(t1, 0.03).normalize(), 1, 0, new THREE.Vector3()).sub(at).divideScalar(0.03);
    const e2 = shape.place(q.copy(site).addScaledVector(t2, 0.03).normalize(), 1, 0, new THREE.Vector3()).sub(at).divideScalar(0.03);
    const b1 = e1.clone().normalize(), b2 = e2.clone().addScaledVector(b1, -e2.dot(b1)).normalize();
    // (a corner is as far from the middle as it truly is, which on a wall that bends away is more than it looks from above)
    const pts = ring.map((j): [number, number] => { shape.place(jn[j].dir, 1, 0, q).sub(at); const x = q.dot(b1), y = q.dot(b2), k = q.length() / (Math.hypot(x, y) || 1e-9); return [x * k, y * k]; });
    const norm: [number, number][] = [];
    let inr = Infinity, far = 0;
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey) || 1e-9;
      let nx = -ey / l, ny = ex / l;
      if (a[0] * nx + a[1] * ny > 0) { nx = -nx; ny = -ny; }
      norm.push([nx, ny]);
      inr = Math.min(inr, -(a[0] * nx + a[1] * ny));
      far = Math.max(far, -(a[0] * nx + a[1] * ny));
    });
    // a place in the flattened cell lies in the wedge between two of its corners, and is as much of each of them
    // and of the middle on the wall as it is there: so the corners and the middle come back to exactly where they are
    const back = (x: number, y: number) => {
      let best = -Infinity, bi = 0, ba = 0, bb = 0;
      for (let i = 0; i < pts.length; i++) {
        const u = pts[i], v = pts[(i + 1) % pts.length], det = u[0] * v[1] - u[1] * v[0];
        if (Math.abs(det) < 1e-12) continue;
        const al = (x * v[1] - y * v[0]) / det, be = (u[0] * y - u[1] * x) / det, fit = Math.min(al, be);
        if (fit > best) { best = fit; bi = i; ba = al; bb = be; }
      }
      return site.clone().multiplyScalar(1 - ba - bb).addScaledVector(jn[ring[bi]].dir, ba).addScaledVector(jn[ring[(bi + 1) % ring.length]].dir, bb).normalize();
    };
    cells.push({ c, ring, pts, norm, inr, far, back });
  });
  // half a seam: the same everywhere, a part of what a plate measures across
  const gap = (Math.min(0.4, Math.max(0.05, R.gap ?? 0.12)) * cells.reduce((sum, k) => sum + k.inr, 0)) / Math.max(1, cells.length);
  const ties: number[][] = jn.map(() => []), stems = new Set<number>();
  for (const { c, ring, pts, norm, inr, far, back } of cells) {
    // (its rim is a broad flat rib, set in from the sides of its cell by half a seam and its own half-breadth: so it ends half a seam short of them)
    const a = 0.36 * (inr - gap);
    if (a < thin * 1.5) continue;
    const r = Math.sqrt(a * thin), f = a / thin, m = pts.length;
    const mid = nodes.length;
    nodes.push(on(sites[c].clone(), thin));
    stems.add(mid);
    const set = pts.map((p, i): [number, number] => {
      const n0 = norm[(i - 1 + m) % m], n1 = norm[i], k = (gap + a) / Math.max(0.3, 1 + n0[0] * n1[0] + n0[1] * n1[1]);
      return [p[0] + k * (n0[0] + n1[0]), p[1] + k * (n0[1] + n1[1])];
    });
    // (a side too short to be left once the rim is set in is drawn to a point)
    set.forEach((u, i) => {
      const v = set[(i + 1) % m], p0 = pts[i], p1 = pts[(i + 1) % m];
      if ((v[0] - u[0]) * (p1[0] - p0[0]) + (v[1] - u[1]) * (p1[1] - p0[1]) < 0) { u[0] = v[0] = (u[0] + v[0]) / 2; u[1] = v[1] = (u[1] + v[1]) / 2; }
    });
    // How many rims: one, where the spokes and it close over every wedge of the plate; more where they would leave a
    // hole in the largest, each within the last and near enough to it to close on it.
    let open = 0;
    set.forEach((u, i) => {
      const v = set[(i + 1) % m], lu = Math.hypot(u[0], u[1]), lv = Math.hypot(v[0], v[1]), lw = Math.hypot(v[0] - u[0], v[1] - u[1]);
      open = Math.max(open, Math.abs(u[0] * v[1] - u[1] * v[0]) / (lu + lv + lw || 1e-9));
    });
    const rims = open <= 0.85 * a ? 1 : Math.min(5, Math.max(2, Math.ceil((far - gap - a) / (1.6 * a))));
    let outer: number[] = [];
    for (let k = 0; k < rims; k++) {
      const part = 1 - k / rims;
      const corners = ring.map((j, i) => {
        nodes.push(on(back(set[i][0] * part, set[i][1] * part), thin * 0.7 * (1 - part)));
        if (!k) ties[j].push(nodes.length - 1);
        return nodes.length - 1;
      });
      corners.forEach((n, i) => {
        ribs.push({ a: n, b: corners[(i + 1) % m], r, f, whole: true, seg: k ? 2 : 3, l: -1, q: -1, cut: false });
        if (k) ribs.push({ a: n, b: outer[i], r, f, whole: true, seg: 2, l: -1, q: -1, cut: false });
      });
      outer = corners;
    }
    outer.forEach((n) => ribs.push({ a: mid, b: n, r, f, whole: true, seg: rims > 1 ? 2 : 3, l: -1, q: -1, cut: false }));
  }
  const holes: THREE.Vector3[] = [];
  jn.forEach((j, i) => {
    if (ties[i].length < 2) return;
    nodes.push(on(j.dir.clone(), -thin * 0.5));
    for (const c of ties[i]) ribs.push({ a: nodes.length - 1, b: c, r: R.rib * 0.75, whole: true, seg: 2, l: -1, q: -1, cut: false });
    holes.push(j.dir.clone());
  });
  return { holes, stems };
}

/**
 * A wall of scales, as a cone has, or a pangolin. Its cells are a golden angle apart (see `rows`), so their nearest
 * neighbours lie along two sets of spirals that cross, one set turning each way: the wall is a fine net of those
 * spirals and nothing else, which is what carries the scales and makes one piece of them. A scale is rooted on each
 * crossing and points toward the body's foot. It is a shield: a rim and a keel, broad and flat enough to close over.
 * It is longer than the way to the next and rises as it goes, so it lies over the roots of those behind it without
 * touching them; side by side, scales do not quite meet. Gives back the middles of the net's openings, which stand
 * for cells to whatever lives inside.
 */
function scaled(R: Recipe, shape: ReturnType<typeof former>, sites: THREE.Vector3[], nodes: Node[], ribs: Rib[], rim: number, low: number) {
  const n = sites.length, n0 = nodes.length;
  const at = sites.map((d) => shape.place(d, 1, 0, new THREE.Vector3()));
  const out = (i: number) => sites[i].y > rim || sites[i].y < low;
  for (const d of sites) nodes.push(on(d));
  // every three cells that lie nearest one another make a triangle, and the longest side of each is left out: what is left is the two sets of spirals
  const id = new Map(sites.map((p, i) => [p, i]));
  const kept = new Map<number, number>(), dropped = new Map<number, number>();
  for (const f of new ConvexHull().setFromPoints(sites).faces) {
    const tri: [number, number][] = [];
    let e = f.edge;
    do {
      const a = id.get(e.tail().point)!, b = id.get(e.head().point)!;
      tri.push([Math.min(a, b) * n + Math.max(a, b), at[a].distanceTo(at[b])]);
      e = e.next;
    } while (e !== f.edge);
    const long = tri.reduce((m, t, i) => (t[1] > tri[m][1] ? i : m), 0);
    tri.forEach(([key, len], i) => (i === long ? dropped : kept).set(key, len));
  }
  for (const key of dropped.keys()) kept.delete(key);
  // (none is left hanging by one rib, or by none)
  const near: number[][] = sites.map(() => []);
  for (const [key, len] of kept) { near[Math.floor(key / n)].push(len); near[key % n].push(len); }
  for (let i = 0; i < n; i++) {
    while (near[i].length < 2) {
      let best = -1, short = Infinity;
      for (const [key, len] of dropped) if ((Math.floor(key / n) === i || key % n === i) && len < short) { short = len; best = key; }
      if (best < 0) break;
      dropped.delete(best); kept.set(best, short);
      near[Math.floor(best / n)].push(short); near[best % n].push(short);
    }
  }
  const holes: THREE.Vector3[] = [];
  for (const key of dropped.keys()) { const a = Math.floor(key / n), b = key % n; if (!out(a) && !out(b)) holes.push(sites[a].clone().add(sites[b]).normalize()); }
  for (const key of kept.keys()) {
    const a = Math.floor(key / n), b = key % n;
    if (!out(a) && !out(b)) ribs.push({ a: n0 + a, b: n0 + b, r: R.rib * 0.8, l: 0, q: 0, cut: false });
  }

  const t = new THREE.Vector3(), sd = new THREE.Vector3(), q = new THREE.Vector3(), thin = R.rib * 0.6;
  sites.forEach((d, i) => {
    if (out(i) || d.y < -0.9 || near[i].length === 0) return;
    const sp = near[i].reduce((x, y) => x + y, 0) / near[i].length;
    // toward the foot along the wall, and across it; and how far a step either way goes
    t.set(0, -1, 0).addScaledVector(d, d.y).normalize();
    sd.crossVectors(d, t);
    const kt = shape.place(q.copy(d).addScaledVector(t, 0.03).normalize(), 1, 0, q).distanceTo(at[i]) / 0.03;
    const ks = shape.place(q.copy(d).addScaledVector(sd, 0.03).normalize(), 1, 0, q).distanceTo(at[i]) / 0.03;
    const len = 1.45 * sp, w = 0.27 * sp, h = 0.45 * sp, a = 0.15 * sp, r = Math.sqrt(a * thin), f = a / thin;
    const add = (u: number, v: number, lift: number) => { nodes.push(on(d.clone().addScaledVector(t, (u * len) / kt).addScaledVector(sd, (v * w) / ks).normalize(), lift)); return nodes.length - 1; };
    const root = n0 + i, bl = add(0.04, -0.8, 0), br = add(0.04, 0.8, 0), sl = add(0.5, -1, 0.42 * h), sr = add(0.5, 1, 0.42 * h), mid = add(0.5, 0, 0.4 * h), tip = add(1, 0, h);
    for (const [a0, b0] of [[bl, root], [root, br], [bl, sl], [br, sr], [sl, tip], [sr, tip], [root, mid], [mid, tip]]) ribs.push({ a: a0, b: b0, r, f, whole: true, seg: 3, l: -1, q: -1, cut: false });
  });
  return holes;
}

/**
 * A wall of bands, as a woodlouse has, or a chiton: arched over its back from one end to the other. A band is one
 * broad flat rib, wider than the way to the next and leaned, so its edge toward the body's foot stands off the wall
 * and lies over the band behind it. A keel down the back and a rail down either flank hold them, and come together
 * at the ends. Its belly is open, and what lives inside shows there: gives back places along it, which stand for
 * cells to whatever that is.
 */
function banded(R: Recipe, rand: Rand, shape: ReturnType<typeof former>, nodes: Node[], ribs: Rib[]): THREE.Vector3[] {
  const K = Math.max(4, Math.round(R.rows ?? 9)), M = 16, rails = [M / 2, M / 4, (3 * M) / 4];
  const lip = (open: number) => Math.asin(Math.max(-1, Math.min(1, 1 - open * 1.6)));
  const top = R.form.open > 0 ? lip(R.form.open) - 0.03 : 1.2, bottom = R.form.base ? 0.03 - lip(R.form.base) : -1.2;
  const step = (top - bottom) / (K - 1), half = Math.PI * Math.min(0.95, Math.max(0.4, R.cover ?? 0.7));
  const back = rand() * 6.283, thin = R.rib * 0.58, rise = Math.max(0.08, R.rib * 3.6);
  const at = (phi: number, az: number) => {
    const y = Math.sin(Math.max(-Math.PI / 2, Math.min(Math.PI / 2, phi))), c = Math.sqrt(Math.max(0, 1 - y * y));
    const d = new THREE.Vector3(Math.cos(az) * c, y, Math.sin(az) * c);
    return shape.back ? shape.back(d, d).normalize() : d;
  };
  const p = new THREE.Vector3(), q = new THREE.Vector3(), n0 = nodes.length, sites: THREE.Vector3[] = [];
  for (let k = 0; k < K; k++) {
    const phi = bottom + step * k;
    // as wide as the way to the next and a quarter more, so each laps the one behind it
    const way = shape.place(at(phi, back), 1, 0, p).distanceTo(shape.place(at(phi + (k + 1 < K ? step : -step), back), 1, 0, q));
    const a = 0.64 * way, r = Math.sqrt(a * thin), f = a / thin, pitch = Math.asin(Math.min(0.5, rise / (2 * a)));
    // (the bands toward either end reach less far round)
    const reach = half * (0.8 + 0.2 * Math.cos(phi));
    for (let j = 0; j <= M; j++) nodes.push(on(at(phi, back + reach * ((2 * j) / M - 1)), rise * 0.55));
    for (let j = 0; j < M; j++) ribs.push({ a: n0 + k * (M + 1) + j, b: n0 + k * (M + 1) + j + 1, r: r * (j === 0 ? 0.4 : 1), r2: r * (j === M - 1 ? 0.4 : 1), f, whole: true, pitch, seg: 3, l: -1, q: -1, cut: false });
    if (k > 0) for (const j of rails) ribs.push({ a: n0 + (k - 1) * (M + 1) + j, b: n0 + k * (M + 1) + j, r: R.rib * 0.85, whole: true, seg: 3, l: -1, q: -1, cut: false });
    if (k + 1 < K) for (const o of [0, 0.4, -0.4, 0.8, -0.8]) sites.push(at(phi + step / 2, back + Math.PI + o));
  }
  const close = (k: number, up: number, tail: boolean) => {
    nodes.push({ ...on(at((up * Math.PI) / 2, 0), tail ? R.reach * (0.6 + 0.6 * rand()) : 0), tip: tail });
    for (const j of rails) ribs.push({ a: n0 + k * (M + 1) + j, b: nodes.length - 1, r: R.rib * 0.85, l: -1, q: -1, cut: false });
  };
  if (!(R.form.open > 0)) close(K - 1, 1, false);
  if (!R.form.base) close(0, -1, R.reach > 0);
  return sites;
}

/**
 * The walls that divide a wound body into chambers, as a nautilus's are divided. They stand in the narrow part of
 * it, the same turn apart, so each chamber is the shape of the last and larger; the wide end is left whole, for
 * whatever lives there. A wall is a ring round the tube and a wheel of flat spokes to its middle. One thread runs
 * through the middles of all of them.
 */
function septate(R: Recipe, shape: ReturnType<typeof former>, nodes: Node[], ribs: Rib[]) {
  const K = Math.round(R.septa!), M = 12, p = new THREE.Vector3();
  // (which way from the middle a point of the wall lies that stands so far along the tube)
  const along = (u: number) => {
    let lo = 0, hi = 0.9999;
    for (let i = 0; i < 40; i++) { const y = (lo + hi) / 2, c2 = y * y, s2 = 1 - c2; if (y * Math.pow(c2 * c2 + s2 * s2, -0.25) < Math.abs(u)) lo = y; else hi = y; }
    return Math.sign(u) * lo;
  };
  const mids: THREE.Vector3[] = [], first: number[] = [];
  for (let k = 0; k < K; k++) {
    const y = along(-0.9 + (1.22 * (k + 0.5)) / K), c = Math.sqrt(1 - y * y), mid = new THREE.Vector3();
    first.push(nodes.length);
    for (let j = 0; j < M; j++) {
      const az = (j / M) * 6.283185 + k * 0.4;
      nodes.push(on(new THREE.Vector3(Math.cos(az) * c, y, Math.sin(az) * c)));
      mid.add(shape.place(nodes[nodes.length - 1].dir, 1, 0, p));
    }
    mids.push(mid.divideScalar(M));
    for (let j = 0; j < M; j++) ribs.push({ a: first[k] + j, b: first[k] + ((j + 1) % M), r: R.rib * 1.5, l: 0, q: 0, cut: false });
    nodes.push({ ...on(nodes[first[k]].dir.clone()), at: mids[k] });
  }
  for (let k = 0; k < K; k++) {
    const hub = first[k] + M, face = mids[Math.min(K - 1, k + 1)].clone().sub(mids[Math.max(0, k - 1)]).normalize();
    for (let j = 0; j < M; j += 2) ribs.push({ a: first[k] + j, b: hub, r: R.rib * 0.85, r2: R.rib * 0.6, f: 2.4, face, whole: true, seg: 3, l: -1, q: -1, cut: false });
    if (k > 0) ribs.push({ a: first[k - 1] + M, b: hub, r: R.rib * 0.9, whole: true, seg: 2, l: -1, q: -1, cut: false });
  }
}

/**
 * Veined sails, as an insect's wings are veined. Each stands from a junction of the wall, a golden angle round from
 * the last and a little further up the body, so no two face one way and none is the mirror of another. A sail is a
 * sheet bent across its width, turned along its length and let droop. Five veins run its length from the one root to
 * the one tip: the foremost is its leading edge and the heaviest, the hindmost its trailing edge. Cross veins tie
 * each to the next: far apart near the root and close toward the tip, so its cells are smaller there, as a
 * dragonfly's are. Every vein tapers. One sail is longer than the rest.
 */
function winged(R: Recipe, rand: Rand, shape: ReturnType<typeof former>, nodes: Node[], ribs: Rib[], outerNodes: number) {
  const W = Math.max(1, Math.round(R.wings!)), span = R.span ?? 1.5, V = Math.max(3, Math.round(R.veins ?? 5)), Mx = 9, veins = V === 5 ? [-0.92, -0.45, 0.02, 0.5, 0.92] : Array.from({ length: V }, (_, j) => -0.92 + (1.84 * j) / (V - 1));
  const up = new THREE.Vector3(0, 1, 0), unit = (x: number) => Math.min(1, Math.max(0, x));
  for (let w = 0; w < W; w++) {
    const az = w * 2.399963 + rand() * 0.5, y = W === 1 ? 0 : -0.4 + (0.8 * w) / (W - 1) + (rand() - 0.5) * 0.1, c0 = Math.sqrt(1 - y * y);
    const want = new THREE.Vector3(Math.cos(az) * c0, y, Math.sin(az) * c0);
    let root = -1, best = -2;
    for (let i = 0; i < outerNodes; i++) {
      const nd = nodes[i];
      if (nd.gone || nd.tip || nd.deg < 3 || nd.s !== 1) continue;
      const c = nd.dir.dot(want);
      if (c > best) { best = c; root = i; }
    }
    if (root < 0) continue;
    const from = shape.place(nodes[root].dir, 1, 0, new THREE.Vector3()), out = facing(shape, nodes[root].dir, new THREE.Vector3());
    // along it, across it, and through it
    const el = -0.35 + (0.7 * w) / Math.max(1, W - 1) + (rand() - 0.5) * 0.25;
    const s = out.clone().multiplyScalar(Math.cos(el)).addScaledVector(up, Math.sin(el)).normalize();
    const flat = up.clone().addScaledVector(s, -s.dot(up)).normalize(), lean = (rand() - 0.5) * 1.2 + 0.3;
    const c = flat.clone().multiplyScalar(Math.cos(lean)).addScaledVector(new THREE.Vector3().crossVectors(s, flat), Math.sin(lean)).normalize(), n = new THREE.Vector3().crossVectors(s, c);
    const L = span * (0.82 + 0.3 * rand()) * (w === 1 ? 1.2 : 1), wide = L * (0.24 + 0.1 * rand());
    const bow = L * (0.6 + 0.8 * rand()), cup = rand() < 0.5 ? 1 : -1, turn = ((rand() - 0.5) * 1.2 + (R.furl ?? 0)) / L, droop = ((rand() - 0.4) * 0.5) / L;
    const chord = (x: number) => { const u = unit(x / L); return wide * Math.pow(Math.sin(Math.PI * u), 0.7) * (1 + 0.45 * u) * (1 - 0.35 * u * u * u); };
    const swept = (x: number) => wide * 0.45 * Math.pow(unit(x / L), 1.5);
    const put = (x: number, v: number) => {
      const an = v / bow, y0 = Math.sin(an) * bow, z0 = (bow - Math.cos(an) * bow) * cup + droop * x * x, A = turn * x;
      return from.clone().addScaledVector(s, x).addScaledVector(c, y0 * Math.cos(A) - z0 * Math.sin(A)).addScaledVector(n, y0 * Math.sin(A) + z0 * Math.cos(A));
    };
    const at = (m: number) => L * Math.pow(m / Mx, 0.85), heavy = (m: number, j: number) => R.rib * (1.3 - 0.85 * (m / Mx)) * (j === V - 1 ? 1.25 : j === 0 ? 0.9 : 1);
    const tip = nodes.length;
    nodes.push({ ...on(nodes[root].dir.clone()), at: put(L, swept(L)) });
    const ids: number[][] = [];
    for (let j = 0; j < V; j++) {
      ids.push([root]);
      for (let m = 1; m < Mx; m++) { ids[j].push(nodes.length); nodes.push({ ...on(nodes[root].dir.clone()), at: put(at(m), swept(at(m)) + veins[j] * chord(at(m))) }); }
      ids[j].push(tip);
      for (let m = 0; m < Mx; m++) ribs.push({ a: ids[j][m], b: ids[j][m + 1], r: heavy(m, j), r2: heavy(m + 1, j), whole: true, seg: 3, l: -1, q: -1, cut: false });
    }
    for (let j = 0; j + 1 < V; j++) for (let m = 1; m < Mx; m++) if ((m + j) % 2 === 0 || m > Mx * 0.55) ribs.push({ a: ids[j][m], b: ids[j + 1][m], r: R.rib * 0.55, whole: true, seg: 2, l: -1, q: -1, cut: false });
  }
}

/**
 * Its horns (see `Recipe.horns`): each leaves an end of the body along the body's length, leaning to its own side,
 * bows out that way and comes back in toward its end. Gives back the junctions of each, its root first.
 */
function horned(R: Recipe, rand: Rand, shape: ReturnType<typeof former>, nodes: Node[], ribs: Rib[], outerNodes: number, mirror: number): number[][] {
  const K = Math.max(1, Math.round(R.horns!)), taken = new Set<number>(), all: number[][] = [], M = 20;
  const axis = new THREE.Vector3(), side = new THREE.Vector3(), pole = new THREE.Vector3();
  let fellow: number[] | null = null;
  for (let k = 0; k < K; k++) {
    // (each has chances of its own, all drawn before it is made; on a mirrored body the second of a pair is made as the first was, so far as it is mirrored)
    let ch = Array.from({ length: 8 }, () => rand());
    if (mirror > 0 && k % 2 === 1 && fellow) ch = ch.map((x, i) => x + (fellow![i] - x) * mirror);
    if (k % 2 === 0) fellow = ch;
    const low = Math.floor(k / 2) % 2 === 1, z = k % 2 ? -1 : 1, y = (low ? -1 : 1) * (0.86 + 0.1 * ch[1]), c0 = Math.sqrt(1 - y * y);
    // (unmirrored, they stand a golden angle round from one another; mirrored, one to each side of the glass)
    const az = mirror > 0 ? z * (1.0 + 0.5 * ch[0]) : k * 2.399963 + ch[0] * 0.8, want = new THREE.Vector3(Math.cos(az) * c0, y, Math.sin(az) * c0);
    let root = -1, best = -2;
    for (let i = 0; i < outerNodes; i++) {
      const nd = nodes[i];
      if (nd.gone || nd.tip || nd.deg < 3 || nd.s !== 1 || taken.has(i)) continue;
      const c = nd.dir.dot(want);
      if (c > best) { best = c; root = i; }
    }
    if (root < 0) continue;
    taken.add(root);
    const p = shape.place(nodes[root].dir, 1, 0, new THREE.Vector3()), head = facing(shape, nodes[root].dir, new THREE.Vector3());
    pole.set(0, low ? -1 : 1, 0);
    // the side it bows out to: away from the body's length, on its own side
    side.copy(p).setY(0);
    if (side.lengthSq() < 1e-4) side.set(Math.cos(az), 0, Math.sin(az));
    side.normalize();
    axis.crossVectors(pole, side).normalize();
    // (it leaves along the body's length, leaning out a little; bows out; and from a third of the way turns back in, more and more)
    head.lerp(pole, 0.7).addScaledVector(side, 0.35 + 0.3 * ch[2]).normalize();
    const long = (0.55 + 0.45 * ch[3]) * (0.7 + R.reach * 0.9) * (R.horn ?? 1), bow = 0.9 + 0.7 * ch[4], back = 2.2 + 1.4 * ch[5];
    const thin = R.rib * 0.28, heavy = (m: number) => Math.max(thin, R.rib * 1.2 * Math.pow(1 - m / M, 2));
    const ids = [root];
    for (let m = 1; m <= M; m++) {
      const t = m / M;
      head.applyAxisAngle(axis, (t < 0.3 ? bow : -back * (0.4 + 1.2 * (t - 0.3))) / M).normalize();
      p.addScaledVector(head, long / M);
      nodes.push({ ...on(nodes[root].dir.clone()), at: p.clone(), late: true });
      ribs.push({ a: ids[m - 1], b: nodes.length - 1, r: heavy(m - 1), r2: heavy(m), whole: true, seg: 1, l: -1, q: -1, cut: false });
      ids.push(nodes.length - 1);
    }
    nodes[nodes.length - 1].tip = true;
    all.push(ids);
  }
  return all;
}

/**
 * Threads hanging from its lower side (see `Recipe.strings`): each leaves the wall squarely and falls away, wandering
 * from side to side as it goes; it is hair-thin the whole way, thinner still toward its end, and its end is rolled up.
 * Gives back the junctions of each, its root first.
 */
function strung(R: Recipe, rand: Rand, shape: ReturnType<typeof former>, nodes: Node[], ribs: Rib[], outerNodes: number): number[][] {
  const K = Math.max(1, Math.round(R.strings!)), taken = new Set<number>(), all: number[][] = [], M = 22;
  const down = new THREE.Vector3(0, -1, 0), axis = new THREE.Vector3();
  for (let k = 0; k < K; k++) {
    // (each has chances of its own, all drawn before it is made: so one more thread is one more, and the others hang as they did)
    const ch = Array.from({ length: 8 }, () => rand());
    const az = k * 2.399963 + ch[0] * 0.6, y = -0.45 - 0.5 * ch[1], c0 = Math.sqrt(1 - y * y), want = new THREE.Vector3(Math.cos(az) * c0, y, Math.sin(az) * c0);
    const long = (0.7 + 1.5 * ch[2] * ch[2]) * (0.8 + R.reach * 0.8), swing = (ch[3] - 0.5) * 2, roll = 0.32 + 0.2 * ch[4], sway = 1.2 + 1.6 * ch[5], ph = ch[6] * 6.283;
    let root = -1, best = -2;
    for (let i = 0; i < outerNodes; i++) {
      const nd = nodes[i];
      if (nd.gone || nd.tip || nd.deg < 3 || nd.s !== 1 || taken.has(i)) continue;
      const c = nd.dir.dot(want);
      if (c > best) { best = c; root = i; }
    }
    if (root < 0) continue;
    taken.add(root);
    const p = shape.place(nodes[root].dir, 1, 0, new THREE.Vector3()), head = facing(shape, nodes[root].dir, new THREE.Vector3());
    axis.crossVectors(head, down);
    if (axis.lengthSq() < 1e-4) axis.set(1, 0, 0);
    axis.normalize();
    // (it hangs: it leaves the wall already falling)
    head.addScaledVector(down, 0.9).normalize();
    const thin = R.rib * 0.3, heavy = (m: number) => Math.max(thin, R.rib * 0.55 * (1 - 0.6 * Math.sqrt(m / M)));
    const ids = [root], curled = Math.round(M * 0.72);
    for (let m = 1; m <= M; m++) {
      // (it falls, wanders from side to side, and for its last quarter is rolled up, each turn tighter than the last)
      head.addScaledVector(down, 0.22).addScaledVector(axis, 0.26 * Math.sin(ph + (sway * 6.283 * m) / M) + swing * 0.05).normalize();
      if (m > curled) head.applyAxisAngle(axis, -roll * (1 + (m - curled) * 0.12));
      p.addScaledVector(head, (long / M) * (m > curled ? Math.pow(0.86, m - curled) : 1));
      nodes.push({ ...on(nodes[root].dir.clone()), at: p.clone(), late: true });
      ribs.push({ a: ids[m - 1], b: nodes.length - 1, r: heavy(m - 1), r2: heavy(m), whole: true, seg: 1, l: -1, q: -1, cut: false });
      ids.push(nodes.length - 1);
    }
    nodes[nodes.length - 1].tip = true;
    all.push(ids);
  }
  return all;
}

/** One crest, once its rays are laid: what the sheet between them is hung on. */
interface Crest {
  /** a place of the crest's own flat plan, where it stands in the body */
  put: (x: number, y: number, out: THREE.Vector3) => THREE.Vector3;
  /**
   * each ray, from the crest's root out to its own end: the angle it runs at so far out (below a fork, that of the ray
   * it parts from there), how far out it is on its own, how long it is, how far along it the sheet reaches, and its
   * junctions with how far out each stands
   */
  rays: { at: (rho: number) => number; own: number; long: number; web: number; ids: number[]; out: number[] }[];
  /** where each ray ends, before any roll, and the way it is going there: in order across the crest */
  rim: { at: THREE.Vector3; way: THREE.Vector3 }[];
  long: number;
  bend: number;
  dir: THREE.Vector3;
  /** the side of the sheet that is its face */
  n: THREE.Vector3;
  root: number;
}

/**
 * The rays of its crests (see `Recipe.crests`). A crest is laid out flat, as a fan is, and then stood in the body:
 * cupped a little, and ruffled toward its free edge, where a thing that grows at its edge has more edge than it has
 * room for. A few rays leave its root and fork as they go, and fork again, as the rays of a fin do: so they are few
 * and heavy where there is little room for them, and many and fine where there is much. They are of uneven lengths,
 * the longest toward its leading side, and all bend over the same way as they go. Each is drawn out to a thread, and
 * where it is curled, its end is rolled up as a fern's is. A crest leaves the wall squarely, and is never spread so
 * wide that its outermost rays would lie back into the body.
 */
function crested(R: Recipe, rand: Rand, shape: ReturnType<typeof former>, nodes: Node[], ribs: Rib[], outerNodes: number, mirror: number): Crest[] {
  const unit = (x: number) => Math.min(1, Math.max(0, x));
  const W = Math.max(1, Math.round(R.crests!)), long0 = R.crest ?? 1, curl0 = unit(R.curl ?? 0.5), odd = unit(R.uneven ?? 0.5), wavy = unit(R.ruffle ?? 0.5);
  const up = new THREE.Vector3(0, 1, 0), crests: Crest[] = [], taken = new Set<number>();
  type Stand = { root: number; s: THREE.Vector3; c: THREE.Vector3; n: THREE.Vector3; el: number; chance: number[] };
  const stands: (Stand | null)[] = [];
  const img = (v: THREE.Vector3) => new THREE.Vector3(v.x, v.y, -v.z);
  for (let w = 0; w < W; w++) {
    // (each crest has chances of its own, all drawn before it is made: so one more crest is one more, and the others stand as they did)
    const chance = Array.from({ length: 108 }, () => rand());
    // (the first two stand above its middle and the next two below, and so on by twos: so four are an upper pair and a lower)
    const low = Math.floor(w / 2) % 2 === 1;
    const az = w * 2.399963 + chance[0] * 0.5, y = (0.3 + 0.4 * chance[1]) * (low ? -1 : 1), c0 = Math.sqrt(1 - y * y);
    const want = new THREE.Vector3(Math.cos(az) * c0, y, Math.sin(az) * c0);
    const fellow = mirror > 0 && w % 2 === 1 ? stands[w - 1] : null;
    // (mirrored, one of a pair keeps to its own side, and the other comes to stand as its image)
    // (and well to its side: so the two of a pair, and the pair above with the pair below, open in nearly the one plane, as wings do)
    if (mirror > 0 && w % 2 === 0) { const z = Math.max(Math.abs(want.z), 0.9 * mirror) * (want.z < 0 ? -1 : 1); want.set(want.x * (1 - 0.75 * mirror), want.y, z).normalize(); }
    if (fellow) want.lerp(img(nodes[fellow.root].dir), mirror).normalize();
    let root = -1, best = -2;
    for (let i = 0; i < outerNodes; i++) {
      const nd = nodes[i];
      if (nd.gone || nd.tip || nd.deg < 3 || nd.s !== 1 || taken.has(i)) continue;
      const k = nd.dir.dot(want);
      if (k > best) { best = k; root = i; }
    }
    if (root < 0) { stands.push(null); continue; }
    taken.add(root);
    // along it, across it and through it: it leaves the wall squarely, tipped a little upward (or downward, below the middle), and stands on edge
    const out = facing(shape, nodes[root].dir, new THREE.Vector3()), lift = low ? up.clone().negate() : up, rise = lift.clone().addScaledVector(out, -out.dot(lift));
    if (rise.lengthSq() < 1e-4) rise.set(1, 0, 0).addScaledVector(out, -out.x);
    rise.normalize();
    const el = 0.15 + 0.3 * chance[2], lean = (chance[3] - 0.5) * 0.9;
    const s = out.clone().multiplyScalar(Math.cos(el)).addScaledVector(rise, Math.sin(el)).normalize();
    const flat = rise.clone().addScaledVector(s, -s.dot(rise)).normalize();
    const c = flat.clone().multiplyScalar(Math.cos(lean)).addScaledVector(new THREE.Vector3().crossVectors(s, flat), Math.sin(lean)).normalize(), n = new THREE.Vector3().crossVectors(s, c);
    const st: Stand = { root, s, c, n, el, chance };
    if (fellow) {
      st.s.lerp(img(fellow.s), mirror).normalize();
      st.c.lerp(img(fellow.c), mirror); st.c.addScaledVector(st.s, -st.c.dot(st.s)).normalize();
      st.n.lerp(img(fellow.n), mirror); st.n.addScaledVector(st.s, -st.n.dot(st.s)).addScaledVector(st.c, -st.n.dot(st.c)).normalize();
      // (and is made as its fellow is, but for how unlike the two are)
      st.chance = st.chance.map((x, i) => x + (fellow.chance[i] - x) * mirror * (i < 4 ? 1 : 1 - 0.5 * odd));
      st.el += (fellow.el - st.el) * mirror;
    }
    stands.push(st);
  }
  stands.forEach((st, w) => {
    if (!st) return;
    const ch = st.chance, pool = (i: number) => ch[12 + (i % 96)], root = st.root, from = shape.place(nodes[root].dir, 1, 0, new THREE.Vector3());
    // (a ray's own lot: by which ray it is, and not by how many there are)
    const lotOf = (key: string, k: number) => { let x = 7 + k * 31; for (let i = 0; i < key.length; i++) x = (x * 131 + key.charCodeAt(i)) >>> 0; return pool(40 + (x % 56)); };
    // one of a pair is the broad one, and the other the narrow one that is curled over
    const narrow = mirror > 0 ? (w % 2 ? 1 : 0) * odd * mirror : 0;
    const L = long0 * (0.85 + 0.3 * ch[4]) * (1 - 0.22 * narrow), curl = Math.min(1.5, curl0 * (0.7 + 0.6 * ch[6]) * (1 + 1.1 * narrow));
    const bend = 0.75 * curl;
    // How far round its rays are spread. Never so far that the outermost would lie back along the wall; and one of a
    // pair keeps to its own side of the body, so the two open away from one another and do not cross over its back.
    let hi = Math.min(0.54 * (2.0 + 0.7 * ch[5]) * (1 - 0.42 * narrow), 1.4 - st.el);
    if (mirror > 0) { const side = from.z < 0 ? -1 : 1; while (hi > -0.2 && (st.s.z * Math.cos(hi + bend) + st.c.z * Math.sin(hi + bend)) * side < 0.12 * mirror) hi -= 0.03; }
    const lo = Math.max(hi - (2.0 + 0.7 * ch[5]) * (1 - 0.42 * narrow), -1.4 - st.el), fan = hi - lo;
    const F = Math.max(3, Math.round((R.fingers ?? 9) * (1 - 0.3 * narrow))), reach = unit((R.sheet ?? 0.8) * (1 - 0.3 * narrow));
    const cup = (0.14 + 0.2 * ch[7]) * (ch[8] < 0.5 ? 1 : -1) * (1 + narrow), waves = 4 + 3 * ch[9], ph = ch[10] * 6.283;
    // (ruffled: where the sheet ends its edge is, at the most, a quarter again as long as it would be flat)
    const ruffle = ((2 * Math.sqrt(0.24 * wavy)) / waves) * (0.85 + 0.3 * ch[11]), ur = 0.75;
    const swell = (u: number) => (u < ur ? (u / ur) * (u / ur) : 1 + (0.6 * (u - ur)) / ur);
    const put = (x: number, y: number, o: THREE.Vector3) => {
      const rho = Math.hypot(x, y), u = rho / L;
      return o.copy(from).addScaledVector(st.s, x).addScaledVector(st.c, y).addScaledVector(st.n, cup * rho * u + ruffle * rho * swell(u) * Math.sin(waves * Math.atan2(y, x) + ph));
    };
    // Its rays: a few from the root, each with a share of the fan of its own; then the one with the widest share forks,
    // and again, until there are rays enough. None forks more than twice.
    type Ray = { a: number[]; f: number[]; lo: number; hi: number; key: string[] };
    // (in a frame of a few great windows none forks: every ray leaves the root, as the fingers of a hand do)
    const P = (R.mesh ?? 1) >= 2 ? F : Math.max(2, Math.min(F, Math.round(F / 2.6))), cuts = [0], rays: Ray[] = [];
    for (let p = 0; p < P; p++) cuts.push(cuts[p] + 0.7 + 0.6 * pool(p));
    for (let p = 0; p < P; p++) { const a0 = lo + (fan * cuts[p]) / cuts[P], a1 = lo + (fan * cuts[p + 1]) / cuts[P]; rays.push({ a: [(a0 + a1) / 2], f: [], lo: a0, hi: a1, key: ['' + p] }); }
    for (let it = 0; rays.length < F; it++) {
      let pick = -1, wide = 0;
      rays.forEach((t, i) => { if (t.f.length < 2 && t.hi - t.lo > wide) { wide = t.hi - t.lo; pick = i; } });
      if (pick < 0) break;
      const t = rays[pick], m = t.lo + (t.hi - t.lo) * (0.4 + 0.2 * pool(8 + 2 * it));
      const at = t.f.length ? Math.max(t.f[0] + 0.14, 0.3 + 0.12 * pool(9 + 2 * it)) : 0.15 + 0.1 * pool(9 + 2 * it);
      const kid = (lo: number, hi: number, tag: string): Ray => ({ a: [...t.a, (lo + hi) / 2], f: [...t.f, at], lo, hi, key: [...t.key, t.key[t.key.length - 1] + tag] });
      rays.splice(pick, 1, kid(t.lo, m, 'a'), kid(m, t.hi, 'b'));
    }
    // (a fork opens over so much of the crest's length, and smoothly: the two leave one another as the arms of a tuning fork do)
    const span = 0.3, ease = (x: number) => { const t = unit(x); return t * t * (3 - 2 * t); };
    const angle = (t: Ray) => (rho: number) => { let a = t.a[0]; for (let k = 0; k < t.f.length; k++) a += (t.a[k + 1] - t.a[k]) * ease((rho / L - t.f[k]) / span); return a; };
    // (how many rays a stretch of one feeds: it is as heavy as that asks, and thinner the further out)
    const fed = new Map<string, number>();
    for (const t of rays) for (const k of t.key) fed.set(k, (fed.get(k) ?? 0) + 1);
    // (a crest of a few great windows is a frame, and its rays are as much the heavier: see `Recipe.mesh`)
    const coarse = Math.min(4, Math.max(1, R.mesh ?? 1)), stout = 1 + 0.5 * (coarse - 1), taper = 0.66 - 0.08 * (coarse - 1);
    const thin = R.rib * 0.3, heavy = (rho: number, long: number, k: number) => Math.max(thin, R.rib * 0.95 * stout * Math.pow(k, 0.4) * (1 - taper * Math.pow(unit(rho / long), 0.8)));
    const made = new Map<string, number>();
    const mk = (x: number, y: number) => { nodes.push({ ...on(nodes[root].dir.clone()), at: put(x, y, new THREE.Vector3()), late: true }); return nodes.length - 1; };
    const laid: Crest['rays'] = [], rim: Crest['rim'] = [];
    for (const t of rays) {
      const at = angle(t), last = t.key[t.key.length - 1], u = unit((t.a[t.a.length - 1] - lo) / fan);
      // (uneven lengths: longest a third of the way from its leading side)
      const long = L * (0.62 + 0.38 * Math.pow(Math.sin(Math.PI * unit(0.12 + 0.8 * Math.pow(u, 0.8))), 0.7)) * (0.9 + 0.2 * lotOf(last, 1));
      const own = (t.f.length ? t.f[t.f.length - 1] : 0) * L;
      // where its junctions stand: at even steps, and at each of its forks
      const stops = t.f.map((f) => f * L);
      for (let m = 1; m <= 12; m++) { const rho = (L * m) / 12; if (rho < long - 0.045 * L && !t.f.some((f) => Math.abs(f * L - rho) < 0.04 * L)) stops.push(rho); }
      stops.sort((a, b) => a - b);
      stops.push(long);
      const ids = [root], far = [0];
      let px = 0, py = 0, hx = 1, hy = 0;
      for (const rho of stops) {
        const d = t.f.filter((f) => f * L < rho - 1e-9).length, key = t.key[d] + '@' + Math.round(rho * 1e5), a = at(rho) + bend * Math.pow(rho / L, 3), x = rho * Math.cos(a), y = rho * Math.sin(a);
        let id = made.get(key);
        if (id === undefined) {
          id = mk(x, y);
          made.set(key, id);
          const k = fed.get(t.key[d])!, of = k > 1 ? L : long;
          ribs.push({ a: ids[ids.length - 1], b: id, r: heavy(far[far.length - 1], of, k), r2: heavy(rho, of, k), seg: 1, l: -1, q: -1, cut: false });
        }
        ids.push(id); far.push(rho);
        hx = x - px; hy = y - py; px = x; py = y;
      }
      {
        const tip = nodes[ids[ids.length - 1]].at!, was = ids.length > 2 ? nodes[ids[ids.length - 2]].at! : from;
        rim.push({ at: tip.clone(), way: tip.clone().sub(was).normalize() });
      }
      // its end rolled up
      let end = ids[ids.length - 1];
      if (curl > 0.15) {
        // (the roll is fine work: laid after the ribs, so that it stays a roll and is not filled in)
        let turn = Math.atan2(hy, hx), step = 0.06 * L * (0.7 + 0.5 * curl);
        for (let i = 0; i < 8; i++) {
          turn += 0.55 + 0.25 * curl; px += step * Math.cos(turn); py += step * Math.sin(turn); step *= 0.88;
          const id = mk(px, py);
          ribs.push({ a: end, b: id, r: thin, whole: true, seg: 1, fine: true, l: -1, q: -1, cut: false });
          end = id;
        }
      }
      nodes[end].tip = true;
      laid.push({ at, own, long, web: reach > 0.02 ? long * reach * (0.85 + 0.2 * lotOf(last, 2)) : 0, ids, out: far });
    }
    crests.push({ put, rays: laid, rim, long: L, bend, dir: nodes[root].dir, n: st.n, root });
  });
  return crests;
}

/** How far a point of the wall moves for each unit it is lifted off it: the form is drawn out more one way than another. */
function lifts(shape: ReturnType<typeof former>, d: THREE.Vector3) {
  return Math.max(0.05, shape.place(d, 1, 0.1, new THREE.Vector3()).distanceTo(shape.place(d, 1, 0, new THREE.Vector3())) / 0.1);
}

/**
 * A cage of blades. Each is a thin fin standing on edge round the body, its inner edge on the wall and its outer one
 * free: taller at the waist than toward the ends, and closer together toward one end than the other. They are rings
 * that all lean one way, or, by the recipe, one fin or two wound the whole length. Two wires wound opposite ways
 * run over their tips and a keel under them, so every blade is held in three places, and the three come together at
 * either end. Gives back places in the gaps between blades, which stand for cells to whatever lives inside.
 */
function bladed(R: Recipe, rand: Rand, shape: ReturnType<typeof former>, nodes: Node[], ribs: Rib[]): THREE.Vector3[] {
  const K = Math.max(6, Math.round(R.rows ?? 18)), M = 24, starts = Math.max(0, Math.min(2, Math.round(R.helix ?? 0)));
  const top = 1.26, bottom = -1.26, step = (top - bottom) / (K - 1);
  const thin = Math.max(R.rib * 0.56, 0.011), tall = Math.max(0.05, R.reach), lean = rand() * 6.283, tilt = starts ? 0 : 0.12 + 0.2 * rand(), a0 = rand() * 6.283;
  const at = (phi: number, az: number) => {
    const y = Math.sin(Math.max(-1.45, Math.min(1.45, phi))), c = Math.sqrt(Math.max(0, 1 - y * y));
    const d = new THREE.Vector3(Math.cos(az) * c, y, Math.sin(az) * c);
    return shape.back ? shape.back(d, d).normalize() : d;
  };
  // where blade k stands at a place round the body: closer toward one end, leaning, or winding on to the next
  const level = (k: number) => { const u = k / (K - 1); return bottom + (top - bottom) * (u + 0.5 * R.grade * u * (1 - u)); };
  const turn = (az: number) => { const t = (az / 6.283185) % 1; return t < 0 ? t + 1 : t; };
  const phiAt = (k: number, az: number) => starts ? Math.min(top, level(k) + step * starts * turn(az)) : level(k) + tilt * Math.cos(level(k)) * Math.cos(az - lean);
  const high = (phi: number) => tall * (0.4 + 0.6 * Math.pow(Math.max(0, Math.cos(phi)), 0.8));
  const n0 = nodes.length, sites: THREE.Vector3[] = [];
  for (let k = 0; k < K; k++) {
    for (let j = 0; j < M; j++) {
      const az = (j / M) * 6.283185, phi = phiAt(k, az), d = at(phi, az);
      nodes.push(on(d, high(phi) / 2 / lifts(shape, d)));
    }
    for (let j = 0; j < M; j++) {
      // (wound, the end of one turn runs on into the start of the next but `starts`)
      const next = j + 1 < M ? n0 + k * M + j + 1 : starts ? (k + starts < K ? n0 + (k + starts) * M : -1) : n0 + k * M;
      if (next < 0) continue;
      const a = high(phiAt(k, ((j + 0.5) / M) * 6.283185)) / 2;
      ribs.push({ a: n0 + k * M + j, b: next, r: Math.sqrt(a * thin), f: a / thin, whole: true, pitch: Math.PI / 2, seg: 2, l: -1, q: -1, cut: false });
    }
    if (k + 1 < K) for (let i = 0; i < 5; i++) sites.push(at((level(k) + level(k + 1)) / 2, ((i + 0.5 * (k % 2)) / 5) * 6.283185));
  }
  // the two wires over the tips, the keel under them, and the two ends they come together at
  const foot = nodes.length;
  nodes.push(on(at(-Math.PI / 2, 0)), on(at(Math.PI / 2, 0)));
  const run = (az: (k: number) => number, up: number, r: number) => {
    let last = foot;
    for (let k = 0; k < K; k++) {
      const phi = phiAt(k, az(k)), d = at(phi, az(k));
      nodes.push(on(d, (up * high(phi)) / lifts(shape, d)));
      ribs.push({ a: last, b: nodes.length - 1, r, whole: true, seg: 4, l: -1, q: -1, cut: false });
      last = nodes.length - 1;
    }
    ribs.push({ a: last, b: foot + 1, r, whole: true, seg: 4, l: -1, q: -1, cut: false });
  };
  for (const w of [1, -1]) run((k) => a0 + w * 6.283185 * 1.6 * (k / (K - 1)), 0.96, R.rib * 0.85);
  run(() => a0 + 2.1, 0, R.rib * 0.95);
  sites.push(at(Math.PI / 2, 0), at(-Math.PI / 2, 0));
  return sites;
}

/**
 * A pleated wall, folded as a fan is. Each fold is a ridge that goes round the body: two flat strips leaned
 * against one another like a roof, meeting at the top. Fold after fold along the body's length, the same turn apart,
 * so on a wound body each is the shape of the last and larger: the ribs of an ammonite. They are deepest on its outer
 * side and shallow toward its inner side, which is left open; a lip runs down either edge of the opening, up over
 * each fold and down into each valley, and ties them all. On the outer side, where a fold is wide enough for it, the
 * two strips of one valley stop a little short of meeting, and a slit of light shows down it. Gives back places
 * along the open side, which stand for cells to whatever lives inside.
 */
function pleated(R: Recipe, shape: ReturnType<typeof former>, nodes: Node[], ribs: Rib[]): THREE.Vector3[] {
  const K = Math.max(8, Math.round(R.rows ?? 40)), M = 10, A = Math.PI * Math.min(0.92, Math.max(0.45, R.cover ?? 0.68));
  const thin = R.rib * 0.6, deep = 1.05, u0 = -0.9, u1 = 0.9, du = (u1 - u0) / K;
  // (which way from the middle a point of the wall lies that stands so far along the body: a wound one is a tube with rounded ends)
  const along = (u: number) => {
    if (!R.form.coil) return Math.max(-0.98, Math.min(0.98, u));
    let lo = 0, hi = 0.9999;
    for (let i = 0; i < 40; i++) { const y = (lo + hi) / 2, c2 = y * y, s2 = 1 - c2; if (y * Math.pow(c2 * c2 + s2 * s2, -0.25) < Math.abs(u)) lo = y; else hi = y; }
    return Math.sign(u) * lo;
  };
  const dir = (u: number, az: number) => { const y = along(u), c = Math.sqrt(1 - y * y); return new THREE.Vector3(Math.cos(az) * c, y, Math.sin(az) * c); };
  const p = new THREE.Vector3(), q = new THREE.Vector3();
  const fix = (d: THREE.Vector3) => Math.min(1.3, Math.max(0.55, Math.pow(shape.scale(d), 0.75)));
  // A place so far along the body and so far round, stood `h` off the wall: straight out from the body's middle
  // line, not from its middle point. On a wound body the second would carry it along the tube more than off it,
  // and the folds would lie across one another.
  const raised = (u: number, az: number, h: number): Node => {
    const d = dir(u, az);
    if (!h) return on(d);
    const r0 = shape.radius(d), v = d.y * r0, c = Math.sqrt(1 - d.y * d.y) * r0;
    const out = (rho: number) => { const rr = Math.hypot(v, rho); return { d: new THREE.Vector3((Math.cos(az) * rho) / rr, v / rr, (Math.sin(az) * rho) / rr), rr }; };
    const t = out(c + 0.05), per = Math.max(0.05, shape.put(d, r0, p).distanceTo(shape.put(t.d, t.rr, q)) / 0.05);
    const w = out(c + h / per);
    return on(w.d, w.rr - shape.radius(w.d));
  };
  const lips: number[][] = [[], []], sites: THREE.Vector3[] = [];
  for (let k = 0; k < K; k++) {
    const uc = u0 + (k + 0.5) * du;
    // how far apart two folds are here, and so how high this one stands, at each place round the body
    const wide: number[] = [], tall: number[] = [];
    for (let j = 0; j <= M; j++) {
      const az = -A + (2 * A * j) / M;
      wide.push(shape.place(dir(uc - du / 2, az), 1, 0, p).distanceTo(shape.place(dir(uc + du / 2, az), 1, 0, q)));
      tall.push(deep * wide[j] * (0.45 + 0.55 * Math.max(0, Math.cos(az))));
    }
    for (const side of [-1, 1]) {
      const first = nodes.length;
      for (let j = 0; j <= M; j++) {
        const az = -A + (2 * A * j) / M, P = wide[j], H = tall[j], len = Math.hypot(P / 2, H);
        // (a slit down the valley, on the outer side, where the fold is wide enough to hold one: the strip stops short of the valley's floor)
        const slit = Math.abs(az) < 1.35 && len > 0.07 ? 0.022 : -0.012, part = slit / len;
        nodes.push(raised(uc + side * du * (0.25 - 0.25 * part), az, H * (0.5 + 0.5 * part)));
      }
      for (let j = 0; j < M; j++) {
        const az = -A + (2 * A * (j + 0.5)) / M, P = (wide[j] + wide[j + 1]) / 2, H = (tall[j] + tall[j + 1]) / 2, len = Math.hypot(P / 2, H);
        const slit = Math.abs(az) < 1.35 && len > 0.07 ? 0.022 : -0.012, a = Math.max(thin, (len - slit) / 2), k2 = fix(dir(uc, az)), t = thin * k2;
        ribs.push({ a: first + j, b: first + j + 1, r: Math.sqrt(a * t) / k2, f: a / t, whole: true, arc: true, pitch: side * Math.atan2(H, P / 2), seg: 2, l: -1, q: -1, cut: false });
      }
    }
    // the lip: over the top of the fold and down into the valley beyond it, down either edge of the opening
    [-1, 1].forEach((e, i) => {
      const az = e * (A + 0.03), H = tall[e < 0 ? 0 : M];
      for (const [u, h] of [[uc - du / 2, 0], [uc, H]] as const) { nodes.push(raised(u, az, h)); lips[i].push(nodes.length - 1); }
      if (k === K - 1) { const d = dir(uc + du / 2, az); nodes.push(on(d)); lips[i].push(nodes.length - 1); }
    });
    if (k % 2 === 0) for (const az of [Math.PI, 2.5, -2.5]) sites.push(dir(uc, az));
  }
  for (const lip of lips) for (let i = 0; i + 1 < lip.length; i++) ribs.push({ a: lip[i], b: lip[i + 1], r: R.rib * 1.25, whole: true, arc: true, seg: 2, l: -1, q: -1, cut: false });
  // and a hoop at either end, from one lip round to the other
  for (const [u, i] of [[u0, 0], [u1, lips[0].length - 1]] as const) {
    let last = lips[0][i];
    for (let j = 1; j < M; j++) { nodes.push(on(dir(u, -A + (2 * A * j) / M))); ribs.push({ a: last, b: nodes.length - 1, r: R.rib * 1.2, whole: true, arc: true, seg: 2, l: -1, q: -1, cut: false }); last = nodes.length - 1; }
    ribs.push({ a: last, b: lips[1][i], r: R.rib * 1.2, whole: true, arc: true, seg: 2, l: -1, q: -1, cut: false });
  }
  return sites;
}

/** A place on one lid of a pillbox: so far out from its middle (0 to 1), so far round, on the upper lid or the lower. */
function lid(R: Recipe, out: number, az: number, up: number) {
  const e = 2 + 4 * (R.form.drum ?? 0);
  return new THREE.Vector3(out * Math.cos(az), up * Math.pow(Math.max(0, 1 - Math.pow(out, e)), 1 / e), out * Math.sin(az)).normalize();
}

/** The cells of a diatom's two lids and of the belt between them (see `Recipe.valves`). */
function valved(R: Recipe, rand: Rand): THREE.Vector3[] {
  const N = Math.max(21, Math.round(R.valves!)), turn = rand() * 6.283, sites: THREE.Vector3[] = [];
  for (const up of [1, -1]) for (let i = 0; i < N; i++) sites.push(lid(R, 0.9 * Math.sqrt(i / N) * (1 + (rand() - 0.5) * 0.02), i * 2.399963 + turn + (up < 0 ? 2.399963 : 0), up));
  for (const y of [0.2, -0.2]) for (let j = 0; j < 34; j++) { const az = ((j + (y < 0 ? 0.5 : 0)) / 34) * 6.283185 + (rand() - 0.5) * 0.03; sites.push(new THREE.Vector3(Math.cos(az), y, Math.sin(az)).normalize()); }
  return sites;
}

/**
 * What a diatom's lids carry besides their cells. Its lace is heavier and lighter in rings out from the middle of
 * each lid. Thirteen ribs sweep from a ring at the middle to the shoulder, turning a little as they go; a rib runs
 * round the shoulder; and from that, twenty-one spines stand out.
 */
function valveRibs(R: Recipe, rand: Rand, shape: ReturnType<typeof former>, nodes: Node[], ribs: Rib[], outerRibs: number) {
  const e = 2 + 4 * (R.form.drum ?? 0), waves = 11 + 8 * rand(), ph = rand() * 6.283, mid = new THREE.Vector3();
  for (let i = 0; i < outerRibs; i++) {
    const rib = ribs[i];
    if (rib.cut) continue;
    mid.addVectors(nodes[rib.a].dir, nodes[rib.b].dir).normalize();
    if (Math.abs(mid.y) < 0.45) { rib.r *= 1.15; continue; }
    const t = Math.sqrt(1 - mid.y * mid.y) / Math.abs(mid.y), out = t * Math.pow(1 + Math.pow(t, e), -1 / e);
    rib.r *= 1 + 0.38 * Math.sin(out * waves + ph);
  }
  const loop = (ids: number[], r: number) => ids.forEach((a, i) => ribs.push({ a, b: ids[(i + 1) % ids.length], r, whole: true, seg: 2, l: -1, q: -1, cut: false }));
  for (const up of [1, -1]) {
    const a0 = rand() * 6.283, ring: number[] = [], shoulder: number[] = [];
    for (let k = 0; k < 14; k++) { nodes.push(on(lid(R, 0.13, (k / 14) * 6.283185, up), 0.012)); ring.push(nodes.length - 1); }
    loop(ring, R.rib * 1.15);
    for (let k = 0; k < 63; k++) { nodes.push(on(lid(R, 0.93, (k / 63) * 6.283185, up))); shoulder.push(nodes.length - 1); }
    loop(shoulder, R.rib * 1.3);
    for (let c = 0; c < 13; c++) {
      let last = -1;
      for (let k = 0; k <= 6; k++) {
        const out = 0.13 + (0.93 - 0.13) * (k / 6), d = lid(R, out, a0 + (c / 13) * 6.283185 + up * 0.55 * out, up);
        nodes.push(on(d, 0.012));
        if (last >= 0) ribs.push({ a: last, b: nodes.length - 1, r: R.rib * 1.4, whole: true, seg: 3, l: -1, q: -1, cut: false });
        last = nodes.length - 1;
      }
    }
    for (let k = 0; k < 21; k++) {
      const root = shoulder[k * 3], az = ((k * 3) / 63) * 6.283185 + 0.06, d = lid(R, 0.86, az, up);
      nodes.push({ ...on(d, (R.reach * (0.45 + 0.55 * rand())) / lifts(shape, d)), tip: true, deg: 1 });
      ribs.push({ a: root, b: nodes.length - 1, r: R.rib * 1.15, l: -1, q: -1, cut: false });
    }
  }
}

/**
 * The cells of a sand dollar (see `Recipe.petals`): sown in one part of the round and repeated in the others, so
 * the wall is the same from each. Before any are sown, the cells of its petals are laid, small and in two rows along
 * each part of its upper side; and between the parts, the cells of a slot, on its upper side and its sole alike, with
 * a ring of cells about each to give the slot its shape. The rest are kept apart by how far they truly lie from one
 * another on the wall, wider apart on the sole. Gives back the cells, which of them make up each slot, which are the
 * pores of its petals, and the way the first petal lies.
 */
function rayed(R: Recipe, rand: Rand, shape: ReturnType<typeof former>) {
  const P = Math.max(3, Math.round(R.petals!)), part = 6.283185 / P, first = R.form.lobes === P ? -((R.seed % 97) * 0.37) / P : rand() * 6.283;
  const face = (out: number, az: number, up: number) => new THREE.Vector3(out * Math.cos(az), up * Math.sqrt(Math.max(0, 1 - out * out)), out * Math.sin(az));
  // (a place so far along a line from the middle, and so far to one side of it)
  const beside = (along: number, off: number, az: number, up: number) => face(Math.hypot(along, off), az + Math.atan2(off, along), up);
  const sites: THREE.Vector3[] = [], at: THREE.Vector3[] = [], gap: number[] = [], slots: number[][] = [], pores = new Set<number>();
  const base = Math.sqrt((2.1 * Math.PI * R.form.stretch[0] * R.form.stretch[2]) / Math.max(40, R.cells)) * 0.8;
  const add = (d: THREE.Vector3, g: number) => { sites.push(d); at.push(shape.place(d, 1, 0, new THREE.Vector3())); gap.push(g); return sites.length - 1; };
  for (let j = 0; j < P; j++) {
    const al = first + j * part;
    for (let i = 1; i <= 8; i++) { const u = i / 9, w = 0.13 * Math.sin(Math.PI * u) + 0.012; for (const sd of [-1, 1]) pores.add(add(beside(0.12 + 0.52 * u, sd * 0.45 * w, al, 1), base * 0.7)); }
    for (const up of [1, -1]) {
      const slot = [0.47, 0.56, 0.65, 0.74].map((o) => add(face(o, al + part / 2, up), base * 0.7));
      slots.push(slot);
      for (const o of [0.43, 0.52, 0.61, 0.7, 0.79]) for (const sd of [-1, 1]) add(beside(o, sd * 0.15, al + part / 2, up), base * 0.7);
      add(face(0.36, al + part / 2, up), base * 0.7); add(face(0.85, al + part / 2, up), base * 0.7);
    }
  }
  const p = new THREE.Vector3(), turned = new THREE.Vector3(), axis = new THREE.Vector3(0, 1, 0);
  for (let tries = 0; sites.length < R.cells && tries < R.cells * 60; tries++) {
    const y = rand() * 2 - 1, az = first + (rand() - 0.5) * part, c = Math.sqrt(1 - y * y), d = new THREE.Vector3(Math.cos(az) * c, y, Math.sin(az) * c);
    const g = base * (y < -0.05 ? 1.55 : 0.85 + 0.3 * c);
    let ok = true;
    for (let k = 0; k < P && ok; k++) {
      shape.place(turned.copy(d).applyAxisAngle(axis, -k * part), 1, 0, p);
      for (let i = 0; i < at.length; i++) { const m = Math.min(g, gap[i] + g * 0.35); if (at[i].distanceToSquared(p) < m * m) { ok = false; break; } }
    }
    if (ok) for (let k = 0; k < P; k++) add(d.clone().applyAxisAngle(axis, -k * part), g);
  }
  return { sites, slots, first, pores };
}

/**
 * What a sand dollar's wall carries besides its cells. Its upper side is very nearly whole: the ribs there are so
 * heavy that the cells between them close to pinholes, all but the pores of its petals and its slots, which are what
 * is seen. Its sole is left an open net. Besides: the outline of each petal, raised; a lip round each slot, and pillars from the lip on its upper side to the lip on its sole; and the
 * fringe of short spines that hangs from its edge.
 */
function rayRibs(R: Recipe, rand: Rand, shape: ReturnType<typeof former>, nodes: Node[], ribs: Rib[], outerNodes: number, outerRibs: number, slots: number[][], first: number, pores: Set<number>) {
  const P = Math.max(3, Math.round(R.petals!)), part = 6.283185 / P, mid = new THREE.Vector3();
  const face = (out: number, az: number, up: number) => new THREE.Vector3(out * Math.cos(az), up * Math.sqrt(Math.max(0, 1 - out * out)), out * Math.sin(az));
  const of = new Map<number, number>();
  slots.forEach((cells, k) => cells.forEach((c) => of.set(c, k)));
  const rims: Set<number>[] = slots.map(() => new Set());
  for (let i = 0; i < outerRibs; i++) {
    const rib = ribs[i];
    if (rib.cut) continue;
    mid.addVectors(nodes[rib.a].dir, nodes[rib.b].dir).normalize();
    const upper = Math.min(1, Math.max(0, (mid.y + 0.12) / 0.2));
    rib.r *= pores.has(rib.l) || pores.has(rib.q) ? 0.72 : 1 + (R.solid ?? 0.7) * upper + 0.3 * (1 - upper) * Math.pow(1 - mid.y * mid.y, 2);
    const k = of.get(rib.l) ?? of.get(rib.q);
    if (k !== undefined) { rib.r = R.rib * 1.5; rims[k].add(rib.a); rims[k].add(rib.b); }
  }
  for (let j = 0; j < P; j++) {
    const al = first + j * part, ends = [0, 0].map((_, i) => { nodes.push(on(face(i ? 0.68 : 0.08, al, 1), 0.01)); return nodes.length - 1; });
    for (const sd of [-1, 1]) {
      let last = ends[0];
      for (let i = 1; i < 10; i++) {
        const u = i / 10, along = 0.08 + 0.6 * u, off = sd * (0.13 * Math.sin(Math.PI * u) + 0.012);
        nodes.push(on(face(Math.hypot(along, off), al + Math.atan2(off, along), 1), 0.01));
        ribs.push({ a: last, b: nodes.length - 1, r: R.rib * 1.15, whole: true, seg: 2, l: -1, q: -1, cut: false });
        last = nodes.length - 1;
      }
      ribs.push({ a: last, b: ends[1], r: R.rib * 1.15, whole: true, seg: 2, l: -1, q: -1, cut: false });
    }
  }
  // pillars: from four places on the lip of each upper slot straight down to the lip of the slot under it
  for (let k = 0; k + 1 < slots.length; k += 2) {
    const above = [...rims[k]], below = [...rims[k + 1]];
    if (!above.length || !below.length) continue;
    for (let i = 0; i < 4; i++) {
      const a = above[Math.floor((i * above.length) / 4)], da = nodes[a].dir;
      let b = below[0], best = -2;
      for (const c of below) { const dc = nodes[c].dir, near = (da.x * dc.x + da.z * dc.z) / (Math.hypot(da.x, da.z) * Math.hypot(dc.x, dc.z) || 1) - Math.abs(Math.hypot(da.x, da.z) - Math.hypot(dc.x, dc.z)); if (near > best) { best = near; b = c; } }
      nodes.push({ ...on(da.clone()), at: shape.place(da, 1, 0, new THREE.Vector3()) }, { ...on(nodes[b].dir.clone()), at: shape.place(nodes[b].dir, 1, 0, new THREE.Vector3()) });
      ribs.push({ a: nodes.length - 2, b: nodes.length - 1, r: R.rib * 1.2, whole: true, seg: 3, l: -1, q: -1, cut: false });
    }
  }
  // the fringe
  const taken = new Set<number>();
  for (let k = 0; k < 4 * P; k++) {
    const az = first + ((k + 0.5) / (4 * P)) * 6.283185, want = new THREE.Vector3(Math.cos(az), -0.12, Math.sin(az)).normalize();
    let root = -1, best = -2;
    for (let i = 0; i < outerNodes; i++) { const nd = nodes[i]; if (nd.gone || nd.tip || nd.deg < 3 || taken.has(i)) continue; const c = nd.dir.dot(want); if (c > best) { best = c; root = i; } }
    if (root < 0) continue;
    taken.add(root);
    const d = new THREE.Vector3(Math.cos(az) * 0.9, -0.45, Math.sin(az) * 0.9).normalize();
    nodes.push({ ...on(d, (R.reach * (0.6 + 0.5 * rand())) / lifts(shape, d)), tip: true, deg: 1 });
    ribs.push({ a: root, b: nodes.length - 1, r: R.rib * 1.2, l: -1, q: -1, cut: false });
  }
}

/**
 * One cell of a net as it lies on the wall itself, flattened where it stands (as `plated` flattens a plate's): its
 * corners in order round it, the way in from each of its sides, how far its nearest side and its farthest corner are
 * from its middle; and for a place in the flattened cell, which two corners it lies between and how much of each it is.
 */
function flattened(shape: ReturnType<typeof former>, site: THREE.Vector3, corners: THREE.Vector3[]) {
  const q = new THREE.Vector3();
  const t1 = new THREE.Vector3().crossVectors(site, Math.abs(site.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize(), t2 = new THREE.Vector3().crossVectors(site, t1);
  const at = shape.place(site, 1, 0, new THREE.Vector3());
  const e1 = shape.place(q.copy(site).addScaledVector(t1, 0.03).normalize(), 1, 0, new THREE.Vector3()).sub(at).divideScalar(0.03);
  const e2 = shape.place(q.copy(site).addScaledVector(t2, 0.03).normalize(), 1, 0, new THREE.Vector3()).sub(at).divideScalar(0.03);
  const b1 = e1.clone().normalize(), b2 = e2.clone().addScaledVector(b1, -e2.dot(b1)).normalize();
  const pts = corners.map((d): [number, number] => { shape.place(d, 1, 0, q).sub(at); const x = q.dot(b1), y = q.dot(b2), k = q.length() / (Math.hypot(x, y) || 1e-9); return [x * k, y * k]; });
  const norm: [number, number][] = [];
  let inr = Infinity, far = 0;
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey) || 1e-9;
    let nx = -ey / l, ny = ex / l;
    if (a[0] * nx + a[1] * ny > 0) { nx = -nx; ny = -ny; }
    norm.push([nx, ny]);
    inr = Math.min(inr, -(a[0] * nx + a[1] * ny));
    far = Math.max(far, Math.hypot(a[0], a[1]));
  });
  const where = (x: number, y: number): [number, number, number] => {
    let best = -Infinity, bi = 0, ba = 0, bb = 0;
    for (let i = 0; i < pts.length; i++) {
      const u = pts[i], v = pts[(i + 1) % pts.length], det = u[0] * v[1] - u[1] * v[0];
      if (Math.abs(det) < 1e-12) continue;
      const al = (x * v[1] - y * v[0]) / det, be = (u[0] * y - u[1] * x) / det, fit = Math.min(al, be);
      if (fit > best) { best = fit; bi = i; ba = al; bb = be; }
    }
    return [bi, ba, bb];
  };
  return { pts, norm, inr, far, where };
}

/**
 * Where the cells of a wall stand on a body whose two sides are images of one another (see `Form.mirror`). A row of
 * them is set along the seam between its sides, as many as it has room for. The rest are parted in two: those of the
 * near side keep their places, clear of the seam; and each of the far side's goes to the image of one of the near
 * side's, whichever is nearest it, so none travels further than it must. Then the far side's are each put a little out
 * of true, since no living thing is quite the same on both its sides. Gives back where each is to stand, which cell
 * is its image (itself, on the seam), and which side it is on: 1 the near, -1 the far, 0 the seam.
 */
function imaged(sites: THREE.Vector3[], apart: (d: THREE.Vector3) => number) {
  const n = sites.length, to = sites.map((p) => p.clone()), twin = new Int32Array(n).map((_, i) => i), side = new Int8Array(n);
  // the seam: the great ring between its sides, in as many places as it has room for, closer where the cells are closer
  const N = 360, w = new Float64Array(N + 1), d = new THREE.Vector3();
  for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N) * 6.283185307; w[i + 1] = w[i] + 6.283185307 / N / (1.2 * apart(d.set(Math.sin(a), Math.cos(a), 0))); }
  let K = Math.min(n, Math.max(2, Math.round(w[N])));
  if ((n - K) % 2) K += K + 1 <= n && K < w[N] ? 1 : -1;
  const slots: THREE.Vector3[] = [];
  for (let k = 0, i = 0; k < K; k++) {
    const want = ((k + 0.5) / K) * w[N];
    while (i < N - 1 && w[i + 1] < want) i++;
    const a = ((i + (want - w[i]) / Math.max(1e-12, w[i + 1] - w[i])) / N) * 6.283185307;
    slots.push(new THREE.Vector3(Math.sin(a), Math.cos(a), 0));
  }
  // (each place on the seam takes the cell nearest it; the nearest pair first)
  const order = (x: number[], y: number[]) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
  const pairs: number[][] = [];
  slots.forEach((sl, k) => sites.forEach((p, i) => pairs.push([sl.distanceToSquared(p), k, i])));
  pairs.sort(order);
  const taken = new Uint8Array(K), set = new Uint8Array(n), seam: number[] = [];
  for (const [, k, i] of pairs) { if (taken[k] || set[i]) continue; taken[k] = 1; set[i] = 1; to[i].copy(slots[k]); seam.push(i); }
  const rest: number[] = [];
  for (let i = 0; i < n; i++) if (!set[i]) rest.push(i);
  rest.sort((x, y) => sites[y].z - sites[x].z || x - y);
  const near = rest.slice(0, rest.length >> 1), far = rest.slice(rest.length >> 1);
  // the near side's: clear of the seam, and of one another
  const clear = (p: THREE.Vector3) => {
    const z = Math.min(0.9, 0.62 * apart(p));
    if (p.z < z) { const k = Math.sqrt((1 - z * z) / Math.max(1e-9, p.x * p.x + p.y * p.y)); p.set(p.x * k, p.y * k, z); }
  };
  for (const i of near) { side[i] = 1; clear(to[i]); }
  for (let round = 0; round < 6; round++) {
    for (let x = 0; x < near.length; x++) {
      const p = to[near[x]], g = 0.82 * apart(p);
      for (const j of seam) { const l = p.distanceTo(to[j]); if (l < g && l > 1e-9) p.addScaledVector(d.copy(p).sub(to[j]), (g - l) / l); }
      for (let y = x + 1; y < near.length; y++) {
        const q = to[near[y]], l = p.distanceTo(q);
        if (l >= g || l < 1e-9) continue;
        d.copy(p).sub(q).multiplyScalar((0.5 * (g - l)) / l);
        p.add(d); q.sub(d); q.normalize();
      }
      p.normalize(); clear(p);
    }
  }
  // the far side's: each to the image of one of the near side's
  const image = near.map((i) => new THREE.Vector3(to[i].x, to[i].y, -to[i].z)), match: number[][] = [];
  far.forEach((i, x) => image.forEach((q, y) => match.push([sites[i].distanceToSquared(q), x, y])));
  match.sort(order);
  const got = new Uint8Array(far.length), used = new Uint8Array(near.length), t1 = new THREE.Vector3(), t2 = new THREE.Vector3();
  for (const [, x, y] of match) {
    if (got[x] || used[y]) continue;
    got[x] = 1; used[y] = 1;
    const i = far[x], j = near[y], q = to[i].copy(image[y]);
    twin[i] = j; twin[j] = i; side[i] = -1;
    // (out of true by a little, its own way)
    const turn = (Math.abs(Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1) * 6.283185307, by = 0.09 * apart(q);
    t1.crossVectors(q, Math.abs(q.y) < 0.9 ? d.set(0, 1, 0) : d.set(1, 0, 0)).normalize(); t2.crossVectors(q, t1);
    q.addScaledVector(t1, Math.cos(turn) * by).addScaledVector(t2, Math.sin(turn) * by).normalize();
  }
  return { to, twin, side };
}

/** How wide the ribs of a wall are webbed where they meet (the field's own measure of it: see `rasterise`). */
const webbing = (R: Recipe) => Math.max(1e-4, Math.min(R.web, R.plan === 'plates' ? 0.16 : R.plan === 'bands' || R.plan === 'blades' ? 0.3 : R.plan === 'pleats' ? 0.25 : R.plan === 'scales' ? 0.4 : 9) * R.rib);

function network(R: Recipe) {
  const rand = rng(R.seed);
  // (a steady body: see `Recipe.steady`. `run` is a part's own run of chances; `lot` is a junction's own, the same whatever is asked)
  let steady = !!R.steady;
  const run = (k: number) => (steady ? rng(R.seed * 31 + k * 7919 + 17) : rand);
  const lot = (i: number, k: number) => {
    let h = (Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(R.seed + 1, 0x85ebca6b) ^ Math.imul(k + 1, 0xc2b2ae35)) | 0;
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
  };
  // (the lots of a junction, of a rib and of a cell, for the fine work)
  let nlot = (i: number, k: number) => lot(i, k), rlot = (i: number, k: number) => lot(i, k), clot = (c: number, k: number) => lot(c, k);
  // (and for what leans its own way, how far it leans toward one side of the body or the other)
  let zlot = (i: number, k: number) => lot(i, k);
  // (a junction's lot for its spines, needles and thorns: its own, unless the body is mirrored)
  const jlot = (i: number, k: number) => (im && meet ? nlot(i, k) : lot(i, k));
  const nodes: Node[] = [];
  const ribs: Rib[] = [];
  const dense = (d: THREE.Vector3) => {
    const along = 1 + R.grade * 1.6 * d.y;
    const patch = 1 + (R.mixed ?? 0.55) * noise3(d.x * 2.3 + 3, d.y * 2.3 + 3, d.z * 2.3 + 3, R.seed + 5);
    return Math.max(0.3, along * patch) * (nautilus ? Math.exp(1.2 * R.form.coilGrow! * R.form.coil! * d.y) : 1);
  };

  const joined: [number, number][] = [];
  const ports: number[] = [];
  // (which of its ribs are trunks, where it is veined)
  let trunk: Uint8Array | null = null;
  // (a wound body has as many cells as its wall has room for at their usual size, whatever it was asked for)
  const shape = former(R.form, R.seed);
  // (one that lies flat and widens fast, as a nautilus does, is many times larger at its mouth than at its middle: it has
  // the cells it was asked for, larger toward the mouth, though not by as much as the tube is)
  const nautilus = !!R.form.coil && R.form.coilRise === 0 && (R.form.coilGrow ?? 0) >= 0.14;
  const many = nautilus ? R.cells : shape.flat ? Math.round(Math.min(Math.max(R.cells * 0.6, shape.room / 0.14), shape.room / 0.085)) : R.cells;
  const sow = (n: number) => (shape.flat ? scatterOn(n, rand, dense, shape.flat, shape.wall) : scatter(n, rand, dense));
  // (a wall of rings and rails is laid out whole, to its own measure: it has no cells to open, and no ribs to weigh;
  // nor has a wall of plates or of scales, which is laid on its cells and not between them)
  const plan = R.plan ?? 'cells', net = plan === 'cells';
  const rings = plan === 'hoops' || plan === 'slats' || plan === 'bands' || plan === 'blades' || plan === 'pleats';
  // where its open ends begin
  const rim = 1 - R.form.open * 1.6, edge = R.form.open > 0 ? rim : 2, low = R.form.base ? R.form.base * 1.6 - 1 : -2;
  const gaps = plan === 'bands' ? banded(R, rand, shape, nodes, ribs) : plan === 'blades' ? bladed(R, rand, shape, nodes, ribs) : plan === 'pleats' ? pleated(R, shape, nodes, ribs) : rings ? ringed(R, rand, shape, nodes, ribs) : null;
  // (a diatom's cells and a sand dollar's are laid out by their own rules)
  const rays = net && R.petals && !shape.flat ? rayed(R, rand, shape) : null;
  const outer = gaps ?? (plan === 'scales' ? rows(R.cells, rand, 0.96, 0) : net && R.valves && !shape.flat ? valved(R, rand) : rays ? rays.sites : R.order && !shape.flat ? rows(R.cells, rand, Math.min(1, R.order), R.grade) : sow(many));
  // Mirrored (see `Form.mirror`): the cells of a net, or of a wall of plates, are moved toward places that are the
  // same on both its sides, by as much as it is mirrored. On a net, every junction and rib is then known by the cells
  // it lies between, and has the lots it had before anything moved: so a body is mirrored by degrees, and its spines,
  // its heavier ribs and its pearls stay where they were on the side that keeps its place, and come to match on the other.
  const mirror = Math.min(1, Math.max(0, R.form.mirror ?? 0)), sown = !gaps && plan !== 'scales' && !(R.valves && net) && !rays && !R.order && !shape.flat;
  const mirroring = mirror > 0 && net && sown, over = 0.94 * mirror, part = 0.9 * mirror;
  if (mirroring) steady = true;
  const spaced = (n: number) => { const base = Math.sqrt((4 * Math.PI) / n) * 0.82; return (d: THREE.Vector3) => base / Math.sqrt(dense(d)); };
  type Image = ReturnType<typeof imaged>;
  let im: Image | null = null, im2: Image | null = null;
  const outer0 = mirroring ? outer.map((p) => p.clone()) : null, meet: number[][] | undefined = mirroring ? [] : undefined;
  if (mirror > 0 && sown && (net || plan === 'plates')) { im = imaged(outer, spaced(outer.length)); outer.forEach((p, i) => p.lerp(im!.to[i], over).normalize()); }
  // (what stands for cells to whatever lives inside, where that is not the cells themselves; and where a needle may stand, where that is not anywhere)
  let holes: THREE.Vector3[] | null = null, stems: Set<number> | null = null;
  if (net) wall(outer, 1, nodes, ribs, 0, shape, meet);
  else if (plan === 'plates') ({ holes, stems } = plated(R, shape, outer, nodes, ribs, edge, low));
  else if (plan === 'scales') holes = scaled(R, shape, outer, nodes, ribs, edge, low);
  const outerNodes = nodes.length, outerRibs = ribs.length;
  let inner: THREE.Vector3[] = [];
  // (the body as it was before it was mirrored: its junctions and its ribs in the order they were made in, by the cells each lies between)
  const was: { nodes: Node[]; ribs: Rib[]; meet: number[][] } | null = mirroring ? { nodes: [], ribs: [], meet: [] } : null;
  if (was) wall(outer0!, 1, was.nodes, was.ribs, 0, shape, was.meet);
  if (R.inner > 0 && net) {
    inner = sow(Math.max(24, Math.round(many * 0.55)));
    if (was) {
      wall(inner.map((p) => p.clone()), R.inner, was.nodes, was.ribs, outer.length, shape, was.meet);
      im2 = imaged(inner, spaced(inner.length));
      inner.forEach((p, i) => p.lerp(im2!.to[i], over).normalize());
    }
    wall(inner, R.inner, nodes, ribs, outer.length, shape, meet);
  }
  // (a cell's image, among both walls' cells; and each junction and rib's place in the body as it was, and its image's)
  const tw = (c: number) => (c < outer.length ? im!.twin[c] : outer.length + im2!.twin[c - outer.length]);
  let own: ((l: number, q: number) => number) | null = null, draws: number[] = [];
  if (was && meet) {
    const C = outer.length + inner.length + 1;
    const k3 = (t: number[]) => { const [a, b, c] = [...t].sort((x, y) => x - y); return (a * C + b) * C + c; };
    const k2 = (l: number, q: number) => (l < q ? l * C + q : q * C + l);
    // (one that was not there before has a place of its own, past all that were)
    const odd = (key: number) => 1000003 + ((Math.imul(key | 0, 0x9e3779b1) ^ Math.imul(Math.floor(key / 4294967296), 0x85ebca6b)) >>> 0) % 1000003;
    const jmap = new Map<number, number>(), pmap = new Map<number, number>();
    was.meet.forEach((t, i) => jmap.set(k3(t), i));
    was.ribs.forEach((e, i) => pmap.set(k2(e.l, e.q), i));
    const hull = nodes.length, home = new Int32Array(hull), thome = new Int32Array(hull);
    meet.forEach((t, i) => { const k = k3(t), kt = k3(t.map(tw)); home[i] = jmap.get(k) ?? odd(k); thome[i] = jmap.get(kt) ?? odd(kt); });
    const laid = ribs.length, rhome = new Int32Array(laid), rthome = new Int32Array(laid);
    ribs.forEach((e, i) => { const k = k2(e.l, e.q), kt = k2(tw(e.l), tw(e.q)); rhome[i] = pmap.get(k) ?? odd(k); rthome[i] = pmap.get(kt) ?? odd(kt); });
    nlot = (i, k) => { if (i >= hull) return lot(i, k); const a = lot(home[i], k); return nodes[i].dir.z < 0 ? a + (lot(thome[i], k) - a) * part : a; };
    zlot = (i, k) => { if (i >= hull) return lot(i, k); const a = lot(home[i], k); return nodes[i].dir.z < 0 ? a + (1 - lot(thome[i], k) - a) * part : a; };
    rlot = (i, k) => { if (i >= laid) return lot(i, k); const a = lot(rhome[i], k); return nodes[ribs[i].a].dir.z + nodes[ribs[i].b].dir.z < 0 ? a + (lot(rthome[i], k) - a) * part : a; };
    clot = (c, k) => { const a = lot(c, k); return im!.side[c] < 0 ? a + (lot(im!.twin[c], k) - a) * part : a; };
    // (how heavy a rib is: as heavy as the rib between those cells was; one that was not there before, by a lot of its own)
    own = (l, q) => { const k = k2(l, q), i = pmap.get(k); return i !== undefined ? draws[i] : lot(odd(k), 30); };
  }

  // a sand dollar's slots: the cells of each are opened into one
  if (rays) for (const slot of rays.slots) for (const e of ribs) if (!e.cut && slot.includes(e.l) && slot.includes(e.q)) { e.cut = true; joined.push([e.l, e.q]); }

  // ports, on the side that faces +x, away from the two ends
  const portRand = run(1);
  for (let k = 0, tries = 0; net && k < R.ports && tries < 200; tries++) {
    const c = Math.floor(portRand() * outer.length);
    if (outer[c].x < 0.2 || Math.abs(outer[c].y) > 0.6 || ports.some((o) => outer[o].angleTo(outer[c]) < 1.05)) continue;
    if (port(c, ribs, joined)) ports.push(c);
    k++;
  }

  // the open end: junctions past the rim are let go, and ribs that crossed it are left as a fringe
  if (net) {
    if (R.form.open > 0) for (const nd of nodes) if (nd.dir.y > rim) nd.gone = true;
    if (R.form.base) for (const nd of nodes) if (nd.dir.y < R.form.base * 1.6 - 1) nd.gone = true;
    for (const e of ribs) if (nodes[e.a].gone && nodes[e.b].gone) e.cut = true;

    // a few ribs carry the body; they follow two or three great rings and are heavier
    const great = [0, 1, 2].map(() => new THREE.Vector3(rand() - 0.5, (rand() - 0.5) * 0.5, rand() - 0.5).normalize());
    const mid = new THREE.Vector3();
    // (mirrored, the rings turn toward the nearest ring that is its own image: the seam itself, or one that crosses it squarely)
    if (mirroring) for (const ring of great) ring.lerp(ring.z * ring.z > 0.5 ? mid.set(0, 0, Math.sign(ring.z)) : mid.set(ring.x, ring.y, 0).normalize(), mirror).normalize();
    if (was) draws = was.ribs.map(() => rand());
    ribs.forEach((e, i) => {
      if (own) { const a = own(e.l, e.q); e.r = R.rib * (0.72 + 0.5 * (nodes[e.a].dir.z + nodes[e.b].dir.z < 0 ? a + (own(tw(e.l), tw(e.q)) - a) * part : a)); }
      else e.r = R.rib * (0.72 + 0.5 * rand());
      if (i >= outerRibs) { e.r *= 0.8; return; }
      mid.addVectors(nodes[e.a].dir, nodes[e.b].dir).normalize();
      for (const ring of great) if (Math.abs(mid.dot(ring)) < 0.07) { e.r *= 1.7; break; }
    });

    // Veined (see `Recipe.veined`): the wall parted into a few wide fields, and the ribs between them made its trunks
    if (R.veined && !shape.flat && !R.valves && !rays) {
      const t = Math.min(1, Math.max(0, R.veined));
      const lead = scatter(Math.max(5, Math.round(outer.length / 11)), rng(R.seed * 13 + 4517), () => 1);
      if (mirroring) { const gap = Math.sqrt((4 * Math.PI) / lead.length) * 0.82, lm = imaged(lead, () => gap); lead.forEach((p, i) => p.lerp(lm.to[i], over).normalize()); }
      const of = outer.map((p) => { let best = 0, most = -2; lead.forEach((c, j) => { const d = c.dot(p); if (d > most) { most = d; best = j; } }); return best; });
      trunk = new Uint8Array(ribs.length);
      for (let i = 0; i < outerRibs; i++) {
        const e = ribs[i];
        if (e.cut) continue;
        // (the rings that carried the body give way to the trunks, which carry it now)
        mid.addVectors(nodes[e.a].dir, nodes[e.b].dir).normalize();
        if (great.some((ring) => Math.abs(mid.dot(ring)) < 0.07)) e.r /= 1 + 0.7 * t;
        if (of[e.l] !== of[e.q]) { trunk[i] = 1; e.r *= 1 + 1.6 * t; e.f = R.flat + (1.25 - R.flat) * t; }
        else e.r *= 1 - 0.36 * t;
      }
      // drawn smooth: a junction a trunk only passes through is moved toward the middle of the two it runs between
      const along: number[][] = nodes.map(() => []);
      for (let i = 0; i < outerRibs; i++) if (trunk[i]) { along[ribs[i].a].push(ribs[i].b); along[ribs[i].b].push(ribs[i].a); }
      for (let pass = 0; pass < 2; pass++) {
        const to = along.map((n, i) => (n.length === 2 && !nodes[i].gone ? nodes[n[0]].dir.clone().add(nodes[n[1]].dir).normalize() : null));
        to.forEach((m, i) => { if (m) nodes[i].dir.lerp(m, 0.55 * t).normalize(); });
      }
    }
  }

  const next: number[][] = nodes.map(() => []);
  for (const e of ribs) {
    if (e.cut) continue;
    nodes[e.a].deg++; nodes[e.b].deg++;
    next[e.a].push(e.b); next[e.b].push(e.a);
  }

  // the fringe at the open end; or, for a shell that lies flat as a nautilus does, a lip: its ribs end on the rim, and a heavier rib runs round it
  if (nautilus && R.form.open > 0) {
    const lip: number[] = [], c = Math.sqrt(Math.max(1e-6, 1 - rim * rim));
    nodes.forEach((nd, i) => {
      if (!nd.gone || nd.deg === 0) return;
      const l = Math.hypot(nd.dir.x, nd.dir.z) || 1;
      nd.dir.set((nd.dir.x / l) * c, rim, (nd.dir.z / l) * c);
      lip.push(i);
    });
    lip.sort((a, b) => Math.atan2(nodes[a].dir.z, nodes[a].dir.x) - Math.atan2(nodes[b].dir.z, nodes[b].dir.x));
    lip.forEach((a, k) => {
      const b = lip[(k + 1) % lip.length];
      ribs.push({ a, b, r: R.rib * 1.5, l: 0, q: 0, cut: false });
      nodes[a].deg++; nodes[b].deg++;
    });
  } else nodes.forEach((nd, i) => {
    if (!nd.gone || nd.deg === 0) return;
    nd.tip = true;
    nd.lift = R.reach * (0.25 + 0.6 * (steady ? jlot(i, 10) : rand()));
  });
  // spines: a junction is drawn outward, and the ribs that met there follow it to a point
  const gather = R.crown ?? 0;
  if (steady && (net || plan === 'hoops' || plan === 'slats')) {
    // (the junctions with the least lots are drawn out first, so a body asked for more spines keeps every one it had)
    const drawn: [number, number][] = [];
    for (let i = 0; i < outerNodes; i++) {
      const nd = nodes[i];
      if (nd.gone || nd.deg < 3) continue;
      const k = jlot(i, 1) / Math.max(0.04, Math.min(3, 1 + gather * 2.4 * nd.dir.y));
      if (k <= R.spikes) drawn.push([k, i]);
    }
    drawn.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    for (const [, i] of drawn) {
      const nd = nodes[i];
      if (next[i].some((j) => nodes[j].tip)) continue;
      nd.tip = true;
      nd.lift = R.reach * (0.45 + 0.9 * jlot(i, 2)) * (1 + 0.7 * Math.max(0, gather * nd.dir.y));
    }
  } else for (let i = 0; (net || plan === 'hoops' || plan === 'slats') && i < outerNodes; i++) {
    const nd = nodes[i];
    if (nd.gone || nd.deg < 3 || rand() > R.spikes * Math.max(0.04, Math.min(3, 1 + gather * 2.4 * nd.dir.y))) continue;
    if (next[i].some((j) => nodes[j].tip)) continue;
    nd.tip = true;
    // (where they gather, they are longer: roots to stand on, peaks to stand up)
    nd.lift = R.reach * (0.45 + 0.9 * rand()) * (1 + 0.7 * Math.max(0, gather * nd.dir.y));
  }

  // needles: from a junction one straight spine stands off, leaning a little its own way. A few are very long and most
  // are not, as the spicules of a sponge are. Each is held at its foot by the ribs that meet there
  if (R.needles && plan !== 'scales' && plan !== 'bands' && plan !== 'blades' && plan !== 'pleats') {
    for (let i = 0; i < outerNodes; i++) {
      const nd = nodes[i];
      if (stems && !stems.has(i)) continue;
      const roll = (k: number) => (steady ? jlot(i, k) : rand());
      if (nd.gone || nd.tip || nd.deg < 3 || roll(3) > R.needles) continue;
      const dir = nd.dir.clone().add(new THREE.Vector3(roll(4) - 0.5, roll(5) - 0.5, (mirroring ? zlot(i, 6) : roll(6)) - 0.5).multiplyScalar(0.22)).normalize(), long = roll(7);
      nodes.push({ dir, s: nd.s, lift: R.reach * (0.3 + 1.1 * long * long + 0.25 * roll(8)), tip: true, gone: false, deg: 1 });
      nd.deg++;
      ribs.push({ a: i, b: nodes.length - 1, r: R.rib * (1.25 + 0.6 * roll(9)), l: -1, q: -1, cut: false });
    }
  }

  // thorns: a cone on a junction, broad where it stands and drawn to a point. The junctions with the least lots carry
  // them first, so more thorns are added to those it had. A long one leans as it rises, and so is a horn.
  if (R.thorns) {
    const far = R.thorn ?? 0.5, stout = R.stout ?? 2.6, hook = R.hook ?? 0.3;
    const stood: [number, number][] = [];
    for (let i = 0; i < outerNodes; i++) {
      const nd = nodes[i];
      if (nd.gone || nd.tip || nd.at || nd.deg < 2 || (stems && !stems.has(i))) continue;
      const k = jlot(i, 11);
      if (k <= R.thorns) stood.push([k, i]);
    }
    stood.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    for (const [, i] of stood) {
      const nd = nodes[i], long = jlot(i, 12), big = long * long;
      const dir = nd.dir.clone().add(new THREE.Vector3(jlot(i, 13) - 0.5, jlot(i, 14) - 0.5, (mirroring ? zlot(i, 15) : lot(i, 15)) - 0.5).multiplyScalar(0.1 + 1.6 * hook * big)).normalize();
      nodes.push({ dir, s: nd.s, lift: nd.lift + (far * (0.3 + 0.7 * big)) / lifts(shape, nd.dir), tip: true, gone: false, deg: 1 });
      nd.deg++;
      ribs.push({ a: i, b: nodes.length - 1, r: R.rib * stout * (0.65 + 0.75 * big), r2: R.rib * 0.3, whole: true, cone: true, seg: 7, l: -1, q: -1, cut: false });
    }
  }

  // struts between the two walls
  if (R.inner > 0 && net) {
    const strutRand = run(2);
    for (let i = outerNodes; i < nodes.length; i++) {
      if (nodes[i].gone || (mirroring ? nlot(i, 16) : strutRand()) > 0.16) continue;
      let best = -1, bd = -1;
      for (let j = 0; j < outerNodes; j++) {
        if (nodes[j].gone || nodes[j].tip) continue;
        const d = nodes[j].dir.dot(nodes[i].dir);
        if (d > bd) { bd = d; best = j; }
      }
      if (best >= 0) ribs.push({ a: i, b: best, r: R.rib * 0.62, l: -1, q: -1, cut: false });
    }
  }

  // what a net may carry besides: the walls of its chambers, where it is wound; and sails
  const before = ribs.length;
  if (net && R.septa && R.form.coil) septate(R, shape, nodes, ribs);
  if (net && R.wings) winged(R, run(3), shape, nodes, ribs, outerNodes);
  // (fans, threads and horns stand from a junction of the wall: of a net, and of any other wall that has junctions to
  // stand them on. Plates, scales, bands, blades, hoops and slats all have them. A wall of pleats is one folded sheet
  // and a tube wound on itself has none free: asked for there, none stands)
  const bears = !shape.flat;
  const crests = bears && R.crests ? crested(R, steady ? run(5) : rng(R.seed * 31 + 39612), shape, nodes, ribs, outerNodes, im ? mirror : 0) : [];
  const strings = bears && R.strings ? strung(R, steady ? run(6) : rng(R.seed * 31 + 47531), shape, nodes, ribs, outerNodes) : [];
  // (its horns are strung with pearls as its threads are)
  if (bears && R.horns) strings.push(...horned(R, steady ? run(7) : rng(R.seed * 31 + 52391), shape, nodes, ribs, outerNodes, im ? mirror : 0));
  if (net && R.valves && !shape.flat) valveRibs(R, rand, shape, nodes, ribs, outerRibs);
  if (rays) rayRibs(R, rand, shape, nodes, ribs, outerNodes, outerRibs, rays.slots, rays.first, rays.pores);
  for (let i = before; i < ribs.length; i++) { nodes[ribs[i].a].deg++; nodes[ribs[i].b].deg++; }

  // Fine work: veils and pearls (see `Recipe.veil`, `Recipe.pearls`). It is laid last and counted at no junction, so
  // the bone it hangs from is the bone it would have been without it.
  const veiled: number[] = [];
  if ((R.veil && net && !shape.flat) || R.pearls || crests.length) {
    const unit = (x: number) => Math.min(1, Math.max(0, x));
    const sway = (t: number) => Math.pow(t, 1.8);
    // (how far off the wall a rib stands, so far along it: as `lines` draws it)
    const liftOn = (a: number, b: number, t: number) => { const A = nodes[a], B = nodes[b]; return (A.tip ? A.lift * sway(1 - t) : A.lift * (1 - t)) + (B.tip ? B.lift * sway(t) : B.lift * t); };
    const stand = (i: number, out: THREE.Vector3) => (nodes[i].at ? out.copy(nodes[i].at!) : shape.place(nodes[i].dir, nodes[i].s, nodes[i].lift, out));
    const pa = new THREE.Vector3(), pb = new THREE.Vector3();
    // how fine the field will be (see `rasterise`): fine work is measured in its steps
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (const e of ribs) {
      if (e.cut) continue;
      for (const q of [stand(e.a, pa), stand(e.b, pb)]) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); }
    }
    const h = (Math.max(x1 - x0, y1 - y0, z1 - z0) + 2 * (R.rib * 3 + webbing(R) * 5)) / R.res;

    if (R.veil && net && !shape.flat) {
      const share = unit(R.veil), poreAll = unit(R.pore ?? 1);
      const pitch = 4.8 * h, a = pitch / Math.sqrt(3), T = 0.9 * h, Wt = 0.95 * h, g = 0.08;
      // (a cell's lot for a veil; on a mirrored body the cells that stand in pairs are veiled first and the cells of its
      // seam last: so its windows are a row down its middle, and never two side by side)
      const vlot = (c: number) => { const k = clot(c, 40); return !im ? k : im.side[c] === 0 ? k + (0.75 + 0.25 * k - k) * mirror : k * (1 - 0.45 * mirror); };
      const round: number[][] = outer.map(() => []), broken = new Uint8Array(outer.length);
      for (let i = 0; i < outerRibs; i++) { const e = ribs[i]; if (e.cut) { broken[e.l] = 1; broken[e.q] = 1; } else { round[e.l].push(i); round[e.q].push(i); } }
      for (let c = 0; c < outer.length; c++) {
        if (broken[c] || round[c].length < 3 || vlot(c) > share) continue;
        const es = round[c], ring = [ribs[es[0]].a], used = new Set<number>([es[0]]);
        let ok = true;
        for (let cur = ribs[es[0]].b; cur !== ring[0]; ) {
          ring.push(cur);
          const nx = es.find((i) => !used.has(i) && (ribs[i].a === cur || ribs[i].b === cur));
          if (nx === undefined) { ok = false; break; }
          used.add(nx);
          cur = ribs[nx].a === cur ? ribs[nx].b : ribs[nx].a;
        }
        if (!ok || ring.length !== es.length || ring.some((j) => nodes[j].gone)) continue;
        // (a cell with a spine at one of its corners is left a window, until nearly all are veiled: a veil hung from a spine is a tent)
        if (ring.some((j) => nodes[j].tip) && vlot(c) > share * 0.3) continue;
        const site = outer[c], m = ring.length, F = flattened(shape, site, ring.map((j) => nodes[j].dir));
        if (F.inr < 1.2 * pitch) continue;
        veiled.push(c);
        // (a cell too small to show a sheet with pores in it is lace)
        const pore = F.inr < 3 * pitch ? 1 : poreAll, spread = 2 * Math.min(pore, 1 - pore);
        // the honeycomb, laid in the flattened cell: turned and set off as the cell's own lots have it, and drawn out a
        // little toward its middle, so its holes are largest there
        const rot = clot(c, 41) * 1.0472, cr = Math.cos(rot), sr = Math.sin(rot), ox = (clot(c, 42) - 0.5) * pitch, oy = (clot(c, 43) - 0.5) * pitch;
        const back = Math.min(R.sag ?? 0.055, 0.3 * F.inr) / lifts(shape, site);
        type V = { x: number; y: number; depth: number; node: number; w: number };
        const made = new Map<number, V>();
        const depthAt = (x: number, y: number) => { let d = Infinity; for (let i = 0; i < m; i++) d = Math.min(d, (x - F.pts[i][0]) * F.norm[i][0] + (y - F.pts[i][1]) * F.norm[i][1]); return d; };
        // (how wide a bar of it is at a place: a thread where the veil is open, and wide enough to close on its neighbours where it is not)
        const width = (depth: number, k: number) => { const shut = 0.52 * pitch * k; return shut + (Wt - shut) * unit(pore + (Math.min(1, depth / F.inr) - 0.5) * 2 * spread); };
        const vert = (X: number, Y: number): V => {
          const key = (X + 4096) * 8192 + Y + 4096;
          let v = made.get(key);
          if (v) return v;
          const u = (X * pitch) / 2 + ox, w = (Y * a) / 2 + oy, xa = u * cr - w * sr, ya = u * sr + w * cr;
          const k = (1 + g * (1 - Math.min(1, (xa * xa + ya * ya) / (F.far * F.far)))) / (1 - 2 * g), x = xa * k, y = ya * k, depth = depthAt(x, y);
          v = { x, y, depth, node: -1, w: width(Math.max(0, depth), k) };
          made.set(key, v);
          return v;
        };
        const node = (v: V) => {
          if (v.node >= 0) return v.node;
          const [wi, al, be] = F.where(v.x, v.y), sum = unit(al + be), ja = ring[wi], jb = ring[(wi + 1) % m];
          const dir = site.clone().multiplyScalar(1 - al - be).addScaledVector(nodes[ja].dir, al).addScaledVector(nodes[jb].dir, be).normalize();
          nodes.push({ ...on(dir, sum * sum * liftOn(ja, jb, al + be > 1e-9 ? be / (al + be) : 0.5) - back * (1 - sum * sum)), late: true });
          return (v.node = nodes.length - 1);
        };
        const bar = (n0: number, w0: number, n1: number, w1: number) => {
          if (w0 <= Wt * 1.06 && w1 <= Wt * 1.06) ribs.push({ a: n0, b: n1, r: Wt, whole: true, seg: 1, fine: true, slow: 3, l: -1, q: -1, cut: false });
          else ribs.push({ a: n0, b: n1, r: Math.sqrt(w0 * T), r2: Math.sqrt(w1 * T), f: Math.max(1, w0 / T), f2: Math.max(1, w1 / T), whole: true, seg: 1, fine: true, slow: 3, l: -1, q: -1, cut: false });
        };
        const link = (v0: V, v1: V) => {
          const in0 = v0.depth >= 0, in1 = v1.depth >= 0;
          if (!in0 && !in1) return;
          if (in0 && in1) { bar(node(v0), v0.w, node(v1), v1.w); return; }
          // (one that crosses a side of the cell ends on it: on the middle line of the rib that runs there)
          const vin = in0 ? v0 : v1, vout = in0 ? v1 : v0;
          let t = 1, side = -1;
          for (let i = 0; i < m; i++) {
            const d1 = (vout.x - F.pts[i][0]) * F.norm[i][0] + (vout.y - F.pts[i][1]) * F.norm[i][1];
            if (d1 >= 0) continue;
            const d0 = (vin.x - F.pts[i][0]) * F.norm[i][0] + (vin.y - F.pts[i][1]) * F.norm[i][1], ti = d0 / (d0 - d1);
            if (ti < t) { t = ti; side = i; }
          }
          const bx = vin.x + (vout.x - vin.x) * t, by = vin.y + (vout.y - vin.y) * t;
          if (side < 0 || Math.hypot(bx - vin.x, by - vin.y) < 0.2 * a) return;
          const p0 = F.pts[side], p1 = F.pts[(side + 1) % m], ja = ring[side], jb = ring[(side + 1) % m];
          const s = unit(Math.hypot(bx - p0[0], by - p0[1]) / (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1e-9));
          nodes.push({ ...on(nodes[ja].dir.clone().lerp(nodes[jb].dir, s).normalize(), liftOn(ja, jb, s)), late: true, host: [ja, jb, s] });
          bar(node(vin), vin.w, nodes.length - 1, width(0, 1 / (1 - 2 * g)));
        };
        const span = Math.ceil(F.far / pitch) + 1, tall = Math.ceil(F.far / (1.5 * a)) + 1;
        for (let j = -tall; j <= tall; j++) for (let i = -span; i <= span; i++) {
          const X = 2 * i + (j & 1), Y = 3 * j, top = vert(X, Y + 2), ur = vert(X + 1, Y + 1), lr = vert(X + 1, Y - 1);
          link(top, ur); link(ur, lr); link(lr, vert(X, Y - 2));
        }
      }
    }

    // The sheets of its crests (see `Recipe.crests`): a honeycomb laid on each crest's flat plan between its rays, as
    // far out as its scalloped edge, and stood in the body with it.
    const pearled = R.pearls ? unit(R.pearls) : 0, big = R.rib * (R.pearl ?? 1.7), least = 1.15 * h;
    const bead = (n: number, r: number) => ribs.push({ a: n, b: n, r, whole: true, fine: true, l: -1, q: -1, cut: false });
    crests.forEach((cr, w) => {
      const F = cr.rays, L = cr.long, poreAll = unit(R.pore ?? 1), spread = 2 * Math.min(poreAll, 1 - poreAll);
      const coarse = Math.max(1, R.mesh ?? 1), T = 1.35 * h, Wt = 0.95 * h * (1 + 0.45 * (coarse - 1)), reach = Math.max(...F.map((f) => f.web));
      const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), e3 = new THREE.Vector3(), e4 = new THREE.Vector3();
      // (which way the sheet faces at a place of it)
      const facingAt = (x: number, y: number) => { const f = new THREE.Vector3().crossVectors(cr.put(x + 0.01, y, e1).sub(cr.put(x - 0.01, y, e2)), cr.put(x, y + 0.01, e3).sub(cr.put(x, y - 0.01, e4))).normalize(); return f.dot(cr.n) < 0 ? f.negate() : f; };
      const mk = (x: number, y: number, host?: [number, number, number], off = 0) => {
        const at = cr.put(x, y, new THREE.Vector3());
        if (off) at.addScaledVector(facingAt(x, y), off);
        nodes.push({ ...on(cr.dir.clone()), at, late: true, ...(host ? { host } : {}) });
        return nodes.length - 1;
      };
      // (a place of the plan, by how far out it is and at what angle before the crest is bent over)
      const flatAt = (rho: number, at: number): [number, number] => { const an = at + cr.bend * Math.pow(rho / L, 3); return [rho * Math.cos(an), rho * Math.sin(an)]; };
      // (where on a ray a place so far out lies: between which two of its junctions, and how far from the first)
      const onRay = (j: number, rho: number): [number, number, number] => {
        const f = F[j];
        let m = 0;
        while (m + 2 < f.out.length && f.out[m + 1] < rho) m++;
        return [f.ids[m], f.ids[m + 1], unit((rho - f.out[m]) / Math.max(1e-9, f.out[m + 1] - f.out[m]))];
      };
      if (F.length > 1 && reach > 12 * h) {
        // The sheet between each two rays is hung as a spider hangs hers: threads from the one ray to the other, row
        // after row, each drawn in toward the root a little more than the last, and the last of them the sheet's free
        // edge. Where the two rays stand far enough apart, short threads run from row to row between them, in one band
        // against the gaps of the next. So its holes are cells: small by the root, where the rays are close and the
        // rows are close, and large toward the edge. Nearer the root than a cell would fit, there is no sheet.
        const scallop = 0.5, fine = 5 * h, small = fine * coarse, large = 10 * h * coarse;
        // (a coarse sheet is a few great windows: it starts as near the root as a fine one would, and the threads that close
        // its windows are bars, nearly as heavy as the ends of the rays they join)
        const begin = fine * Math.min(coarse, 1.6), barR = coarse > 1 ? R.rib * Math.min(0.95, 0.32 * coarse) : 0;
        // (and its windows are long ones, as the gaps between the fingers of a hand are: its rows stand further apart than its cells are wide)
        const stride = 1 + 0.6 * (coarse - 1);
        // (a junction of a thread laid with the ribs: it is one of a chain, and gives at its joints as a rib does)
        const chain = (x: number, y: number, host?: [number, number, number]) => { const id = mk(x, y, host); nodes[id].deg = 2; return id; };
        for (let j = 0; j + 1 < F.length; j++) {
          const A = F[j], B = F[j + 1], wideAt = (rho: number) => B.at(rho) - A.at(rho), far = Math.min(A.web, B.web);
          let rin = 0.1 * L;
          while (rin < far && rin * wideAt(rin) < begin) rin += 0.01 * L;
          if (rin > far - 2 * begin) continue;
          const edge = (u: number) => { const m = A.web + (B.web - A.web) * u; return Math.max(rin + begin, m - scallop * Math.sin(Math.PI * u) * Math.min(m * wideAt(m), 0.34 * L)); };
          const c1 = edge(0.5), part = (rho: number) => unit((rho - rin) / Math.max(1e-9, c1 - rin)), cell = (rho: number) => small + (large - small) * part(rho);
          // its rows, by how far each stands between the sheet's inner edge and its free one
          const ts = [0];
          for (let rho = rin; rho + 1.6 * stride * cell(rho) < c1; ) { rho += stride * cell(rho); ts.push((rho - rin) / (c1 - rin)); }
          ts.push(1);
          const last = ts.length - 1;
          // (how many cells stand side by side in each band between two rows: one fewer in every other band, so that no thread runs on into the next)
          const cuts: number[][] = [];
          for (let i = 0; i < last; i++) {
            const rho = rin + ((c1 - rin) * (ts[i] + ts[i + 1])) / 2, x = (rho * wideAt(rho)) / (1.1 * cell(rho));
            const n = x < 1.5 ? 1 : Math.max(1, Math.round(x + 0.25) - (i & 1));
            cuts.push(Array.from({ length: n - 1 }, (_, k) => (k + 1) / n));
          }
          // (how wide a bar of it is at a place: a thread where the sheet is open, and wide enough to close on the next where it is not)
          const wideOf = (rho: number) => { if (poreAll >= 1) return Wt; const shut = 0.55 * cell(rho); return Math.max(Wt, shut + (Wt - shut) * unit(poreAll + (part(rho) - 0.5) * 2 * spread)); };
          type J = { u: number; id: number; x: number; y: number; rho: number };
          const bar = (p: J, q: J) => {
            if (barR > 0) { ribs.push({ a: p.id, b: q.id, r: barR * 0.85, seg: 1, l: -1, q: -1, cut: false }); return; }
            const w0 = wideOf(p.rho), w1 = wideOf(q.rho);
            if (w0 <= Wt * 1.06 && w1 <= Wt * 1.06) ribs.push({ a: p.id, b: q.id, r: Wt, whole: true, seg: 1, fine: true, slow: 2, l: -1, q: -1, cut: false });
            else ribs.push({ a: p.id, b: q.id, r: Math.sqrt(w0 * T), r2: Math.sqrt(w1 * T), f: Math.max(1, w0 / T), f2: Math.max(1, w1 / T), face: facingAt((p.x + q.x) / 2, (p.y + q.y) / 2), whole: true, seg: 1, fine: true, slow: 2, l: -1, q: -1, cut: false });
          };
          const rows: J[][] = [];
          for (let i = 0; i <= last; i++) {
            const t = ts[i], below = i > 0 ? cuts[i - 1] : [], above = i < last ? cuts[i] : [];
            const rc = rin + (c1 - rin) * t, arc = rc * wideAt(rc), tall = (c1 - rin) * (i < last ? ts[i + 1] - ts[i] : ts[i] - ts[i - 1]);
            // (where a thread joins it from the row before, it is drawn toward the root; where one leaves it for the next, toward the edge: so three meet evenly)
            const pulls: [number, number][] = [[0, 0], ...below.map((u): [number, number] => [u, -0.2 * tall]), ...above.map((u): [number, number] => [u, 0.2 * tall]), [1, 0]];
            pulls.sort((p, q) => p[0] - q[0]);
            const kept: [number, number][] = [];
            for (const p of pulls) {
              const b = kept[kept.length - 1];
              if (b && b[0] > 0 && p[0] < 1 && (p[0] - b[0]) * arc < 2.4 * h) { b[0] = (b[0] + p[0]) / 2; b[1] += p[1]; } else kept.push([p[0], p[1]]);
            }
            const row: J[] = [];
            for (let k = 0; k < kept.length; k++) {
              const [u, pull] = kept[k];
              if (k > 0) {
                // (and between its junctions, as many more as keep it a curve)
                const [u0, pull0] = kept[k - 1], more = Math.max(0, Math.ceil(((u - u0) * arc) / (5 * h)) - 1);
                for (let m = 1; m <= more; m++) {
                  const f = m / (more + 1), um = u0 + (u - u0) * f, rho = rin + (edge(um) - rin) * t + pull0 + (pull - pull0) * f, [x, y] = flatAt(rho, A.at(rho) + wideAt(rho) * um);
                  row.push({ u: um, id: chain(x, y), x, y, rho });
                }
              }
              const rho = rin + (edge(u) - rin) * t + pull, [x, y] = flatAt(rho, A.at(rho) + wideAt(rho) * u);
              row.push({ u, id: chain(x, y, k === 0 ? onRay(j, rho) : k === kept.length - 1 ? onRay(j + 1, rho) : undefined), x, y, rho });
            }
            for (let k = 1; k < row.length; k++) {
              if (i === 0) ribs.push({ a: row[k - 1].id, b: row[k].id, r: Math.max(1.1 * h, R.rib * 0.32, barR), seg: 1, l: -1, q: -1, cut: false });
              else if (i === last) {
                ribs.push({ a: row[k - 1].id, b: row[k].id, r: Math.max(1.2 * h, R.rib * 0.36, barR * 0.8), seg: 1, l: -1, q: -1, cut: false });
                // (pearls along the free edge, small ones)
                if (pearled > 0.2 && k + 1 < row.length && k % 2 === 0 && lot(w * 977 + j * 31 + k, 26) <= pearled) bead(row[k].id, Math.max(least, big * 0.3));
              } else bar(row[k - 1], row[k]);
            }
            rows.push(row);
          }
          const nearest = (row: J[], u: number) => row.reduce((b, q) => (Math.abs(q.u - u) < Math.abs(b.u - u) ? q : b));
          for (let i = 0; i < last; i++) for (const u of cuts[i]) bar(nearest(rows[i], u), nearest(rows[i + 1], u));
          // Where the sheet is whole, or nearly, pearls stand on it in rows, along its own rows: larger toward the free
          // edge, and the rows as much further apart.
          // (a frame has no sheet for them to stand on)
          if (pearled > 0.3 && poreAll < 0.45 && barR === 0) {
            const most = Math.min(5 * least, big);
            for (let i = 1, done = -1; i < last; i++) {
              const rc = rin + (c1 - rin) * ts[i], r = least + (most - least) * Math.pow(ts[i], 1.5), arc = rc * wideAt(rc), n = Math.floor((arc - 2.4 * r) / (2.7 * r));
              if (rc - done < 2.7 * r || n < 0) continue;
              done = rc;
              for (let k = 0; k <= n; k++) {
                const u = n > 0 ? 0.5 + ((k - n / 2) * 2.7 * r) / arc : 0.5;
                if (lot(w * 977 + j * 131 + i * 7 + k, 27) > (pearled - 0.3) * 2.2) continue;
                const rho = rin + (edge(u) - rin) * ts[i], [x, y] = flatAt(rho, A.at(rho) + wideAt(rho) * u);
                bead(mk(x, y, onRay(u < 0.5 ? j : j + 1, rho), T + 0.4 * r), r);
              }
            }
          }
        }
      }
      // A pearled body's rays each carry a pearl where the sheet ends on them, long as a drop is; and some a smaller one before it.
      if (pearled) F.forEach((f, j) => {
        if (lot(w * 977 + j, 25) > pearled) return;
        const at = f.web > f.own + 0.05 * L ? f.web : 0.62 * f.long, r = Math.max(least, big * (0.5 + 0.25 * lot(w * 977 + j, 30)));
        if (at <= f.own + 2 * r) return;
        const drop = (rho: number, r: number) => {
          const [x0, y0] = flatAt(rho - 0.7 * r, f.at(rho - 0.7 * r)), [x1, y1] = flatAt(rho + 0.7 * r, f.at(rho + 0.7 * r));
          ribs.push({ a: mk(x0, y0, onRay(j, rho - 0.7 * r)), b: mk(x1, y1, onRay(j, rho + 0.7 * r)), r, whole: true, seg: 1, fine: true, bead: true, l: -1, q: -1, cut: false });
        };
        drop(at, r);
        if (lot(w * 977 + j, 31) < 0.4 * pearled && at - 3.4 * r > f.own) drop(at - 2.6 * r, Math.max(least, 0.6 * r));
      });
    });
    // pearls strung on its threads, as drops stand on a thread: one to every other junction, smaller toward its end
    if (pearled) strings.forEach((ids, k) => {
      if (lot(k, 28) > pearled * 1.5) return;
      for (let m = 3; m < ids.length - 3; m += 2) bead(ids[m], Math.max(1.7 * h, big * 0.62 * (1 - 0.5 * (m / ids.length))));
    });

    if (R.pearls) {
      const amount = pearled;
      const live = nodes.length;
      // at the points of its spines, and of the fringe at its open end
      // (the end of a crest's ray or of a hanging thread carries a small one: it is a thread, and a large one would be a club)
      for (let i = 0; i < live; i++) { const nd = nodes[i]; if (nd.tip && nd.deg > 0 && nlot(i, 21) <= amount * 1.4) bead(i, nd.late ? Math.max(1.3 * h, big * 0.3) : Math.max(least, big * (0.6 + 0.3 * nlot(i, 22)))); }
      // on its junctions: on the rims of its wide openings first, then on its trunks, then anywhere
      const rimmed = new Uint8Array(outerNodes), carried = new Uint8Array(outerNodes), stout = new Float32Array(outerNodes);
      for (let i = 0; i < outerRibs; i++) {
        const e = ribs[i];
        if (e.cut) { rimmed[e.a] = 1; rimmed[e.b] = 1; continue; }
        if (trunk ? trunk[i] : e.r > R.rib * 1.45) { carried[e.a] = 1; carried[e.b] = 1; }
        // (how thick the bone is at a junction, through the wall: the thickest of the ribs that meet there)
        const through = e.r / Math.sqrt(e.f ?? R.flat);
        stout[e.a] = Math.max(stout[e.a], through); stout[e.b] = Math.max(stout[e.b], through);
      }
      for (let i = 0; i < outerNodes; i++) {
        const nd = nodes[i];
        if (nd.gone || nd.tip || nd.deg < 2 || !next[i].length) continue;
        const k = nlot(i, 21) / (rimmed[i] ? 3 : carried[i] ? 1.4 : 0.45);
        if (k > amount) continue;
        const r = Math.max(least, big * (0.55 + 0.35 * nlot(i, 22)) * (rimmed[i] || carried[i] ? 1 : 0.8));
        const to = next[i].find((j) => !nodes[j].gone) ?? next[i][0];
        nodes.push({ ...on(nd.dir.clone(), nd.lift + (0.85 * stout[i] + 0.5 * r) / lifts(shape, nd.dir)), late: true, host: [i, to, 0] });
        bead(nodes.length - 1, r);
      }
      // In rows along its heavier ribs. A row follows a whole run of them, from one place where they part to the next:
      // small at its ends and large at its middle, and each pearl as far from the last as the two are large.
      if (amount > 0.25) {
        const fit = (i: number) => { const e = ribs[i]; return !e.cut && (trunk ? trunk[i] === 1 : e.r > R.rib * 1.45) && !nodes[e.a].gone && !nodes[e.b].gone && !nodes[e.a].tip && !nodes[e.b].tip; };
        const at: number[][] = nodes.map(() => []);
        for (let i = 0; i < outerRibs; i++) if (fit(i)) { at[ribs[i].a].push(i); at[ribs[i].b].push(i); }
        const done = new Uint8Array(outerRibs), runs: [number, boolean][][] = [];
        const walk = (from: number, first: number) => {
          const run: [number, boolean][] = [];
          for (let here = from, i = first; ; ) {
            done[i] = 1;
            const fwd = ribs[i].a === here;
            run.push([i, fwd]);
            here = fwd ? ribs[i].b : ribs[i].a;
            if (at[here].length !== 2) break;
            const nx = at[here][0] === i ? at[here][1] : at[here][0];
            if (done[nx]) break;
            i = nx;
          }
          runs.push(run);
        };
        for (let n = 0; n < outerNodes; n++) if (at[n].length && at[n].length !== 2) for (const i of at[n]) if (!done[i]) walk(n, i);
        for (let i = 0; i < outerRibs; i++) if (!done[i] && fit(i)) walk(ribs[i].a, i);
        const tan = new THREE.Vector3(), side = new THREE.Vector3(), d = new THREE.Vector3();
        for (const run of runs) {
          const key = run[0][0];
          if (rlot(key, 23) > (amount - 0.25) * 1.5) continue;
          const lens = run.map(([i]) => stand(ribs[i].a, pa).distanceTo(stand(ribs[i].b, pb))), total = lens.reduce((x, y) => x + y, 0);
          const rowsHere = rlot(key, 24) <= (amount - 0.7) * 3 ? 3 : 1;
          for (let row = 0; row < rowsHere; row++) {
            const off = row === 0 ? 0 : row === 1 ? 1 : -1, most = big * (row === 0 ? 0.9 : 0.55);
            for (let sAt = 1.6 * big; sAt < total - 1.6 * big; ) {
              const r = most * (0.2 + 0.8 * Math.pow(Math.sin((Math.PI * sAt) / total), 1.3));
              if (r >= least) {
                let k = 0, left = sAt;
                while (k + 1 < run.length && left > lens[k]) left -= lens[k++];
                const [i, fwd] = run[k], e = ribs[i], t = unit(fwd ? left / lens[k] : 1 - left / lens[k]), A = nodes[e.a], B = nodes[e.b];
                const flat = e.f ?? R.flat, wide = e.r * Math.sqrt(flat), thick = e.r / Math.sqrt(flat);
                d.copy(A.dir).lerp(B.dir, t).normalize();
                let lift = liftOn(e.a, e.b, t);
                if (off) {
                  // (a row beside the first: on the shoulder of the rib, to one side of it)
                  tan.copy(B.dir).sub(A.dir).normalize(); side.crossVectors(d, tan).normalize();
                  const step = Math.max(0.05, shape.place(tan.copy(d).addScaledVector(side, 0.03).normalize(), 1, lift, pa).distanceTo(shape.place(d, 1, lift, pb)) / 0.03);
                  d.addScaledVector(side, (off * (wide * 0.85 + r * 0.45)) / step).normalize();
                  lift += (0.3 * r) / lifts(shape, d);
                } else lift += (0.9 * thick + 0.5 * r) / lifts(shape, d);
                nodes.push({ ...on(d.clone(), lift), late: true, host: [e.a, e.b, t] });
                bead(nodes.length - 1, r);
              }
              sAt += 2.6 * Math.max(r, least);
            }
          }
        }
      }
    }
  }

  // which opening each cell belongs to: its own, or a port's, or the open end's
  const seen = holes ?? outer;
  const group = new Int32Array(seen.length).map((_, i) => i);
  const find = (i: number): number => (group[i] === i ? i : (group[i] = find(group[i])));
  for (const [a, b] of joined) group[find(a)] = find(b);
  if (R.form.open > 0) {
    let mouth = -1;
    seen.forEach((p, i) => {
      if (p.y <= rim + 0.08) return;
      if (mouth < 0) mouth = find(i); else group[find(i)] = mouth;
    });
  }
  for (let i = 0; i < group.length; i++) group[i] = find(i);

  const margins = crests.map((cr) => ({ at: cr.rim.flatMap((r) => [r.at.x, r.at.y, r.at.z]), way: cr.rim.flatMap((r) => [r.way.x, r.way.y, r.way.z]), face: [cr.n.x, cr.n.y, cr.n.z] as [number, number, number], long: cr.long }));
  // what stands off it (see `Wall.stands`): a junction drawn out to a spine is taken as lying on the wall
  const stood: number[] = [];
  {
    const A = new THREE.Vector3(), B = new THREE.Vector3();
    const lies = (i: number, out: THREE.Vector3) => (nodes[i].at ? out.copy(nodes[i].at!) : shape.place(nodes[i].dir, nodes[i].s, nodes[i].tip ? 0 : nodes[i].lift, out));
    const needle = (i: number) => nodes[i].tip && nodes[i].deg === 1 && !nodes[i].at;
    for (const e of ribs) {
      if (e.cut || e.fine || e.cone || e.a === e.b || needle(e.a) || needle(e.b)) continue;
      lies(e.a, A); lies(e.b, B);
      const n = Math.max(1, Math.round(A.distanceTo(B) / 0.04)), counts = nodes[e.a].at || nodes[e.b].at ? 1 : 0.25;
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; stood.push(A.x + (B.x - A.x) * t, A.y + (B.y - A.y) * t, A.z + (B.z - A.z) * t, counts); }
    }
  }
  return { nodes, ribs: ribs.filter((e) => !e.cut), cells: outer.length, sites: seen, inner, group, ports, veiled, margins, stands: new Float32Array(stood) };
}

function lines(R: Recipe, nodes: Node[], ribs: Rib[]): Line[] {
  const { place, scale, radius } = former(R.form, R.seed);
  const d = new THREE.Vector3(), p = new THREE.Vector3();
  // (a place by how far along the body's middle line it is, how far out from it, and how far round)
  const round = (N: Node) => { const rr = radius(N.dir) * N.s + N.lift; return [N.dir.y * rr, Math.hypot(N.dir.x, N.dir.z) * rr, Math.atan2(N.dir.z, N.dir.x)]; };
  const pu = new THREE.Vector3(), pv = new THREE.Vector3(), po = new THREE.Vector3();
  const u = new THREE.Vector3(), v = new THREE.Vector3(), n = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(1, 0, 0);
  const pa = new THREE.Vector3(), pb = new THREE.Vector3();
  const sway = (t: number) => Math.pow(t, 1.8);
  const blend = R.web * R.rib;
  const out: Line[] = [];

  for (const e of ribs) {
    const A = nodes[e.a], B = nodes[e.b];
    if (e.a === e.b) {
      // a pearl: a ball, where its junction stands
      if (A.at) p.copy(A.at); else place(A.dir, A.s, A.lift, p);
      const r = e.r * (A.at && A.late ? 1 : Math.min(1.3, Math.max(0.55, Math.pow(scale(A.dir), 0.75))));
      out.push({ n: 2, p: new Float32Array([p.x, p.y, p.z, p.x, p.y, p.z]), nrm: new Float32Array([0, 1, 0, 0, 1, 0]), r: new Float32Array([r, r]), fl: new Float32Array([1, 1]), slab: false, fine: true, bead: true });
      continue;
    }
    const m = e.seg ?? (A.tip || B.tip ? SEG + 3 : SEG);
    const needle = (A.tip && A.deg === 1) || (B.tip && B.deg === 1);
    // (one that leaves the wall runs straight between its two ends; and a crest's or a thread's is as thick as it was
    // asked to be, wherever on the body it hangs: the wall's own measure there is nothing to it)
    const off = !!(A.at || B.at), free = off && !!B.late;
    if (off) {
      if (A.at) pa.copy(A.at); else place(A.dir, A.s, A.lift, pa);
      if (B.at) pb.copy(B.at); else place(B.dir, B.s, B.lift, pb);
    }
    const L: Line = {
      n: m + 1,
      p: new Float32Array((m + 1) * 3), nrm: new Float32Array((m + 1) * 3),
      r: new Float32Array(m + 1), fl: new Float32Array(m + 1), slab: !!e.whole && e.f !== undefined,
    };
    if (e.fine) L.fine = true;
    if (e.bead) L.bead = true;
    const ra = e.arc ? round(A) : null, rb = e.arc ? round(B) : null;
    for (let i = 0; i <= m; i++) {
      const t = i / m;
      d.copy(A.dir).lerp(B.dir, t).normalize();
      const s = A.s + (B.s - A.s) * t;
      const wa = A.tip ? sway(1 - t) : 0, wb = B.tip ? (e.cone ? Math.pow(t, 1.25) : sway(t)) : 0;
      // (a spine is drawn up in a curve; anything else that stands off the wall rises evenly from one end to the other)
      let lift = (A.tip ? A.lift * wa : A.lift * (1 - t)) + (B.tip ? B.lift * wb : B.lift * t);
      if (ra && rb) {
        let turn = rb[2] - ra[2];
        turn -= 6.283185307 * Math.round(turn / 6.283185307);
        const v = ra[0] + (rb[0] - ra[0]) * t, rho = ra[1] + (rb[1] - ra[1]) * t, az = ra[2] + turn * t, rr = Math.max(1e-6, Math.hypot(v, rho));
        d.set((Math.cos(az) * rho) / rr, v / rr, (Math.sin(az) * rho) / rr);
        lift = rr - radius(d) * s;
      }
      const drawn = Math.min(1, wa + wb);
      if (off) {
        p.lerpVectors(pa, pb, t);
        if (e.face) n.copy(e.face); else n.set(0, 1, 0);
      } else {
        place(d, s, lift, p);

        // which way the wall faces here
        u.crossVectors(d, Math.abs(d.y) < 0.9 ? up : side).normalize();
        v.crossVectors(d, u);
        place(pu.copy(d).addScaledVector(u, 0.02).normalize(), s, lift, pu);
        place(pv.copy(d).addScaledVector(v, 0.02).normalize(), s, lift, pv);
        place(d, s, lift + 0.02, po);
        n.crossVectors(pu.sub(p), pv.sub(p)).normalize();
        if (n.dot(po.sub(p)) < 0) n.negate();
      }

      L.p[i * 3] = p.x; L.p[i * 3 + 1] = p.y; L.p[i * 3 + 2] = p.z;
      L.nrm[i * 3] = n.x; L.nrm[i * 3 + 1] = n.y; L.nrm[i * 3 + 2] = n.z;
      // Where ribs meet, the blending swells them, so each gives a little way toward its ends:
      // the junction is then a web between ribs and not a knot. A drawn rib thins to a point.
      const ea = Math.max(0, 1 - t / 0.3), eb = Math.max(0, 1 - (1 - t) / 0.3);
      const give = 0.75 * blend * (Math.log(Math.max(1, A.deg)) * ea * ea + Math.log(Math.max(1, B.deg)) * eb * eb);
      // (where a wound body is narrower its ribs are finer, and where it is wider, heavier: though never by as much)
      // (a needle, which stands alone, keeps more of its thickness to its point than a spine drawn up from several ribs: it has to be made)
      const thick = e.r + ((e.r2 ?? e.r) - e.r) * t;
      L.r[i] = (e.whole ? thick : Math.max(thick * 0.45, thick - give)) * (e.cone ? 1 : 1 - (needle ? 0.66 : 0.92) * drawn) * (free ? 1 : Math.min(1.3, Math.max(0.55, Math.pow(scale(d), 0.75))));
      L.fl[i] = e.f2 !== undefined && e.f !== undefined ? e.f + (e.f2 - e.f) * t : e.f ?? (e.l < 0 ? 1 : R.flat + (1 - R.flat) * drawn);
    }
    // leaned about its own length: its flat side is turned, so one edge lies on the wall and the other stands off it
    if (e.pitch) {
      const c = Math.cos(e.pitch), sn = Math.sin(e.pitch);
      for (let i = 0; i <= m; i++) {
        const i0 = Math.max(0, i - 1) * 3, i1 = Math.min(m, i + 1) * 3;
        u.set(L.p[i1] - L.p[i0], L.p[i1 + 1] - L.p[i0 + 1], L.p[i1 + 2] - L.p[i0 + 2]).normalize();
        n.set(L.nrm[i * 3], L.nrm[i * 3 + 1], L.nrm[i * 3 + 2]);
        v.crossVectors(u, n);
        n.multiplyScalar(c).addScaledVector(v, sn).normalize();
        L.nrm[i * 3] = n.x; L.nrm[i * 3 + 1] = n.y; L.nrm[i * 3 + 2] = n.z;
      }
    }
    out.push(L);
  }
  return out;
}

/**
 * The field of distances. Each rib is laid in whole, then ribs are blended where they meet. Where more is to be laid
 * into it afterwards (see `growSolid`), `room` is the box that must be held for that: x0, y0, z0, x1, y1, z1.
 */
function rasterise(all: Line[], R: Recipe, spare = 0, room?: ArrayLike<number>): Field {
  // (armour is not webbed where its pieces come near one another: a seam stays a seam)
  const blend = Math.max(1e-4, Math.min(R.web, R.plan === 'plates' ? 0.16 : R.plan === 'bands' || R.plan === 'blades' ? 0.3 : R.plan === 'pleats' ? 0.25 : R.plan === 'scales' ? 0.4 : 9) * R.rib);
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (const L of all) {
    for (let i = 0; i < L.n; i++) {
      x0 = Math.min(x0, L.p[i * 3]); x1 = Math.max(x1, L.p[i * 3]);
      y0 = Math.min(y0, L.p[i * 3 + 1]); y1 = Math.max(y1, L.p[i * 3 + 1]);
      z0 = Math.min(z0, L.p[i * 3 + 2]); z1 = Math.max(z1, L.p[i * 3 + 2]);
    }
  }
  const pad0 = R.rib * 3 + blend * 5;
  const h = (Math.max(x1 - x0, y1 - y0, z1 - z0) + pad0 * 2) / R.res;
  const far = Math.max(blend * 4.5, h * 2);
  const pad = R.rib * 2.6 * Math.sqrt(R.flat) + far + h * 2;
  // The field must hold the whole of the bone, with air round it on every side: where bone reaches the edge of the
  // field its skin is cut off there, and is left open (a hole, in a print). Most ribs are no wider than `pad` allows
  // for; a slab or a fold can be, so each is measured by its own width, and the field is grown by whole steps on any
  // side that needs it. (By whole steps, so that a body that already fitted is sampled exactly where it was.)
  let lx = 0, ly = 0, lz = 0, hx = 0, hy = 0, hz = 0;
  for (const L of all) {
    for (let i = 0; i < L.n; i++) {
      const out = L.r[i] * Math.sqrt(L.fl[i]) + far + h * 2 + spare;
      lx = Math.max(lx, x0 - pad - (L.p[i * 3] - out)); hx = Math.max(hx, L.p[i * 3] + out - (x1 + pad));
      ly = Math.max(ly, y0 - pad - (L.p[i * 3 + 1] - out)); hy = Math.max(hy, L.p[i * 3 + 1] + out - (y1 + pad));
      lz = Math.max(lz, z0 - pad - (L.p[i * 3 + 2] - out)); hz = Math.max(hz, L.p[i * 3 + 2] + out - (z1 + pad));
    }
  }
  // (room for what is laid in afterwards is found the same way: by whole steps, so the bone is sampled where it always is)
  if (room) {
    const out = far + h * 4 + spare;
    lx = Math.max(lx, x0 - pad - (room[0] - out)); hx = Math.max(hx, room[3] + out - (x1 + pad));
    ly = Math.max(ly, y0 - pad - (room[1] - out)); hy = Math.max(hy, room[4] + out - (y1 + pad));
    lz = Math.max(lz, z0 - pad - (room[2] - out)); hz = Math.max(hz, room[5] + out - (z1 + pad));
  }
  const more = (by: number) => Math.ceil(by / h - 1e-9);
  const ox = x0 - pad - more(lx) * h, oy = y0 - pad - more(ly) * h, oz = z0 - pad - more(lz) * h;
  const nx = Math.ceil((x1 - x0 + pad * 2) / h) + 1 + more(lx) + more(hx);
  const ny = Math.ceil((y1 - y0 + pad * 2) / h) + 1 + more(ly) + more(hy);
  const nz = Math.ceil((z1 - z0 + pad * 2) / h) + 1 + more(lz) + more(hz);
  const sxy = nx * ny;
  const S = new Float32Array(sxy * nz);
  let scratch = new Float32Array(1 << 15);

  // One rib laid into `scratch`: how far each point of the box it can reach is from it. (`far` is how far off it is still told.)
  let ax = 0, ay = 0, az = 0, wx = 0, wy = 0, wz = 0;
  const lay = (L: Line, far: number): boolean => {
    // the box this rib can reach
    let bx = 0, by = 0, bz = 0;
    ax = nx; ay = ny; az = nz;
    for (let i = 0; i < L.n; i++) {
      const reach = L.r[i] * Math.sqrt(L.fl[i]) + far;
      ax = Math.min(ax, Math.floor((L.p[i * 3] - reach - ox) / h));
      ay = Math.min(ay, Math.floor((L.p[i * 3 + 1] - reach - oy) / h));
      az = Math.min(az, Math.floor((L.p[i * 3 + 2] - reach - oz) / h));
      bx = Math.max(bx, Math.ceil((L.p[i * 3] + reach - ox) / h));
      by = Math.max(by, Math.ceil((L.p[i * 3 + 1] + reach - oy) / h));
      bz = Math.max(bz, Math.ceil((L.p[i * 3 + 2] + reach - oz) / h));
    }
    ax = Math.max(0, ax); ay = Math.max(0, ay); az = Math.max(0, az);
    bx = Math.min(nx - 1, bx); by = Math.min(ny - 1, by); bz = Math.min(nz - 1, bz);
    wx = bx - ax + 1; wy = by - ay + 1; wz = bz - az + 1;
    if (wx <= 0 || wy <= 0 || wz <= 0) return false;
    const size = wx * wy * wz;
    if (scratch.length < size) scratch = new Float32Array(size * 2);
    scratch.fill(1e9, 0, size);

    for (let i = 0; i + 1 < L.n; i++) {
      const Ax = L.p[i * 3], Ay = L.p[i * 3 + 1], Az = L.p[i * 3 + 2];
      const Bx = L.p[i * 3 + 3], By = L.p[i * 3 + 4], Bz = L.p[i * 3 + 5];
      const ex = Bx - Ax, ey = By - Ay, ez = Bz - Az;
      const e2 = ex * ex + ey * ey + ez * ez || 1e-12;
      // nothing is let thinner than the field can hold, or a spine would break into beads
      const ra = Math.max(L.r[i], h * 0.8), rb = Math.max(L.r[i + 1], h * 0.8), fa = L.fl[i], fb = L.fl[i + 1];
      const nax = L.nrm[i * 3], nay = L.nrm[i * 3 + 1], naz = L.nrm[i * 3 + 2];
      const nbx = L.nrm[i * 3 + 3], nby = L.nrm[i * 3 + 4], nbz = L.nrm[i * 3 + 5];
      const reach = Math.max(ra * Math.sqrt(fa), rb * Math.sqrt(fb)) + far;
      const ix0 = Math.max(ax, Math.floor((Math.min(Ax, Bx) - reach - ox) / h));
      const iy0 = Math.max(ay, Math.floor((Math.min(Ay, By) - reach - oy) / h));
      const iz0 = Math.max(az, Math.floor((Math.min(Az, Bz) - reach - oz) / h));
      const ix1 = Math.min(bx, Math.ceil((Math.max(Ax, Bx) + reach - ox) / h));
      const iy1 = Math.min(by, Math.ceil((Math.max(Ay, By) + reach - oy) / h));
      const iz1 = Math.min(bz, Math.ceil((Math.max(Az, Bz) + reach - oz) / h));
      for (let z = iz0; z <= iz1; z++) {
        const pz = oz + z * h - Az;
        for (let y = iy0; y <= iy1; y++) {
          const py = oy + y * h - Ay;
          let k = (ix0 - ax) + (y - ay) * wx + (z - az) * wx * wy;
          for (let x = ix0; x <= ix1; x++, k++) {
            const px = ox + x * h - Ax;
            let t = (px * ex + py * ey + pz * ez) / e2;
            t = t < 0 ? 0 : t > 1 ? 1 : t;
            const vx = px - ex * t, vy = py - ey * t, vz = pz - ez * t;
            const f = fa + (fb - fa) * t;
            let dist: number;
            if (f === 1) {
              dist = Math.sqrt(vx * vx + vy * vy + vz * vz);
            } else if (L.slab) {
              // a slab: so wide, so thick, and round at its edge
              const vn = vx * (nax + (nbx - nax) * t) + vy * (nay + (nby - nay) * t) + vz * (naz + (nbz - naz) * t);
              const vt2 = vx * vx + vy * vy + vz * vz - vn * vn, r = ra + (rb - ra) * t, root = Math.sqrt(f), half = r / root;
              const past = Math.sqrt(vt2 > 0 ? vt2 : 0) - (r * root - half);
              dist = Math.sqrt((past > 0 ? past * past : 0) + vn * vn) - half + r;
            } else {
              // a rib is a ribbon: wide along the wall, thin through it
              const vn = vx * (nax + (nbx - nax) * t) + vy * (nay + (nby - nay) * t) + vz * (naz + (nbz - naz) * t);
              const vt2 = vx * vx + vy * vy + vz * vz - vn * vn;
              dist = Math.sqrt((vt2 > 0 ? vt2 : 0) / f + vn * vn * f);
            }
            dist -= ra + (rb - ra) * t;
            if (dist < scratch[k]) scratch[k] = dist;
          }
        }
      }
    }
    return true;
  };

  let fine = false;
  for (const L of all) {
    if (L.fine) { fine = true; continue; }
    if (!lay(L, far)) continue;
    for (let z = 0, k = 0; z < wz; z++) {
      for (let y = 0; y < wy; y++) {
        let g = ax + (y + ay) * nx + (z + az) * sxy;
        for (let x = 0; x < wx; x++, k++, g++) {
          const dist = scratch[k];
          if (dist < far) S[g] += Math.exp(-dist / blend);
        }
      }
    }
  }

  for (let i = 0; i < S.length; i++) S[i] = S[i] > 0 ? Math.min(far, -blend * Math.log(S[i])) : far;
  // Fine work (see `Rib.fine`), laid over what the ribs have made: each piece is joined to whatever is there by the
  // least of the two distances, rounded only where they are within half a step of the field of one another. So a
  // pearl on a rib is a ball standing on it, and the threads of a veil do not fill the holes between them.
  if (fine) {
    const kk = 0.45 * h, near = Math.min(far, 3 * h);
    for (const L of all) {
      if (!L.fine || !lay(L, near)) continue;
      for (let z = 0, k = 0; z < wz; z++) {
        for (let y = 0; y < wy; y++) {
          let g = ax + (y + ay) * nx + (z + az) * sxy;
          for (let x = 0; x < wx; x++, k++, g++) {
            const dist = scratch[k];
            if (dist >= near) continue;
            const was = S[g], least = dist < was ? dist : was, gap = Math.abs(dist - was);
            S[g] = gap > 6 * kk ? least : least - kk * Math.log(1 + Math.exp(-gap / kk));
          }
        }
      }
    }
  }
  // Openings (see `Recipe.carve`). Inside one the field is made air, by as much as the point is inside it; so its
  // edge is cut as round as the hollow is, and the skin still closes over what is left.
  for (const c of R.carve ?? []) {
    const [cx, cy, cz] = c.at, [rx, ry, rz] = c.r, least = Math.min(rx, ry, rz);
    const ix0 = Math.max(0, Math.floor((cx - rx - ox) / h) - 1), ix1 = Math.min(nx - 1, Math.ceil((cx + rx - ox) / h) + 1);
    const iy0 = Math.max(0, Math.floor((cy - ry - oy) / h) - 1), iy1 = Math.min(ny - 1, Math.ceil((cy + ry - oy) / h) + 1);
    const iz0 = Math.max(0, Math.floor((cz - rz - oz) / h) - 1), iz1 = Math.min(nz - 1, Math.ceil((cz + rz - oz) / h) + 1);
    for (let z = iz0; z <= iz1; z++) {
      const qz = (oz + z * h - cz) / rz;
      for (let y = iy0; y <= iy1; y++) {
        const qy = (oy + y * h - cy) / ry;
        for (let x = ix0, g = ix0 + y * nx + z * sxy; x <= ix1; x++, g++) {
          const qx = (ox + x * h - cx) / rx, inside = (1 - Math.sqrt(qx * qx + qy * qy + qz * qz)) * least;
          if (inside > S[g]) S[g] = Math.min(far, inside);
        }
      }
    }
  }
  // And it is made sure of: if there is bone anywhere on the outside of the field after all (many pieces lying over
  // one another swell a little past any one of them), the field is made again with more air round it. No body is
  // ever handed on with its skin cut off at the edge.
  let cut = false;
  for (let z = 0; z < nz && !cut; z++) {
    for (let y = 0; y < ny && !cut; y++) {
      const edge = z === 0 || z === nz - 1 || y === 0 || y === ny - 1, row = y * nx + z * sxy;
      if (edge) { for (let x = 0; x < nx; x++) if (S[row + x] <= 0) { cut = true; break; } }
      else if (S[row] <= 0 || S[row + nx - 1] <= 0) cut = true;
    }
  }
  if (cut && spare < h * 64) return rasterise(all, R, spare > 0 ? spare * 2 : h * 4, room);
  return { data: S, nx, ny, nz, h, ox, oy, oz };
}

/**
 * Which of the skin is pearl (see `Recipe.pearls`): 1 on a pearl, 0 on the bone it stands on, and between the two
 * round its foot. So whatever finishes the bone can finish its pearls otherwise: a drop of ink on porcelain, a pearl on
 * glass. Nothing, where the body has no pearls.
 */
function beaded(all: Line[], pos: Float32Array, h: number): Float32Array | null {
  const beads = all.filter((L) => L.bead);
  if (!beads.length) return null;
  const n = pos.length / 3, out = new Float32Array(n);
  // the skin's points, sorted into boxes, so that each pearl is held against only the points near it
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < n; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  const box = 4 * h, nx = Math.max(1, Math.ceil((x1 - x0) / box) + 1), ny = Math.max(1, Math.ceil((y1 - y0) / box) + 1), nz = Math.max(1, Math.ceil((z1 - z0) / box) + 1);
  const of = (i: number) => Math.floor((pos[i * 3] - x0) / box) + nx * (Math.floor((pos[i * 3 + 1] - y0) / box) + ny * Math.floor((pos[i * 3 + 2] - z0) / box));
  const start = new Uint32Array(nx * ny * nz + 1), held = new Uint32Array(n);
  for (let i = 0; i < n; i++) start[of(i) + 1]++;
  for (let c = 0; c < nx * ny * nz; c++) start[c + 1] += start[c];
  const at = start.slice(0, nx * ny * nz);
  for (let i = 0; i < n; i++) held[at[of(i)]++] = i;
  const lim = (v: number, m: number) => Math.min(m - 1, Math.max(0, v));
  for (const L of beads) {
    const ax = L.p[0], ay = L.p[1], az = L.p[2], ex = L.p[3] - ax, ey = L.p[4] - ay, ez = L.p[5] - az, e2 = ex * ex + ey * ey + ez * ez;
    const r = Math.max(L.r[0], 0.8 * h), far = r * 1.35 + h;
    const i0 = lim(Math.floor((Math.min(ax, ax + ex) - far - x0) / box), nx), i1 = lim(Math.floor((Math.max(ax, ax + ex) + far - x0) / box), nx);
    const j0 = lim(Math.floor((Math.min(ay, ay + ey) - far - y0) / box), ny), j1 = lim(Math.floor((Math.max(ay, ay + ey) + far - y0) / box), ny);
    const k0 = lim(Math.floor((Math.min(az, az + ez) - far - z0) / box), nz), k1 = lim(Math.floor((Math.max(az, az + ez) + far - z0) / box), nz);
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const c = i + nx * (j + ny * k);
      for (let m = start[c]; m < start[c + 1]; m++) {
        const v = held[m], px = pos[v * 3] - ax, py = pos[v * 3 + 1] - ay, pz = pos[v * 3 + 2] - az;
        const t = e2 > 1e-12 ? Math.min(1, Math.max(0, (px * ex + py * ey + pz * ez) / e2)) : 0;
        const d = Math.hypot(px - ex * t, py - ey * t, pz - ez * t) - r;
        // (on it, and for a little way off it: round its foot the one runs into the other)
        const on = d <= 0.02 * r ? 1 : d >= 0.3 * r ? 0 : 1 - (d - 0.02 * r) / (0.28 * r);
        if (on > out[v]) out[v] = on;
      }
    }
  }
  return out;
}

/**
 * Keeps the skeleton and drops its crumbs. Where a rib thins to less than the field can hold, a speck of it may be
 * left joined to nothing; and where two broad pieces close over each other, a bubble may be shut inside the bone.
 * Neither is part of a skeleton: the speck would fall out of a print, and the bubble is better filled. So every
 * piece of the skin much smaller than its largest is left out.
 */
function whole(pos: Float32Array, idx: Uint32Array) {
  const n = pos.length / 3, head = new Int32Array(n);
  for (let i = 0; i < n; i++) head[i] = i;
  const find = (x: number) => { while (head[x] !== x) { head[x] = head[head[x]]; x = head[x]; } return x; };
  for (let i = 0; i < idx.length; i += 3) { const a = find(idx[i]); head[find(idx[i + 1])] = a; head[find(idx[i + 2])] = a; }
  const size = new Int32Array(n);
  let most = 0;
  for (let i = 0; i < n; i++) most = Math.max(most, ++size[find(i)]);
  if (most === n) return { position: pos, index: idx };
  const to = new Int32Array(n).fill(-1);
  let kept = 0;
  for (let i = 0; i < n; i++) if (size[find(i)] >= most * 0.03) to[i] = kept++;
  const position = new Float32Array(kept * 3), index = new Uint32Array(idx.length);
  for (let i = 0; i < n; i++) if (to[i] >= 0) position.set(pos.subarray(i * 3, i * 3 + 3), to[i] * 3);
  let faces = 0;
  for (let i = 0; i < idx.length; i += 3) if (to[idx[i]] >= 0) { index[faces++] = to[idx[i]]; index[faces++] = to[idx[i + 1]]; index[faces++] = to[idx[i + 2]]; }
  return { position, index: index.slice(0, faces) };
}

/**
 * Takes the grain of the field out of the skin. Each point moves toward the middle of its
 * neighbours and then back out by a little more, so thin ribs are smoothed without wasting away.
 */
function relax(pos: Float32Array, idx: Uint32Array, rounds: number) {
  const n = pos.length / 3;
  const sum = new Float32Array(pos.length), cnt = new Uint16Array(n);
  for (let r = 0; r < rounds * 2; r++) {
    const k = r % 2 === 0 ? 0.5 : -0.53;
    sum.fill(0); cnt.fill(0);
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i], b = idx[i + 1], c = idx[i + 2];
      for (let j = 0; j < 3; j++) {
        const pa = pos[a * 3 + j], pb = pos[b * 3 + j], pc = pos[c * 3 + j];
        sum[a * 3 + j] += pb + pc; sum[b * 3 + j] += pa + pc; sum[c * 3 + j] += pa + pb;
      }
      cnt[a] += 2; cnt[b] += 2; cnt[c] += 2;
    }
    for (let v = 0; v < n; v++) {
      const m = cnt[v];
      if (m === 0) continue;
      for (let j = 0; j < 3; j++) pos[v * 3 + j] += (sum[v * 3 + j] / m - pos[v * 3 + j]) * k;
    }
  }
}

const RAYS = (() => {
  const out: number[] = [];
  for (let i = 0; i < 40; i++) {
    const y = 1 - (2 * (i + 0.5)) / 40, r = Math.sqrt(1 - y * y), a = i * 2.39996323;
    out.push(Math.cos(a) * r, y, Math.sin(a) * r);
  }
  return out;
})();

/**
 * How open each point of the skin is to the room, from 0 (deep among other ribs) to 1.
 * The lattice is taken coarsely, and from each point a fan of lines is walked outward
 * through it; what they pass through dims them. Bone stains by this, and is lit by it.
 */
function shade(F: Field, pos: Float32Array, nor: Float32Array): Float32Array {
  const K = 4;
  const cx = Math.ceil(F.nx / K), cy = Math.ceil(F.ny / K), cz = Math.ceil(F.nz / K);
  const occ = new Float32Array(cx * cy * cz);
  for (let z = 0, i = 0; z < F.nz; z++) {
    for (let y = 0; y < F.ny; y++) {
      const row = ((y / K) | 0) * cx + ((z / K) | 0) * cx * cy;
      for (let x = 0; x < F.nx; x++, i++) if (F.data[i] < 0) occ[row + ((x / K) | 0)] += 1 / (K * K * K);
    }
  }
  const cell = F.h * K, steps = 14;
  const out = new Float32Array(pos.length / 3);
  for (let v = 0; v < out.length; v++) {
    const nx = nor[v * 3], ny = nor[v * 3 + 1], nz = nor[v * 3 + 2];
    // (begun a little way off the surface, so a rib is not counted as hiding itself)
    const px = (pos[v * 3] - F.ox) / cell + nx * 1.1, py = (pos[v * 3 + 1] - F.oy) / cell + ny * 1.1, pz = (pos[v * 3 + 2] - F.oz) / cell + nz * 1.1;
    let seen = 0, of = 0;
    for (let r = 0; r < RAYS.length; r += 3) {
      const dx = RAYS[r], dy = RAYS[r + 1], dz = RAYS[r + 2];
      const c = dx * nx + dy * ny + dz * nz;
      if (c < 0.15) continue;
      let t = 1;
      for (let s = 1; s <= steps && t > 0.03; s++) {
        const x = (px + dx * s) | 0, y = (py + dy * s) | 0, z = (pz + dz * s) | 0;
        if (x < 0 || y < 0 || z < 0 || x >= cx || y >= cy || z >= cz) break;
        const o = occ[x + y * cx + z * cx * cy];
        if (o > 0) t *= 1 - Math.min(1, o * 1.7);
      }
      seen += t * c; of += c;
    }
    out[v] = of > 0 ? seen / of : 1;
  }
  return out;
}

/**
 * The order the lattice grows in. It starts at its lowest junction and runs out along the
 * ribs, each junction reached by the shortest way to it. For every point of the skin this
 * gives the point on the middle line of its rib that it thickens out from (`axis`), and
 * when the growing reaches it, from 0 at the start to 1 at the last tip (`born`).
 */
function growth(nodes: Node[], ribs: Rib[], all: Line[], position: Float32Array) {
  // how long each rib is, and how far along it each of its points lies
  const far: Float32Array[] = all.map((L) => {
    const f = new Float32Array(L.n);
    for (let i = 1; i < L.n; i++) f[i] = f[i - 1] + Math.hypot(L.p[i * 3] - L.p[i * 3 - 3], L.p[i * 3 + 1] - L.p[i * 3 - 2], L.p[i * 3 + 2] - L.p[i * 3 - 1]);
    return f;
  });
  const reach = new Float64Array(nodes.length).fill(Infinity), low = new Float64Array(nodes.length).fill(Infinity);
  const at: number[][] = nodes.map(() => []);
  ribs.forEach((e, i) => {
    at[e.a].push(i); at[e.b].push(i);
    low[e.a] = Math.min(low[e.a], all[i].p[1]); low[e.b] = Math.min(low[e.b], all[i].p[(all[i].n - 1) * 3 + 1]);
  });
  // what stands on a rib and not at the end of one (see `Node.host`) is reached from the two ends of that rib
  let links: [number, number][][] | null = null;
  if (nodes.some((nd) => nd.host)) {
    const N = nodes.length, of = new Map<number, number>();
    ribs.forEach((e, i) => { if (!e.fine && e.a !== e.b) of.set(Math.min(e.a, e.b) * N + Math.max(e.a, e.b), i); });
    const ls: [number, number][][] = nodes.map(() => []);
    nodes.forEach((nd, v) => {
      if (!nd.host) return;
      const [a, b, t] = nd.host, i = of.get(Math.min(a, b) * N + Math.max(a, b));
      if (i === undefined) return;
      const len = far[i][all[i].n - 1];
      ls[v].push([a, len * t], [b, len * (1 - t)]); ls[a].push([v, len * t]); ls[b].push([v, len * (1 - t)]);
    });
    links = ls;
  }
  // from the lowest junction outward; a part that no rib joins to the rest starts later, from its own lowest
  let most = 0;
  for (;;) {
    let root = -1;
    for (let i = 0; i < nodes.length; i++) if (reach[i] === Infinity && at[i].length > 0 && !nodes[i].late && (root < 0 || low[i] < low[root])) root = i;
    if (root < 0) for (let i = 0; i < nodes.length; i++) if (reach[i] === Infinity && at[i].length > 0 && (root < 0 || low[i] < low[root])) root = i;
    if (root < 0) break;
    reach[root] = most * 0.3;
    const open = new Set<number>([root]);
    while (open.size > 0) {
      let u = -1;
      for (const k of open) if (u < 0 || reach[k] < reach[u]) u = k;
      open.delete(u);
      for (const i of at[u]) {
        const v = ribs[i].a === u ? ribs[i].b : ribs[i].a, d = reach[u] + far[i][all[i].n - 1] * (ribs[i].slow ?? 1);
        if (d < reach[v]) { reach[v] = d; open.add(v); }
      }
      if (links) for (const [v, len] of links[u]) { const d = reach[u] + len; if (d < reach[v]) { reach[v] = d; open.add(v); } }
    }
    for (let i = 0; i < nodes.length; i++) if (reach[i] !== Infinity) most = Math.max(most, reach[i]);
  }
  most = Math.max(most, 1e-6);
  // when the growing reaches each point of each rib: from whichever end it comes to first
  const when: Float32Array[] = all.map((L, i) => {
    const w = new Float32Array(L.n), len = far[i][L.n - 1], slow = ribs[i].slow;
    if (slow) for (let k = 0; k < L.n; k++) w[k] = Math.min(reach[ribs[i].a] + far[i][k] * slow, reach[ribs[i].b] + (len - far[i][k]) * slow) / most;
    else for (let k = 0; k < L.n; k++) w[k] = Math.min(reach[ribs[i].a] + far[i][k], reach[ribs[i].b] + len - far[i][k]) / most;
    return w;
  });
  // the points of every rib, kept by where they are, so the nearest to a point of the skin is found without looking at them all
  const H = 0.07, cells = new Map<number, number[]>();
  const key = (x: number, y: number, z: number) => ((Math.floor(x / H) + 512) * 1024 + Math.floor(y / H) + 512) * 1024 + Math.floor(z / H) + 512;
  all.forEach((L, i) => {
    for (let k = 0; k < L.n; k++) {
      const c = key(L.p[k * 3], L.p[k * 3 + 1], L.p[k * 3 + 2]);
      let list = cells.get(c);
      if (!list) cells.set(c, (list = []));
      list.push(i * 32 + k);
    }
  });
  const n = position.length / 3, axis = new Float32Array(n * 3), born = new Float32Array(n);
  for (let v = 0; v < n; v++) {
    const x = position[v * 3], y = position[v * 3 + 1], z = position[v * 3 + 2];
    let best = -1, near = Infinity;
    for (let ring = 1; ring <= 3 && best < 0; ring++) {
      for (let a = -ring; a <= ring; a++) for (let b = -ring; b <= ring; b++) for (let c = -ring; c <= ring; c++) {
        const list = cells.get(key(x + a * H, y + b * H, z + c * H));
        if (!list) continue;
        for (const id of list) {
          const L = all[id >> 5], k = id & 31, d = (L.p[k * 3] - x) ** 2 + (L.p[k * 3 + 1] - y) ** 2 + (L.p[k * 3 + 2] - z) ** 2;
          if (d < near) { near = d; best = id; }
        }
      }
    }
    if (best < 0) { axis[v * 3] = x; axis[v * 3 + 1] = y; axis[v * 3 + 2] = z; born[v] = 1; continue; }
    // the nearest place on the two stretches of the rib that meet at that point
    const i = best >> 5, k = best & 31, L = all[i];
    let ax = L.p[k * 3], ay = L.p[k * 3 + 1], az = L.p[k * 3 + 2], w = when[i][k], d2 = near;
    for (const j of [k - 1, k]) {
      if (j < 0 || j + 1 >= L.n) continue;
      const px = L.p[j * 3], py = L.p[j * 3 + 1], pz = L.p[j * 3 + 2], qx = L.p[j * 3 + 3] - px, qy = L.p[j * 3 + 4] - py, qz = L.p[j * 3 + 5] - pz;
      const u = Math.min(1, Math.max(0, ((x - px) * qx + (y - py) * qy + (z - pz) * qz) / Math.max(1e-9, qx * qx + qy * qy + qz * qz)));
      const cx = px + qx * u, cy = py + qy * u, cz = pz + qz * u, d = (cx - x) ** 2 + (cy - y) ** 2 + (cz - z) ** 2;
      if (d <= d2) { d2 = d; ax = cx; ay = cy; az = cz; w = when[i][j] + (when[i][j + 1] - when[i][j]) * u; }
    }
    axis[v * 3] = ax; axis[v * 3 + 1] = ay; axis[v * 3 + 2] = az;
    born[v] = w;
  }
  return { axis, born };
}

export function growShell(R: Recipe): Shell {
  const t0 = performance.now();
  const net = network(R);
  const all = lines(R, net.nodes, net.ribs);
  const t1 = performance.now();
  const field = rasterise(all, R);
  const t2 = performance.now();
  const raw = surfaceNets(field.data, field.nx, field.ny, field.nz, field.h, field.ox, field.oy, field.oz), skin = whole(raw.position, raw.index);
  relax(skin.position, skin.index, 3);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(skin.position, 3));
  geometry.setIndex(new THREE.BufferAttribute(skin.index, 1));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  const t3 = performance.now();
  geometry.setAttribute('aAO', new THREE.BufferAttribute(shade(field, skin.position, geometry.getAttribute('normal').array as Float32Array), 1));
  const grown = growth(net.nodes, net.ribs, all, skin.position);
  geometry.setAttribute('aAxis', new THREE.BufferAttribute(grown.axis, 3));
  geometry.setAttribute('aBorn', new THREE.BufferAttribute(grown.born, 1));
  const pearl = beaded(all, skin.position, field.h);
  if (pearl) geometry.setAttribute('aBead', new THREE.BufferAttribute(pearl, 1));
  const t4 = performance.now();

  return {
    geometry, field,
    wall: { sites: net.sites, group: net.group, ports: net.ports, inner: net.inner, depth: R.inner, ...(net.veiled.length ? { veiled: net.veiled } : {}), ...(net.margins.length ? { margins: net.margins } : {}), ...(net.stands.length ? { stands: net.stands } : {}) },
    counts: { cells: net.cells, ribs: net.ribs.length, points: skin.position.length / 3, faces: skin.index.length / 3 },
    ms: { network: t1 - t0, field: t2 - t1, skin: t3 - t2, shade: t4 - t3 },
  };
}

/**
 * A skeleton with something more made one piece with it: for a print, the sheets it holds (see src/export/sheets.ts).
 * `room` is the box that is to be held besides the bone (x0, y0, z0, x1, y1, z1), and `lay` puts the rest into the
 * field once the bone is in it. The bone is sampled exactly where it is sampled alone, so it is the same bone; and one
 * skin is drawn over the two, so what touches is one piece. Only the skin comes back, and how fine the field was.
 */
export function growSolid(R: Recipe, room: ArrayLike<number>, lay: (F: Field) => void): { position: Float32Array; index: Uint32Array; h: number } {
  const net = network(R), field = rasterise(lines(R, net.nodes, net.ribs), R, 0, room);
  lay(field);
  const raw = surfaceNets(field.data, field.nx, field.ny, field.nz, field.h, field.ox, field.oy, field.oz), skin = whole(raw.position, raw.index);
  relax(skin.position, skin.index, 3);
  return { position: skin.position, index: skin.index, h: field.h };
}

const FORM: Form = { stretch: [1, 1, 1], lobes: 0, fold: 0, bump: 0.06, taper: 0, twist: 0, bend: 0, open: 0 };
const BASE: Recipe = {
  seed: 1, cells: 150, grade: 0.2, rib: 0.022, flat: 1.6, web: 0.7,
  inner: 0, ports: 0, spikes: 0, reach: 0.4, form: FORM, res: 256,
};

/** Starting points, each after one of the shell studies in the brief. */
/** Whether a body's wall is closed over, as plates, scales, bands, blades and pleats are, and not a net that is mostly air. */
export const closed = (R: Recipe) => R.plan === 'plates' || R.plan === 'scales' || R.plan === 'bands' || R.plan === 'blades' || R.plan === 'pleats';

export const STUDIES: Record<string, Recipe> = {
  crown: {
    ...BASE, seed: 11, cells: 110, grade: 0.25, rib: 0.026, flat: 2, web: 0.6, inner: 0.66, spikes: 0.2, reach: 0.4,
    form: { ...FORM, stretch: [1, 0.94, 1], bump: 0.09 },
  },
  mantle: {
    ...BASE, seed: 4, cells: 170, grade: -0.45, rib: 0.02, flat: 2.1, inner: 0.82, spikes: 0.03, reach: 0.34,
    form: { ...FORM, stretch: [0.62, 1.55, 0.44], bump: 0.1, taper: -0.32, twist: 0.7, bend: 0.16, open: 0.2 },
  },
  folds: {
    ...BASE, seed: 7, cells: 190, grade: 0.1, rib: 0.023, flat: 1.8, ports: 3, spikes: 0.07, reach: 0.3,
    form: { ...FORM, stretch: [1, 0.86, 1], lobes: 5, fold: 0.3, bump: 0.08, twist: 0.35 },
  },
  arms: {
    ...BASE, seed: 9, cells: 160, grade: 0, rib: 0.021, flat: 1.9, spikes: 0.04, reach: 0.4,
    form: { ...FORM, stretch: [1, 0.5, 1], lobes: 3, fold: 0.62, bump: 0.07, twist: 0.5, bend: 0.1 },
  },
  // the walls that are not nets, and what a net may carry: each after a thing that grows by a rule
  plates: {
    ...BASE, seed: 5, cells: 46, plan: 'plates', rib: 0.022, web: 0.4, mixed: 0.5,
    form: { ...FORM, stretch: [1, 0.9, 1], lobes: 4, fold: 0.14, bump: 0.08 },
  },
  scales: {
    ...BASE, seed: 21, cells: 89, plan: 'scales', rib: 0.022, web: 0.45,
    form: { ...FORM, stretch: [0.82, 1.3, 0.82], bump: 0.05, taper: -0.2, bend: 0.12 },
  },
  bands: {
    ...BASE, seed: 8, plan: 'bands', rows: 9, rib: 0.024, web: 0.45,
    form: { ...FORM, stretch: [0.78, 1.4, 0.78], bump: 0.05, taper: -0.15, bend: 0.3 },
  },
  nautilus: {
    ...BASE, seed: 3, cells: 190, septa: 12, rib: 0.021, reach: 0.1,
    form: { ...FORM, stretch: [0.28, 1.4, 0.3], bump: 0.05, coil: 5.2, coilGrow: Math.log(2.618034) / (2 * Math.PI), coilRise: 0, open: 0.13 },
  },
  wings: {
    ...BASE, seed: 12, cells: 64, wings: 5, span: 1.6, rib: 0.021, spikes: 0.02,
    form: { ...FORM, stretch: [0.46, 1.25, 0.46], bump: 0.07, twist: 0.3 },
  },
  blades: {
    ...BASE, seed: 6, plan: 'blades', rows: 19, rib: 0.022, web: 0.45, reach: 0.15, grade: 0.4,
    form: { ...FORM, stretch: [0.5, 1.3, 0.5], bump: 0.07, dimple: -0.35, bend: 0.22 },
  },
  pleats: {
    ...BASE, seed: 4, plan: 'pleats', rows: 40, rib: 0.022, web: 0.45,
    form: { ...FORM, stretch: [0.3, 1.4, 0.32], bump: 0.04, coil: 3.7, coilGrow: Math.log(3) / (2 * Math.PI), coilRise: 0 },
  },
  diatom: {
    ...BASE, seed: 13, cells: 322, valves: 144, rib: 0.019, flat: 1.7, web: 0.6, grade: 0, reach: 0.16,
    form: { ...FORM, stretch: [1.08, 0.36, 1.08], bump: 0.02, drum: 0.5 },
  },
  'sand dollar': {
    ...BASE, seed: 10, cells: 330, petals: 5, rib: 0.02, flat: 1.7, web: 0.6, grade: 0, reach: 0.13,
    form: { ...FORM, stretch: [1.2, 0.36, 1.2], bump: 0.03, lobes: 5, fold: 0.045, spiral: 0, sole: 0.72 },
  },
  // after Montse's four sheets and Mot's membrane studies: what a net may be made of, and what may stand on it
  // (03, the asymmetric lattice: trunks and fine work, cells of very unlike sizes, nearly but not quite two-sided)
  veined: {
    ...BASE, seed: 31, cells: 120, grade: 0.45, mixed: 1.3, rib: 0.024, flat: 1.9, web: 0.6, veined: 0.9, spikes: 0.05, reach: 0.35, steady: true,
    form: { ...FORM, stretch: [0.9, 1.05, 0.85], bump: 0.08, mirror: 0.75, lop: 0.3 },
  },
  // (01, the beaded ridges: rows of beads along its heavier ribs, the largest five times the smallest)
  beaded: {
    ...BASE, seed: 11, cells: 110, grade: 0.25, rib: 0.026, flat: 2, web: 0.6, inner: 0.66, spikes: 0.2, reach: 0.4, veined: 1, pearls: 0.9, veil: 0.5, steady: true,
    form: { ...FORM, stretch: [1, 0.94, 1], bump: 0.09, mirror: 0.8 },
  },
  // (04, the layered core: two walls, and its cells closed with pierced sheets set back behind the ribs)
  veiled: {
    ...BASE, seed: 17, cells: 90, grade: 0.2, rib: 0.027, flat: 1.9, web: 0.6, inner: 0.66, spikes: 0.06, reach: 0.35, veined: 0.5, veil: 0.65, pore: 0.55, steady: true,
    form: { ...FORM, stretch: [1, 0.96, 1], bump: 0.08 },
  },
  // (the ivory with two lace fans: fans of forking rays with lace between them, threads hanging below)
  fans: {
    ...BASE, seed: 12, cells: 44, rib: 0.03, veil: 0.6, pearls: 0.8, strings: 6, crests: 2, crest: 1.3, steady: true,
    form: { ...FORM, stretch: [0.5, 1.0, 0.6], bump: 0.07, twist: 0.2, mirror: 0.9 },
  },
  // (02, the suspended membranes: a slender body with windows, horns at its ends, and four frames to hang sheets from)
  sheets: {
    ...BASE, seed: 12, cells: 30, rib: 0.03, flat: 1.2, web: 0.6, veined: 0.7, ports: 3, reach: 0.5, pearls: 0.6, horns: 4,
    crests: 4, crest: 1.1, fingers: 5, mesh: 3, curl: 0, sheet: 1, pore: 1, steady: true,
    form: { ...FORM, stretch: [0.42, 1.0, 0.45], bump: 0.07, dimple: -0.3, mirror: 0.9 },
  },
};
