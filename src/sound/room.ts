// The sound of the room.
//
// The room's air is a real place's: a microphone somebody has left open somewhere in the world, heard live (see
// mics.ts). Nothing is made here to stand in for a real sound, and the animals make none of their own: they answer
// what they hear. Where there is no real source for a thing, the room goes without it.
//
// Nothing sounds until the visitor asks for it: a browser lets a page make no sound before then, and nor should it.
// And nothing is fetched from anyone else until they choose a microphone.
//
// The room listens to its own air (`heard`): how loud it is, and whether something in it has only just sounded. The
// animals are told, and prick up at it (see stage/visitor.ts).

import type { Mic } from './mics';
import { BANDS, bander, type Bander } from './bands';
import { retune, tuner, untuned, type Tune, type Tuner } from './tune';

/** What is sounding in the room's air just now. */
export interface Heard {
  /** how loud it is, 0 to 1 */
  level: number;
  /** something in it has only just sounded, 0 to 1: up at once, and gone in half a second */
  burst: number;
  /** how far above its own usual it is just now, 0 to 1: it comes and goes as the sound swells and dies away */
  rise: number;
  /** how far each band of its pitch stands above its own quiet, 0 to 1 each, low to high (see bands.ts) */
  bands: Float32Array;
  /** the time it keeps and the note it holds, where it does either (see tune.ts): surf, a bell, an engine, a bird on one note */
  tune: Tune;
}

export interface Room {
  /** true once the visitor has asked for sound */
  on: boolean;
  /** the microphone that is being heard; null while none is */
  mic: Mic | null;
  heard: Heard;
  /** how loud it is as it leaves, 0 to 1: so that whatever listens to the visitor can tell the room's sound from theirs */
  loud: number;
  /** what is being heard, and where it comes from, in words */
  says: string;
  /** Begin. It must be called from a click, or a key. Nothing is heard until a microphone is chosen. */
  begin(): Promise<void>;
  end(): void;
  /** Listen to a microphone; or to none. */
  play(mic: Mic | null): Promise<void>;
  /** called each frame */
  step(dt: number): void;
}

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const SILENT = 'Choose a microphone to listen to. Until then the room is silent.';
/** how loud a run of samples is, in decibels below as loud as can be */
function decibels(a: Float32Array): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * a[i];
  return 10 * Math.log10(s / a.length + 1e-12);
}
/** that, as 0 (60 dB down, or less) to 1 (12 dB down, or more) */
const loudness = (db: number) => clamp((db + 60) / 48);
/** how loud a microphone is brought to, whatever it was sent at (dB); and the most it is turned up or down to get there */
const LEVEL = -30, UP = 30, DOWN = -18;

