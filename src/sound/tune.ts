// A sound, as the time it keeps and the note it holds.
//
// Two things are made out of whatever comes in, and nothing else is kept of it.
//
//   the time it keeps   How loud it is, fifty times a second, is watched for sudden rises: a clap, a drum, a step, a
//                       wave breaking. Each is marked at the moment it begins. The last twelve seconds of those marks
//                       are laid against themselves, shifted: if they fall on one another again a quarter of a second
//                       to four seconds on, the sound keeps time, and that shift is its beat. How well they fall on
//                       one another is how regular it is: a steady clapping comes to a half or more, and talking, or
//                       sounds that come as they will, to a third or less (tried on made runs of each).
//   the note it holds   The loudest single pitch in it, between a low hum (55 cycles a second) and a high whistle
//                       (1,760), where one stands clear of everything else in the sound and is held for a good part
//                       of a second. A pitch that has been there a long while (a fan, the mains) is taken for the
//                       quiet it is, as a steady hum is anywhere here (see bands.ts).
//
// It is what a body's health is set against (see stage/attune.ts). No sound is stored: what is kept is twelve seconds
// of how loud it was, and the last third of a second of its pitch.

/** What is made out of a sound. */
export interface Tune {
  /** how many beats a second it keeps; 0 while it keeps none */
  tempo: number;
  /** how regular that is, 0 to 1: 1 is as even as a clock, and below about a third it is not keeping time at all */
  regular: number;
  /** how many beats there have been, and how far through the next it is: for whatever falls in step with it */
  beats: number;
  /** how busy it is with sudden sounds, 0 to 1: three a second or more is 1 */
  busy: number;
  /**
   * How hard those sudden sounds are, 0 to 1, by how far each stands above the hush of the place: 0 at 28 decibels
   * above it or less, which is somebody talking, and 1 at 46 or more, which is a bang, a clap from close by, a shout.
   * It is measured against the hush and not in itself, so that it does not turn on how a microphone is set.
   */
  hard: number;
  /** the note it is holding, in cycles a second; 0 while it holds none */
  pitch: number;
  /** how clear and how held that note is, 0 to 1 */
  clear: number;
}

export const untuned = (): Tune => ({ tempo: 0, regular: 0, beats: 0, busy: 0, hard: 0, pitch: 0, clear: 0 });
/** Copy one to another. */
export const retune = (to: Tune, from: Tune) => { to.tempo = from.tempo; to.regular = from.regular; to.beats = from.beats; to.busy = from.busy; to.hard = from.hard; to.pitch = from.pitch; to.clear = from.clear; };

export interface Tuner extends Tune {
  /** called each frame */
  step(dt: number): void;
  end(): void;
}

/** how many times a second how loud it is, is taken; and how many of those are kept (twelve seconds) */
export const EVERY = 50, KEPT = 600;
/** the quickest and the slowest beat that is looked for, in beats a second */
const QUICK = 4, SLOW = 0.25;
/** the lowest and the highest note that is looked for */
const LOW = 55, HIGH = 1760;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const wrap = (x: number) => x - Math.round(x);

const sm = new Float32Array(KEPT), ac = new Float32Array(Math.ceil(EVERY / SLOW) + 2);

/**
 * The time a run of sudden rises keeps. `rises` is how hard the sound rose at each moment, oldest first, `EVERY` to a
 * second. What comes back: how many beats a second (0 if it has too little in it to say), how well it falls on itself
 * that far on (about 0 for no time at all, toward 1 for a clock), and how long ago the last beat fell, in seconds.
 * `had` is the beat it was last found to keep, if any: it is kept to while it still does nearly as well as any other,
 * so that a beat is not taken for half of itself one moment and the whole the next.
 */
