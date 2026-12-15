// An encounter between a body of chambers and a body of strands.
//
// It is something like osmosis. One body has more than it can hold: rain has loaded its
// chambers. The other has room: a falling tide has drawn its gel back. When they are near,
// the first holds a lobe out through its broadest port and the second puts out one strand
// to it. What happens then depends on how much one has to give and the other has room for:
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
//   transfer    some passes, and the strand lets go early
//   withdrawal  the lobe reaches, nothing can take it, and both draw back
//
// Whatever passes stays: the receiver carries the giver's colour and its slow pulse, and
// has less room next time. The pressure and the room are the work's own invention.

import * as THREE from 'three';
import type { Body, Stage } from './stage';
import type { Bridge } from './join';

export type Phase = 'rest' | 'approach' | 'reach' | 'contact' | 'give' | 'answer' | 'join' | 'joined' | 'divide' | 'part' | 'recover';
export type Outcome = 'fusion' | 'offspring' | 'exchange' | 'transfer' | 'withdrawal';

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
}

export interface World { pressure: number; room: number; /** the lit part of the moon, 0 to 1 */ moon: number; under: string }

export interface Encounter {
  phase: Phase;
  outcome: Outcome | null;
  /** what the giver has to give and the taker has room for, just now, each 0 to 1 */
  pressure: number;
  room: number;
  /** what has passed in this meeting, each way */
  gave: number;
  returned: number;
  /** true while the strand is touching the lobe */
  joined: boolean;
  /** how far the tendrils between them have reached toward one another, 0 to 1 */
  reaching: number;
  /** how much of the bone between them stands, 0 to 1 */
  shared: number;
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

export function meet(stage: Stage, a: Body, b: Body, live: () => World, kit: Kit | null = null): Encounter {
  const lobe = a.tissue!, gel = b.strands!;
  const fns: ((e: Encounter) => void)[] = [];
  const out = a.mark.clone().normalize(), inn = b.mark.clone().normalize();
  const near = a.mark.length() + b.mark.length();
  const homeA = new THREE.Vector3(-(near + 1.15) / 2, 0.1, 0.05), homeB = new THREE.Vector3((near + 1.15) / 2, -0.08, -0.15);
  const closeA = new THREE.Vector3(-(near + 0.72) / 2, 0.02, 0), closeB = new THREE.Vector3((near + 0.72) / 2, -0.02, 0);
  // joined, they stand close, with a span between them for what they build
  const dockA = new THREE.Vector3(-(near + 0.56) / 2, 0, 0), dockB = new THREE.Vector3((near + 0.56) / 2, 0, 0);
  a.group.position.copy(homeA);
  b.group.position.copy(homeB);
  // each begins turned so its best side is toward the room
  a.group.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.6);
  b.group.quaternion.setFromEuler(new THREE.Euler(1.05, 0.3, 0.2));

  const spinA = new THREE.Vector3(0.14, 1, 0.08).normalize(), spinB = new THREE.Vector3(0, 1, 0);
  const q = new THREE.Quaternion(), still = new THREE.Quaternion(), v = new THREE.Vector3(), w = new THREE.Vector3(), way = new THREE.Vector3();
  let t = 0, rest = 9, near01 = 0, dock01 = 0, debt = 0, load = 3, beads = 0, sent = 0, next = 0, forced: World | null = null, world = live();
  // the bridge, once there has been cause to make it
  let bridge: Bridge | null = null;
  const mid = new THREE.Vector3();
  // buds: each with the place it keeps to, how big it has grown, and whether it is on its way out
  const young: { body: Body; home: THREE.Vector3; size: number; going: boolean; seed: number }[] = [];
  let coming: Promise<Body> | null = null, born = 0, let01 = false;
  const SPOTS = [new THREE.Vector3(0.15, -1.15, 0.55), new THREE.Vector3(-0.55, 1.12, -0.35), new THREE.Vector3(0.75, 1.0, 0.5)];

