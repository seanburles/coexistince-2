// What a body does about whoever is standing in front of it.
//
// The visitor is on the far side of the glass: the way from the middle of the room to the eye that looks into it is
// the way to them. A body answers them with the whole of itself, in the room. A bold one comes up to the glass to
// meet them; a shy one goes back from it, into the dark, and comes out again only for somebody who keeps still or
// looks away. It gets there as it gets anywhere: by its own strokes, with what it pushes out going the other way
// (see swim.ts). Nothing carries it.
//
// How bold it is, is its nerve: from -1, which keeps as far off as it can, to 1, which comes right up. No one thing
// settles it (see `nerveOf`). It has a leaning from the kind of inner body it has, which is a first guess (`NERVE`);
// one from how it is built, which can be seen on it: armour and spines make for boldness, an open end and open ports,
// where its soft body lies bare, for shyness; a hunter is bolder; its maker's temper for it, if it has one, weighs
// most; and the rest is chance, thrown once for each body, so that no two of a kind take a visitor quite alike.
//
// What else it answers. Its hairs and arms are muscle, and it answers with those as much as with where it goes
// (see `Urge` in elements.ts): they reach, point, wave and draw in within a second.
//   coming at it fast   every body starts, and goes back
//   a hand thrown about every body starts: its hairs snap in, its heart races, and it darts back into the dark. The
//                       bold are soon over it; the shy are a long time
//   a hand, moving      a hand moving over it stirs it where the hand is; a bold body goes to a hand held out, a shy one leans from it
//   a wave              it waves back: its hairs and arms go out toward the hand and are waved from side to side, and it comes a little nearer
//   a smile             it is curious: its colours deepen, it comes well up to the glass, turns the place it meets
//                       others with to them, weaves from side to side to look, and puts its hairs out toward their face
//   a frown             it is on its guard: it draws its soft body and its hairs in, and goes a long way back, further than
//                       for anything but a fright
//   an open mouth       its soft body presses out through its bone, once, as at a shout
//   raised brows        its hairs and arms go out as long and straight as they go, toward the face, and its heart quickens
//   looking away        to a shy body this is as good as keeping still: it comes out. So is a turned back
//   arms up or out      somebody making themselves big: a shy body gives ground, a bold one comes to see, and both hearts quicken
//   a head tipped over  it tips over the same way, as far, and comes back up with them
//   turning right round it turns right round too, once, working hard at it: water goes out of its flanks at every stroke
//   a fist              it draws itself in tight, hairs and all, for as long as the fist is held; and as the hand is
//                       opened it springs out again
//
// Its inside answers too, each kind in its own way (`Minded.fill`). Whatever draws it out (raised brows, a smile, a
// wave, a soft voice, a sound swelling in the room) fills it: a body of chambers is loaded until its bladders fill
// their shell and stand out through its pores; a ferrofluid stands taller and sharper; a mantle's folds deepen and
// its lip flares; a core swells; a body of strands sends its gel out to their tips. Whatever puts it down (a fright,
// a frown, a fist) empties it: chambers go slack, a ferrofluid sinks back to a smooth ball, a lip is drawn in, a core
// wrings itself, the gel runs back to the hub.
//
// And its skin (see body/signal.ts): it changes colour while you watch, as a squid does, in every soft part of it,
// hairs and arms too. Which change goes with which thing is the work's own choice.
//   a fright            it blanches at once, and puts on its warning face: large dark spots ringed in pale
//   a frown, a fist     it darkens: every spot opens
//   a smile             its sheen comes up, gold toward blue, and slow bands of dark pass over it toward them
//   raised brows        its spots flicker, each in its own time, and its sheen comes up
//   a wave              bands of dark run over it and out along its arms, toward the hand, fast
//   a soft sound        slow bands, and its sheen
//   a sound in the room it flickers at anything sudden; bands pass over it as the sound swells
//   being looked at     a shy body goes pale under a steady look from close by, and its colour and sheen come back
//                       as they look away; a bold one shows its sheen to whoever is looking
//
//   a sudden sound      a clap or a shout, where a microphone is open: every body starts, as at a hand thrown about.
//                       (Not at claps that keep time: after the first few they are expected.)
//   a soft sound        somebody talking quietly to it, or humming: it comes a little nearer, and leans its hairs toward them
//   a sound in the room where the room has sound (see src/sound/), which is a microphone open somewhere in the world: its
//                       hairs and arms stand out as the sound swells and settle as it dies away; and at anything that
//                       sounds suddenly, a bird or a splash, it pricks up: they stand right out for a moment, and its heart quickens
//   a ferrofluid        is played whatever is sounding, the room's sound or else the visitor's own voice: its spines
//                       stand by the bands of it, low notes at its foot and high at its crown, each in its own colour
//
// What startles it is taken two ways (see `Visitor.burst`): from how fast a hand that is found is going, and from how
// much of the picture has just changed, which is what a hand going too fast to be found still does.

