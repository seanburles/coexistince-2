// Watching the visitor through a camera, on their own device.
//
// Three models are run over what the camera sees: one finds a face and says how its parts stand, one finds hands, and
// one finds the whole of a person: their shoulders, arms and hips. From what they find a few numbers are kept (see
// state.ts) and everything else is thrown away at once: no frame is stored, sent, or looked at twice. The models and
// what runs them are served by this site (see scripts/visitor.mjs), so turning the camera on asks nothing of anyone else.
//
// The microphone is asked for with the camera, and is listened to in the same way: how loud the room is, is worked
// out two hundred times a second from all that has come in, and what came in is gone. From that: a sudden sound, and
// a soft one that goes on (see `Visitor.sound`). Where there is no microphone, or it is refused, the camera is used
// alone, and why it would not come is kept in words (`mic.why`), for the page to say.
//
// Which microphone: the one the browser gives, unless that is not a real one. A computer may have several that are
// some program's and carry no sound from the room (a loop from its own loudspeakers, a headset's that is not on);
// given one of those while a real one is there, the real one is taken. The visitor may choose another (`listenTo`),
// and that is remembered on this device.
//
// The microphone is asked for as it is: nothing that tidies a voice for a telephone call. That tidying takes a clap
// out as noise and turns a quiet voice up until it is a loud one, which leaves nothing here to tell apart. And so
// nothing is measured against a fixed loudness, which one microphone gives and another does not, but against the
// room's own hush: a soft sound stands some decibels above it and goes on; a clap leaps far above it in a few
// thousandths of a second and is gone again within a twentieth, which no voice does.
//
// What the page is itself playing is heard too, by a microphone beside its loudspeakers. So whoever plays sound says
// when something in it has just sounded suddenly (`own`), and a sudden sound at that moment is not taken for the
// visitor's; and how loud it is playing (`ownLoud`), and while it plays the hush is let rise to meet it in seconds.
//
// Each model is good at a different distance. A face is found, and read finely, from close by to two or three metres;
// hands from closer still. A whole person is found across a room, and with their back turned. So how far off somebody
// is, and how they are moving, is taken from their face while it can be seen and from their body when it cannot; and
// while both can be seen the body's measure is set by the face's, so that nothing jumps when one of them is lost.
//
// The models are slow beside the room, which must draw sixty times a second. So they are run aside from the page (see
// reader.ts), by two readers at once: one for the face, one for the body and the hands turn about. Each is handed one
// picture at a time, and what they say is eased between. The animals read a visitor who moves smoothly, and the room
// keeps its pace.

import type { NormalizedLandmark } from '@mediapipe/tasks-vision';
import { nearness, nobody, type Hand, type Visitor } from './state';
import type { Ask, Model, Tell } from './reader';
import { bander, type Bander } from '../sound/bands';
import { retune, tuner, untuned, type Tuner } from '../sound/tune';

/** how wide the camera is taken to see, in degrees. Most laptop and desk cameras are near this; a distance is only as good as this guess */
const WIDE = 62;
/**
 * A grown person, in metres: between the outer corners of the eyes; from the wrist to the knuckle of the middle finger;
 * between the shoulder joints; and from between the shoulders to between the hips.
 */
const EYES = 0.092, PALM = 0.095, SHOULDERS = 0.36, BACK = 0.5;
/** how many seconds a hand's turns from side to side are kept: two of them in that time are a wave */
const WAVE = 1.5;
/** the points of a person the body model gives: the nose, the shoulders, the elbows, the wrists and the hips */
const NOSE = 0, SHOULDER = [11, 12], ELBOW = [13, 14], WRIST = [15, 16], HIP = [23, 24];

export interface Sense {
  /** the visitor as they are now, eased. It is always there: nobody, until somebody is found */
  now: Visitor;
  /** true once the camera is on and the models are running */
  on: boolean;
  /** what is being done about it, in words, for whoever turned it on */
  says: string;
  /** what was last found, as points across the picture (0..1 each way, not mirrored): for drawing over the picture */
  seen: { face: NormalizedLandmark[] | null; hands: NormalizedLandmark[][]; body: NormalizedLandmark[] | null };
  /** how long each model last took, in milliseconds, and how many times a second each is being run */
  took: Record<Model, number>;
  rate: Record<Model, number>;
  /** true while the microphone is open as well */
  hears: boolean;
  /**
   * What the microphone is giving, for whoever wants to show it: how loud it is now and how loud the room's hush, in
   * decibels below full; whether nothing at all is coming from it (it is open, and silent: the system has it shut off,
   * or it is the wrong one); how many claps and soft sounds have been made out since it was opened; and what was
   * made of the last thing that leapt up, in words, for whoever is finding out why a clap was or was not taken for one.
   */
  ear: { db: number; hush: number; silent: boolean; claps: number; softs: number; last: string };
  /**
   * The microphone itself: the name of the one that is listened to, and which it is; every one there is to choose
   * from; and, where none is open, why not, in words that say what can be done about it.
   */
  mic: { label: string; id: string; all: { id: string; label: string }[]; why: string };
  /** Listen to another of the microphones in `mic.all`, while the camera is on. It is remembered, unless told not to be. */
  listenTo(id: string, keep?: boolean): Promise<void>;
  /** how suddenly the page's own sound has just leapt up, and how loud the page is playing, each 0 to 1: set by whoever is playing it */
  own: number;
  ownLoud: number;
  /**
   * Turn the camera on and begin. It asks the visitor's leave. Throws, with `says` set, where it cannot. `by` is what the
   * models are run on: the processor unless told otherwise, which leaves the graphics card to the room. `ears` says
   * whether the microphone is asked for too: it is, unless told otherwise.
   */
  begin(video: HTMLVideoElement, by?: 'GPU' | 'CPU', ears?: boolean): Promise<void>;
  end(): void;
}