export function keeps(rises: ArrayLike<number>, had = 0): { tempo: number; strength: number; since: number } {
  const n = Math.min(rises.length, KEPT), none = { tempo: 0, strength: 0, since: 0 };
  // (each rise is spread a twentieth of a second either way: nobody claps to the hundredth of a second)
  let mean = 0, struck = 0;
  for (let i = 0; i < n; i++) {
    const at = (j: number) => (j < 0 || j >= n ? 0 : rises[j]);
    sm[i] = at(i - 3) + 2 * at(i - 2) + 3 * at(i - 1) + 4 * at(i) + 3 * at(i + 1) + 2 * at(i + 2) + at(i + 3);
    mean += sm[i];
    if (at(i) > 0.3 && at(i - 1) <= 0.3) struck++;
  }
  // (fewer than five sounds in it: nothing keeps time on so little)
  if (struck < 5) return none;
  mean /= n;
  let all = 0;
  for (let i = 0; i < n; i++) { sm[i] -= mean; all += sm[i] * sm[i]; }
  all /= n;
  if (all < 1e-9) return none;
  const first = Math.floor(EVERY / QUICK), last = Math.min(Math.ceil(EVERY / SLOW), Math.floor(n / 3));
  let best = 0;
  for (let L = first - 1; L <= last + 1; L++) {
    let s = 0;
    for (let i = 0; i + L < n; i++) s += sm[i] * sm[i + L];
    ac[L] = s / (n - L) / all;
    if (L >= first && L <= last) best = Math.max(best, ac[L]);
  }
  if (best <= 0) return none;
  // (a sound that falls on itself every half second does so every second as well: the shortest shift that does it nearly as well is its beat)
  let at = 0;
  if (had > 0) {
    const was = Math.round(EVERY / had);
    for (let L = Math.max(first, was - 2); L <= Math.min(last, was + 2); L++) if (ac[L] >= 0.7 * best && ac[L] >= ac[L - 1] && ac[L] >= ac[L + 1] && (at === 0 || ac[L] > ac[at])) at = L;
  }
  if (at === 0) for (let L = first; L <= last; L++) if (ac[L] >= 0.8 * best && ac[L] >= ac[L - 1] && ac[L] >= ac[L + 1]) { at = L; break; }
  if (at === 0) return none;
  // (the top of it lies between two shifts: it is found by the curve through the three about it)
  const a = ac[at - 1], b = ac[at], c = ac[at + 1], bend = a - 2 * b + c;
  const lag = at + (Math.abs(bend) > 1e-9 ? clamp((0.5 * (a - c)) / bend, -0.5, 0.5) : 0);
  // Where in the beat it is now: the rises are folded over one beat, the newest counting most, and where they pile up is the beat.
  const FOLD = 24, pile = new Float32Array(FOLD);
  for (let i = 0; i < n; i++) {
    const ago = n - 1 - i;
    if (sm[i] + mean <= 0) continue;
    pile[Math.floor((((ago / lag) % 1) + 1) % 1 * FOLD) % FOLD] += (sm[i] + mean) * Math.exp(-ago / (EVERY * 5));
  }
  let top = 0;
  for (let k = 1; k < FOLD; k++) if (pile[k] + 0.5 * (pile[(k + 1) % FOLD] + pile[(k + FOLD - 1) % FOLD]) > pile[top] + 0.5 * (pile[(top + 1) % FOLD] + pile[(top + FOLD - 1) % FOLD])) top = k;
  const l = pile[(top + FOLD - 1) % FOLD], m = pile[top], r = pile[(top + 1) % FOLD], curve = l - 2 * m + r;
  const fine = top + 0.5 + (Math.abs(curve) > 1e-9 ? clamp((0.5 * (l - r)) / curve, -0.5, 0.5) : 0);
  return { tempo: EVERY / lag, strength: ac[at], since: ((fine / FOLD) * lag) / EVERY };
}