import * as THREE from 'three';
import type { Body, Inner, Stage } from './stage';
import { swimmer, type Wake } from './swim';
import type { Visitor } from '../visitor/state';
import type { Recipe } from '../body/shell';
import { rng } from '../body/rng';

/** how bold each kind of inner body is, where nothing else says: -1 keeps away, 1 comes right up */
export const NERVE: Record<Inner, number> = { ferro: 0.6, chambers: 0.35, none: 0, mantle: -0.25, core: -0.45, strands: -0.6 };

/** How bold a body is with a visitor, and what went into that. Each part is what it adds; `nerve` is their sum, kept within -1 and 1. */
export interface Nerve { nerve: number; kind: number; build: number; hunter: number; temper: number; chance: number; built: string[] }

/** walls that are armour and not open work, and how much each is worth */
const ARMOUR: Record<string, number> = { plates: 0.5, scales: 0.5, bands: 0.4, blades: 0.25, pleats: 0.25 };

/**
 * How bold a body is with a visitor. `recipe` is the body's own (one of its kind: see individual.ts), so one that came
 * out more spined than its kind is bolder for it. `bold` is its maker's temper for it, -1 to 1, where it has one.
 */
export function nerveOf(recipe: Recipe, inner: Inner, hunts = false, bold?: number | null): Nerve {
  const built: string[] = [];
  let build = 0;
  const add = (by: number, what: string) => { if (Math.abs(by) >= 0.02) { build += by; built.push(`${what} ${by > 0 ? '+' : '−'}${Math.abs(by * 0.45).toFixed(2)}`); } };
  add(ARMOUR[recipe.plan ?? 'cells'] ?? 0, 'armour');
  add(0.4 * Math.min(1, recipe.spikes / 0.2), 'spines');
  add(-1.5 * Math.min(0.4, recipe.form.open), 'open end');
  add(-0.06 * Math.min(5, recipe.ports), 'open ports');
  const parts = {
    kind: 0.75 * NERVE[inner], build: 0.45 * build, hunter: hunts ? 0.4 : 0, temper: 0.7 * (bold ?? 0),
    // (thrown once for this body, from its own seed: the same body is as bold every time it is grown)
    chance: 0.25 * (rng(Math.round(recipe.seed) * 7919 + 4801)() * 2 - 1),
  };
  return { ...parts, built, nerve: Math.min(1, Math.max(-1, parts.kind + parts.build + parts.hunter + parts.temper + parts.chance)) };
}

