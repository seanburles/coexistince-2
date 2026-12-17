// The visitor bench: one body in its room, and a visitor for it to answer. The visitor is whoever the camera sees, or,
// with the camera off, whatever the sliders say: so how a body behaves can be tried on any machine.

import * as THREE from 'three';
import { createStage, growBody, LITE, type Inner, type Look } from '../stage/stage';
import type { Recipe } from '../body/shell';
import { anyone, individual } from '../model/individual';
import { growWake } from '../stage/swim';
import { liveByVisitor, nerveOf } from '../stage/visitor';
import { watch } from '../visitor/sense';
import { nobody, type Visitor } from '../visitor/state';
import { createRoom } from '../sound/room';
import { attune, named, apart, type Sounding } from '../stage/attune';
import { untuned } from '../sound/tune';
import type { Mic } from '../sound/mics';

interface Shown { id: string; name: string; inner: Inner; recipe: Recipe; look: Look; reading: string; hunts: boolean; bold: number | null }

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const all = JSON.parse($('all').textContent!) as Shown[];
const asked = new URLSearchParams(location.search).get('who');
const shown = all.find((a) => a.id === asked) ?? all[0];
const who = $<HTMLSelectElement>('who');
who.value = shown.id;
// (another animal is another page: nothing of the last one is left in the room)
who.addEventListener('change', () => { location.search = `?who=${who.value}`; });

const READS = ['present', 'near', 'x', 'y', 'moving', 'burst', 'watching', 'smile', 'frown', 'open', 'brows', 'tilt', 'arms', 'wide', 'turned'] as const;
const HAND = ['hx', 'hy', 'hnear', 'hspeed', 'hopen', 'hwave'] as const;
const HEARD = ['sburst', 'ssoft', 'skeeps', 'stempo', 'sclear', 'scents', 'snoise'] as const;
const slide = (id: string) => $<HTMLInputElement>(`v-${id}`);

// The visitor by hand: what the sliders say, with how fast they come and how long they have kept still worked out from that.
const byHand = nobody();
// (the animal's own note, once it is known: what "off its note" is measured from)
let nearWas = 0, lunge = 0, ownNote = 194.18;
function readHand(dt: number) {
  const n = (id: string) => Number(slide(id).value);
  // (a lunge: brought right up in half a second, as somebody stepping in)
  if (lunge > 0) { lunge -= dt; slide('present').value = '1'; slide('near').value = String(Math.min(1, n('near') + dt * 1.8)); }
  byHand.present += (n('present') - byHand.present) * (1 - Math.exp(-dt / 0.4));
  byHand.near = n('near'); byHand.metres = null;
  byHand.approach += ((byHand.near - nearWas) / Math.max(1e-3, dt) - byHand.approach) * (1 - Math.exp(-dt / 0.15));
  nearWas = byHand.near;
  byHand.x = n('x'); byHand.y = n('y'); byHand.moving = n('moving'); byHand.watching = n('watching');
  byHand.still = byHand.present > 0.5 && byHand.moving < 0.12 ? byHand.still + dt : 0;
  byHand.face.smile = n('smile'); byHand.face.frown = n('frown'); byHand.face.open = n('open'); byHand.face.brows = n('brows'); byHand.face.tilt = n('tilt'); byHand.burst = n('burst');
  byHand.body.seen = byHand.present; byHand.body.arms = n('arms'); byHand.body.wide = n('wide'); byHand.body.turned = n('turned');
  byHand.hands = $<HTMLInputElement>('v-hand').checked ? [{ x: n('hx'), y: n('hy'), near: n('hnear'), speed: n('hspeed'), open: n('hopen'), wave: n('hwave') }] : [];
  byHand.sound.burst = n('sburst'); byHand.sound.soft = n('ssoft');
  // the time it keeps, the note it holds, and how loud and rough it is
  const t = byHand.sound.tune;
  t.regular = n('skeeps'); t.tempo = t.regular > 0 ? n('stempo') : 0; t.beats += t.tempo * dt;
  t.clear = n('sclear'); t.pitch = t.clear > 0 ? ownNote * Math.pow(2, n('scents') / 1200) : 0;
  t.busy = n('snoise'); t.hard = n('snoise') > 0 ? 1 : 0; byHand.sound.level = 0.5 + 0.5 * n('snoise');
}