  const e: Encounter = {
    phase: 'rest', outcome: null, pressure: 0, room: 0, gave: 0, returned: 0, joined: false, reaching: 0, shared: 0, buds: [],
    bridge: new THREE.Vector3(), focus: 0, meetings: [],
    begin(under) {
      if (e.phase !== 'rest' && e.phase !== 'recover') return;
      forced = under ?? null;
      go('approach');
    },
    heard(fn) { fns.push(fn); },
  };

  function go(phase: Phase) {
    e.phase = phase;
    t = 0;
    if (phase === 'approach') {
      world = forced ?? live();
      const p = clamp(world.pressure - debt), c = clamp(world.room - gel.taken * 0.5);
      e.pressure = p; e.room = c; e.gave = e.returned = 0;
      const fuse = kit !== null && p >= 0.75 && c >= 0.5;
      e.outcome = fuse ? (world.moon >= 0.5 ? 'offspring' : 'fusion') : p >= 0.5 && c >= 0.5 ? 'exchange' : p + c >= 0.6 && p > 0.15 && c > 0.15 ? 'transfer' : 'withdrawal';
      beads = fuse || e.outcome === 'exchange' ? 5 : e.outcome === 'transfer' ? Math.max(1, Math.round(4 * Math.min(p, c))) : 0;
      gel.lead = 0;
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
    if (phase === 'reach') lobe.press(1.25, 0);
    if (phase === 'give' || phase === 'answer') { sent = 0; next = 0.4; }
    if (phase === 'recover') {
      e.meetings.unshift({ at: new Date(), outcome: e.outcome!, gave: e.gave, returned: e.returned, pressure: e.pressure, room: e.room, under: world.under });
      rest = 16 + Math.random() * 10;
      forced = null;
    }
    for (const fn of fns) fn(e);
  }

  /** turn a body, a little each frame, until one of its own directions points a given way */
  const turn = (body: Body, own: THREE.Vector3, to: THREE.Vector3, dt: number, pace: number) => {
    v.copy(own).applyQuaternion(body.group.quaternion);
    q.setFromUnitVectors(v, to);
    body.group.quaternion.premultiply(still.identity().slerp(q, 1 - Math.exp(-dt / pace)));
  };

  stage.each((dt, secs) => {
    t += dt;
    const meeting = e.phase !== 'rest' && e.phase !== 'recover';
    if (!forced && !meeting) { const now = live(); e.pressure = clamp(now.pressure - debt); e.room = clamp(now.room - gel.taken * 0.5); }
    // what was given is made up again slowly, as rain goes on loading it
    debt *= Math.exp(-dt / 90);
    gel.taken *= Math.exp(-dt / 400);
    lobe.pressure = e.pressure;

    // where they are: apart when alone, drawn together for a meeting, close while joined
    const parting = e.phase === 'divide' && t > 2.5;
    near01 += ((meeting && !parting ? 1 : 0) - near01) * (1 - Math.exp(-dt / 2.2));
    dock01 += ((e.phase === 'join' || e.phase === 'joined' || (e.phase === 'divide' && !parting) ? 1 : 0) - dock01) * (1 - Math.exp(-dt / 1.6));
    const bob = stage.calm ? 0 : 1, loose = bob * (1 - ease(near01));
    a.group.position.lerpVectors(homeA, closeA, ease(near01)).lerp(dockA, ease(dock01));
    b.group.position.lerpVectors(homeB, closeB, ease(near01)).lerp(dockB, ease(dock01));
    // alone, each wanders a little, as anything does that is held up in water
    a.group.position.x += loose * 0.13 * Math.sin(secs * 0.071 + 1); a.group.position.z += loose * 0.2 * Math.sin(secs * 0.053);
    b.group.position.x += loose * 0.12 * Math.sin(secs * 0.063 + 4); b.group.position.z += loose * 0.2 * Math.sin(secs * 0.047 + 2);
    a.group.position.y += bob * 0.045 * Math.sin(secs * 0.42) * (1 - dock01) + loose * 0.12 * Math.sin(secs * 0.058 + 2);
    b.group.position.y += bob * 0.05 * Math.sin(secs * 0.33 + 1.7) * (1 - dock01) + loose * 0.12 * Math.sin(secs * 0.049 + 5);

    if (meeting) {
      // each turns the place it will touch with toward the other, and holds it there
      way.copy(b.group.position).sub(a.group.position).normalize();
      // joined, the two turn as one about the line between them
      if (e.phase === 'joined' && !stage.calm) {
        const by = dt * 0.11;
        a.group.quaternion.premultiply(q.setFromAxisAngle(way, by));
        b.group.quaternion.premultiply(q);
      }
      turn(a, out, way, dt, 1.3);
      turn(b, inn, w.copy(way).negate(), dt, 1.6);
    } else if (!stage.calm) {
      a.group.quaternion.premultiply(q.setFromAxisAngle(spinA, dt * 0.085));
      b.group.quaternion.multiply(q.setFromAxisAngle(spinB, dt * 0.06));
      // alone, the chambers load now and then, more often the more the rain has given them
      if ((load -= dt) < 0) {
        load = 15 - 9 * e.pressure + Math.random() * 4;
        lobe.press(0.75 + 0.6 * e.pressure + Math.random() * 0.25);
      }
    }

    // the strand is put out to the top of the lobe, wherever that is just now
    b.group.updateMatrixWorld();
    a.group.updateMatrixWorld();
    a.group.localToWorld(lobe.apex(0, v));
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

    switch (e.phase) {
      case 'rest':
        if (t > rest && !stage.calm) go('approach');
        break;
      case 'approach':
        if (t > 5.5) go('reach');
        break;
      case 'reach': {
        // the lobe is held out; the strand comes to it, or, where nothing can be taken, stops short
        lobe.hold = 1.1;
        const far = e.outcome === 'withdrawal' ? 0.62 : 1;
        gel.reach = far * ease((t - 1.2) / 4.2);
        if (t > 5.6) go(e.outcome === 'withdrawal' ? 'part' : 'contact');
        break;
      }
      case 'contact':
        gel.reach = 1;
        if (t > 1.6) go('give');
        break;
      case 'give':
        // tissue passes as beads, one after another; the lobe sinks a little with each one it gives
        if (sent < beads && (next -= dt) < 0) {
          next = 1.25;
          sent++;
          gel.take(0.12);
          e.gave += 0.12;
          debt = Math.min(0.6, debt + 0.07);
        }
        lobe.hold = 1.1 - 0.3 * (e.gave / 0.6);
        if (sent >= beads && t > beads * 1.25 + 5.5) go(e.outcome === 'exchange' || e.outcome === 'fusion' || e.outcome === 'offspring' ? 'answer' : 'part');
        break;
      case 'answer':
        // gel comes back the other way, and is taken into the lobe as pale veins
        if (sent < 3 && (next -= dt) < 0) {
          next = 1.5;
          sent++;
          gel.give(0.7, () => { lobe.pearl = Math.min(1, lobe.pearl + 0.2); e.returned += 0.1; });
        }
        if (sent >= 3 && t > 13) go(e.outcome === 'exchange' || !bridge ? 'part' : 'join');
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
          if (sent % 2) { gel.take(0.1); e.gave += 0.1; debt = Math.min(0.7, debt + 0.05); }
          else gel.give(0.7, () => { lobe.pearl = Math.min(1, lobe.pearl + 0.15); e.returned += 0.1; });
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
        if (t > 4.6) { gel.reach = 0; gel.neck = 0; go('recover'); }
        break;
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
    const held = e.phase === 'join' || e.phase === 'joined' || e.phase === 'divide';
    e.joined = e.phase === 'contact' || e.phase === 'give' || e.phase === 'answer' || e.phase === 'join' || e.phase === 'joined' || ((e.phase === 'part' || e.phase === 'divide') && t < 2.2);
    // (the building of the bridge is small work, and is looked at from nearer than the rest)
    const look = e.phase === 'join' ? 1.7 : e.phase === 'joined' ? 1.25 : e.phase === 'reach' || e.joined || e.phase === 'part' || held ? 1 : e.phase === 'approach' ? 0.5 : 0;
    e.focus += (look - e.focus) * (1 - Math.exp(-dt / 2.5));
  });

  for (const fn of fns) fn(e);
  return e;
}