/** What it is making of the visitor just now, for anything that wants to show it. */
export interface Minded {
  /**
   * How far it is drawn to the glass: 1 right up to it, 0 where it lives, -1 as far back as a shy body goes from
   * somebody who is only standing there. A frown or a fright sends it further than that, to -2.
   */
  drawn: number;
  /** how far a shy body has come to trust a visitor who keeps still, 0 to 1 */
  trust: number;
  /** how startled it is, 0 to 1 */
  fright: number;
  /** how curious it is about them, 0 to 1: a smile does this */
  curious: number;
  /** how far its hairs and arms are out for them: 1 reaching, -1 drawn in */
  reach: number;
  /** how far its inside is filled out for them: 1 as full as it goes, -1 emptied and drawn in */
  fill: number;
  /** how far round it has still to go of a turn it is making because they turned, in turns: 1 as it begins to 0 */
  turning: number;
  /** how far toward the glass it means to be, as a part of the way there (below 0, behind where it lives) */
  depth: number;
  /** how bold it is: change it and it behaves so from then on */
  nerve: number;
}

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** how fast a hand must be going to give a start (see `Hand.speed`); and how many of its own sizes a body goes back at `drawn` -1 */
const THROWN = 0.7, BACK = 2.3;

/**
 * `air` is what is sounding in the room it is in, where the room has sound: how loud, whether something has only
 * just sounded, and how far it has swelled above its usual (see `Heard` in src/sound/room.ts).
 */
