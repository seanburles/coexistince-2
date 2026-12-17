// A sound, as a few bands of pitch.
//
// What comes in is split into twelve bands, from the lowest hum (70 cycles a second) to the highest hiss (9,000),
// each band twice as wide in pitch as it is high, as the ear has them. For each: how far it stands above its own
// quiet just now, 0 to 1. A band's quiet is the least it has lately been (it falls to that at once, and rises to it
// over many seconds), so a steady hum or hiss is soon taken for the quiet it is, and what is shown is what changes:
// a bird, a wave, a voice. The loudest any band has lately stood is 1, whatever the sound was sent at.
//
// It is what a ferrofluid stands its spines by (see body/soft.ts). Nothing of the sound is kept: each look is of the
// last twentieth of a second, and replaces the one before.

/** how many bands a sound is split into, low to high */
export const BANDS = 12;

export interface Bander {
  /** how far each band stands above its own quiet, 0 to 1, low to high */
  bands: Float32Array;
  /** called each frame */
  step(dt: number): void;
  end(): void;
}

const LOW = 70, HIGH = 9000;

/** Split whatever comes out of `from` into bands. It is listened to and not passed on. */
export function bander(ctx: BaseAudioContext, from: AudioNode): Bander {
  const an = ctx.createAnalyser();
  an.fftSize = 2048; an.smoothingTimeConstant = 0.5; an.minDecibels = -100; an.maxDecibels = -20;
  from.connect(an);
  const bins = new Uint8Array(an.frequencyBinCount), bands = new Float32Array(BANDS), quiet = new Float32Array(BANDS).fill(-1), over = new Float32Array(BANDS);
  const each = ctx.sampleRate / an.fftSize, edge = (i: number) => LOW * Math.pow(HIGH / LOW, i / BANDS);
  // (the most any band has lately stood above its quiet: 255 is 80 decibels, so 30 is about nine)
  let top = 60;
  return {
    bands,
    step(dt) {
      an.getByteFrequencyData(bins);
      let most = 0;
      for (let b = 0; b < BANDS; b++) {
        const lo = Math.max(1, Math.floor(edge(b) / each)), hi = Math.min(bins.length, Math.max(lo + 1, Math.ceil(edge(b + 1) / each)));
        let sum = 0;
        for (let i = lo; i < hi; i++) sum += bins[i];
        const v = sum / (hi - lo);
        if (quiet[b] < 0) quiet[b] = v;
        quiet[b] += (v - quiet[b]) * (1 - Math.exp(-dt / (v < quiet[b] ? 0.6 : 12)));
        over[b] = Math.max(0, v - quiet[b] - 5);
        most = Math.max(most, over[b]);
      }
      top = Math.max(most, top + (Math.max(30, most) - top) * (1 - Math.exp(-dt / 5)));
      // (a band is up at once and falls back over a fifth of a second: as the bars of a sound desk do)
      for (let b = 0; b < BANDS; b++) { const to = Math.min(1, over[b] / top); bands[b] += (to - bands[b]) * (1 - Math.exp(-dt / (to > bands[b] ? 0.03 : 0.2))); }
    },
    end() { try { from.disconnect(an); } catch { /* it was never joined */ } },
  };
}
