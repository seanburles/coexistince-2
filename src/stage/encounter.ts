// An encounter between two bodies.
//
// It is something like osmosis. One body has more than it can hold; the other has room.
// When they are near, the first holds itself out (a body of chambers puts a lobe through its
// broadest port) and the second reaches to it: with a strand, if it has strands, and with
// an arm of gel if it has none. Whether anything can pass at all depends on what each
// carries and what each is short of (see rule.ts). What happens then depends on the hour:
//
//   fusion      one has far more than it can hold and the other has room, more than one
//               strand can carry: after the exchange they do not part. They draw together;
//               tendrils of gel go out from each toward the other, find one another, and
//               harden into bone from their roots. For a while they are one skeleton, turning
//               together and sharing what they hold. Then they divide: the bone gives way
//               where it closed, and each keeps its stumps as scars. It is the rare case: over
//               a month of real hours at Forest Park and South Beach, about one in a hundred.
//   offspring   a fusion under a moon more than half lit: when they divide, a bud is left
//               between them, a small body with something of each
//   exchange    both have plenty: tissue passes one way, gel comes back the other
//   circling    gusts of 40 km/h or more: neither can hold anything out. They are swung round
//               one another, each keeping its port toward the other, and nothing passes
//   gift        it runs the other way: the chambers are slack and a rising tide has driven
//               the gel to the strands' tips. The strand reaches, and gel goes to the lobe
//   transfer    some passes, and the strand lets go early
//   withdrawal  the lobe reaches, nothing can take it, and both draw back
//   refusal     neither has any use for what the other carries: one reaches, holds, is
//               felt, and is let go
//   draining    too much is taken. One is all but empty and the other has next to nothing to
//               spare (or a hunter's reach is nearly full out, on a body nearly wholly slack),
//               and it is taken all the same, bead after bead, until there is no more. The one
//               that is emptied dies: its colour goes out from where it was held, what is
//               inside it dries and shrinks to half, and what is left hangs, turns over, and
//               goes down out of the light. The other goes home swollen, stained through with
//               the dead one's colour, and does not do it again for a quarter of an hour. What
//               is left stays where it died for some minutes, its bone bleached as dead coral is,
//               before it goes down; and where it lived, another of its kind begins from a bead
//
// And a body can be worn down to that, over many meetings. Each has so much to live on (`Encounter.life`).
// What it gives costs it, more where it was taken and not offered; what it takes in that it was short of
// makes it up again, and so, slowly, does being left alone. Two that give to one another keep one another
// going. But where it goes all one way, the one that only gives runs down: it grows thin inside its bone,
// its colour poorer, what grows on it drawing back. And the meeting that asks more of it than it has left
// is a draining: the last is taken all the same, and it dies. (How much each of these counts is the work's
// own guess: nothing here is measured from an animal.)
//
// Most meetings build nothing. Over a month of real hours (to 16 December 2026) the shares
// were: transfer 53%, gift 19%, circling 17%, withdrawal 8%, exchange 2%, fusion 1%.
//
// (Those shares are for Orilia and Maévia, who fit both ways. Other pairs have their own.)
//
// Whatever passes stays: the receiver carries the giver's colour and its slow pulse, and
// has less room next time. It keeps a piece of the giver too: a few of the giver's own
// small parts take root on its bone, about the place where they touched. Under the X-ray
// what passes can be followed across the gap and through the body that took it. The
// pressure and the room are the work's own invention.
//
// And what passes is seen on the bodies themselves, in the room's own light (see `Body.take`
// in stage.ts). The giver's colour comes into the taker where they touched and spreads
// through it, and goes out of the giver. What it was does its own work on the taker's
// skeleton: water glazes it, wet and shining; food dyes it deep; a charge lights it; spores
// eat it clear as glass. What harms it raises blisters on it and bleaches its bone to chalk.
// Under black light the taker glows in the giver's colour as far as that has gone into it.
// All of it wears off, over some minutes.
//
// How the second reaches is its own: one strand, a handful of filaments that curl round
// the other's ribs, a drop that closes over part of it, or a cloud of small swimmers (see
// reach.ts). And what is taken in is not always good for the one that takes it. What it was
// short of feeds it. What harms it poisons it: the colour goes out of it from the place it
// came in, and what grows on it shrinks back, for some minutes.
//
// Neither turns to the other out of nothing. The one that reaches comes round by its own strokes, pushing
// water out sideways (see swim.ts). The one that is reached for does not turn itself at all, where the other
// has anything to hold it with: the other puts out its strand, its arm, its tendrils or its drop of gel, takes
// hold of it by the flank, and brings it round until its port faces; then lets go, and reaches again for what is
// held out. Only where the other has nothing to hold with (a cloud of swimmers) does it come round by itself.
//
// A hunter (see rule.ts) does not keep its place and wait. It paces about the other,
// watching it; when it hunts it works round to the other's open side, strikes, and takes
// what is there without its being held out.
//
// Neither is ever inside the other. Bone is hard (see hull.ts): however each is turned, the places they make for are
// kept as far apart as what each stands out toward the other, with a little water between; and where their own strokes
// bring them together all the same, they bump, lose what speed they had toward one another, and feel it where they met.

import * as THREE from 'three';
import { LITE, type Body, type Element, type Stage } from './stage';
import type { Bridge } from './join';
import { growArm, type Arm, type Reacher } from './arm';
import { growDrop, growSwarm, growTendrils, type Way } from './reach';
import { growStream, STUFFS, type Stuff } from '../body/flow';
import { hush } from '../body/signal';
import { decide, drained, haul, hunt, type Outcome } from './rule';
import { growWake, swimmer } from './swim';
import { hullOf } from './hull';
import { shown } from '../shown';
export type { Outcome } from './rule';

export type Phase = 'rest' | 'approach' | 'circle' | 'reach' | 'contact' | 'give' | 'answer' | 'join' | 'joined' | 'divide' | 'part' | 'husk' | 'recover';

/** What two bodies are to one another, before any hour is read. */
export interface Terms {
  /** what each carries: the first body's, then the second's */
  stuff: [Stuff, Stuff];
  /** the second needs what the first carries; the first needs what the second carries */
  fwd: boolean;
  back: boolean;
  /** the small part of itself each leaves on a body it has given to */
  gifts: [Element | null, Element | null];
  colours: [string, string];
  /** what the second reaches with, and a second colour for it */
  way: Way;
  accent: string;
  /** the second is a hunter, and the first has no use for what it carries: it takes without being offered */
  hunts: boolean;
  /** what taking in the other's does to each: 1 it was short of it, -1 it is harmed by it, 0 neither. The second's first (of what the first carries), then the first's */
  effect: [number, number];
}

/** What the first body holds out and takes into: a lobe of tissue, or, where it has none, the place it touches with. */
interface Port { hold: number; pearl: number; pressure: number; press(amount?: number, at?: number): void; apex(k: number, out: THREE.Vector3): THREE.Vector3 }

/** What a joining needs made for it. Neither is made until a joining is coming. */
export interface Kit {
  bridge(): Bridge;
  bud(nth: number): Promise<Body>;
}