// The room's sound: a microphone left open somewhere in the world, live. Nothing sounds until it is asked for.
const sound = createRoom(), loud = $<HTMLButtonElement>('sound'), air = $<HTMLSelectElement>('air');
let open: Mic[] | null = null;
const play = () => void sound.play(open?.find((m) => m.id === air.value) ?? null).catch(() => { /* `sound.says` has why */ });
loud.addEventListener('click', async () => {
  if (sound.on) sound.end();
  else {
    try { await sound.begin(); } catch { /* `sound.says` has why */ }
    if (sound.on && !open) fetch('/api/mics.json').then((r) => (r.ok ? r.json() : [])).then((list: Mic[]) => {
      open = list;
      for (const m of list) { const o = document.createElement('option'); o.value = m.id; o.textContent = m.country ? `${m.name} (${m.country})` : m.name; air.append(o); }
    }).catch(() => { open = []; });
    else if (sound.on && air.value) play();
  }
  loud.setAttribute('aria-pressed', String(sound.on));
  loud.textContent = sound.on ? 'turn sound off' : 'turn sound on';
});
air.addEventListener('change', () => { if (sound.on) play(); });

const sense = watch();
const visitor = (): Visitor => (sense.on ? sense.now : byHand);

// The camera, and what it found, drawn over its picture.
const camera = $<HTMLButtonElement>('camera'), video = $<HTMLVideoElement>('video'), says = $('says'), seen = $('seen');
const points = $<HTMLCanvasElement>('points'), pen = points.getContext('2d')!;
camera.addEventListener('click', async () => {
  if (sense.on) { sense.end(); } else {
    camera.disabled = true;
    const told = setInterval(() => (says.textContent = sense.says), 120);
    // (?by=gpu runs the models on the graphics card, to compare)
    try { await sense.begin(video, new URLSearchParams(location.search).get('by') === 'gpu' ? 'GPU' : 'CPU'); } catch { /* `says` has why */ }
    clearInterval(told);
    camera.disabled = false;
  }
  says.textContent = sense.on ? '' : `${sense.says} The sliders below stand in for a visitor.`;
  seen.classList.toggle('on', sense.on);
  camera.setAttribute('aria-pressed', String(sense.on));
  camera.textContent = sense.on ? 'turn camera off' : 'turn camera on';
  for (const id of [...READS, ...HAND, ...HEARD]) slide(id).disabled = sense.on;

  $<HTMLInputElement>('v-hand').disabled = sense.on;
  $<HTMLButtonElement>('lunge').disabled = sense.on;
});
$('lunge').addEventListener('click', () => { lunge = 0.6; });

function draw() {
  pen.clearRect(0, 0, points.width, points.height);
  if (!sense.on) return;
  const w = points.width, h = points.height;
  pen.fillStyle = '#e9e3d6';
  if (sense.seen.face) for (let i = 0; i < sense.seen.face.length; i += 3) { const p = sense.seen.face[i]; pen.fillRect(p.x * w - 0.5, p.y * h - 0.5, 1.2, 1.2); }
  // the body: its shoulders, arms and hips, joined
  if (sense.seen.body) {
    const b = sense.seen.body;
    pen.strokeStyle = '#7fb8a8'; pen.lineWidth = 1.5;
    for (const [i, j] of [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24]]) {
      if ((b[i].visibility ?? 1) < 0.5 || (b[j].visibility ?? 1) < 0.5) continue;
      pen.beginPath(); pen.moveTo(b[i].x * w, b[i].y * h); pen.lineTo(b[j].x * w, b[j].y * h); pen.stroke();
    }
  }
  pen.fillStyle = '#c4694a';
  for (const hand of sense.seen.hands) for (const p of hand) { pen.beginPath(); pen.arc(p.x * w, p.y * h, 2.2, 0, Math.PI * 2); pen.fill(); }
}

const mics = $<HTMLSelectElement>('mics');
let listed = '';
mics.addEventListener('change', () => { if (mics.value) void sense.listenTo(mics.value).catch(() => { mics.value = sense.mic.id; }); });