/** Make out the time and the note of whatever comes out of `from`. It is listened to and not passed on. */
export function tuner(ctx: BaseAudioContext, from: AudioNode): Tuner {
  const an = ctx.createAnalyser();
  // (each look at its pitch is of the last third of a second, and of nothing before that)
  an.fftSize = 16384; an.smoothingTimeConstant = 0;
  from.connect(an);
  const wave = new Float32Array(an.fftSize), spec = new Float32Array(an.frequencyBinCount);
  const rate = ctx.sampleRate, block = Math.max(64, Math.round(rate / EVERY)), bt = block / rate;
  const rises = new Float32Array(KEPT), line = new Float32Array(KEPT);
  let head = 0, owed = 0, heardAt = ctx.currentTime, begun = false, hush = -120, near = -120, since = 9, often = 0, looked = 0;
  // (a sudden sound that has only just begun: the most it has come to, which is taken a twenty-fifth of a second on)
  let top = -120, rising = false, marked = 9;
  // the pitch: each bin of it, and the least each has lately been
  const each = rate / an.fftSize, lo = Math.max(2, Math.floor(LOW / each)), hi = Math.min(spec.length - 2, Math.ceil(HIGH / each));
  const quiet = new Float32Array(hi + 2).fill(NaN), over = new Float32Array(hi + 2);
  let heardPitch = 0, was = 0, held = 0, clarity = 0;

  const self: Tuner = {
    ...untuned(),
    step(dt) {
      const at = ctx.currentTime;
      owed = Math.min(wave.length, owed + Math.max(0, Math.round((at - heardAt) * rate)));
      heardAt = at;
      an.getFloatTimeDomainData(wave);
      for (let from0 = wave.length - owed; from0 + block <= wave.length; from0 += block, owed -= block) {
        let sq = 0;
        for (let i = from0; i < from0 + block; i++) sq += wave[i] * wave[i];
        const p = sq / block, db = 10 * Math.log10(p + 1e-12);
        let rose = 0;
        since += bt; marked += bt;
        often *= Math.exp(-bt / 4);
        // (nothing at all is not a quiet room: the hush is not taken from it)
        if (p >= 1e-11) {
          if (!begun) { begun = true; hush = near = db; }
          hush += (db - hush) * (1 - Math.exp(-bt / (db < hush ? 0.5 : 25)));
          // a sudden rise: well above the hush, and above what it was over the last twentieth of a second
          rose = db > hush + 8 ? clamp((db - near) / 12, 0, 1.5) : 0;
          near += (db - near) * (1 - Math.exp(-bt / 0.06));
          if (rose > 0.5 && since > 0.09) { since = 0; often += 1 / 4; top = db; rising = true; }
          else if (rising) {
            top = Math.max(top, db);
            if (since >= 0.04) { rising = false; self.hard += (smooth(28, 46, top - hush) - self.hard) * 0.35; }
          }
        }
        // (for the time it keeps, a rise is marked once, as it begins: a sound that swells for a tenth of a second is one beat, not five)
        const mark = rose > 0.33 && marked > 0.09;
        if (mark) marked = 0;
        rises[head] = mark ? Math.min(1.5, 0.5 + rose) : 0;
        head = (head + 1) % KEPT;
      }
      self.busy += (clamp(often / 3) - self.busy) * (1 - Math.exp(-dt / 0.5));
      self.beats += self.tempo * dt;

      looked += dt;
      if (looked < 0.25) return;
      const took = looked;
      looked = 0;
      // The time it keeps.
      for (let i = 0; i < KEPT; i++) line[i] = rises[(head + i) % KEPT];
      const found = keeps(line, self.regular > 0.3 ? self.tempo : 0);
      const reg = found.tempo > 0 ? smooth(0.36, 0.62, found.strength) : 0;
      self.regular += (reg - self.regular) * (1 - Math.exp(-took / (reg > self.regular ? 1.2 : 2)));
      if (found.tempo > 0 && reg > 0.1) {
        // (it is taken at once where there was none, or where it has changed; and otherwise it is come to)
        if (self.tempo === 0 || Math.abs(Math.log(found.tempo / self.tempo)) > 0.07) self.tempo = found.tempo;
        else self.tempo += (found.tempo - self.tempo) * 0.35;
        // (and the count of its beats is brought to where the beat was found to fall)
        self.beats += 0.5 * wrap(found.since * self.tempo - self.beats);
      } else if (self.regular < 0.05) self.tempo = 0;

      // The note it holds.
      an.getFloatFrequencyData(spec);
      let most = -1e9, sum = 0, loudest = -1e9;
      for (let b = lo; b <= hi; b++) {
        const v = Number.isFinite(spec[b]) ? Math.max(-160, spec[b]) : -160;
        if (Number.isNaN(quiet[b])) quiet[b] = v;
        quiet[b] += (v - quiet[b]) * (1 - Math.exp(-took / (v < quiet[b] ? 0.6 : 30)));
        over[b] = Math.max(0, v - quiet[b] - 3);
        sum += over[b];
        if (over[b] > most) most = over[b];
        if (v > loudest) loudest = v;
      }
      const usual = sum / (hi - lo + 1);
      // (of the pitches that stand nearly as far out as the furthest, the lowest: a voice's own note lies under its overtones)
      let peak = 0;
      for (let b = lo + 1; b < hi; b++) {
        if (over[b] >= most - 8 && over[b] >= 10 && spec[b] >= loudest - 30 && spec[b] >= spec[b - 1] && spec[b] >= spec[b + 1]) { peak = b; break; }
      }
      let now = 0, stands = 0;
      if (peak > 0) {
        const a = spec[peak - 1], b = spec[peak], c = spec[peak + 1], bend = a - 2 * b + c;
        now = (peak + (Math.abs(bend) > 1e-9 ? clamp((0.5 * (a - c)) / bend, -0.5, 0.5) : 0)) * each;
        // (it stands clear: far above the rest of the sound, as a note does and a bang, which is every pitch at once, does not)
        stands = smooth(14, 28, over[peak] - usual) * smooth(10, 20, over[peak]);
      }
      // (held: it has stayed within a third of a semitone since it was last looked at)
      if (now > 0 && was > 0 && Math.abs(1200 * Math.log2(now / was)) < 35) held += took; else held = 0;
      was = now;
      clarity += (stands - clarity) * (1 - Math.exp(-took / 0.3));
      if (now > 0 && held > 0) heardPitch = heardPitch > 0 && Math.abs(1200 * Math.log2(now / heardPitch)) < 60 ? heardPitch * Math.pow(now / heardPitch, 0.5) : now;
      // (and held: there at three looks running or more, which no single clap or knock is)
      const clear = now > 0 ? clarity * smooth(0.4, 0.9, held) : 0;
      self.clear += (clear - self.clear) * (1 - Math.exp(-took / (clear > self.clear ? 0.2 : 0.5)));
      self.pitch = self.clear > 0.03 ? heardPitch : 0;
    },
    end() { try { from.disconnect(an); } catch { /* it was never joined */ } },
  };
  return self;
}
