// How a meeting turns out. Nothing here draws anything: it is the rule alone, so it can be
// read, and tried against a month of real hours, apart from the room.
//
// Each body carries one thing and is short of others (see `carries` and `needs` in a
// specimen's file). Two bodies fit when one needs what the other carries:
//
//   both ways    each needs what the other carries. Everything can happen between them,
//                and only these can join into one skeleton and leave a bud
//   one way      one has what the other needs, and wants nothing back. Something can pass,
//                the one way, and the receiver keeps a piece of the giver
//   not at all   neither has any use for what the other carries. One reaches, holds, and
//                is let go. Nothing passes
//
// What then happens is settled by the hour: how much the first has (p), how much room the
// second has (c), the gusts, and, for a bud, the moon.
//
// A hunter is another matter (see `hunt`). It does not wait to be offered anything. It
// takes what the other carries from whoever has no use for what it carries itself, and
// only finds out afterwards whether that was any good to it: what it was short of feeds
// it, and what harms it poisons it. With a body that is short of what the hunter carries
// it deals as any other does.
//
// And now and then one of them dies of it (see `draining`). Where the one that takes is all
// but empty, and the other has all but nothing to spare, what is taken is not what can be
// spared: it goes on until there is no more. Nobody means it. A hunter with its reach nearly
// full out, on a body that is nearly wholly slack, does the same and takes all there is.

export type Outcome = 'fusion' | 'offspring' | 'exchange' | 'circling' | 'gift' | 'transfer' | 'withdrawal' | 'refusal' | 'taking' | 'draining';
export type Fit = 'both' | 'one' | 'none';

export interface Hour {
  /** what the first has to give, and the room the second has for it, each 0 to 1 */
  p: number;
  c: number;
  /** the lit part of the moon, 0 to 1, and the gusts in km/h */
  moon: number;
  gust: number;
}

/** `fwd`: the second needs what the first carries. `back`: the first needs what the second carries. */
export function decide(h: Hour, fwd: boolean, back: boolean, canJoin = true): Outcome {
  const { p, c } = h, gale = h.gust >= 40;
  // too little on one side and too much want on the other: it is taken all the same, and all of it
  if (!gale && (fwd || back) && p <= SPENT && c >= RAVENOUS) return 'draining';
  if (fwd && back) {
    // far more than one can hold, and room in the other, more than one strand can carry: they join
    if (canJoin && p >= 0.75 && c >= 0.5) return h.moon >= 0.5 ? 'offspring' : 'fusion';
    if (p >= 0.5 && c >= 0.5) return 'exchange';
    if (gale) return 'circling';
    if (p < 0.3 && c < 0.35) return 'gift';
    return p + c >= 0.6 && p > 0.15 && c > 0.15 ? 'transfer' : 'withdrawal';
  }
  if (gale) return 'circling';
  if (fwd) return p + c >= 0.6 && p > 0.15 && c > 0.15 ? 'transfer' : 'withdrawal';
  if (back) {
    // it runs the other way: what the second has, and the room the first has for it
    const q = 1 - c, r = 1 - p;
    return q + r >= 0.6 && q > 0.15 && r > 0.15 ? 'gift' : 'withdrawal';
  }
  return 'refusal';
}

/**
 * A hunt. Here `p` is how far the hunter's reach is out (its own reading), and `c` how
 * slack the other is holding itself (what it has not got of its own). In a gale nothing can
 * be held; with its reach hardly out it falls short; otherwise it takes, and the more the
 * further out it is and the slacker the other.
 */
export function hunt(h: Hour): Outcome {
  if (h.gust >= 40) return 'circling';
  // with its reach nearly full out, on a body with next to nothing of its own, it takes all there is
  if (h.p >= 0.85 && h.c >= 0.8) return 'draining';
  return h.p < 0.25 ? 'withdrawal' : 'taking';
}

/** how little is next to nothing to spare, and how much room is ravenous */
const SPENT = 0.1, RAVENOUS = 0.85;

/**
 * Which of the two is emptied in a `draining`: the first (0) or the second (1). Whichever is being taken from. Where
 * each is short of what the other carries, both are all but empty, and it is the one with less.
 */
export function drained(h: Hour, fwd: boolean, back: boolean): 0 | 1 {
  if (fwd && back) return h.p <= 1 - h.c ? 0 : 1;
  return fwd ? 0 : 1;
}

/** how many beads a hunter gets away with */
export const haul = (h: Hour) => Math.max(1, Math.round(5 * h.p * (0.4 + 0.6 * h.c)));

export const fitOf = (fwd: boolean, back: boolean): Fit => (fwd && back ? 'both' : fwd || back ? 'one' : 'none');

/**
 * The three ways a meeting ends for whoever is watching, from Mot's brief of 28 December 2026: they attract, hesitate
 * or repel. What makes two bodies compatible is still to be said, so for now these are names for what the rule above
 * already does, and not a new rule. (A taking and a draining are of the hunt, which is hidden: see src/shown.ts.)
 */
export type Ending = 'attract' | 'hesitate' | 'repel';
export const endingOf = (o: Outcome): Ending => (o === 'refusal' ? 'repel' : o === 'withdrawal' || o === 'circling' ? 'hesitate' : 'attract');