export function createRoom(): Room {
  let ctx: AudioContext | null = null, came: GainNode | null = null, air: GainNode | null = null, out: GainNode | null = null;
  let raw: AnalyserNode | null = null, hearing: AnalyserNode | null = null, meter: AnalyserNode | null = null, tone: Bander | null = null, time: Tuner | null = null;
  // how loud the microphone has lately been as it was sent, in dB; null until it has been heard. And how long it has been heard for
  let sent: number | null = null, heardFor = 0;
  let playing: { stop(): void; g: GainNode } | null = null, asked = 0;
  const wave = new Float32Array(1024);
  let fast = 0, slow = 0, usual = 0;

  const drop = () => {
    const p = playing, c = ctx;
    playing = null;
    if (!p || !c) return;
    // (it is let fade, and only then stopped: nothing is cut off)
    p.g.gain.setTargetAtTime(0, c.currentTime, 0.15);
    setTimeout(() => { p.stop(); p.g.disconnect(); }, 700);
  };

  /** A live microphone, played as it comes. It is asked for in the way that lets the room listen to it as well as play it. */
  function live(c: AudioContext, to: AudioNode, mic: Mic): Promise<() => void> {
    return new Promise((done, fail) => {
      const el = new Audio();
      el.crossOrigin = 'anonymous'; el.preload = 'none'; el.src = mic.url;
      const node = c.createMediaElementSource(el);
      node.connect(to);
      // (how loud it is sent is measured from it as it comes, before anything is done to it)
      if (raw) node.connect(raw);
      let settled = false;
      const stop = () => { el.pause(); el.removeAttribute('src'); el.load(); node.disconnect(); };
      const failed = (why: string) => { if (!settled) { settled = true; stop(); fail(new Error(why)); } };
      el.addEventListener('playing', () => { if (!settled) { settled = true; done(stop); } });
      el.addEventListener('error', () => { if (settled && self.mic === mic) self.says = `${mic.name} has gone quiet. Choose another.`; failed('That microphone cannot be heard just now.'); });
      el.play().catch(() => failed('That microphone cannot be heard just now.'));
      setTimeout(() => failed('That microphone did not answer.'), 12000);
    });
  }

  const self: Room = {
    on: false, mic: null, heard: { level: 0, burst: 0, rise: 0, bands: new Float32Array(BANDS), tune: untuned() }, loud: 0, says: '',
    async begin() {
      if (self.on) return;
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) { self.says = 'This browser gives a page no sound.'; throw new Error(self.says); }
      ctx = new Ctx({ latencyHint: 'playback' });
      await ctx.resume();
      // No two microphones are set alike: one is sent a hundred times as loud as another. So what comes is measured as
      // it comes, turned up or down slowly until it is about as loud as any other would be, held from ever being too
      // loud, and let out. Nothing else is done to it.
      came = ctx.createGain();
      raw = ctx.createAnalyser(); raw.fftSize = 1024;
      air = ctx.createGain();
      const hold = ctx.createDynamicsCompressor();
      hold.threshold.value = -18; hold.knee.value = 10; hold.ratio.value = 8; hold.attack.value = 0.005; hold.release.value = 0.3;
      out = ctx.createGain();
      came.connect(air).connect(hold).connect(out).connect(ctx.destination);
      hearing = ctx.createAnalyser(); hearing.fftSize = 1024;
      air.connect(hearing);
      tone = bander(ctx, air);
      time = tuner(ctx, air);
      meter = ctx.createAnalyser(); meter.fftSize = 1024;
      out.connect(meter);
      self.on = true;
      self.says = SILENT;
    },
    end() {
      const c = ctx;
      if (!c) return;
      asked++;
      drop();
      out?.gain.setTargetAtTime(0, c.currentTime, 0.12);
      self.on = false; self.mic = null; ctx = null; came = air = out = null; raw = hearing = meter = null; tone = null; time = null; self.heard.bands.fill(0); retune(self.heard.tune, untuned());
      self.heard.level = self.heard.burst = self.heard.rise = self.loud = fast = slow = usual = 0;
      self.says = '';
      setTimeout(() => void c.close(), 900);
    },
    async play(mic) {
      const c = ctx, turn = ++asked;
      if (!c || !came) return;
      drop();
      self.mic = null; sent = null; heardFor = 0;
      // (the next one is begun low and brought up, however far the last had to be turned up)
      air?.gain.cancelScheduledValues(c.currentTime);
      air?.gain.setValueAtTime(Math.min(air.gain.value, 0.2), c.currentTime);
      if (!mic) { self.says = SILENT; return; }
      const g = c.createGain();
      g.gain.value = 0;
      g.connect(came);
      self.says = `Finding ${mic.name}…`;
      let stop: () => void;
      try { stop = await live(c, g, mic); }
      catch (e) {
        g.disconnect();
        if (turn === asked) self.says = `${e instanceof Error ? e.message : 'That microphone cannot be heard just now.'} Choose another.`;
        throw e;
      }
      // (something else was asked for while this was being found)
      if (turn !== asked || !self.on) { stop(); g.disconnect(); return; }
      playing = { stop, g };
      g.gain.setTargetAtTime(1, c.currentTime, 0.6);
      self.mic = mic;
      self.says = `Live from ${mic.name}${mic.country ? ` (${mic.country})` : ''}: a microphone somebody has left open there. Your browser is connected to the server that carries it for as long as it plays.`;
    },
    step(dt) {
      if (!self.on) return;
      // What the air is doing: how loud it is, and whether it has just leapt up from how loud it had been.
      if (raw && air && ctx && self.mic) {
        raw.getFloatTimeDomainData(wave);
        const db = decibels(wave);
        // (silence, as a stream gives before it has begun, tells nothing of how loud it is)
        if (db > -100) { sent = sent === null ? db : sent + (db - sent) * (1 - Math.exp(-dt / (db > sent ? 0.4 : 6))); heardFor += dt; }
        if (sent !== null) air.gain.setTargetAtTime(10 ** (Math.min(UP, Math.max(DOWN, LEVEL - sent)) / 20), ctx.currentTime, 0.8);
      }
      if (hearing) {
        hearing.getFloatTimeDomainData(wave);
        const now = loudness(decibels(wave));
        fast += (now - fast) * (1 - Math.exp(-dt / 0.03));
        slow += (now - slow) * (1 - Math.exp(-dt / (now > slow ? 1.2 : 0.4)));
        self.heard.level += (now - self.heard.level) * (1 - Math.exp(-dt / 0.15));
        // (a leap of some six decibels over what it has just been is something sounding; twelve is as sudden as it gets)
        // (For its first few seconds a microphone is still being brought to its loudness: nothing is made of how it leaps or swells until it is there.)
        const settled = self.mic !== null && heardFor > 5;
        self.heard.burst = settled ? Math.max(self.heard.burst * Math.exp(-dt / 0.5), clamp((fast - slow - 0.05) / 0.17)) : 0;
        // (and its usual is what it has been over the last ten seconds or so)
        if (settled) usual += (now - usual) * (1 - Math.exp(-dt / 10)); else usual = self.heard.level;
        const rise = settled ? clamp((self.heard.level - usual - 0.02) / 0.14) : 0;
        self.heard.rise += (rise - self.heard.rise) * (1 - Math.exp(-dt / (rise > self.heard.rise ? 0.15 : 0.5)));
      }
      if (tone && self.mic) { tone.step(dt); self.heard.bands.set(tone.bands); } else self.heard.bands.fill(0);
      // (and the time and the note of it, once it has been brought to its loudness)
      if (time && self.mic && heardFor > 5) { time.step(dt); retune(self.heard.tune, time); }
      else retune(self.heard.tune, untuned());
      if (meter) { meter.getFloatTimeDomainData(wave); self.loud += (loudness(decibels(wave)) - self.loud) * (1 - Math.exp(-dt / 0.08)); }
    },
  };
  return self;
}