/** what is read of the visitor, shown: by the sliders themselves while the camera has them */
function tell(v: Visitor) {
  const val: Record<string, number> = { present: v.present, near: v.near, x: v.x, y: v.y, moving: v.moving, burst: v.burst, tilt: v.face.tilt, watching: v.watching, smile: v.face.smile, frown: v.face.frown, open: v.face.open, brows: v.face.brows, arms: v.body.arms, wide: v.body.wide, turned: v.body.turned };
  const h = v.hands[0];
  if (sense.on) {
    for (const id of READS) slide(id).value = String(val[id]);
    $<HTMLInputElement>('v-hand').checked = !!h;
    if (h) { slide('hx').value = String(h.x); slide('hy').value = String(h.y); slide('hnear').value = String(h.near); slide('hspeed').value = String(h.speed); slide('hopen').value = String(h.open); slide('hwave').value = String(h.wave); }
    slide('sburst').value = String(v.sound.burst); slide('ssoft').value = String(v.sound.soft);
    const t = v.sound.tune;
    slide('skeeps').value = String(t.regular); if (t.tempo > 0) slide('stempo').value = String(t.tempo);
    slide('sclear').value = String(t.clear); if (t.pitch > 0) slide('scents').value = String(apart(t.pitch, ownNote));
    slide('snoise').value = String(t.busy * t.hard);
  }
  for (const id of [...READS, ...HAND, ...HEARD]) $(`o-${id}`).textContent = Number(slide(id).value).toFixed(id === 'scents' ? 0 : 2);
  $('mic').textContent = !sense.on ? 'With the camera on, these are read from the microphone.'
    : !sense.hears ? `Nothing is heard. ${sense.mic.why}`
    : sense.ear.silent ? `${sense.mic.label} is open, but no sound at all is coming from it: choose another, or turn its level up in the computer's sound settings.`
    : `${sense.mic.label}: ${sense.ear.db.toFixed(0)} dB now, the room's hush ${sense.ear.hush.toFixed(0)} dB. Made out so far: ${sense.ear.claps} sudden, ${sense.ear.softs} soft.`;
  $('struck').textContent = sense.hears && sense.ear.last ? `The last thing that leapt up: ${sense.ear.last}.` : '';
  // (which microphones there are, and which is listened to)
  const key = `${sense.mic.all.map((m) => m.id).join()}|${sense.mic.id}|${sense.hears}`;
  if (key !== listed) {
    listed = key;
    const none = document.createElement('option');
    none.value = ''; none.textContent = sense.on ? 'none is open' : 'the camera is off';
    mics.replaceChildren(...(sense.hears ? sense.mic.all.map((m) => { const o = document.createElement('option'); o.value = m.id; o.textContent = m.label; return o; }) : [none]));
    mics.value = sense.hears ? sense.mic.id : '';
    mics.disabled = !sense.hears;
  }
  $('metres').textContent = sense.on
    ? `${v.metres === null ? 'nobody seen' : `about ${v.metres.toFixed(2)} m off, by their ${sense.seen.face ? 'face' : 'body'}`} · coming ${v.approach.toFixed(2)} · still ${v.still.toFixed(0)} s · ${v.hands.length} hand${v.hands.length === 1 ? '' : 's'}`
    : `coming ${v.approach.toFixed(2)} · still ${v.still.toFixed(0)} s`;
}

const canvas = $<HTMLCanvasElement>('bench');
const stage = createStage(canvas, { motes: true, turn: false });
// (one of its kind, and not the same one twice: so its nerve is its own too)
const own = individual(shown.recipe, anyone());
// (?arms=tentacle, tendril or club gives it arms it has not got, to try how arms answer)
const armed = new URLSearchParams(location.search).get('arms');
const look: Look = armed === 'tentacle' || armed === 'tendril' || armed === 'club'
  ? { ...shown.look, elements: [...(shown.look.elements ?? []), { kind: 'arms', arm: armed, on: shown.inner === 'chambers' ? 'crowns' : shown.inner === 'strands' ? 'nodes' : shown.inner === 'mantle' ? 'edge' : 'core', colour: '#c9a2e8', tip: '#ffd9a8', count: 7, size: armed === 'tendril' ? 1.1 : 0.7, thick: armed === 'tendril' ? 0.018 : 0.07 }] }
  : shown.look;
const body = await growBody(own, shown.inner, look);
stage.add(body);
if (!stage.calm) body.sprout();
// (it is shown with room about it: it has somewhere to come to, and somewhere to go)
stage.fit(1.7);
stage.face(body.mark.clone().setY(0).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.75).setY(0.28));
// (it may go a long way back: the room is let stand that deep)
stage.controls.maxDistance *= 1.5;