export interface Meeting {
  at: Date;
  outcome: Outcome;
  gave: number;
  returned: number;
  pressure: number;
  room: number;
  /** where the readings came from: live, or an archive replay with its own date */
  under: string;
  /** in a draining, which of the two was emptied: the first (0) or the second (1) */
  died: 0 | 1 | null;
}

export interface World { pressure: number; room: number; /** the lit part of the moon, 0 to 1 */ moon: number; /** the gusts, km/h */ gust: number; under: string }

export interface Encounter {
  phase: Phase;
  outcome: Outcome | null;
  /** what the giver has to give and the taker has room for, just now, each 0 to 1 */
  pressure: number;
  room: number;
  /** how much each has of what it carries, just now, 0 to 1 */
  has: [number, number];
  /** what has passed in this meeting, each way */
  gave: number;
  returned: number;
  /** true while the strand is touching the lobe */
  joined: boolean;
  /** in a draining, which of the two is emptied: the first (0) or the second (1). It stays so until the next meeting begins */
  dying: 0 | 1 | null;
  /** how full the one that emptied the other still is of it, 0 to 1: it is swollen by so much, and goes down over some minutes */
  gorged: number;
  /**
   * What each has left to live on, 0 to 1. Giving costs it, and more where it is taken without being offered; taking
   * in what it was short of makes it up, and so does time. One that is run down is thin and pale; and a meeting that
   * asks more of it than it has is its last (a draining).
   */
  life: [number, number];
  /** true where the present draining came of that: the one emptied had been worn down to it, meeting after meeting */
  worn: boolean;
  /** true while the one that reaches has hold of the other's flank and is bringing it round to face */
  holding: boolean;
  /** how far the tendrils between them have reached toward one another, 0 to 1 */
  reaching: number;
  /** how much of the bone between them stands, 0 to 1 */
  shared: number;
  /** what each has taken in of what the other carries, since the page was opened */
  held: [Record<Stuff, number>, Record<Stuff, number>];
  /** how many pieces of the other each now carries on its bone */
  swapped: [number, number];
  terms: Terms;
  /** the bodies that have budded from the two, oldest first */
  buds: Body[];
  /** the middle of the strand between them, in the room, for a label to follow */
  bridge: THREE.Vector3;
  /** how closely the meeting should be looked at: 0 not at all, 1 for a meeting, more while a bridge is being built */
  focus: number;
  meetings: Meeting[];
  /** begin a meeting now; with a world given, it is played under those conditions instead of the live ones */
  begin(under?: World): void;
  /** told whenever the phase changes */
  heard(fn: (e: Encounter) => void): void;
}

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };

const NONE: Terms = { stuff: ['water', 'food'], fwd: true, back: true, gifts: [null, null], colours: ['#c8553a', '#b9d2da'], way: 'strand', accent: '#f0c25e', hunts: false, effect: [1, 1] };