/** the microphone as it is: nothing that tidies a voice for a telephone call (see above) */
const RAW = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
/** a microphone that is some program's and not a real one, by its name */
const UNREAL = /\b(blackhole|immersed|virtual|loopback|soundflower|aggregate|zoomaudiodevice|krisp|vb-audio|voicemod)\b|teams audio|steam streaming|ndi audio/i;
/** where the visitor's choice of microphone is remembered, on this device */
const KEPT = 'coexistence:microphone';
const chosen = () => { try { return localStorage.getItem(KEPT); } catch { return null; } };
const SYSTEM = 'This computer is not letting the browser use the microphone. On a Mac: System Settings, Privacy & Security, Microphone, and turn this browser on there; then quit the browser and open it again. On Windows: Settings, Privacy & security, Microphone.';
const SITE = 'The microphone is blocked for this site. Click the icon at the left of the address bar, allow the microphone there, and load the page again.';

/** why a microphone would not open, in words that say what can be done about it */
async function whyNot(e: unknown): Promise<string> {
  const n = (e as DOMException | null)?.name ?? '', m = String((e as DOMException | null)?.message ?? '');
  // (what the site itself has been allowed, where the browser will say: so that the computer's refusal is told from the site's)
  let site = '';
  try { site = (await navigator.permissions.query({ name: 'microphone' as PermissionName })).state; } catch { /* not every browser says */ }
  if (n === 'NotFoundError' || n === 'DevicesNotFoundError') return 'No microphone was found on this device.';
  if (n === 'NotAllowedError' || n === 'SecurityError') return /system/i.test(m) || site === 'granted' ? SYSTEM : site === 'denied' ? SITE : 'The microphone was not allowed. Turn the camera off and on again, and allow the microphone when the browser asks.';
  if (n === 'NotReadableError' || n === 'TrackStartError' || n === 'AbortError') return `The microphone could not be started${m ? ` (${m})` : ''}. Something else may have hold of it; or: ${SYSTEM}`;
  return `The microphone could not be opened (${n || 'no reason was given'}${m ? `: ${m}` : ''}).`;
}

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
/** how far off something of a known size is, by how much of the picture's width it takes up */
const off = (size: number, across: number) => size / (2 * Math.tan((WIDE * Math.PI) / 360) * Math.max(0.005, across));

/** One reader: a worker with some of the models in it, and whether a picture is out with it now. */
interface Reader { worker: Worker; busy: boolean; due: number; turn: number }

