// What sound does to a body's health.
//
// A body makes no sound. It hears: the room's air where that has sound, and otherwise whoever is in front of it (see
// src/sound/). Two things in what it hears do it good or harm, and each can be had without the other (`Attuned.by`).
//
//   time    A sound that keeps time. A heart falls in step with a beat that is near its own pace, or near a small
//           whole number of beats to one of its own (two, three, four: a heart is slow, and most sound that keeps
//           time is quicker). It may go up to a sixth faster or slower than it would to do it. Then it beats on the
//           beat, and the body does well: its colours deepen, its sheen comes up, what grows on it grows, and its
//           hairs dip at every beat. And a sound that keeps time is expected: a clap that is one of a run of claps
//           does not startle it (see stage/visitor.ts).
//   noise   Hard sudden sounds, one after another, that keep no time and go on for ten seconds or so: banging,
//           shouting, things thrown about. (Hard is by how far they stand above the hush of the place: see
//           `Tune.hard`. Talking is not that. And one bang is a fright, not a strain.) Its heart
//           races, it pales and draws in; and if it goes on for most of a minute it ails, as from something that
//           harms it (`Body.ail`), and is some minutes getting over it. It is only made of the visitor's own
//           microphone: one somewhere else in the world hears a place the animal is not in.
//   note    A held note. Each body has a note of its own, which is the cycle of the thing it answers to (the day, the
//           year, the moon's month, the tide) doubled up, octave on octave, until it can be heard: the day, doubled
//           twenty-four times, is 194.18 cycles a second. A note in the sound that is the same as that, in any octave,
//           or a fifth or a fourth from it, or a third, goes with it, and does it good as keeping time does: it fills,
//           too. One a semitone from it, or a tritone, grates: that is a strain, as noise is.
//
// How true any of this is. That a heart, or anything that beats, falls in step with a beat near its own is so of
// living things (fireflies, heart cells, a walker and a drum); that loud irregular noise harms animals in water is
// measured. That it does good is the work's own. The note is a convention of artists and not biology: an octave is
// the one step that keeps a note the same note, so a cycle too slow to hear can be carried up to where it is heard
// (Hans Cousto worked the day, the year and the month out this way in 1978), and which intervals go together is
// music's. And for a body that answers to something with no cycle of its own (wind, rain, cloud, an earthquake),
// which cycle is taken is the work's own choice (see `CYCLES`).
//
// Nothing here is drawn: it is all done through what a body already has (`vigour`, `ail`, its heart, its skin, its hairs).

import type { Body, Stage } from './stage';
import type { Tune } from '../sound/tune';

/** A cycle of the world, and how long it is. */
export interface Cycle { name: string; seconds: number }
const DAY: Cycle = { name: 'the day', seconds: 86400 };
const YEAR: Cycle = { name: 'the year', seconds: 31556925 };
const MONTH: Cycle = { name: 'the moon, from new to new', seconds: 2551443 };
const TIDE: Cycle = { name: 'the tide, from one high water to the next', seconds: 44714 };
/** (after a great earthquake the whole Earth rings for days: its slowest ring goes round once in about 54 minutes) */
const RING: Cycle = { name: 'the slowest ring of the Earth after an earthquake', seconds: 3233 };

/**
 * Which cycle each reading goes by. `given` where the reading has that cycle itself; where it has none, the cycle it
 * is taken with is the work's own choice, and `why` says what the choice goes on.
 */
export const CYCLES: Record<string, { of: Cycle; given: boolean; why?: string }> = {
  sun: { of: DAY, given: true },
  daylight: { of: YEAR, given: true },
  moon: { of: MONTH, given: true },
  tide: { of: TIDE, given: true },
  level: { of: TIDE, given: true },
  temperature: { of: DAY, given: false, why: 'it is warm by day and cold by night' },
  humidity: { of: DAY, given: false, why: 'the air is dampest before dawn and driest in the afternoon' },
  wind: { of: DAY, given: false, why: 'wind rises with the day and drops at night' },
  gust: { of: DAY, given: false, why: 'wind rises with the day and drops at night' },
  cloud: { of: DAY, given: false, why: 'cloud builds and clears with the day' },
  rain: { of: YEAR, given: false, why: 'rain comes with the seasons' },
  rainWeek: { of: YEAR, given: false, why: 'rain comes with the seasons' },
  soil: { of: YEAR, given: false, why: 'the ground fills and dries with the seasons' },
  quake: { of: RING, given: false, why: 'an earthquake keeps no time, but the Earth rings after one' },
};