// How bold this one is, and what that came of.
const born = nerveOf(own, shown.inner, shown.hunts, shown.bold);
const signed = (x: number) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(2)}`;
const why = [
  `its inner body (${shown.inner}) ${signed(born.kind)}`,
  born.built.length ? `how it is built: ${born.built.join(', ')}` : 'nothing in how it is built',
  ...(shown.hunts ? [`it hunts ${signed(born.hunter)}`] : []),
  ...(shown.bold ? [`its maker's temper ${signed(born.temper)}`] : []),
  `chance, thrown for this one ${signed(born.chance)}`,
].join(' · ');
const nerve = $<HTMLInputElement>('nerve');
nerve.value = born.nerve.toFixed(2);
const mind = liveByVisitor(stage, body, growWake(stage, LITE ? 420 : 900), visitor, born.nerve, () => (sound.on ? sound.heard : null));
// What sound does to its health: the room's sound where that is on, and otherwise whatever is heard of the visitor.
const hearing: Sounding = { tune: untuned(), level: 0, near: true };
const tuned = attune(stage, body, shown.reading, () => {
  if (sound.on && sound.mic && sound.heard.level > 0.02) { hearing.tune = sound.heard.tune; hearing.level = sound.heard.level; hearing.near = false; return hearing; }
  if (sense.on && !sense.hears) return null;
  const s = visitor().sound;
  hearing.tune = s.tune; hearing.level = s.level; hearing.near = true;
  return hearing;
});
ownNote = tuned.note;
$('own-note').textContent = `Its own note is ${tuned.note.toFixed(2)} cycles a second (${named(tuned.note)}): ${tuned.cycle.name}, doubled ${tuned.octaves} times. ${tuned.given ? 'That cycle is what it answers to.' : `That cycle is the work's own choice for it: ${tuned.why}.`}`;
const by = $<HTMLSelectElement>('by');
by.addEventListener('change', () => { tuned.by = by.value as typeof tuned.by; });
const nerved = (byHand: boolean) => {
  mind.nerve = byHand ? Number(nerve.value) : born.nerve;
  $('nerve-o').textContent = mind.nerve.toFixed(2);
  $('why').textContent = byHand ? `Set by hand. Left alone it would be ${born.nerve.toFixed(2)}: ${why}.` : `${born.nerve > 0.15 ? 'Bold' : born.nerve < -0.15 ? 'Shy' : 'Neither bold nor shy'} (${born.nerve.toFixed(2)}): ${why}. Another of its kind is thrown a different chance.`;
};
nerve.addEventListener('input', () => nerved(true));
nerved(false);

// The lens: how shallow it is.
const soft = $<HTMLInputElement>('soft');
const softened = () => { stage.soft = Number(soft.value); $('soft-o').textContent = stage.soft.toFixed(2); };
soft.addEventListener('input', softened);
softened();

const bar = (id: string, v: number, signed: boolean, says = v) => {
  const b = $(`m-${id}`);
  if (signed) { b.style.left = `${v >= 0 ? 50 : 50 + v * 50}%`; b.style.width = `${Math.abs(v) * 50}%`; } else { b.style.left = '0'; b.style.width = `${v * 100}%`; }
  $(`t-${id}`).textContent = says.toFixed(2);
};
const marks = [$('hand-0'), $('hand-1')];
let frames = 0, since = performance.now(), slow = 0;
stage.each((dt) => {
  sound.step(dt);
  sense.own = sound.on ? sound.heard.burst : 0;
  sense.ownLoud = sound.on ? sound.loud : 0;
  bar('air', sound.heard.level, false); bar('struck', sound.heard.burst, false); bar('rise', sound.heard.rise, false); bar('loud', sound.loud, false);
  $('hears').textContent = sound.on ? sound.says : 'Off.';
  if (!sense.on) readHand(dt);
  const v = visitor();
  tell(v);
  draw();
  bar('drawn', mind.drawn / 2, true, mind.drawn); bar('trust', mind.trust, false); bar('fright', mind.fright, false); bar('curious', mind.curious, false); bar('reach', mind.reach, true); bar('turning', mind.turning, false);
  // its inside, and what it is showing in its skin (see body/signal.ts): as it is asked, which it comes to within a moment
  bar('instep', tuned.inStep, false); bar('chord', tuned.chord, true); bar('intune', tuned.inTune, false); bar('strain', tuned.strain, false); bar('worn', tuned.worn, false); bar('well', tuned.well, true);
  bar('heart', Math.min(1, body.pulse.beat(0)), false, body.pulse.led ?? body.pulse.rate);
  $('tuned').textContent = tuned.says;
  bar('fill', mind.fill, true); bar('dark', body.signal.dark, true); bar('cloud', body.signal.cloud, false); bar('warn', body.signal.warn, false); bar('sheen', body.signal.sheen, false); bar('flicker', body.signal.flicker, false);
  // where each hand falls over the room
  marks.forEach((m, i) => {
    const h = v.hands[i];
    m.hidden = !h;
    if (h) { m.style.left = `${(h.x * 0.5 + 0.5) * 100}%`; m.style.top = `${(-h.y * 0.5 + 0.5) * 100}%`; m.style.transform = `scale(${0.6 + 0.9 * h.near})`; }
  });
  frames++; slow = Math.max(slow, dt * 1000);
  const now = performance.now();
  if (now - since > 1000) {
    $('note').textContent = `${shown.name} · ${Math.round((frames * 1000) / (now - since))} frames a second, slowest ${slow.toFixed(0)} ms`;
    $('rates').textContent = sense.on ? (['face', 'body', 'hands'] as const).map((m) => `${m} ${sense.rate[m].toFixed(0)}× a second (${sense.took[m].toFixed(0)} ms)`).join(' · ') : '';
    frames = 0; since = now; slow = 0;
  }
});
Object.assign(window, { __visitor: { stage, body, mind, sense, byHand, sound, tuned } });