export function watch(): Sense {
  const now = nobody(), raw = nobody();
  let eyes: Reader | null = null, limbs: Reader | null = null, video: HTMLVideoElement | null = null, stream: MediaStream | null = null;
  let frame = 0, last = 0, stamp = 0, lastFace = -9, lastHands = -9, lastBody = -9, empty = 0;
  // how far off the face says they are, and the body; and how the body's measure stands to the face's for this visitor
  let byFace: number | null = null, byBody: number | null = null, fit = 1;
  // where the head, each hand and the points of the body were when last found, to tell how fast they go
  let head: { x: number; y: number; t: number } | null = null, were: { x: number; y: number; t: number; way: number; turns: number[]; from?: unknown }[] = [];
  let stood: { pts: NormalizedLandmark[]; t: number } | null = null;
  // the nearness last worked out, by which of the two it was worked out from: for how fast they are coming
  let nearWas: { v: number; t: number; from: number } | null = null, fresh = false;
  let headSpeed = 0, bodySpeed = 0, coming = 0;
  const counted: Record<Model, number> = { face: 0, hands: 0, body: 0 };
  // The picture itself, very small, as it was a moment ago: how much of it has changed since is how suddenly
  // something has moved (see `Visitor.burst`). It is looked at about fifteen times a second.
  const SMALL = [48, 36], glance = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (glance) { glance.canvas.width = SMALL[0]; glance.canvas.height = SMALL[1]; }
  const lit = new Float32Array(SMALL[0] * SMALL[1]), gone = new Float32Array(SMALL[0] * SMALL[1]);
  let glanced = false, glanceDue = 0, burst = 0;
  let tallied = 0;
  // The microphone: what listens to it; what has just come in; how loud that is, taken quickly and less quickly; and
  // how loud the room is when nothing is happening in it.
  let ears: AudioContext | null = null, ear: AnalyserNode | null = null, earFrom: MediaStreamAudioSourceNode | null = null, tone: Bander | null = null, time: Tuner | null = null;
  // (and the microphone itself, as the browser gives it)
  let voice: MediaStreamTrack | null = null;
  // (a third of a second of it is held, so that a frame that comes late loses none of it)
  const came = new Float32Array(16384);
  // when it was last read, and how much of what has come in since is still to be gone through
  let heardAt = 0, owed = 0, heardOnce = false;
  // how loud it has been over the last thirtieth of a second, the last tenth and the last quarter (as power); and the room's hush, in decibels
  let nearP = 0, midP = 0, steadyP = 0, hushDb = -60;
  // something that has just leapt up: how loud it was at its loudest, how long ago it began, how loud it has been
  // from a twentieth of a second after, and from a seventh of a second after; and whether it has been looked at once
  let strike: { peak: number; age: number; tail: number; n: number; late: number; m: number; looked: boolean } | null = null;
  // (and how long it has been heard: for its first second and a half the hush is only being found, and nothing is made of what is heard)
  let clap = 0, struck = 9, soft = 0, softOn = false, silentFor = 0, heardFor = 0;
  // how much of the last third of a second stood above the hush: a voice is there most of the time, with gaps; what rings on after a knock is not
  let voiced = 0;
  const dB = (power: number) => 10 * Math.log10(power + 1e-12);

  const self: Sense = {
    now, on: false, says: 'The camera is off.', seen: { face: null, hands: [], body: null },
    took: { face: 0, hands: 0, body: 0 }, rate: { face: 0, hands: 0, body: 0 }, hears: false, own: 0, ownLoud: 0,
    ear: { db: -120, hush: -120, silent: false, claps: 0, softs: 0, last: '' },
    mic: { label: '', id: '', all: [], why: '' },
    async listenTo(id, keep = true) {
      if (!ears) return;
      const next = (await navigator.mediaDevices.getUserMedia({ audio: { ...RAW, deviceId: { exact: id } } })).getAudioTracks()[0];
      if (!next) return;
      // (the camera was turned off while it was being found)
      if (!ears) { next.stop(); return; }
      listen(next);
      if (keep) try { localStorage.setItem(KEPT, id); } catch { /* it is not remembered */ }
    },
    async begin(el, by = 'CPU', withEars = true) {
      if (self.on) return;
      if (!navigator.mediaDevices?.getUserMedia) { self.says = 'This browser gives a page no camera.'; throw new Error(self.says); }
      // (what will listen is made now, while the click that asked for it still counts: a browser lets nothing listen that was not asked for)
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      let listener: AudioContext | null = null;
      try { listener = withEars && Ctx ? new Ctx() : null; } catch { listener = null; }
      Object.assign(self.mic, { label: '', id: '', why: !withEars ? 'The microphone was not asked for.' : listener ? '' : 'This browser gives a page no way to listen.' });
      let heard: MediaStreamTrack | null = null;
      try {
        const picture = { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } };
        // (the microphone is asked for as it is; and for the one the visitor chose before, if they did and it is still there)
        const kept = chosen(), sound: MediaTrackConstraints = kept ? { ...RAW, deviceId: { ideal: kept } } : RAW;
        self.says = listener ? 'Asking for the camera and the microphone…' : 'Asking for the camera…';
        // (the two are asked for together, so that the visitor is asked once)
        try { stream = await navigator.mediaDevices.getUserMedia({ video: picture, audio: listener ? sound : false }); heard = stream.getAudioTracks()[0] ?? null; }
        catch (e) {
          // One of them would not come. The camera is asked for alone: without it there is nothing to do. And then the
          // microphone alone, so that why it would not come is known, and can be said.
          if (!listener) throw e;
          self.says = 'Asking for the camera…';
          stream = await navigator.mediaDevices.getUserMedia({ video: picture, audio: false });
          try { heard = (await navigator.mediaDevices.getUserMedia({ audio: sound })).getAudioTracks()[0] ?? null; }
          catch (none) { self.mic.why = await whyNot(none); console.warn('visitor: no microphone:', none); }
        }
        if (listener && !heard && !self.mic.why) self.mic.why = 'No microphone was given.';
      } catch (e) {
        void listener?.close();
        const n = (e as DOMException).name;
        self.says = n === 'NotAllowedError' ? 'The camera was refused. Allow it for this site in the browser, and try again.' : n === 'NotFoundError' ? 'No camera was found on this device.' : 'The camera could not be opened.';
        throw e;
      }
      const made: Worker[] = [];
      try {
        self.says = 'Loading what reads the picture…';
        const make = (models: Model[]) => new Promise<Reader>((done, fail) => {
          const worker = new Worker(new URL('./reader.ts', import.meta.url), { type: 'module' });
          made.push(worker);
          worker.onmessage = (e: MessageEvent<Tell>) => {
            if (e.data.type !== 'ready') return fail(new Error(e.data.type === 'failed' ? e.data.why : 'not ready'));
            const r: Reader = { worker, busy: false, due: 0, turn: 0 };
            worker.onerror = null;
            worker.onmessage = (ev: MessageEvent<Tell>) => found(r, ev.data);
            done(r);
          };
          worker.onerror = (e) => fail(new Error(e.message));
          worker.postMessage({ type: 'begin', models, by } satisfies Ask);
        });
        [eyes, limbs] = await Promise.all([make(['face']), make(['body', 'hands'])]);
      } catch (e) {
        for (const w of made) w.terminate();
        eyes = limbs = null;
        void listener?.close();
        heard?.stop();
        stream.getTracks().forEach((t) => t.stop()); stream = null;
        self.says = 'What reads the picture could not be loaded.';
        console.warn('visitor:', e);
        throw e;
      }
      video = el;
      video.srcObject = stream;
      video.muted = true; video.playsInline = true;
      await video.play().catch(() => {});
      // The microphone: what comes in is measured, and goes nowhere: it is not played, kept or sent.
      if (listener && heard) {
        try {
          // (a browser that will not let a page listen leaves it waiting for ever, and says nothing: so it is waited for a second and a half)
          await Promise.race([listener.resume(), new Promise((done) => setTimeout(done, 1500))]);
          if (listener.state !== 'running') throw new Error('not listening');
          ear = listener.createAnalyser(); ear.fftSize = came.length;
          const quiet = listener.createGain(); quiet.gain.value = 0;
          ear.connect(quiet).connect(listener.destination);
          ears = listener;
          listen(heard);
          await named();
        } catch (e) {
          console.warn('visitor: the microphone could not be listened to:', e);
          self.mic.why = 'The browser would not let this page listen. Load the page again, and turn the camera on with a click.';
          heard.stop(); voice?.stop(); void listener.close(); ears = null; ear = null; earFrom = null; tone = null; time = null; voice = null;
        }
      } else { heard?.stop(); void listener?.close(); }
      self.hears = !!ear;
      self.on = true;
      self.says = self.hears ? 'Watching and listening. Nothing leaves this device.' : 'Watching. Nothing leaves this device.';
      last = tallied = performance.now();
      frame = requestAnimationFrame(step);
    },
    end() {
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((t) => t.stop());
      if (video) video.srcObject = null;
      for (const r of [eyes, limbs]) r?.worker.postMessage({ type: 'end' } satisfies Ask);
      eyes = limbs = null; stream = null; video = null;
      voice?.stop(); voice = null;
      void ears?.close(); ears = null; ear = null; earFrom = null; tone = null; time = null;
      self.on = self.hears = false;
      clap = soft = 0; strike = null; self.ear.silent = false;
      Object.assign(self.mic, { label: '', id: '', why: '' });
      self.says = 'The camera is off.';
      self.seen.face = self.seen.body = null; self.seen.hands = [];
      Object.assign(raw, nobody()); Object.assign(now, nobody());
      head = stood = nearWas = null; were = []; byFace = byBody = null; fit = 1;
      glanced = false; burst = 0;
    },
  };

  /** Listen to this microphone, and to no other. What is known of the room's hush is begun again: another microphone hears another room. */
  function listen(track: MediaStreamTrack) {
    if (!ears || !ear) return;
    tone?.end(); time?.end();
    try { earFrom?.disconnect(); } catch { /* it was joined to nothing */ }
    if (voice && voice !== track) voice.stop();
    voice = track;
    // (what brings the microphone in is kept hold of: a browser throws away one that nothing holds, and it goes silent)
    earFrom = ears.createMediaStreamSource(new MediaStream([track]));
    earFrom.connect(ear);
    tone = bander(ears, earFrom);
    time = tuner(ears, earFrom);
    heardOnce = false; heardAt = ears.currentTime; owed = 0; strike = null; clap = soft = silentFor = heardFor = voiced = 0; struck = 9; softOn = false;
    Object.assign(self.ear, { db: -120, hush: -120, silent: false, claps: 0, softs: 0, last: '' });
    Object.assign(self.mic, { label: track.label.replace(/^(default|communications) - /i, '') || 'A microphone', id: track.getSettings().deviceId ?? '', why: '' });
    self.hears = true;
  }

  /**
   * Which microphones there are. And where the one that was given is not a real one, the visitor did not choose it,
   * and a real one is there: the real one is listened to instead (the computer's own before any other).
   */
  async function named() {
    try {
      const all = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput' && d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications');
      self.mic.all = all.map((d, i) => ({ id: d.deviceId, label: d.label || `Microphone ${i + 1}` }));
    } catch { self.mic.all = []; }
    // (a browser may call the one it gave "the usual one", and not by which it is: it is found among them by its name)
    if (!self.mic.all.some((m) => m.id === self.mic.id)) self.mic.id = self.mic.all.find((m) => m.label === self.mic.label)?.id ?? self.mic.id;
    if (!voice || chosen() || !UNREAL.test(voice.label)) return;
    const real = self.mic.all.filter((m) => !UNREAL.test(m.label)), best = real.find((m) => /built-in|macbook|internal/i.test(m.label)) ?? real[0];
    if (best) await self.listenTo(best.id, false).catch((e) => console.warn('visitor: the real microphone would not open:', e));
  }

  /** what a reader found in the picture it was last sent */
  function found(r: Reader, m: Tell) {
    if (!video) return;
    r.busy = false;
    const t = performance.now() / 1000;
    if (m.type === 'face') { self.took.face = m.ms; counted.face++; readFace(t, m.points, m.shapes, m.turn); }
    else if (m.type === 'hands') { self.took.hands = m.ms; counted.hands++; readHands(t, m.hands); }
    else if (m.type === 'body') { self.took.body = m.ms; counted.body++; readBody(t, m.points); }
  }

  /** the face, as it was just found */
  function readFace(t: number, pts: NormalizedLandmark[] | null, s: Record<string, number>, m: number[] | null) {
    self.seen.face = pts;
    if (!pts) return;
    lastFace = t;
    const w = video!.videoWidth || 640, h = video!.videoHeight || 480, tall = h / w;
    // How far off: by how far apart the corners of the eyes are in the picture. Taken in depth too, so a turned head is not read as a far one.
    const a = pts[33], b = pts[263];
    const apart = Math.hypot(a.x - b.x, (a.y - b.y) * tall, a.z - b.z);
    byFace = off(EYES, apart);
    fresh = true;
    // Where the head is: by the bridge of the nose. The picture is not a mirror, and the screen is: so left and right are changed about.
    const nose = pts[168];
    // (how fast it goes, in head-widths a second, so that it reads the same from near and from far)
    if (head && t > head.t) headSpeed += (Math.hypot(nose.x - head.x, (nose.y - head.y) * tall) / Math.max(0.02, apart * 1.6) / (t - head.t) - headSpeed) * 0.6;
    head = { x: nose.x, y: nose.y, t };
    raw.x = 1 - 2 * nose.x; raw.y = 1 - 2 * nose.y;
    // What the face is doing: the model scores each small movement of it, and a few of those are kept.
    const both = (k: string) => ((s[k + 'Left'] ?? 0) + (s[k + 'Right'] ?? 0)) / 2;
    raw.face.smile = smooth(0.25, 0.75, both('mouthSmile'));
    raw.face.frown = Math.max(smooth(0.3, 0.75, both('browDown')), smooth(0.15, 0.5, both('mouthFrown')));
    raw.face.open = smooth(0.2, 0.6, s.jawOpen ?? 0);
    raw.face.brows = smooth(0.3, 0.75, Math.max(s.browInnerUp ?? 0, both('browOuterUp')));
    raw.face.shut = smooth(0.45, 0.75, both('eyeBlink'));
    // How far the head is tipped: by the line between the corners of the eyes. (Their left eye is to the right of the picture.)
    raw.face.tilt = Math.max(-1, Math.min(1, -Math.atan2((b.y - a.y) * tall, b.x - a.x) / ((35 * Math.PI) / 180)));
    // Whether they are looking at the screen: by which way the head is turned, and whether the eyes are open.
    let away = 0;
    if (m && m.length >= 11) away = Math.max(Math.abs(Math.atan2(m[8], m[10])), Math.abs(Math.asin(Math.max(-1, Math.min(1, m[9])))));
    raw.watching = (1 - smooth(0.3, 0.7, away)) * (1 - raw.face.shut);
  }

  /** the hands, as they were just found */
  function readHands(t: number, all: NormalizedLandmark[][]) {
    self.seen.hands = all;
    const w = video!.videoWidth || 640, h = video!.videoHeight || 480, tall = h / w;
    const got: Hand[] = [], at: typeof were = [];
    for (const pts of all) {
      const wrist = pts[0], mid = pts[9];
      const d = (p: NormalizedLandmark, q: NormalizedLandmark) => Math.hypot(p.x - q.x, (p.y - q.y) * tall, p.z - q.z);
      const metres = off(PALM, d(wrist, mid));
      // how far it is open: how far the four finger-tips stand from the wrist, beside how far the knuckles do
      let out = 0;
      for (const [tip, knuckle] of [[8, 5], [12, 9], [16, 13], [20, 17]]) out += d(pts[tip], wrist) / Math.max(0.01, d(pts[knuckle], wrist));
      const cx = (wrist.x + mid.x) / 2, cy = (wrist.y + mid.y) / 2;
      // (the same hand as before is the one that was nearest this)
      let speed = 0, best = Infinity, last: (typeof were)[number] | null = null;
      for (const o of were) { const far = Math.hypot(cx - o.x, (cy - o.y) * tall); if (far < best && t > o.t && !at.some((n) => n.from === o)) { best = far; speed = far / (t - o.t); last = o; } }
      // A wave: it goes one way across, then the other, and back. Each time it turns is kept for a second and a half.
      let way = last?.way ?? 0;
      const turns = (last?.turns ?? []).filter((was) => t - was < WAVE);
      if (last) { const across = (cx - last.x) / (t - last.t); if (Math.abs(across) > 0.22) { const now = Math.sign(across); if (way !== 0 && now !== way) turns.push(t); way = now; } }
      at.push({ x: cx, y: cy, t, way, turns, from: last ?? undefined });
      const open = smooth(1.2, 1.85, out / 4), fast = clamp(speed / 2.6);
      got.push({ x: 1 - 2 * cx, y: 1 - 2 * cy, near: nearness(metres), speed: fast, open, wave: turns.length >= 2 && open > 0.4 ? 1 - smooth(0.62, 0.85, fast) : 0 });
    }
    if (got.length) lastHands = t;
    // (a hand that was not found this time is kept for half a second: going fast it is a blur, and found only now and then)
    were = at.concat(were.filter((o) => t - o.t < 0.5 && !at.some((n) => Math.hypot(n.x - o.x, (n.y - o.y) * tall) < 0.12)).slice(0, 2));
    raw.hands = got;
  }

  /** the whole of them, as they were just found */
  function readBody(t: number, pts: NormalizedLandmark[] | null) {
    const w = video!.videoWidth || 640, h = video!.videoHeight || 480, tall = h / w;
    // (a point is taken as found where the model is fairly sure of it, and it lies in the picture or just off it)
    const sure = (p: NormalizedLandmark | undefined) => !!p && (p.visibility ?? 1) > 0.5 && p.x > -0.15 && p.x < 1.15 && p.y > -0.15 && p.y < 1.15;
    const ls = pts?.[SHOULDER[0]], rs = pts?.[SHOULDER[1]];
    if (!pts || !sure(ls) || !sure(rs)) { self.seen.body = null; stood = null; return; }
    self.seen.body = pts;
    lastBody = t;
    const d = (p: NormalizedLandmark, q: NormalizedLandmark) => Math.hypot(p.x - q.x, (p.y - q.y) * tall, p.z - q.z);
    // How far off: by how wide their shoulders are in the picture (taken in depth too, so that somebody half turned is
    // not read as far off); and by how long their back is, where their hips can be seen, which turning does not shorten.
    // Whatever is foreshortened reads as further: so the nearer of the two is the truer.
    const wide = Math.max(0.01, d(ls!, rs!));
    let metres = off(SHOULDERS, wide);
    const lh = pts[HIP[0]], rh = pts[HIP[1]];
    if (sure(lh) && sure(rh)) {
      const back = Math.hypot((ls!.x + rs!.x - lh.x - rh.x) / 2, ((ls!.y + rs!.y - lh.y - rh.y) / 2) * tall, (ls!.z + rs!.z - lh.z - rh.z) / 2);
      metres = Math.min(metres, off(BACK, back));
    }
    byBody = metres;
    fresh = true;
    // Where they are, where no face says: between the shoulders, and at the nose, or a head's height above the shoulders.
    if (t - lastFace > 0.5) {
      const nose = pts[NOSE], top = sure(nose) ? nose.y : (ls!.y + rs!.y) / 2 - (wide * 0.7) / tall;
      raw.x = 1 - (ls!.x + rs!.x); raw.y = 1 - 2 * top;
    }
    // How fast the whole of them is going: how far the points of them have moved, in shoulder-widths a second.
    if (stood && t > stood.t) {
      let sum = 0, n = 0;
      for (const i of [NOSE, ...SHOULDER, ...ELBOW, ...WRIST]) {
        const p = pts[i], q = stood.pts[i];
        if (sure(p) && sure(q)) { sum += Math.hypot(p.x - q.x, (p.y - q.y) * tall); n++; }
      }
      if (n) bodySpeed += (sum / n / wide / (t - stood.t) - bodySpeed) * 0.6;
    }
    stood = { pts, t };
    // How they hold their arms. Up: a wrist at the height of the shoulder is half way, one a shoulders'-width above it all the way.
    let up = 0;
    for (const k of [0, 1]) { const wr = pts[WRIST[k]], sh = k ? rs! : ls!; if (sure(wr)) up += clamp(0.5 + ((sh.y - wr.y) * tall) / wide / 2) / 2; }
    raw.body.arms = up;
    // Out: how far apart the wrists are, beside the shoulders.
    const lw = pts[WRIST[0]], rw = pts[WRIST[1]];
    raw.body.wide = sure(lw) && sure(rw) ? smooth(1.8, 3.6, Math.abs(lw.x - rw.x) / wide) : 0;
    // Turned: somebody facing the camera has their left shoulder to the right of the picture. With their back to it, to the left.
    raw.body.turned = smooth(0.1, 0.7, (rs!.x - ls!.x) / wide);
  }

  /** hand a reader its next picture, for one of its models */
  function send(r: Reader, which: Model, ms: number, wait: number) {
    r.due = ms + wait;
    r.busy = true;
    const at = (stamp = Math.max(stamp + 1, Math.round(ms)));
    createImageBitmap(video!).then(
      (picture) => { if (eyes && limbs) r.worker.postMessage({ type: 'frame', which, picture, stamp: at } satisfies Ask, [picture]); else picture.close(); },
      () => { r.busy = false; },
    );
  }

  function step(ms: number) {
    frame = requestAnimationFrame(step);
    if (!video || !eyes || !limbs) return;
    const t = performance.now() / 1000, dt = Math.min(0.1, (ms - last) / 1000);
    last = ms;
    const faced = t - lastFace < 1.2, bodied = t - lastBody < 1.2, handed = t - lastHands < 1.2, there = faced || bodied || handed;

    // How far off they are. By their face while it is seen; and while their body is seen too, the body's measure is set
    // by the face's. By their body, so set, once the face is lost.
    if (!faced) byFace = null;
    if (!bodied) byBody = null;
    if (byFace !== null && byBody !== null) fit += (Math.min(1.6, Math.max(0.6, byFace / byBody)) - fit) * (1 - Math.exp(-dt / 1.5));
    const metres = byFace ?? (byBody !== null ? byBody * fit : null);
    // (somebody new is measured anew)
    empty = there ? 0 : empty + dt;
    if (empty > 4) fit = 1;
    if (metres !== null) {
      raw.metres = metres; raw.near = nearness(metres);
      // (how fast they come: the change in nearness since it was last worked out, eased, so that one bad reading is not
      // a lunge; and not taken across a change from one measure to the other)
      if (fresh) {
        const from = byFace !== null ? 1 : 2;
        if (nearWas && nearWas.from === from && t > nearWas.t) coming += ((raw.near - nearWas.v) / (t - nearWas.t) - coming) * 0.5;
        nearWas = { v: raw.near, t, from };
      }
    } else { raw.metres = null; nearWas = null; coming *= Math.exp(-dt / 0.3); }
    fresh = false;
    if (!faced) { headSpeed *= Math.exp(-dt / 0.3); head = null; }
    if (!bodied) { bodySpeed *= Math.exp(-dt / 0.3); raw.body.arms = raw.body.wide = raw.body.turned = 0; }
    if (t - lastHands > 0.4) raw.hands = [];

    // The next pictures. The face is read as often as it can be, up to twenty times a second; less often while
    // somebody is too far off for a face to be made out. The body and the hands are read turn about; the body alone
    // while nobody is near enough for a hand to be made out.
    if (video.readyState >= 2 && !document.hidden) {
      const far = !there || (metres !== null && metres > 2.6);
      if (!eyes.busy && ms >= eyes.due) send(eyes, 'face', ms, !faced && far ? 220 : 50);
      if (!limbs.busy && ms >= limbs.due) send(limbs, far || limbs.turn++ % 2 === 0 ? 'body' : 'hands', ms, 50);
    }
    // How suddenly the picture has changed: the part of it that is not as it was a fifteenth of a second ago. (The
    // whole of it going lighter or darker at once is the camera or the lamp, and is taken out; and so is a change of
    // more than half of it, which is the camera being moved.)
    if (glance && video.readyState >= 2 && ms >= glanceDue) {
      glanceDue = ms + 62;
      glance.drawImage(video, 0, 0, SMALL[0], SMALL[1]);
      const d = glance.getImageData(0, 0, SMALL[0], SMALL[1]).data, n = lit.length;
      let all = 0;
      for (let i = 0; i < n; i++) { const l = (d[i * 4] * 3 + d[i * 4 + 1] * 6 + d[i * 4 + 2]) / 10; gone[i] = l - lit[i]; all += gone[i]; lit[i] = l; }
      all /= n;
      let changed = 0;
      for (let i = 0; i < n; i++) if (Math.abs(gone[i] - all) > 20) changed++;
      if (glanced && changed < n * 0.55) burst = Math.max(burst, smooth(0.05, 0.16, changed / n));
      glanced = true;
    }
    if (ms - tallied > 2000) { for (const m of ['face', 'hands', 'body'] as const) { self.rate[m] = (counted[m] * 1000) / (ms - tallied); counted[m] = 0; } tallied = ms; }

    // What is known of them, eased toward what was last found.
    const k = (secs: number) => 1 - Math.exp(-dt / secs);
    // What is heard. All that has come in since the last look is gone through, a two-hundredth of a second at a time,
    // so a late frame misses nothing. The room's hush is the quietest it has lately been: it falls to that in half a
    // second, and rises to it only over many seconds (over a few, while the page is itself playing).
    //   a sudden sound  something leaps twelve decibels or more above the thirtieth of a second before it, and well
    //                   above the hush; and a twentieth of a second later it has died most of the way back (or, in
    //                   a room that rings, a fifth of a second later). That is a clap, a knock, something dropped. A
    //                   voice that begins goes on. (And anything truly loud, held, is a shout.)
    //   a soft sound    it stands some decibels above the hush for a good part of a second, and is not loud
    if (ear && ears) {
      const rate = ears.sampleRate, at = ears.currentTime, block = Math.max(64, Math.round(rate * 0.005)), bt = block / rate;
      owed = Math.min(came.length, owed + Math.max(0, Math.round((at - heardAt) * rate)));
      heardAt = at;
      ear.getFloatTimeDomainData(came);
      clap *= Math.exp(-dt / 0.4);
      let softNow = soft, db = self.ear.db;
      for (let from = came.length - owed; from + block <= came.length; from += block, owed -= block) {
        let sq = 0;
        for (let i = from; i < from + block; i++) sq += came[i] * came[i];
        const p = sq / block;
        db = dB(p);
        // (nothing at all: it has not begun, or it is shut off. That is not a quiet room, and the hush is not taken from it)
        if (p < 1e-11) { silentFor += bt; continue; }
        silentFor = 0;
        if (!heardOnce) { heardOnce = true; nearP = midP = steadyP = p; hushDb = db; }
        heardFor += bt; struck += bt;
        const settling = heardFor < 1.5;
        if (strike) {
          strike.age += bt;
          if (strike.age <= 0.015) strike.peak = Math.max(strike.peak, db);
          else if (strike.age >= 0.045 && strike.age < 0.08) { strike.tail += p; strike.n++; }
          else if (strike.age >= 0.15) { strike.late += p; strike.m++; }
          const above = strike.peak - hushDb, fell = strike.peak - dB(strike.tail / Math.max(1, strike.n));
          // How hard it was struck, is how far it stood above the hush. (And it is the visitor's, unless the page itself has just leapt.)
          const take = (hard: number, how: string) => {
            const mine = hard * (1 - smooth(0.3, 0.7, self.own));
            if (mine > 0.5 && clap < 0.5) self.ear.claps++;
            clap = Math.max(clap, mine);
            if (mine > 0.3) struck = 0;
            self.ear.last = `a leap to ${strike!.peak.toFixed(0)} dB, ${above.toFixed(0)} above the hush; ${how}: ${mine > 0.5 ? 'taken for a clap' : mine < hard - 0.05 ? 'the room itself had just sounded, so not taken' : 'too faint to be taken'} (${mine.toFixed(2)})`;
            strike = null;
          };
          if (!strike.looked && strike.age >= 0.08) {
            strike.looked = true;
            // It has died back within a twentieth of a second: it was struck, not spoken. Or it was as loud as a
            // microphone can take, which cuts the top off it and leaves it reading no louder than what rings after.
            if (fell >= 8) take(smooth(16, 30, above), `${fell.toFixed(0)} lower a twentieth of a second on`);
            else if (strike.peak > -12) take(smooth(16, 30, above), 'as loud as the microphone takes');
          } else if (strike.age >= 0.25) {
            // In a room that rings, a clap is still dying back a twentieth of a second on. So it is looked at again a
            // fifth of a second on: by then a clap is well down in any room, and a word that began sharply is still being said.
            const late = strike.peak - dB(strike.late / Math.max(1, strike.m));
            if (late >= 12) take(smooth(22, 36, above), `${fell.toFixed(0)} lower a twentieth of a second on, ${late.toFixed(0)} a fifth on (a room that rings)`);
            else { self.ear.last = `a leap to ${strike.peak.toFixed(0)} dB, ${above.toFixed(0)} above the hush; it went on (${fell.toFixed(0)} lower a twentieth of a second on, ${late.toFixed(0)} a fifth on): taken for a voice`; strike = null; }
          }
        } else if (!settling && db - Math.max(dB(nearP), hushDb + 3) >= 12 && db >= hushDb + 16 && db > -66) strike = { peak: db, age: 0, tail: 0, n: 0, late: 0, m: 0, looked: false };
        nearP += (p - nearP) * (1 - Math.exp(-bt / 0.03));
        midP += (p - midP) * (1 - Math.exp(-bt / 0.1));
        steadyP += (p - steadyP) * (1 - Math.exp(-bt / 0.25));
        const mid = dB(midP), steady = dB(steadyP);
        hushDb += (mid - hushDb) * (1 - Math.exp(-bt / (settling ? 0.25 : mid < hushDb ? 0.5 : self.ownLoud > 0.05 ? 3 : 25)));
        // (anything truly loud that is held: a shout. It is the visitor's unless the page itself has just leapt)
        const shout = settling ? 0 : smooth(-16, -8, steady) * smooth(18, 28, steady - hushDb) * (1 - smooth(0.3, 0.7, self.own));
        if (shout > 0.5 && clap < 0.5) self.ear.claps++;
        clap = Math.max(clap, shout);
        // A soft sound: it is there, above the hush, for most of a third of a second, and it is not loud. (It is
        // measured from each moment as it comes, and not from an average, which a clap would leave standing for a
        // second after; and what rings on after a clap is not somebody talking.)
        if (settling || struck < 0.7) voiced = 0;
        else voiced += ((db > hushDb + 6 ? 1 : 0) - voiced) * (1 - Math.exp(-bt / 0.3));
        softNow = smooth(0.25, 0.5, voiced) * (1 - smooth(-16, -8, steady));
      }
      soft = softNow;
      self.ear.db = db; self.ear.hush = hushDb;
      // (open, and nothing whatever coming from it for two seconds: it is shut off somewhere, or it is the wrong one)
      self.ear.silent = silentFor > 2 || !!voice?.muted;
      now.sound.open = 1;
      if (tone) { tone.step(dt); now.sound.bands.set(tone.bands); }
      if (time) { time.step(dt); retune(now.sound.tune, time); }
      now.sound.level += (clamp((dB(midP) + 75) / 65) - now.sound.level) * k(0.08);
      now.sound.burst = clap;
      now.sound.soft += (soft - now.sound.soft) * k(soft > now.sound.soft ? 0.35 : 1.0);
      if (now.sound.soft > 0.4 && !softOn) { softOn = true; self.ear.softs++; } else if (now.sound.soft < 0.2) softOn = false;
    } else { now.sound.open = now.sound.level = now.sound.burst = now.sound.soft = 0; now.sound.bands.fill(0); retune(now.sound.tune, untuned()); }
    now.present += ((there ? 1 : 0) - now.present) * k(there ? 0.4 : 0.9);
    now.metres = raw.metres;
    if (metres !== null) now.near += (raw.near - now.near) * k(0.25); else if (!there) now.near *= 1 - k(2);
    if (faced || bodied) { now.x += (raw.x - now.x) * k(0.2); now.y += (raw.y - now.y) * k(0.2); }
    if (faced) {
      now.watching += (raw.watching - now.watching) * k(0.3);
      for (const f of ['smile', 'frown', 'open', 'brows', 'shut'] as const) now.face[f] += (raw.face[f] - now.face[f]) * k(0.18);
      now.face.tilt += (raw.face.tilt - now.face.tilt) * k(0.2);
    } else {
      // (no face: they are not watching, and their face is doing nothing)
      now.watching *= 1 - k(0.5);
      for (const f of ['smile', 'frown', 'open', 'brows', 'shut', 'tilt'] as const) now.face[f] *= 1 - k(0.5);
    }
    now.body.seen += ((bodied ? 1 : 0) - now.body.seen) * k(0.4);
    for (const f of ['arms', 'wide', 'turned'] as const) now.body[f] += (raw.body[f] - now.body[f]) * k(0.3);
    now.approach += ((metres !== null ? coming : 0) - now.approach) * k(0.15);
    // How much they are moving: their head, the whole of them, or whichever hand is going fastest.
    now.burst += (burst - now.burst) * k(burst > now.burst ? 0.05 : 0.35);
    burst *= Math.exp(-dt / 0.15);
    let most = Math.max(clamp(headSpeed / 1.2), clamp(bodySpeed / 0.9), now.burst);
    for (const hnd of raw.hands) most = Math.max(most, clamp(hnd.speed * 2));
    now.moving += ((there ? most : 0) - now.moving) * k(most > now.moving ? 0.12 : 0.6);
    now.still = there && now.moving < 0.12 ? now.still + dt : 0;
    // The hands: eased one by one where the same number are seen, taken as they are where one has come or gone.
    if (now.hands.length !== raw.hands.length) now.hands = raw.hands.map((h) => ({ ...h }));
    else now.hands.forEach((h, i) => { const r = raw.hands[i]; h.x += (r.x - h.x) * k(0.12); h.y += (r.y - h.y) * k(0.12); h.near += (r.near - h.near) * k(0.25); h.open += (r.open - h.open) * k(0.15); h.speed += (r.speed - h.speed) * k(r.speed > h.speed ? 0.08 : 0.4); h.wave += (r.wave - h.wave) * k(r.wave > h.wave ? 0.25 : 0.7); });
  }

  return self;
}