/** A cycle as a note: doubled until it lies between 128 and 256 cycles a second. How many doublings that took. */
export function noteOf(cycle: Cycle): { hz: number; octaves: number } {
  const octaves = Math.ceil(Math.log2(128 * cycle.seconds));
  return { hz: Math.pow(2, octaves) / cycle.seconds, octaves };
}

const NAMES = ['C', 'C sharp', 'D', 'E flat', 'E', 'F', 'F sharp', 'G', 'A flat', 'A', 'B flat', 'B'];
/** The note a pitch is nearest to, as a musician would call it (where the A above middle C is 440). */
export const nearest = (hz: number) => NAMES[(((Math.round(12 * Math.log2(hz / 440) + 57)) % 12) + 12) % 12];
/** That, and how far off it the pitch is. */
export function named(hz: number): string {
  const semis = 12 * Math.log2(hz / 440) + 57, cents = Math.round((semis - Math.round(semis)) * 100);
  return `${nearest(hz)}${cents ? `, ${Math.abs(cents)} hundredths of a semitone ${cents > 0 ? 'sharp' : 'flat'}` : ''}`;
}

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const wrap = (x: number) => x - Math.round(x);

/** How far one note is from another, in hundredths of a semitone, with every whole octave taken out: -600 to 600. */
export const apart = (hz: number, from: number) => 1200 * wrap(Math.log2(hz / from));

/**
 * How well two notes go together, by how far apart they are (see `apart`): 1 the same note, 0.8 a fifth or a fourth,
 * about a half a third or a sixth, 0 nothing either way, -0.8 a tritone, -1 a semitone.
 */
export function chord(cents: number): number {
  const c = Math.abs(1200 * wrap(cents / 1200)), g = (at: number) => Math.exp(-0.5 * ((c - at) / 24) ** 2);
  return clamp(g(0) + 0.8 * g(498) + 0.55 * g(386) + 0.5 * g(316) - g(100) - 0.8 * g(600) - 0.3 * g(200), -1, 1);
}
/** that, in words */
const interval = (cents: number) => {
  const c = Math.abs(cents);
  return c < 45 ? 'its own note' : c < 150 ? 'a semitone from its own' : c < 255 ? 'a tone from its own' : c < 440 ? 'a third or a sixth from its own' : c < 550 ? 'a fourth or a fifth from its own' : 'a tritone from its own';
};

/** how many beats of a sound to how many of a heart, that a heart will fall in step with */
const STEPS: [number, number][] = [[1, 2], [1, 1], [3, 2], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [8, 1], [9, 1], [10, 1], [12, 1]];
/** how much faster or slower than its own pace a heart will go to be in step */
const GIVE = 1.18;

/** What a body hears: the time and the note of it, how loud it is (0 to 1), and whether how loud it is means anything. */
export interface Sounding { tune: Tune; level: number; near: boolean }

export interface Attuned {
  /** which of the two is counted: the time a sound keeps, the note it holds, both, or neither. Change it and it is so from then on */
  by: 'both' | 'time' | 'note' | 'neither';
  /** its own note: the cycle it goes by, whether that cycle is the reading's own or the work's choice, the note, and how many doublings made it */
  cycle: Cycle; given: boolean; why: string; note: number; octaves: number;
  /** how many beats of the sound to how many of its heart it is in step with, or trying for; null while the sound keeps no time */
  step: [number, number] | null;
  /** how far its heart is in step with the sound, 0 to 1 */
  inStep: number;
  /** how far the note in the sound is from its own, in hundredths of a semitone, -600 to 600; null while there is none */
  cents: number | null;
  /** how well that goes with its own, -1 to 1 (see `chord`) */
  chord: number;
  /** how far it is in tune with the sound, 0 to 1 */
  inTune: number;
  /** how far the sound is a strain on it just now, 0 to 1; and how far a strain that has gone on has worn it down, 0 to 1 */
  strain: number; worn: number;
  /** how it is for the sound, -1 to 1: above 0 it does well by it, below 0 it suffers */
  well: number;
  /** all of that in a sentence or two, for a page */
  says: string;
}