export function liveByVisitor(stage: Stage, body: Body, wake: Wake, who: () => Visitor | null, nerve: number, air?: () => { level: number; burst: number; rise: number; bands?: Float32Array } | null): Minded {
  const swim = swimmer(body, stage, wake);
  const home = body.group.position.clone(), to = new THREE.Vector3(), axis = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();
  const own = body.mark.clone().sub(body.centre).normalize(), at = new THREE.Vector3(), mid = new THREE.Vector3();
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ball = new THREE.Sphere(), hit = new THREE.Vector3(), inv = new THREE.Quaternion();
  const mind: Minded = { drawn: 0, trust: 0, fright: 0, curious: 0, reach: 0, fill: 0, turning: 0, depth: 0, nerve };
  // (its inside follows within a second here, where elsewhere it takes many; and how loaded it was, and which way its gel ran, before anybody came)
  body.follow = 0.7;
  const loaded = body.tissue?.pressure ?? 0, ran = body.strands?.flow ?? 0;
  // (the lens follows it: it is as sharp up at the glass as it was in the middle of the room)
  const sharp = (stage.focus = body.group.localToWorld(body.centre.clone()));
  // (and the room is let stand deeper, so that one that has gone a long way back is still to be made out in the dark)
  stage.deep = Math.max(stage.deep, 2.5);
  // what of its colour and its fullness is the visitor's doing (so whatever else changes those is left alone), and when it last started or was shouted at
  let glad = 0, drawnIn = 0, shouted = 0, sideX = 0, sideY = 0, peer = 0;
  // their back, when it was last turned to it; the direction of its own that it is bringing round, in a turn or a tip; and how far a fist was closed
  let backed = -1e9, round = 0, tipped = false, fisted = 0;
  // how far it has pricked up at a sound in the room, and whether that sound is still going on
  let pricked = 0, sounding = false;
  const lead = new THREE.Vector3(), goal = new THREE.Vector3();

  stage.each((dt, secs) => {
    const v = who(), here = v ? v.present : 0, n = mind.nerve;
    // (a little nerve either way goes a good way: a body only slightly bold still plainly comes)
    const bold = Math.pow(Math.max(0, n), 0.6), shy = Math.pow(Math.max(0, -n), 0.6);
    const size = body.radius * body.group.scale.x;
    axis.copy(stage.camera.position).sub(stage.controls.target);
    const away = axis.length();
    axis.divideScalar(away || 1);
    right.crossVectors(stage.camera.up, axis).normalize();
    up.crossVectors(axis, right);

    // A start: somebody comes at it fast, or a hand is thrown about. (A hand that is plainly being waved is not that.)
    let sudden = v ? clamp((v.approach - 0.45) / 0.6) * here : 0;
    if (v) for (const h of v.hands) if (h.speed > THROWN && h.wave < 0.5) sudden = Math.max(sudden, clamp(0.55 + 0.45 * h.speed + 0.2 * h.near));
    // (or the picture itself has just changed a good deal: something went across it fast. A hand that is plainly waving has to do more of that)
    if (v && v.burst > (v.hands.some((h) => h.wave > 0.5) ? 0.9 : 0.55)) sudden = Math.max(sudden, (0.45 + 0.55 * v.burst) * Math.max(here, 0.6));
    // (or there was a sudden sound: a clap, a shout. It need not see who made it. But a clap that is one of a run of
    // claps, keeping time, is expected, and after the first few it does not start at them: see attune.ts)
    if (v && v.sound.burst > 0.5) sudden = Math.max(sudden, (0.4 + 0.6 * v.sound.burst) * (1 - clamp((v.sound.tune.regular - 0.3) / 0.3)));
    if (sudden > 0.3) {
      const fresh = mind.fright < 0.35;
      mind.fright = Math.max(mind.fright, sudden);
      mind.trust = 0;
      // (it starts once, as it is taken by surprise, and not again while it is still frightened. It is the side of it that faces them that is struck)
      if (fresh) {
        body.pulse.race(0.5 + 0.6 * sudden);
        body.stir(at.copy(axis).applyQuaternion(inv.copy(body.group.quaternion).invert()).multiplyScalar(body.radius * 0.8).add(body.centre), 0.5 + 0.5 * sudden);
      }
    }
    // (a shy body is a long time getting over it, a bold one is soon itself again)
    mind.fright *= Math.exp(-dt / (2.5 + 5 * shy - 1.1 * bold));
    const calm = 1 - mind.fright;

    // Trust: a shy body comes to trust whoever keeps still, or is not looking. Any quick movement undoes it, and none comes while it is frightened.
    const quiet = v && here > 0.5 ? Math.max(clamp((v.still - 2) / 6), 1 - v.watching, v.body.turned) * calm : 0;
    if (v && v.moving > 0.45) mind.trust *= Math.exp(-dt / 0.8);
    else mind.trust += (quiet - mind.trust) * (1 - Math.exp(-dt / (quiet > mind.trust ? 7 : 3)));

    // What their face and hands are saying to it: a smile makes it curious, a frown puts it on its guard, and a wave is a wave.
    const smile = v ? v.face.smile * here : 0, frown = v ? v.face.frown * here : 0, brows = v ? v.face.brows * here : 0;
    const waver = v ? v.hands.reduce<Visitor['hands'][number] | null>((b, h) => (!b || h.wave > b.wave ? h : b), null) : null;
    const waved = (waver ? waver.wave : 0) * here * calm;
    mind.curious = clamp(smile * (1 - frown)) * calm;
    // A soft sound that goes on: somebody talking quietly to it, or humming.
    const hum = v ? v.sound.soft * Math.max(here, 0.5) * calm : 0;
    // A sound in the room's own air: it pricks up once as the sound begins, and settles within a second or two.
    const heard = air ? air() : null;
    if (heard && heard.burst > 0.45) { if (!sounding && !body.sprouting) { sounding = true; pricked = Math.max(pricked, heard.burst); body.pulse.race(0.3 * heard.burst); } }
    else if (!heard || heard.burst < 0.2) sounding = false;
    pricked *= Math.exp(-dt / 1.4);
    // (and all the while its hairs follow how the sound swells)
    const swell = heard ? heard.rise * calm : 0;
    // A fist held up to it: how tight the tightest hand is closed. As it is let go, the body springs out.
    const fist = v ? v.hands.reduce((most, h) => Math.max(most, clamp((0.45 - h.open) / 0.3) * (h.speed < 0.5 ? 1 : 0)), 0) * here : 0;
    if (fisted > 0.6 && fist < 0.25 && v && v.hands.length > 0 && !body.sprouting) { body.jolt(0.45); fisted = 0; }
    fisted = fist > fisted ? fist : fisted + (fist - fisted) * (1 - Math.exp(-dt / 0.5));
    // Turning right round: their back was to it, and now it is not. It turns right round too.
    if (v && v.body.turned * here > 0.6) backed = secs;
    else if (v && v.body.turned < 0.25 && secs - backed < 3 && round <= 0 && here > 0.5) { backed = -1e9; round = 1; lead.copy(axis).applyQuaternion(inv.copy(body.group.quaternion).invert()); }
    const tilt = v ? v.face.tilt * here * calm : 0;

    // How far it is drawn to the glass. A bold one comes as they come, and likes to be looked at. A shy one goes as they
    // come, and comes back out as it trusts them. A smile brings any of them up to look; a frown sends any of them back,
    // and a long way; a wave brings them a little nearer; and a fright sends every one of them back.
    let drawn = 0, big = 0;
    if (v) {
      const near = Math.pow(v.near, 0.8) * here;
      drawn = clamp(bold * near * (0.65 + 0.35 * v.watching) - shy * near * (1 - mind.trust) + shy * mind.trust * 0.4 * here, -1, 1);
      drawn += mind.curious * (0.6 + 0.25 * n) + waved * (0.3 + 0.15 * n) + hum * (0.3 + 0.15 * n);
      // somebody making themselves big, arms up or out: the shy give ground, the bold come to see
      big = here * clamp(0.7 * v.body.arms + 0.7 * v.body.wide);
      drawn += big * (0.3 * bold - 0.55 * shy * (1 - mind.trust));
      drawn -= frown * (1.25 - 0.35 * n);
      drawn -= mind.fright * (0.9 + 0.7 * shy - 0.35 * bold);
    }
    mind.drawn = drawn = clamp(drawn, -2, 1);

    // Where that puts it: toward the glass by up to half the way there (a curious one a little further), or back from
    // it by some of its own sizes, into the dark.
    const depth = drawn > 0 ? Math.min(drawn * (0.5 + 0.12 * mind.curious) * away, away - size * 1.7) : drawn * BACK * size;
    mind.depth = depth / (away || 1);
    // And to one side: a bold body keeps before their face, or goes to a hand held out to it; a shy one leans away from
    // both. A curious one weaves from side to side before them, to see them from more than one place.
    let wantX = 0, wantY = 0;
    if (v && here > 0.3) {
      let px = v.x, py = v.y * 0.6, pull = 0.45;
      const hand = v.hands.reduce<Visitor['hands'][number] | null>((b, h) => (!b || h.near > b.near ? h : b), null);
      if (hand && hand.near > 0.25) { px = hand.x; py = hand.y; pull = 0.75; }
      // (curious, or waved to, even a shy one goes toward them and not from them)
      const lean = Math.max(n, Math.min(1, n + 1.4 * Math.max(mind.curious, waved)));
      wantX = px * pull * lean * size; wantY = py * pull * lean * size;
      peer += dt * (0.5 + 0.5 * mind.curious);
      wantX += mind.curious * size * 0.55 * Math.sin(peer * 1.3); wantY += mind.curious * size * 0.22 * Math.sin(peer * 2.1 + 1);
    }
    sideX += (wantX - sideX) * (1 - Math.exp(-dt / 1.2)); sideY += (wantY - sideY) * (1 - Math.exp(-dt / 1.2));
    to.copy(home).addScaledVector(axis, depth).addScaledVector(right, sideX).addScaledVector(up, sideY);

    // It swims there. It hurries while it has far to go, and most of all when startled; a bold one hurries for a visitor who is moving about.
    if (!stage.calm) {
      const togo = Math.min(1, swim.pos.distanceTo(to) / (size || 1));
      const eager = (1.3 + 0.9 * togo + 1.9 * mind.fright + 0.5 * frown + 0.4 * bold * (v ? v.moving : 0)) * (1 - 0.4 * body.ail) * (1 - body.dead);
      swim.toward(to, dt, body.sprouting ? 1 : 0, eager, true);
      body.group.position.copy(swim.pos);
      body.group.localToWorld(sharp.copy(body.centre));
      // A bold body that has come up turns the place it meets others with to them; so does any body that is curious, or
      // that their brows are raised at. One that is waved to turns it to the hand. (It is where its hairs and arms are
      // best seen from, so what they do is not lost on the far side of it.)
      if (round > 0 && !body.sprouting) {
        // (the side of it that faced them is taken right round the room's upright and back to them, a third of a turn ahead of where it has got to)
        const got = Math.atan2(goal.copy(lead).applyQuaternion(body.group.quaternion).dot(right), goal.dot(axis));
        const done = 1 - round, here2 = ((got / (Math.PI * 2)) % 1 + 1) % 1;
        // (how far round it is: it may only go on from where it has been)
        if (((here2 - done + 1.5) % 1) - 0.5 > 0) round = Math.max(0, 1 - Math.min(1, done + (((here2 - done + 1.5) % 1) - 0.5)));
        const ahead = Math.min(1, 1 - round + 0.3) * Math.PI * 2;
        // (it is done when that side of it is back before them)
        if (round > 0 && swim.face(lead, goal.copy(axis).multiplyScalar(Math.cos(ahead)).addScaledVector(right, Math.sin(ahead)).normalize(), dt, 0.6, undefined, 3.4) < 0.1 && round < 0.3) round = 0;
        tipped = false;
      } else if (Math.abs(tilt) > 0.18 && !body.sprouting) {
        // (tipped: whatever of it stood upright as they began is leant over as far as their head is)
        if (!tipped) { tipped = true; lead.copy(up).applyQuaternion(inv.copy(body.group.quaternion).invert()); }
        swim.face(lead, goal.copy(up).multiplyScalar(Math.cos(tilt * 0.7)).addScaledVector(right, Math.sin(tilt * 0.7)).normalize(), dt, 0.7, undefined, 1.6);
      } else if (tipped && !body.sprouting) {
        // (and stood up again after)
        if (swim.face(lead, up, dt, 0.9, undefined, 1.6) < 0.06) tipped = false;
      } else if (waved > 0.3 && !body.sprouting) swim.face(own, at.copy(body.urge.to).sub(swim.pos).normalize(), dt, 2.4);
      else if (((bold > 0.2 && drawn > 0.3) || Math.max(mind.curious, brows * calm) > 0.3) && !body.sprouting) swim.face(own, axis, dt, 2.4);
    }

    // Its hairs and arms. Raised brows: out as long and straight as they go, toward the face. A wave: out toward the
    // hand, and waved. Curious: out a little, toward the face. A frown or a fright: drawn in tight.
    const urge = body.urge, asks = Math.max(brows * calm, waved, 0.5 * mind.curious, 0.5 * hum);
    mind.reach = urge.out = clamp(Math.max(brows * calm, 0.85 * waved, 0.45 * mind.curious, 0.4 * hum, 0.9 * pricked * calm, 0.7 * swell) - 0.9 * frown - 1.3 * mind.fright - 1.1 * fisted, -1, 1);
    mind.turning = round;
    // (pointed straight at whoever is looking, a hair is seen end on and its reach is lost: so for a face they are
    // mostly stood out straight and only leant toward it, and it is for a hand, which is off to one side, that they are pointed)
    urge.aim = clamp(Math.max(0.35 * brows, 0.8 * waved, 0.45 * mind.curious, 0.4 * hum)) * calm;
    urge.wave = waved;
    if (v && asks > 0.05) {
      // (The place they are reaching for: their hand if it is waving, their face if not. It is taken to be where that
      // is seen over the room, and only a little this side of the body itself: so a hand held up to one side is
      // reached for across the screen, where the reaching can be seen, and not straight out at the glass, where it is seen end on.)
      if (waver && waved >= Math.max(brows, 0.5 * mind.curious)) ndc.set(waver.x, waver.y); else ndc.set(v.x * 0.8, v.y * 0.5);
      ray.setFromCamera(ndc, stage.camera);
      urge.to.copy(ray.ray.origin).addScaledVector(ray.ray.direction, 0.8 * stage.camera.position.distanceTo(body.group.position));
    }

    // Its inside: filled by whatever draws it out, emptied by whatever puts it down.
    const full = clamp(Math.max(0.85 * brows * calm, 0.65 * mind.curious, 0.7 * hum, 0.5 * waved, 0.9 * swell, 0.7 * pricked * calm, 0.45 * big * bold)) * (1 - fisted);
    const down = clamp(Math.max(mind.fright, 0.8 * frown, fisted));
    mind.fill = clamp(full - down, -1, 1);
    body.swell = full * (1 - down) > 0.02 ? full * (1 - down) : null;
    if (body.tissue) body.tissue.pressure = loaded + (0.95 - loaded) * full * (1 - down);
    if (body.soft) body.soft.rouse = mind.fill;
    if (body.strands) body.strands.flow = clamp(ran + 1.6 * full - 2 * down, -1, 1);
    // A ferrofluid is played whatever is sounding: the room's sound where it has one, and else the visitor's own voice.
    if (body.soft?.kind === 'ferro') body.soft.bands = heard?.bands && heard.level > 0.02 ? heard.bands : v && v.sound.open > 0 ? v.sound.bands : null;

    // Its skin. (Bands and flicker are movement: where the visitor has asked for less of that, they are left out.)
    {
      const sg = body.signal, live = stage.calm ? 0 : 1;
      // how hard it is being looked at, from close by
      const stare = v ? v.watching * here * Math.pow(v.near, 0.6) * calm : 0;
      sg.warn = clamp(1.15 * mind.fright - 0.1);
      sg.dark = clamp(0.85 * frown + 0.7 * fisted - 0.8 * shy * stare * (1 - mind.trust) * (1 - frown), -1, 1) * (1 - sg.warn);
      sg.sheen = clamp(Math.max(0.9 * mind.curious, 0.8 * brows * calm, 0.5 * hum, 0.7 * shy * mind.trust * here, 0.55 * bold * stare, 0.6 * swell, 0.4 * waved));
      sg.cloud = clamp(Math.max(waved, 0.6 * hum, 0.5 * mind.curious, 0.75 * swell, 0.4 * bold * stare)) * calm * live;
      sg.pace = 1 + 1.3 * waved + 0.8 * swell;
      sg.flicker = clamp(Math.max(0.7 * brows * calm, pricked * calm, 0.45 * mind.curious)) * live;
      // (the bands run toward whatever it is reaching for; or, where that is nothing, toward whoever is at the glass)
      if (v && asks > 0.05) sg.to.copy(urge.to); else sg.to.copy(stage.camera.position);
    }

    if (!v) return;
    // A hand moving over it stirs it where the hand is.
    for (const h of v.hands) {
      if (h.speed < 0.15) continue;
      ray.setFromCamera(ndc.set(h.x, h.y), stage.camera);
      ball.set(body.group.localToWorld(mid.copy(body.centre)), size * 1.15);
      if (ray.ray.intersectSphere(ball, hit)) body.stir(body.group.worldToLocal(hit), 0.3 + 0.9 * h.speed);
    }
    // A smile: its colours deepen. A frown: its soft body is drawn in. Each is added to whatever else has changed them, and taken off again.
    const g = glad + (0.7 * smile - glad) * (1 - Math.exp(-dt / (smile * 0.7 > glad ? 1.6 : 5)));
    body.vigour += g - glad; glad = g;
    const d = drawnIn + (-0.3 * Math.max(frown, 0.7 * mind.fright, fisted) - drawnIn) * (1 - Math.exp(-dt / (fisted > 0.3 ? 0.25 : 0.6)));
    body.girth += d - drawnIn; drawnIn = d;
    // An open mouth, as it opens: once, and not again for a moment.
    if (v.face.open * here > 0.6 && secs - shouted > 1.6) {
      shouted = secs;
      if (body.tissue) body.tissue.press(0.7 + 0.5 * v.face.open); else body.jolt(0.35 + 0.4 * v.face.open);
    }
    if (brows > 0.4) body.pulse.race(0.5 * brows);
    if (big > 0.45) body.pulse.race(0.45 * big);
  });
  return mind;
}
