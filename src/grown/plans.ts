// What a plan is: where the living end of a body goes next, how large it is, and what begins on it.
//
// A body is one living skin of cells, one cell to a pore, that grows and hardens as sim.ts has it. What lives inside pushes that skin out. In the
// older bodies that are strands, and the skin is stretched over them as a tent is: that is sim.ts by itself. In all the others it is one trunk that
// goes forward with the days, and each day leaves its own breadth in it: that is a plan, and laid.ts has them all.

import type { Laid } from './laid.ts';
import type { Day } from './sim.ts';
import type { Trunk } from './trunk.ts';

/** What a body that lies on its side is like, by its place and its month (see kinds.ts): each from nothing to one */
export interface Build {
  kind: Laid;
  /** whose wall it has, if that is not the one of its kind: a body that two others made together grows as the one of them does, and has the wall of the other */ wall?: Laid;
  /** how large it is, against the others of its kind */ size: number;
  /** and how much of their size it can come to, if it has only a part of their days: one, where this is left out */ part?: number;
  /** how slender its arms are */ slender: number;
  /** what chance has in it apart from its cells: where its wall is thick and where it is thin, and how it lies in there. A whole number, and one to each body */ lot?: number;
  /** how long its pores are the way it grows */ rows: number;
  /** how strongly it bends in the wind, and how much it is arched: one, where these are left out */ wind?: number; arch?: number;
  /** which way round it winds, and the wind draws out what is on it (1 or -1; frame.ts says it, by how it is held): by chance, where this is left out */ turns?: 1 | -1;
  /** what lies at its place, one by one: where from its tail to its front, on which side (-1 to 1), and how large (pools, at Dallol) */ marks?: number[][];
  /** how wide its pores are against the usual ones, where they are not grown but laid (raw.ts) */ pores?: number;
  /** what a maker moved by hand on it, each from less one to one (hands.ts): how many arms it has, how long they are, how much they curl, how far down they hang; how broad it is, how long, and how much of it the life inside fills; and how fast it grows (speed.ts) */ by?: By;
}
export interface By { arms?: number; long?: number; curl?: number; hang?: number; full?: number; tall?: number; life?: number; fast?: number }
/** a wide opening that a plan leaves: where, which way out, how wide, and from which day */
export interface Mouth { at: number[]; way: number[]; wide: number; day: number; /** a window: which way it is drawn out, and how many times longer than wide it is */ along?: number[]; longer?: number; /** how many measured pools it is for; and whether it is a lesser basin of such */ pools?: number; lesser?: boolean; /** a slit: the line it follows, x, y, z and half its width, place by place, and the day each was open */ line?: number[]; open?: number[] }
/** an arm that is to begin: which way, how long, where it sets out from; how thick it is, the way out and the way along the body where it begins, and from which to which angle between the two it turns */
export interface Start { u: number[]; long: number; from: number[]; arm: { thick: number; out: number[]; along: number[]; from: number; to: number; /** how much faster than others it grows */ pace?: number } }
/** what a plan knows of the hour */
export interface Now { t: number; dt: number; flow: number; wind: number; cold: number; wet: number; moist: number; wx: number; wz: number; /** the place's own reading (see laid.ts) */ own: number; /** how far it is drawn toward the other one by its side, or kept off it: to the right, and up its back */ px: number; pz: number; /** how much it has had of the other one, up to one, or has given it, down to less one (course.ts) */ fed: number; day: Day }

export interface Plan {
  /** the living end, how broad it is, and the way it goes */ front: number[]; wide: number; axis: number[];
  /** its slices (see trunk.ts); and balls that lie within it, each x, y, z, how large, and the day it was laid */ trunk: Trunk; balls: number[][];
  mouths: Mouth[];
  /** how large the ball is that it begins as, against that of an older body; how large a cell can be on an arm for the room it has there */ begins: number; close: number; /** how much sooner than an older one it sets; and how much more alike its pores are */ sets: number; even: number;
  /** a step of time: and the arms that begin in it */ step(n: Now): Start[];
  /** which way the pores are drawn out at a place, and how many times longer than wide they may grow */ grain(x: number, y: number, z: number, to: number[]): number;
  /** how fast a place on its wall is held to what was laid there, from nothing to one, and which way that lies */ sticks(x: number, y: number, z: number, to: number[]): number;
  /** how broad it is where a place on its wall is nearest to it, from its middle to the wall */ girth(x: number, y: number, z: number): number;
  /** how deep a place lies in it, and which way is out; how soft its wall is still kept there; and how large its pores may grow there, against the others */
  push(x: number, y: number, z: number, to: number[]): number; tender(x: number, y: number, z: number): number; bore(x: number, y: number, z: number): number;
}