export function meet(stage: Stage, a: Body, b: Body, live: () => World, kit: Kit | null = null, given: Terms = NONE): Encounter {
  // (Hunting, harm, wear and death are hidden: see src/shown.ts. Nothing is taken that is not offered, nothing that
  // passes does harm, giving costs a body nothing it cannot make up, and nothing is emptied.)
  const mild = !shown.hunting;
  const terms: Terms = mild ? { ...given, hunts: false, effect: [Math.max(0, given.effect[0]), Math.max(0, given.effect[1])] } : given;
  const lobe: Port = a.tissue ?? { hold: 0, pearl: 0, pressure: 0, press() {}, apex: (_k, to) => to.copy(a.mark) };
  // the second reaches in its own way: with a strand if that is its way and it has strands, and with an arm of gel if it has none
  const arm: Arm | null = terms.way === 'vines' ? growTendrils(b, a, terms.colours[1], terms.accent, terms.colours[0], LITE ? 7 : 10)
    : terms.way === 'drop' ? growDrop(b, a, terms.colours[1], terms.colours[0])
    : terms.way === 'swarm' ? growSwarm(b, a, terms.colours[1], terms.accent, terms.colours[0], LITE ? 40 : 72)
    : b.strands ? null : growArm(b, terms.colours[1], terms.colours[0]);
  const gel: Reacher = arm ?? b.strands!;
  // what passes, for the X-ray: it crosses the gap, and is taken through the body it comes to
  const stream = growStream();
  stage.scene.add(stream.mesh);
  const ways = [0, 1].map(() => [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]);
  const pass = (dir: 0 | 1, amount: number) => {
    const from = dir === 0 ? a : b, to = dir === 0 ? b : a, stuff = terms.stuff[dir], pts = ways[dir];
    stream.send(stuff, amount, () => {
      from.group.localToWorld(pts[0].copy(from.centre));
      a.group.localToWorld(lobe.apex(0, pts[dir === 0 ? 1 : 2]));
      to.group.localToWorld(pts[3].copy(to.mark));
      // (between the lobe and the other body it keeps to the strand)
      if (dir === 0) pts[2].copy(pts[1]).lerp(pts[3], 0.5); else b.group.localToWorld(pts[1].copy(b.mark));
      return pts;
    }, (part) => {
      to.flow.take(stuff, amount * part, to.mark);
      e.held[1 - dir][stuff] = Math.min(1, e.held[1 - dir][stuff] + amount * part);
      // what it does to the one that takes it in
      const k = terms.effect[dir];
      // (and it is seen: the giver's colour comes into the taker where they touch, and goes out of the giver)
      to.take(from.tint, amount * part, k, stuff);
      from.spend(amount * part);
      if (k > 0) to.vigour = Math.min(1, to.vigour + amount * part * 2.2);
      else if (k < 0) { to.ail = Math.min(1, to.ail + amount * part * 2.8); to.vigour = Math.max(-1, to.vigour - amount * part); }
      // and what it costs the one it came from of what it has to live on, and is worth to the one that took it (see `Encounter.life`)
      e.life[dir] = Math.max(0, e.life[dir] - amount * part * (dir === 0 && !willing() ? TAKEN : COST));
      e.life[1 - dir] = clamp(e.life[1 - dir] + amount * part * (k > 0 ? FEEDS : k < 0 ? -HARMS : 0));
    });
  };
  // a piece of the giver takes root on the one it gave to; three such is as many as a body carries
  const leave = (to: 0 | 1) => {
    const g = terms.gifts[1 - to], body = to === 0 ? a : b;
    if (!g || e.swapped[to] >= 3) return;
    const x = body.graft({ ...g, count: Math.max(5, Math.round(g.count / (1 + e.swapped[to]))) });
    if (x) { x.grow = 1; e.swapped[to]++; }
  };
  // (a body that may be given spores has its skeleton made ready to go clear now, and not in the middle of the meeting)
  if (terms.stuff[0] === 'spores' && (terms.fwd || terms.hunts)) b.clears();
  if (terms.stuff[1] === 'spores' && terms.back) a.clears();
  // (and one that may be harmed, its blisters)
  if (terms.effect[0] < 0 && (terms.fwd || terms.hunts)) b.blisters();
  if (terms.effect[1] < 0 && terms.back) a.blisters();
  const fns: ((e: Encounter) => void)[] = [];
  const out = a.mark.clone().normalize(), inn = b.mark.clone().normalize();
  const near = a.mark.length() + b.mark.length();
  const homeA = new THREE.Vector3(-(near + 1.15) / 2, 0.1, 0.05), homeB = new THREE.Vector3((near + 1.15) / 2, -0.08, -0.15);
  const closeA = new THREE.Vector3(-(near + 0.72) / 2, 0.02, 0), closeB = new THREE.Vector3((near + 0.72) / 2, -0.02, 0);
  // joined, they stand close, with a span between them for what they build
  const dockA = new THREE.Vector3(-(near + 0.56) / 2, 0, 0), dockB = new THREE.Vector3((near + 0.56) / 2, 0, 0);
  a.group.position.copy(homeA);
  b.group.position.copy(homeB);
  // neither is carried to its place: each swims there (see swim.ts)
  const wake = growWake(stage, LITE ? 420 : 1100), swimA = swimmer(a, stage, wake), swimB = swimmer(b, stage, wake);
  // the outline of each one's bone; how much water is left between them where they make for; and how long since they last bumped
  const hullA = hullOf(a), hullB = hullOf(b), WATER = 0.1, struck = new THREE.Vector3();
  // Alone, they keep more water between them than that: enough that they are seen to be two, and are seen to come
  // together when they meet. A body that stands frames out from its wall is wider than the places above allow for,
  // which are measured from where it leads; and one that holds sheets out past its bone keeps a little more water
  // again, since a sheet is soft and lies across whatever is beside it.
  const ALONE = 0.8 + 0.25 * (Math.max(0, a.span - a.radius) + Math.max(0, b.span - b.radius));
  let knocked = 9;
  // where each has the other beside it, for its sheets
  const toA = { at: new THREE.Vector3(), way: new THREE.Vector3(-1, 0, 0) }, toB = { at: new THREE.Vector3(), way: new THREE.Vector3(1, 0, 0) };
  a.beside(toB); b.beside(toA);
  /** How far short of clear two places for them are (above 0: bone would be in bone). It leaves the line from the first to the second in `way`. */
  const short = (pa: THREE.Vector3, pb: THREE.Vector3, water: number) => {
    way.copy(pb).sub(pa);
    const d = way.length();
    if (d > 1e-4) way.divideScalar(d); else way.set(1, 0, 0);
    return hullA.reach(way) + hullB.reach(w.copy(way).negate()) + water - d;
  };
  // each begins turned so its best side is toward the room
  a.group.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.6);
  if (b.kind === 'strands') b.group.quaternion.setFromEuler(new THREE.Euler(1.05, 0.3, 0.2)); else b.group.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -0.5);

  const spinA = new THREE.Vector3(0.14, 1, 0.08).normalize(), spinB = new THREE.Vector3(0, 1, 0);
  const q = new THREE.Quaternion(), v = new THREE.Vector3(), w = new THREE.Vector3(), way = new THREE.Vector3();
  // (and each begins as far from the other as it will rest: so the room is fitted to where they are going to be)
  {
    const by = short(homeA, homeB, WATER + ALONE);
    if (by > 0) { homeA.addScaledVector(way, -by / 2); homeB.addScaledVector(way, by / 2); a.group.position.copy(homeA); b.group.position.copy(homeB); }
  }
  let answers = 3, felt = false;
  // a hunter's pacing: how long it has been at it, how far it has taken up its place for a hunt, and where that place is
  const prowl = new THREE.Vector3(1, 0, 0), post = new THREE.Vector3(1, 0, 0), side = new THREE.Vector3();
  let paced = Math.random() * 40, posted = 0;
  const willing = () => !terms.hunts || (e.outcome !== 'taking' && e.outcome !== 'draining');
  // A draining. How long the one that did it stays sated (it does not do it again meanwhile); which body is swollen with
  // what it took; how far what is left of the other has sunk; the line that turns over about; and whether another of its
  // kind has just begun, and is to be put where it belongs before it can be seen
  let sated = 0, sunk = 0, fat: Body | null = null, anew: Body | null = null;
  // What giving costs a body of what it has to live on, for each part given: offered, and taken unoffered. What
  // taking in something it was short of gives it back, and what something that harms it costs it. How many seconds
  // of being left alone make up the whole of it. (All of it the work's own guess.)
  const COST = mild ? 0 : 0.4, TAKEN = 0.45, FEEDS = 0.5, HARMS = 0.3, MENDS = 2400;
  // how thin a body is inside its bone by what it has left: as it was above three fifths, and down to seven tenths of that at nothing
  const lean = (life: number) => 1 - 0.3 * (1 - ease(life / 0.6));
  // how far the one being emptied in this meeting has been emptied; where it was when it died; and how long what is
  // left of it hangs there, as dead coral does, before it goes down (s)
  let wrung = 0;
  const diedAt = new THREE.Vector3(), HANGS = 150;
  const tumble = new THREE.Vector3(0.55, 0.25, 0.8).normalize();
  // one of them is being emptied: with each bead it is the worse for it, and the other the fuller
  const wring = (who: 0 | 1, far: number) => {
    const from = who === 0 ? a : b, to = who === 0 ? b : a;
    from.vigour = Math.max(-1, from.vigour - 0.16);
    // (until a third of it is gone it is only a hard meeting; from there the life goes out of it)
    from.dead = Math.max(from.dead, clamp((far - 0.3) / 0.7));
    wrung = far;
    e.life[who] = Math.min(e.life[who], 1 - far);
    if (fat === from) fat = null;
    fat = to;
    e.gorged = Math.max(e.gorged, far);
    to.vigour = Math.min(1, to.vigour + 0.1);
    if (who === 0 && willing()) lobe.press(0.95, 0);
  };
  // Whether the second can take hold of the first and bring it round: with a strand, an arm, tendrils or a drop of gel it can. And how
  // that stands: not begun (0), reaching for it (1), bringing it round (2), letting go (3), done with (4); for how long;
  // where on the first it has hold, in the first's own space; and how far each has still to turn.
  const grips = !terms.hunts && terms.way !== 'swarm';
  let grip = 4, gripT = 0, leftA = 0, leftB = 0;
  const holdAt = new THREE.Vector3(), holdDir = new THREE.Vector3();
  let loadB = 6;
  let t = 0, rest = 15, near01 = 0, dock01 = 0, debt = 0, load = 3, beads = 0, sent = 0, next = 0, forced: World | null = null, world = live();
  // the bridge, once there has been cause to make it
  let bridge: Bridge | null = null;
  const mid = new THREE.Vector3();
  // how far round one another the wind has swung them, and the line they are swung about
  let swung = 0;
  const pole = new THREE.Vector3(0.16, 1, 0.05).normalize(), hub = new THREE.Vector3();
  // buds: each with the place it keeps to, how big it has grown, and whether it is on its way out
  const young: { body: Body; home: THREE.Vector3; size: number; going: boolean; seed: number }[] = [];
  let coming: Promise<Body> | null = null, born = 0, let01 = false;
  const SPOTS = [new THREE.Vector3(0.15, -1.15, 0.55), new THREE.Vector3(-0.55, 1.12, -0.35), new THREE.Vector3(0.75, 1.0, 0.5)];

  const e: Encounter = {
    phase: 'rest', outcome: null, pressure: 0, room: 0, has: [0, 0], gave: 0, returned: 0, joined: false, dying: null, gorged: 0, life: [1, 1], worn: false, holding: false, reaching: 0, shared: 0, buds: [],
    bridge: new THREE.Vector3(), focus: 0, meetings: [], terms, swapped: [0, 0],
    held: [{ water: 0, food: 0, charge: 0, spores: 0 }, { water: 0, food: 0, charge: 0, spores: 0 }],
    begin(under) {
      if ((e.phase !== 'rest' && e.phase !== 'recover') || a.sprouting || b.sprouting) return;
      forced = under ?? null;
      go('approach');
    },
    heard(fn) { fns.push(fn); },
  };

  function go(phase: Phase) {
    e.phase = phase;
    t = 0;
    // the one that is reached feels it where it is reached, and answers: faintly to a strand laid on it, hard to a strike
    if (phase === 'contact') a.stir(a.mark, terms.hunts ? 0.9 : 0.3);
    if (phase === 'approach') {
      world = forced ?? live();
      // (for a hunt they are the hunter's reach and the other's slack: see rule.ts)
      const p = terms.hunts ? clamp(world.pressure - gel.taken * 0.4) : clamp(world.pressure - debt), c = terms.hunts ? clamp(world.room) : clamp(world.room - gel.taken * 0.5);
      e.pressure = p; e.room = c; e.gave = e.returned = 0;
      const hour = { p, c, moon: world.moon, gust: world.gust };
      e.outcome = terms.hunts ? hunt(hour) : decide(hour, terms.fwd, terms.back, kit !== null);
      // (one that has eaten its fill does not empty another for a good while, and nothing is emptied where nothing moves.
      // Nor is it certain even then: left to themselves, it comes to that about one meeting in three. An hour that is
      // played on purpose is played as the rule has it)
      if (e.outcome === 'draining' && (mild || sated > 0 || stage.calm || (!forced && Math.random() > 0.35))) e.outcome = terms.hunts ? 'taking' : 'withdrawal';
      e.dying = e.outcome === 'draining' ? (terms.hunts ? 0 : drained(hour, terms.fwd, terms.back)) : null;
      let fuse = e.outcome === 'fusion' || e.outcome === 'offspring';
      beads = fuse || e.outcome === 'exchange' ? 5 : e.outcome === 'transfer' ? Math.max(1, Math.round(4 * Math.min(p, c))) : e.outcome === 'taking' ? haul(hour) : e.dying === 0 ? 9 : 0;
      // A body that has been worn down (see `Encounter.life`): where this meeting would ask more of it than it has left
      // to live on, the last of it is taken all the same, and it is a draining. (Nothing is emptied where nothing moves.)
      e.worn = false; wrung = 0;
      if (e.dying === null && !stage.calm) {
        const back = e.outcome === 'gift' ? (terms.fwd ? 5 : Math.max(2, Math.round(5 * Math.min(1 - c, 1 - p)))) : fuse || e.outcome === 'exchange' ? 3 : 0;
        const short0 = beads > 0 && e.life[0] - beads * 0.12 * (terms.hunts ? TAKEN : COST) < 0.03, short1 = back > 0 && e.life[1] - back * 0.1 * COST < 0.03;
        if (short0 || short1) { e.outcome = 'draining'; e.dying = short0 ? 0 : 1; e.worn = true; fuse = false; beads = short0 ? 9 : 0; }
      }
      if (terms.hunts) {
        // the place it takes up: off the other's open side, as near as it can come to that without going behind it
        v.copy(out).applyQuaternion(a.group.quaternion);
        const az = clamp(Math.atan2(v.z, v.x), -1.15, 1.15), el = clamp(Math.asin(clamp(v.y, -1, 1)), -0.5, 0.5);
        post.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
      }
      // (a gift between two that fit both ways is five beads; one way only, it is as much as there is and there is room for)
      answers = e.dying === 1 ? 9 : e.outcome !== 'gift' ? 3 : terms.fwd ? 5 : Math.max(2, Math.round(5 * Math.min(1 - c, 1 - p)));
      felt = false;
      gel.lead = 0;
      // (in a gale nothing can be held; and where nothing moves, nothing is brought round)
      grip = grips && e.outcome !== 'circling' && !stage.calm ? 0 : 4; gripT = 0;
      // what a joining will need is made now
      if (fuse && !bridge) bridge = kit!.bridge();
      if (e.outcome === 'offspring' && !coming) coming = kit!.bud(++born);
    }
    if (phase === 'join' && bridge) {
      // the tendrils are matched afresh for the way the two now stand, and follow them again
      bridge.pair();
      bridge.live = true;
    }
    if (phase === 'joined') { sent = 0; next = 1.5; }
    if (phase === 'divide') let01 = false;
    if (phase === 'husk') diedAt.copy((e.dying === 0 ? swimA : swimB).pos);
    // as they part, each that was given to keeps a piece of the giver
    if (phase === 'part' || phase === 'divide') { if (e.gave > 0) leave(1); if (e.returned > 0) leave(0); }
    if (phase === 'reach') {
      if (e.outcome !== 'refusal' && willing()) lobe.press(e.outcome === 'gift' ? 0.9 : 1.25, 0);
      // it makes for the side of the other that faces it
      a.group.updateMatrixWorld();
      b.group.updateMatrixWorld();
      v.copy(b.centre).applyMatrix4(b.group.matrixWorld);
      arm?.aim?.(a.group.worldToLocal(v).sub(a.centre).normalize());
    }
    if (phase === 'give' || phase === 'answer') { sent = 0; next = 0.4; }
    if (phase === 'recover') {
      e.meetings.unshift({ at: new Date(), outcome: e.outcome!, gave: e.gave, returned: e.returned, pressure: e.pressure, room: e.room, under: world.under, died: e.dying });
      rest = 16 + Math.random() * 10;
      forced = null;
    }
    for (const fn of fns) fn(e);
  }

  stage.each((dt, secs) => {
    t += dt;
    const meeting = e.phase !== 'rest' && e.phase !== 'recover';
    if (!forced && !meeting) { const now = live(); e.pressure = terms.hunts ? clamp(now.pressure - gel.taken * 0.4) : clamp(now.pressure - debt); e.room = terms.hunts ? clamp(now.room) : clamp(now.room - gel.taken * 0.5); }
    e.has[0] = terms.hunts ? 1 - e.room : e.pressure; e.has[1] = terms.hunts ? e.pressure : 1 - e.room;
    // what was given is made up again slowly, as rain goes on loading it
    debt *= Math.exp(-dt / 90);
    gel.taken *= Math.exp(-dt / 400);
    // (what is dead loads nothing)
    lobe.pressure = e.has[0] * (1 - a.dead);
    // one that has emptied another is swollen with it, and goes down again over some minutes; and it is a quarter of an hour before it would do it again
    sated = Math.max(0, sated - dt);
    if (e.phase !== 'give' && e.phase !== 'answer') e.gorged *= Math.exp(-dt / 150);
    if (fat && e.gorged < 0.004) { fat = null; e.gorged = 0; }
    // What each has left to live on is made up slowly, while it lives. And it shows how it stands: one that is run
    // down is thin inside its bone, its colour poorer and what grows on it drawn back; one that has just emptied
    // another is swollen with it; and one that is being emptied shrinks as it goes.
    for (const i of [0, 1] as const) {
      const body = i === 0 ? a : b;
      if (e.phase === 'husk' && e.dying === i) continue;
      if (body.dead < 0.01) e.life[i] = Math.min(1, e.life[i] + dt / MENDS);
      body.girth = lean(e.life[i]) * (fat === body ? 1 + 0.14 * e.gorged : 1) * (e.dying === i && meeting ? 1 - 0.45 * wrung : 1);
      if (e.life[i] < 0.6 && body.dead < 0.01) body.vigour = Math.min(body.vigour, -0.8 * (1 - e.life[i] / 0.6));
    }
    // (what was taken in is used up, over a quarter of an hour or so)
    for (const h of e.held) for (const s of STUFFS) h[s] *= Math.exp(-dt / 900);

    // where they are: apart when alone, drawn together for a meeting, close while joined
    const parting = e.phase === 'divide' && t > 2.5;
    near01 += ((meeting && !parting && e.phase !== 'husk' ? 1 : 0) - near01) * (1 - Math.exp(-dt / 2.2));
    dock01 += ((e.phase === 'join' || e.phase === 'joined' || (e.phase === 'divide' && !parting) ? 1 : 0) - dock01) * (1 - Math.exp(-dt / 1.6));
    const bob = stage.calm ? 0 : 1, loose = bob * (1 - ease(near01));
    a.group.position.lerpVectors(homeA, closeA, ease(near01)).lerp(dockA, ease(dock01));
    b.group.position.lerpVectors(homeB, closeB, ease(near01)).lerp(dockB, ease(dock01));
    if (terms.hunts) {
      // a hunter paces to and fro about the other, a little nearer and a little further, and for a hunt takes up its place
      if (!meeting && !stage.calm) paced += dt * (1 - 0.6 * b.ail);
      const az = stage.calm ? 0 : 0.8 * Math.sin(paced * 0.13) + 0.28 * Math.sin(paced * 0.31 + 1), el = stage.calm ? 0 : 0.26 * Math.sin(paced * 0.19 + 2);
      prowl.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
      posted += ((meeting && !parting && e.phase !== 'circle' ? 1 : 0) - posted) * (1 - Math.exp(-dt / 1.9));
      side.copy(prowl).lerp(post, ease(posted)).normalize();
      const apart = (near + 1.15 - 0.2 * ease(near01)) * (1 + 0.07 * loose * Math.sin(paced * 0.23));
      a.group.position.copy(homeA);
      b.group.position.copy(homeA).addScaledVector(side, apart);
    }
    // alone, each wanders a little, as anything does that is held up in water
    a.group.position.x += loose * 0.13 * Math.sin(secs * 0.071 + 1); a.group.position.z += loose * 0.2 * Math.sin(secs * 0.053);
    b.group.position.x += loose * 0.12 * Math.sin(secs * 0.063 + 4); b.group.position.z += loose * 0.2 * Math.sin(secs * 0.047 + 2);
    // in a gale they are swung once round the middle of the gap between them, and come back to where they were
    swung = e.phase === 'circle' ? Math.PI * 2 * ease(t / 26) : 0;
    if (swung > 0) {
      hub.copy(a.group.position).lerp(b.group.position, 0.5);
      q.setFromAxisAngle(pole, swung);
      a.group.position.sub(hub).applyQuaternion(q).add(hub);
      b.group.position.sub(hub).applyQuaternion(q).add(hub);
      // (and are buffeted as they go)
      a.group.position.y += bob * 0.05 * Math.sin(secs * 2.3); b.group.position.y += bob * 0.05 * Math.sin(secs * 2.9 + 1);
    }
    a.group.position.y += bob * 0.045 * Math.sin(secs * 0.42) * (1 - dock01) + loose * 0.12 * Math.sin(secs * 0.058 + 2);
    b.group.position.y += bob * 0.05 * Math.sin(secs * 0.33 + 1.7) * (1 - dock01) + loose * 0.12 * Math.sin(secs * 0.049 + 5);
    // Bone cannot be inside bone. The places they make for are set apart by whatever is wanting: the little water while
    // they meet, and more alone (ALONE, above). A hunter gives way to what it hunts; otherwise each gives way by half.
    // (Where one of them has died, these are still the places the two would make for. The one that lives goes to its
    // own; and at the other, another of the dead one's kind will begin: so nothing is standing where it is to grow.)
    {
      const by = short(a.group.position, b.group.position, WATER + ALONE * (1 - ease(near01))), part = terms.hunts ? 0 : 0.5;
      if (by > 0) { a.group.position.addScaledVector(way, -by * part); b.group.position.addScaledVector(way, by * (1 - part)); }
    }
    // what is left of one that was emptied makes no stroke: it hangs, and then goes slowly down and away into the dark
    // (It stays where it died: nothing takes it home, and the water the living keep between them does not move it. It
    // settles a little as it hangs. Only bone moves it: where the other's place comes against it, it is put clear.)
    const huskA = e.phase === 'husk' && e.dying === 0, huskB = e.phase === 'husk' && e.dying === 1;
    // (and so in a bump: what is dead gives way to what is living, a hunter to what it hunts, otherwise each by half)
    const yields = huskA ? 1 : huskB || terms.hunts ? 0 : 0.5;
    if (huskA || huskB) {
      const g = (huskA ? a : b).group;
      g.position.copy(diedAt); g.position.y -= 0.35 * ease(t / HANGS) + 4.4 * sunk; g.position.z -= 1.1 * sunk;
      const by = short(a.group.position, b.group.position, WATER);
      if (by > 0) g.position.addScaledVector(way, huskA ? -by : by);
    }
    // (another of its kind begins where it belongs, not where the last one went)
    if (anew) { (anew === a ? swimA : swimB).pos.copy(anew.group.position); anew = null; }
    // That is where each means to be. It gets there by its own strokes; only joined, or in a gale, or still growing, is it carried.
    {
      // (each while it is itself still growing: where another of its kind begins beside one that lives, the living one
      // goes on swimming, and is not drawn along to wherever its place goes)
      const carried = Math.max(ease(dock01 * 3), swung > 0 ? 1 : 0);
      const busy = e.phase === 'reach' || e.phase === 'contact' || e.phase === 'give' || e.phase === 'answer';
      // (and as it dies its strokes fail)
      swimA.toward(a.group.position, dt, huskA || a.sprouting ? 1 : carried, (1 - 0.4 * a.ail) * (1 - a.dead), !busy);
      swimB.toward(b.group.position, dt, huskB || b.sprouting ? 1 : carried, (terms.hunts ? 1.5 : 1) * (1 - 0.4 * b.ail) * (1 - b.dead), !busy);
      // And where their own strokes have brought them together all the same, they bump: each is put back clear of the
      // other and loses the speed it had toward it; and, going at any pace, each feels it where they met.
      knocked += dt;
      const by = short(swimA.pos, swimB.pos, 0.02);
      if (by > 0 && !stage.calm) {
        const hit = swimA.bump(w.copy(way).negate(), by * yields) + swimB.bump(way, by * (1 - yields));
        if (hit > 0.04 && knocked > 2.5 && !a.sprouting && !b.sprouting) {
          knocked = 0;
          const hard = clamp(0.25 + 3 * hit, 0, 0.7);
          a.stir(swimA.grip(v.copy(way).applyQuaternion(q.copy(a.group.quaternion).invert()), struck), hard);
          b.stir(swimB.grip(v.copy(way).negate().applyQuaternion(q.copy(b.group.quaternion).invert()), struck), hard);
        }
      }
      a.group.position.copy(swimA.pos);
      b.group.position.copy(swimB.pos);
      // (the sheets of either keep to its own side of the middle of the water between their bones)
      const gap = -short(swimA.pos, swimB.pos, 0);
      toB.way.copy(way); toA.way.copy(way).negate();
      toB.at.copy(swimA.pos).addScaledVector(way, hullA.reach(way) + gap / 2);
      toA.at.copy(toB.at);
    }

    if (meeting && e.phase !== 'husk') {
      // each turns the place it will touch with toward the other, and holds it there
      way.copy(b.group.position).sub(a.group.position).normalize();
      // joined, the two turn as one about the line between them
      if (e.phase === 'joined' && !stage.calm) {
        const by = dt * 0.11;
        a.group.quaternion.premultiply(q.setFromAxisAngle(way, by));
        b.group.quaternion.premultiply(q);
      }
      // the one that reaches comes round by its own strokes
      leftB = swimB.face(inn, w.copy(way).negate(), dt, terms.hunts ? 1.5 : 2.2);
      // (what is hunted does not turn to its hunter: it goes on as it was, slower, until it is held, and then it is held still)
      if (!willing()) { if (!stage.calm && (e.phase === 'approach' || e.phase === 'reach')) a.group.quaternion.premultiply(q.setFromAxisAngle(spinA, dt * 0.035)); }
      else if (e.phase !== 'approach' || grip === 4) leftA = swimA.face(out, way, dt, 2);
      else if (grip === 0) {
        // it goes on as it was, until the other has come round to it and is near
        a.group.quaternion.premultiply(q.setFromAxisAngle(spinA, dt * 0.05));
        leftA = v.copy(out).applyQuaternion(a.group.quaternion).angleTo(way);
        if (t > 2.4 && (leftB < 0.45 || t > 8)) {
          // (one that faces already needs no bringing round)
          if (leftA < 0.4) grip = 4;
          else {
            // it is taken hold of by the flank: half way between where its port is and the side that faces the other
            holdDir.copy(v).add(way);
            if (holdDir.lengthSq() < 0.05) holdDir.crossVectors(way, spinA);
            holdDir.normalize().applyQuaternion(q.copy(a.group.quaternion).invert());
            swimA.grip(holdDir, holdAt);
            arm?.aim?.(holdDir);
            grip = 1; gripT = 0;
          }
        }
      } else if (grip < 3) {
        // the other reaches it, has it, and brings it round: no faster than it is held
        gripT += dt;
        gel.reach = 0.94 * ease(gripT / 2.6);
        if (gripT > 2.2) {
          grip = 2;
          leftA = swimA.face(out, way, dt, 1.4, ease((gripT - 2.2) / 1.4));
          if (leftA < 0.14 || gripT > 14) { grip = 3; gripT = 0; }
        }
      } else {
        // and is let go
        gripT += dt;
        gel.reach *= Math.exp(-dt / 0.5);
        leftA = swimA.face(out, way, dt, 2);
        if (gripT > 1.7) { gel.reach = 0; grip = 4; }
      }
    } else if (!stage.calm) {
      // (whatever ails turns more slowly; and what is dead turns over as the water takes it, very slowly while it hangs and end over end as it goes down)
      if (huskA) a.group.quaternion.premultiply(q.setFromAxisAngle(tumble, dt * (0.035 + 0.2 * sunk)));
      else a.group.quaternion.premultiply(q.setFromAxisAngle(spinA, dt * 0.085 * (1 - 0.6 * a.ail)));
      if (huskB) b.group.quaternion.premultiply(q.setFromAxisAngle(tumble, dt * (0.035 + 0.2 * sunk)));
      else if (terms.hunts) swimB.face(inn, w.copy(a.group.position).sub(b.group.position).normalize(), dt, 2.6);
      else b.group.quaternion.multiply(q.setFromAxisAngle(spinB, dt * 0.06 * (1 - 0.6 * b.ail)));
      // alone, the chambers load now and then, more often the more the rain has given them
      if (!huskA && (load -= dt) < 0) {
        load = 15 - 9 * e.pressure + Math.random() * 4;
        lobe.press(0.75 + 0.6 * e.pressure + Math.random() * 0.25);
      }
    }

    // the strand is put out to the top of the lobe, wherever that is just now
    b.group.updateMatrixWorld();
    a.group.updateMatrixWorld();
    a.group.localToWorld(lobe.apex(0, v));
    // (or, while it has hold of the other to bring it round, to where it has hold)
    if (e.phase === 'approach' && grip > 0 && grip < 4) a.group.localToWorld(v.copy(holdAt));
    gel.toward.copy(b.group.worldToLocal(w.copy(v)));
    b.group.localToWorld(gel.tip(0, w));
    e.bridge.copy(b.group.localToWorld(v.copy(b.mark))).lerp(w, 0.5);

    // the middle of the gap between them, where a bud is let go
    a.group.localToWorld(v.copy(a.mark));
    b.group.localToWorld(w.copy(b.mark));
    mid.copy(v).lerp(w, 0.5);

    // the buds keep their own places, grow to their size, and the oldest makes way for a fourth
    for (let i = young.length - 1; i >= 0; i--) {
      const y = young[i], g = y.body.group;
      y.size += ((y.going ? 0 : 0.36) - y.size) * (1 - Math.exp(-dt / (y.going ? 2 : 3.5)));
      g.scale.setScalar(Math.max(0.001, y.size));
      v.copy(y.home);
      v.x += bob * 0.1 * Math.sin(secs * 0.09 + y.seed); v.y += bob * 0.07 * Math.sin(secs * 0.13 + y.seed * 2); v.z += bob * 0.1 * Math.sin(secs * 0.07 + y.seed * 3);
      g.position.lerp(v, 1 - Math.exp(-dt / 4));
      if (!stage.calm) g.quaternion.premultiply(q.setFromAxisAngle(spinA, dt * 0.16));
      if (y.body.tissue) y.body.tissue.pressure = 0.2 + 0.5 * e.pressure;
      if (y.going && y.size < 0.01) { stage.remove(y.body); y.body.dispose(); young.splice(i, 1); e.buds.splice(e.buds.indexOf(y.body), 1); }
    }

    e.holding = e.phase === 'approach' && grip > 0 && grip < 4;
    switch (e.phase) {
      case 'rest':
        if (t > rest && !stage.calm && !a.sprouting && !b.sprouting) go('approach');
        break;
      case 'approach':
        // they have come near and each faces the other, however that was done (and if it cannot be done, they go on regardless)
        if (t > 5.5 && grip === 4 && ((leftB < 0.3 && (leftA < 0.3 || !willing())) || e.outcome === 'circling' || t > 22)) go(e.outcome === 'circling' ? 'circle' : 'reach');
        break;
      case 'circle':
        // the lobe is put out a little and the strand a little, and the wind takes both: neither holds
        lobe.hold = 0.45 + 0.25 * Math.sin(t * 1.9);
        gel.reach = (0.22 + 0.12 * Math.sin(t * 2.6 + 1)) * ease(t / 3) * ease((26 - t) / 3);
        if (t > 26) { lobe.hold = 0; gel.reach = 0; go('recover'); }
        break;
      case 'reach': {
        // the lobe is held out (a slack one not so far); the strand comes to it, or, where nothing can be taken, stops short
        lobe.hold = !willing() ? 0 : e.outcome === 'gift' ? 0.85 : e.outcome === 'refusal' ? 0 : 1.1;
        const far = e.outcome === 'withdrawal' ? 0.62 : 1;
        // (a hunter strikes: it is out in half the time)
        gel.reach = far * (terms.hunts ? ease((t - 0.5) / 2.6) : ease((t - 1.2) / 4.2));
        if (t > (terms.hunts ? 3.6 : 5.6)) go(e.outcome === 'withdrawal' ? 'part' : 'contact');
        break;
      }
      case 'contact':
        gel.reach = 1;
        // where neither has any use for the other, it holds a while, is felt, and that is all
        if (e.outcome === 'refusal') {
          if (!felt && t > 1.4) { felt = true; lobe.press(1.05); }
          if (t > 4.2) go('part');
        } else if (t > (terms.way === 'vines' ? 2.6 : terms.way === 'drop' ? 2.2 : 1.6)) go(e.outcome === 'gift' || e.dying === 1 ? 'answer' : 'give');
        break;
      case 'give':
        // tissue passes as beads, one after another; the lobe sinks a little with each one it gives
        if (sent < beads && (next -= dt) < 0) {
          next = 1.25;
          sent++;
          gel.take(0.12);
          pass(0, 0.12);
          e.gave += 0.12;
          debt = Math.min(0.6, debt + 0.07);
          // a drop wets what it holds: a little of the reacher's own is left behind with every bead it takes
          // (but not on what it is emptying: nothing is left with that)
          if (terms.way === 'drop' && e.dying !== 0) pass(1, 0.05);
          // what is taken and was not offered is wrung out, and leaves the other the worse for it
          if (!willing()) { lobe.press(0.95, 0); a.vigour = Math.max(-1, a.vigour - 0.14); }
          // and where it is more than can be spared, it does not stop at what can
          if (e.dying === 0) wring(0, sent / beads);
        }
        // (the lobe it held out goes slack as it is emptied)
        lobe.hold = willing() ? (1.1 - 0.3 * Math.min(1, e.gave / 0.6)) * (1 - 0.85 * a.dead) : 0;
        if (sent >= beads && t > beads * 1.25 + 5.5) go(e.outcome === 'exchange' || e.outcome === 'fusion' || e.outcome === 'offspring' ? 'answer' : 'part');
        break;
      case 'answer':
        // gel comes back the other way, and is taken into the lobe as pale veins
        // (as a gift it is five beads and not three, and what is given away leaves room behind it)
        if (sent < answers && (next -= dt) < 0) {
          next = 1.5;
          sent++;
          gel.give(0.7, () => { lobe.pearl = Math.min(1, lobe.pearl + 0.2); e.returned += 0.1; });
          pass(1, 0.1);
          if (e.outcome === 'gift') gel.taken = Math.max(0, gel.taken - 0.1);
          // (drawn out of the one that reached, down its own strand, until there is no more)
          if (e.dying === 1) wring(1, sent / answers);
        }
        if (e.outcome === 'gift' || e.dying === 1) { lobe.hold = 0.85; if (sent >= answers && t > answers * 1.5 + 8.5) go('part'); }
        else if (sent >= 3 && t > 13) go(e.outcome === 'exchange' || !bridge ? 'part' : 'join');
        break;
      case 'join':
        // they draw in close. Tendrils go out from each and find one another; then bone
        // creeps along them from their roots, and closes at the middle
        lobe.hold = 0.8;
        gel.reach = 1;
        bridge!.set(Math.max(bridge!.reach, clamp((t - 1.2) / 6)), Math.max(bridge!.hard, clamp((t - 8) / 7.5)));
        if (t > 16.2) go('joined');
        break;
      case 'joined':
        // one skeleton: they press in one time, and what each holds goes on passing both ways
        lobe.hold = 0.8;
        gel.reach = 1;
        if ((next -= dt) < 0) {
          next = 3.4;
          sent++;
          lobe.press(0.95, 0);
          if (sent % 2) { gel.take(0.1); pass(0, 0.1); e.gave += 0.1; debt = Math.min(0.7, debt + 0.05); }
          else { gel.give(0.7, () => { lobe.pearl = Math.min(1, lobe.pearl + 0.15); e.returned += 0.1; }); pass(1, 0.1); }
        }
        if (t > 24) go('divide');
        break;
      case 'divide':
        // the bone gives way where it closed, thread after thread, and for a moment gel still holds
        // across each break; then each half goes with its own body, and they draw apart
        if (bridge!.live) {
          const h = 1 - 0.5 * ease(t / 2.5);
          bridge!.set(Math.max(h, 1 - ease((t - 0.8) / 1.5)), h);
          if (t > 2.5) bridge!.live = false;
        }
        gel.neck = ease(t / 2.2);
        if (t > 2.2) { gel.reach *= Math.exp(-dt / 0.45); lobe.hold = 0; }
        // a bud, where there is to be one, is let go in the gap as it opens
        if (e.outcome === 'offspring' && coming && !let01 && t > 3) {
          let01 = true;
          const spot = SPOTS[(born - 1) % SPOTS.length], seed = born * 2.7;
          coming.then((body) => {
            body.group.position.copy(mid);
            body.group.scale.setScalar(0.001);
            stage.add(body);
            young.push({ body, home: spot.clone(), size: 0, going: false, seed });
            e.buds.push(body);
            const live = young.filter((y) => !y.going);
            if (live.length > 3) live[0].going = true;
          }).catch(() => {});
          coming = null;
        }
        if (t > 9) { gel.reach = 0; gel.neck = 0; go('recover'); }
        break;
      case 'part':
        // the strand thins a little short of its end, breaks there, and springs back; the lobe is let go
        gel.neck = ease(t / 2.2);
        if (t > 2.2) {
          gel.reach *= Math.exp(-dt / 0.45);
          lobe.hold = 0;
        }
        if (t > 4.6) { gel.reach = 0; gel.neck = 0; go(e.dying === null ? 'recover' : 'husk'); }
        break;
      case 'husk': {
        // What is left of it is its bone, and its soft parts dead and small inside. It hangs where it was let go, turns
        // over, and goes down out of the light. The other goes home, full. Then, where the dead one lived, another of its
        // kind begins from a bead, as the first did.
        const left = e.dying === 0 ? a : b;
        left.dead = 1;
        left.girth = 0.3;
        e.life[e.dying ?? 0] = 0;
        // (it hangs there for some minutes, as dead coral stands: bleached, and nothing in it moving. Then it goes down)
        sunk = ease((t - HANGS) / 15);
        if (t > HANGS + 16.5) {
          left.renew();
          left.sprout();
          anew = left;
          sunk = 0; wrung = 0;
          e.life[e.dying ?? 0] = 1;
          sated = 900;
          go('recover');
        }
        break;
      }
      case 'recover':
        if (t > 12) go('rest');
        break;
    }
    // apart again, the stumps wear back to scars, and the scars stay
    if (bridge && !bridge.live && bridge.hard > 0.3 && (e.phase === 'recover' || e.phase === 'rest' || e.phase === 'approach')) {
      const h = Math.max(0.3, bridge.hard - dt * 0.012);
      bridge.set(h, h);
    }
    if (bridge) { bridge.step(dt, secs, stage.calm); e.reaching = bridge.reach; e.shared = bridge.hard; }
    // (a body of chambers that is the one to reach loads now and then too, as the other does)
    if (!meeting && !stage.calm && b.tissue && (loadB -= dt) < 0) { loadB = 14 + Math.random() * 6; b.tissue.press(0.7 + 0.5 * e.has[1]); }
    if (b.tissue) b.tissue.pressure = e.has[1] * (1 - b.dead);
    arm?.step(dt, secs);
    stream.step(dt, secs);
    // What each shows the other in its skin, and does with its hairs and arms (see body/signal.ts, and `Urge`). A body
    // has no words: this is how it is seen to be answering. Which goes with which is the work's own choice.
    //   coming up    the one that comes sends bands of dark over itself toward the other, and reaches for it. A hunter
    //                comes dark, its bands slow, as a cuttlefish stalks; and what it hunts goes pale, and draws its arms in
    //   reaching     the bands quicken, and its arms go out long toward the other. The one reached for shows its sheen;
    //                hunted, it puts on its warning face
    //   touching     both flicker
    //   giving       the giver pales as it gives, its bands running to the other; the taker darkens and its sheen comes
    //                up where what it takes is good for it, and puts on its warning face where it is not
    //   joined       both in full sheen, slow bands passing from each toward the other
    {
      const ph = e.phase, live = stage.calm ? 0 : 1, sa = a.signal, sb = b.signal, ua = a.urge, ub = b.urge;
      hush(sa); hush(sb);
      ua.out = ua.aim = ua.wave = ub.out = ub.aim = ub.wave = 0;
      // (each one's bands run toward the other, and so do its arms)
      b.group.localToWorld(sa.to.copy(b.centre)); ua.to.copy(sa.to);
      a.group.localToWorld(sb.to.copy(a.centre)); ub.to.copy(sb.to);
      const hunted = terms.hunts, into = Math.min(1, t / 1.5);
      if (ph === 'approach') {
        sb.cloud = 0.8 * live; sb.pace = hunted ? 0.55 : 1; ub.out = 0.5 * into; ub.aim = 0.6;
        if (hunted) { sb.dark = 0.5 * into; sa.dark = -0.55 * into; ua.out = -0.7 * into; }
        else { sa.sheen = 0.5; sa.flicker = 0.3 * live; ua.out = 0.3 * into; ua.aim = 0.4; }
      } else if (ph === 'circle') {
        sa.flicker = sb.flicker = 0.6 * live; sa.sheen = sb.sheen = 0.6; ua.out = ub.out = -0.4;
      } else if (ph === 'reach') {
        sb.cloud = live; sb.pace = 1.5; sb.sheen = 0.6; ub.out = 0.9; ub.aim = 0.8;
        if (hunted) { sb.dark = 0.5; sa.warn = 0.85 * into; ua.out = -1; } else { sa.sheen = 0.75; sa.flicker = 0.3 * live; ua.out = 0.6; ua.aim = 0.6; }
      } else if (ph === 'contact') {
        sa.flicker = sb.flicker = live; sa.sheen = sb.sheen = 0.8; ub.out = 0.7; ub.aim = 0.9;
        if (hunted) { sa.warn = 1; ua.out = -1; } else { ua.out = 0.7; ua.aim = 0.9; }
      } else if (ph === 'give' || ph === 'answer') {
        // (what the first carries goes to the second in a giving, and what the second carries comes back in an answer)
        const giver = ph === 'give' ? sa : sb, taker = ph === 'give' ? sb : sa, good = terms.effect[ph === 'give' ? 0 : 1] >= 0;
        giver.cloud = 0.9 * live; giver.pace = 1.2; giver.dark = hunted && ph === 'give' ? -0.7 : -0.3;
        if (good) { taker.dark = 0.35; taker.sheen = 1; } else taker.warn = 0.7;
        ub.out = 0.7; ub.aim = 0.9; ua.out = hunted ? -1 : 0.7; ua.aim = hunted ? 0 : 0.9;
      } else if (ph === 'join' || ph === 'joined') {
        sa.sheen = sb.sheen = 1; sa.cloud = sb.cloud = 0.6 * live; sa.pace = sb.pace = 0.5; sa.flicker = sb.flicker = 0.2 * live;
        ua.out = ub.out = 0.5; ua.aim = ub.aim = 0.7; ua.wave = ub.wave = 0.3 * live;
      } else if (ph === 'divide' || ph === 'part') {
        const out = Math.max(0, 1 - t / 4);
        sa.sheen = sb.sheen = 0.5 * out; ua.out = ub.out = 0.2 * out;
      } else if (ph === 'husk') {
        // (one of them is dead, and shows nothing: see `Body.dead`. The other is dark with what it has done)
        (e.dying === 0 ? sb : sa).dark = 0.5;
      }
    }
    const held = e.phase === 'join' || e.phase === 'joined' || e.phase === 'divide';
    e.joined = e.phase === 'contact' || e.phase === 'give' || e.phase === 'answer' || e.phase === 'join' || e.phase === 'joined' || ((e.phase === 'part' || e.phase === 'divide') && t < 2.2);
    // (the building of the bridge is small work, and is looked at from nearer than the rest)
    const look = e.phase === 'join' ? 1.7 : e.phase === 'joined' ? 1.25 : e.phase === 'circle' ? 0.35 : e.phase === 'reach' || e.joined || e.phase === 'part' || held ? 1 : e.phase === 'approach' ? 0.5 : e.phase === 'husk' ? 0.6 * (1 - sunk) * (1 - 0.6 * ease((t - 20) / 20)) : 0;
    e.focus += (look - e.focus) * (1 - Math.exp(-dt / 2.5));
  });

  for (const fn of fns) fn(e);
  return e;
}