/**
 * Let what this body hears do it good or harm. `reading` is the reading it answers to (see `CYCLES`). `hears` is
 * what is sounding for it just now, or null where nothing is. It must be begun after whatever else sets its skin and
 * its hairs each frame (see `liveByVisitor`), since it adds to those.
 */
export function attune(stage: Stage, body: Body, reading: string | null, hears: () => Sounding | null): Attuned {
  const kind = (reading && CYCLES[reading]) || { of: DAY, given: false, why: 'nothing says what it goes by' };
  const { hz, octaves } = noteOf(kind.of);
  const self: Attuned = {
    by: 'both', cycle: kind.of, given: kind.given, why: kind.why ?? '', note: hz, octaves,
    step: null, inStep: 0, cents: null, chord: 0, inTune: 0, strain: 0, worn: 0, well: 0, says: '',
  };
  let rough = 0, clash = 0, told = 0, on = 0, dinFor = 0;
  const k = (dt: number, secs: number) => 1 - Math.exp(-dt / secs);

  stage.each((dt) => {
    const s = body.dead > 0.5 ? null : hears(), time = self.by === 'both' || self.by === 'time', note = self.by === 'both' || self.by === 'note';
    const pulse = body.pulse, own = pulse.rate;

    // Time. The sound keeps it, and its heart is drawn to the nearest step it can keep with it.
    let fits = 0;
    if (time && s && s.tune.tempo > 0 && s.tune.regular > 0.25 && own > 0.05 && !stage.calm) {
      const per = s.tune.tempo / own;
      // (it stays with the step it has, unless another is plainly nearer)
      let best = self.step, miss = best ? Math.abs(Math.log(per / (best[0] / best[1]))) - 0.04 : 1e9;
      for (const st of STEPS) { const m = Math.abs(Math.log(per / (st[0] / st[1]))); if (m < miss) { miss = m; best = st; } }
      self.step = best!;
      const [a, b] = best!, need = (s.tune.tempo * b) / a / own, drawn = smooth(0.3, 0.6, s.tune.regular);
      // (its pace goes toward what the step asks, as far as a heart will give; and it makes up what it is behind by)
      pulse.led = own * (1 + (clamp(need, 1 / GIVE, GIVE) - 1) * drawn);
      const off = wrap(b * s.tune.beats - a * pulse.at);
      pulse.behind = (drawn * off) / a;
      // in step: the step is within what it will give, and it beats on the beat (within a fifth of a beat of it)
      fits = Math.abs(Math.log(need)) <= Math.log(GIVE) + 0.01 ? drawn * (1 - smooth(0.1, 0.3, Math.abs(off))) : 0;
      on = fits > 0.5 ? on + dt : 0;
    } else { pulse.led = null; self.step = null; on = 0; }
    self.inStep += (fits - self.inStep) * k(dt, fits > self.inStep ? 3 : 1.5);

    // Note. The one in the sound, against its own.
    let good = 0, bad = 0;
    if (note && s && s.tune.pitch > 0 && s.tune.clear > 0.03) {
      self.cents = apart(s.tune.pitch, self.note);
      self.chord = chord(self.cents);
      good = Math.max(0, self.chord) * s.tune.clear;
      // (a note that grates has to be plainly heard to be a strain: a faint one is nothing)
      bad = Math.max(0, -self.chord) * s.tune.clear * (s.near ? smooth(0.3, 0.55, s.level) : 1);
    } else { self.cents = null; self.chord = 0; }
    self.inTune += (good - self.inTune) * k(dt, good > self.inTune ? 1.5 : 2.5);
    clash += (bad - clash) * k(dt, bad > clash ? 2 : 3);

    // Noise: busy with hard sudden sounds, and keeping no time. (Only of the visitor's own microphone.)
    const din = time && s && s.near ? smooth(0.15, 0.6, s.tune.busy) * (1 - smooth(0.25, 0.6, s.tune.regular)) * s.tune.hard : 0;
    // (It has to have gone on for some seconds before it is that. One bang is a fright, and no more; and the first
    // claps of a run that is going to keep time cannot yet be known to keep it.)
    dinFor = din > 0.25 ? dinFor + dt : Math.max(0, dinFor - 2 * dt);
    const noisy = din * smooth(6, 10, dinFor);
    rough += (noisy - rough) * k(dt, noisy > rough ? 2 : 4);

    self.strain = clamp(Math.max(rough, clash));
    const doing = clamp(Math.max(self.inStep, self.inTune));
    self.well += (doing * (1 - self.strain) - self.strain - self.well) * k(dt, 4);
    // A strain that goes on wears it down; it is got over more slowly than it came.
    self.worn = clamp(self.worn + (self.strain > 0.4 ? ((self.strain - 0.4) / 0.6) * (dt / 45) : -dt / 90));

    // What it does to it. Each of these is the least, or the most, it is to be: whatever else has done more stands.
    if (self.well > 0.02) body.vigour = Math.max(body.vigour, 0.65 * self.well);
    else if (self.well < -0.02) body.vigour = Math.min(body.vigour, 0.55 * self.well);
    if (self.worn > 0.02) body.ail = Math.max(body.ail, 0.4 * self.worn);
    if (self.strain > 0.3 && !body.sprouting) pulse.race(0.5 * self.strain);
    const sg = body.signal, live = stage.calm ? 0 : 1;
    sg.sheen = Math.max(sg.sheen, 0.8 * Math.max(0, self.well));
    sg.dark = Math.max(-1, sg.dark - 0.6 * self.strain * (1 - sg.warn));
    sg.flicker = Math.max(sg.flicker, 0.6 * self.strain * live);
    // in tune, it fills; strained, it draws in
    if (self.inTune > 0.05 || self.strain > 0.05) body.swell = clamp((body.swell ?? 0) + 0.8 * self.inTune * (1 - self.strain) - 0.7 * self.strain, -1, 1);
    // in step, its hairs dip at every beat of the sound, and are out again before the next
    if (self.inStep > 0.05 && s && live) {
      const through = ((s.tune.beats % 1) + 1) % 1;
      body.urge.out = clamp(body.urge.out + 0.25 * self.inStep - 0.6 * self.inStep * Math.exp(-7 * through), -1, 1);
    }

    // In words, a few times a second.
    told += dt;
    if (told < 0.3) return;
    told = 0;
    const parts: string[] = [];
    if (!s) parts.push('It hears nothing.');
    else {
      if (time) {
        if (self.step && s.tune.tempo > 0) {
          const [a, b] = self.step, beats = a === 1 ? 'one beat' : `${['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', '', 'twelve'][a]} beats`, hearts = b === 1 ? 'one of its heart' : 'two of its heart';
          parts.push(`The sound keeps time, ${s.tune.tempo.toFixed(2)} beats a second. ${self.inStep > 0.5 ? `Its heart is in step with it: ${beats} of the sound to ${hearts}.` : fits > 0 || on > 0 ? `Its heart is falling in step: ${beats} to ${hearts}.` : `Its heart cannot keep step with that: it is too far from ${beats} to ${hearts}.`}`);
        } else if (rough > 0.3) parts.push('Hard sudden sounds, keeping no time: it is a strain on it.');
        else parts.push('The sound keeps no time.');
      }
      if (note) {
        if (self.cents !== null) parts.push(`A note is held at ${s.tune.pitch.toFixed(1)} cycles a second: ${interval(self.cents)}${Math.abs(self.cents) < 5 ? '' : ` (${Math.abs(self.cents).toFixed(0)} hundredths of a semitone ${self.cents >= 0 ? 'above' : 'below'})`}. ${self.chord > 0.4 ? 'It goes with its own.' : self.chord < -0.4 ? 'It grates on it.' : 'It does nothing to it.'}`);
        else parts.push('No note is held.');
      }
    }
    if (self.worn > 0.3) parts.push('The strain has gone on, and it ails.');
    self.says = parts.join(' ');
  });
  return self;
}
