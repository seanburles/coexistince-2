// One body in a room with others. It is read, or grown, in a worker of its own.
//
// It would be far too much to hand it over anew for every picture. So it is asked how it stands four times a day only. It lies on
// the card as it stood last and as it will stand next, and the card finds where it is in between; meanwhile the one after those
// is put there, a small piece with every picture. That is smooth from however near one looks, and leaves the page time to breathe.

import type { BufferGeometry } from 'three';
import { Bones } from './bones';
import type { Moment, Sign } from './body';
import type { Being } from './live';
import type { Laid, LookAt } from './look';
import type { Stance } from './frame';
import type { Outs } from './hands';
import type { Knit, Knits } from './knit';
import { OWN, STANDS, type Out } from './out';
import type { Beside, Day, Habit } from './sim';
import { FULLER, Soft } from './soft';
import type { Ask, Told } from './worker';

const buffers = (m: Moment) => [m.bone.pos, m.bone.nor, m.bone.kind, m.bone.raw, m.mass.pos, m.mass.nor, m.mass.kind, m.film.pos, m.film.nor, m.film.kind, m.film.index].map((a) => a.buffer);
/** what a body is made from: where one that is kept lies (and of which readings and habit it has to be, to be the one that is meant), or those themselves */
export type From = { kept?: { url: string; from: string }; grow: { days: Day[]; habit: Habit; beside?: Beside }; /** how much comes out of it, against what its place gives it */ outs?: Outs; /** how it is held where it is seen alone, if that is another way than the first of them (frame.ts) */ stance?: Stance; /** it is none by itself, but what has been knit between two others (knit.ts) */ knit?: Knits };
/** how far one of its stands is from the next, in days; how many bytes are put on the card with one picture, at the most; and how
 *  fast it ever grows to catch up, in days to a second (it does not jump), and from how far off it does not try to */
const EVERY = 0.25, PIECE = 340_000, CATCH = 0.7, FAR = 1.5;
type Part = 'bone' | 'mass' | 'film'; type Name = 'position' | 'normal' | 'kind' | 'raw';
/** one of the three times: which, whether it is all there, and how many faces its bone has by then */
interface Time { day: number; whole: boolean; faces: number; many: number; mids: Float32Array; /** and how much of what lives in it is there */ lives: number }

export class One {
  last = 31; /** the time it stands at */ at = -1; private want = 0;
  came: { points: Float32Array; pores: Float32Array } = { points: new Float32Array(), pores: new Float32Array() }; /** where it is, by the day: x, y, z, how far round that, and the day */ hull: Float32Array = new Float32Array(); /** and where in that each pore begins */ tracks: Uint32Array = new Uint32Array(); radius = 1.4; /** if it lies on its side: where its days lie, and what each of them did to it (body.ts) */ trunk: Float32Array | null = null; across: Float32Array | null = null; signs: Sign[] = [];
  /** what comes out of it, and how that moves; and where its bone is, for what has to keep clear of it. All that is there a little later than the rest */ soft: Soft | null = null; bones: Bones | null = null; whenOut?: (o: Out) => void; /** and its openings (see out.ts) */ vents: Float32Array = new Float32Array(); /** nothing is to move by itself: so it is all out at once */ calm = false; private rest: BufferGeometry[] = [];
  /** it can be shown */ ready = false; gone = false; heard?: (day: number, pores: number) => void;
  private worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }); private look: LookAt; private laid: Partial<Record<Part, Laid>> = {}; private room: Moment[] = []; private runs: Uint32Array = new Uint32Array();
  private times: Time[] = [0, 1, 2].map(() => ({ day: -1, whole: false, faces: 0, many: 0, mids: new Float32Array(), lives: Infinity })); private asked: { time: number; day: number } | null = null; private pieces: { of: Laid; name: Name; time: number; all: Float32Array; at: number }[] = []; private moment: Moment | null = null; private shows = [-1, -1];
  constructor(look: LookAt, readonly being: Being) { this.look = look; being.shown = false; }

  private ask(a: Ask, over: Transferable[] = []) { this.worker.postMessage(a, over); }
  /** it is made, and stands as it did at a time: all that takes a while, and holds up nothing, unless there is nothing yet to hold up (`hurry`) */
  open(from: From, day: number, hurry = false): Promise<this> {
    const { grow } = from, make = () => this.ask(from.knit ? { knit: from.knit, day: 0 } : { grow: grow.days, habit: grow.habit, day: 0, ...(grow.beside ? { beside: grow.beside } : {}) }); this.want = day;
    return new Promise((done, bad) => {
      this.worker.onerror = (e) => bad(new Error(e.message)); if (from.kept) this.ask({ read: from.kept.url, from: from.kept.from, day: 0 }); else make(); this.isReady = () => { this.ready = true; done(this); };
      this.worker.onmessage = ({ data }: MessageEvent<Told>) => {
        if (this.gone) return;
        if ('stale' in data) { if (from.kept) console.warn('A body that is kept was grown from other readings, or by another rule. It is grown here instead.'); make(); }
        else if ('knit' in data) this.knit = data.knit;
        else if ('holds' in data) { this.told?.(data.holds); this.told = undefined; }
        else if ('heard' in data) this.heard?.(data.heard, data.pores);
        else if ('body' in data) { const b = data.body, g = this.being; this.last = b.last; this.came = b.came; this.hull = b.hull; this.tracks = b.tracks; this.trunk = b.trunk; this.across = b.across; this.signs = b.signs; this.radius = b.ball.r; g.centre.set(b.ball.x, b.ball.y, b.ball.z); g.pivot.copy(g.centre); g.radius = b.ball.r * 0.98; this.mass = b.mass.index; }
        else if ('grows' in data) {
          const { index, round } = data.grows, g = this.being, r = (this.room = data.room), n = (a: Float32Array) => a.length / 3; for (const m of r) m.steady = true; this.runs = round.runs.mid;
          this.laid = { bone: this.look.lay('bone', n(r[0].bone.pos), index, g, round), mass: this.look.lay('flesh', n(r[0].mass.pos), this.mass, g), film: this.look.lay('film', n(r[0].film.pos), data.films, g) }; this.step();
        } else if ('out' in data) { const o = data.out; this.vents = o.vents; this.bones = new Bones(this.hull, this.tracks, o.path); this.soft = new Soft(o, this.bones, this.calm).wants(from.outs); this.rest = this.look.live.comes(o, this.soft, this.being).map((m) => m.geometry); this.whenOut?.(o); }
        else if ('layers' in data) this.look.live.layer(this.being, data.layers);
        else if ('moment' in data) { this.put(data.moment); if (hurry && !this.ready) this.to(this.want, 0, 99); }
      };
    });
  }
  /** how the two lie that it is knit between, and the lines that their threads come to lie on */ knit: Pick<Knit, 'lies' | 'lines' | 'soon'> | null = null; private told?: (holds: Float32Array) => void;
  /** places all over its bone, for what is to grow on to that */ holds(): Promise<Float32Array> { return new Promise((done) => { this.told = done; this.ask({ holds: true }); }); }
  /** the layers it has grown through are looked up, once */ private layered = false; layers(days: number[]) { if (this.layered || !this.laid.bone) return; this.layered = true; this.ask({ layers: days }); }
  /** On a body that lies on its side, how broad what the water did made the slice of a time: from the one end to the other. Nowhere on any other */
  ends(day: number, to: Float32Array): boolean {
    const L = this.trunk, A = this.across; if (!L || !A || day < L[5]) return false; let i = 0; while (i + 11 < L.length && L[i + 11] <= day) i += 6;
    const f = i + 11 < L.length ? (day - L[i + 5]) / (L[i + 11] - L[i + 5]) : 0; for (let c = 0; c < 6; c++) to[c] = f ? A[i + c] + (A[i + 6 + c] - A[i + c]) * f : A[i + c]; return true;
  }
  /** Where it grew on a day, as it lies in itself: the slice that the day laid; or, on a body that stands on a point, the end of the one that had come furthest of those that grew then. Nowhere, if none did */
  grew(day: number, to: Float32Array): boolean {
    const L = this.trunk; if (L) { if (day < L[5]) return false; let i = 0; while (i + 11 < L.length && L[i + 11] <= day) i += 6; for (let c = 0; c < 3; c++) to[c] = L[i + c]; return true; }
    const H = this.hull, T = this.tracks; let best = 0, at = -1; for (let i = T.length - 1; i >= 0; i--) { const a = T[i] * 5, b = i + 1 < T.length ? T[i + 1] * 5 : H.length; if (H[a + 3] !== H[a + 3]) continue; if (b - a > 5 || H[a + 4] > day || H[a + 4] <= day - 1) continue; const d = Math.hypot(H[a] - this.being.centre.x, H[a + 1] - this.being.centre.y, H[a + 2] - this.being.centre.z); if (d > best) { best = d; at = a; } }
    if (at < 0) return false; to[0] = H[at]; to[1] = H[at + 1]; to[2] = H[at + 2]; return true;
  }
  private isReady = () => {}; private mass: Uint32Array = new Uint32Array();
  /** a stand has come from the worker: it is cut in pieces, for the card */
  private put(m: Moment) {
    const { time } = this.asked!, t = this.times[time], { bone, mass, film } = this.laid; this.moment = m; t.faces = m.bone.faces; t.many = m.bone.many; t.lives = m.mass.many ?? Infinity; t.mids = new Float32Array(this.runs.length * 3); this.runs.forEach((c, i) => { for (let k = 0; k < 3; k++) t.mids[i * 3 + k] = m.bone.pos[c * 3 + k]; });
    for (const [of, from] of [[bone!, { position: m.bone.pos, normal: m.bone.nor, kind: m.bone.kind, raw: m.bone.raw }], [mass!, { position: m.mass.pos, normal: m.mass.nor, kind: m.mass.kind }], [film!, { position: m.film.pos, normal: m.film.nor, kind: m.film.kind }]] as [Laid, Record<string, Float32Array>][]) for (const [name, all] of Object.entries(from)) this.pieces.push({ of, name: name as Name, time, all, at: 0 });
  }
  /** goes on by one picture: some more is put on the card, and what will be needed next is asked for. `much` is how many pieces */
  private step(much = 1) {
    let left = PIECE * much; while (left > 0 && this.pieces.length) { const p = this.pieces[0], n = Math.min(p.all.length - p.at, Math.ceil(left / 4)); p.of.fill(p.name, p.time, p.all, p.at, n); p.at += n; left -= n * 4; if (p.at >= p.all.length) this.pieces.shift(); }
    // (what has just come is looked at first; only then is it known which of the three is free)
    if (this.asked && this.moment && !this.pieces.length) { const { time, day } = this.asked; this.times[time] = { ...this.times[time], day, whole: true }; this.room.push(this.moment); this.moment = this.asked = null; return; }
    if (this.asked || !this.room.length) return; const [day, keep] = this.next(); if (day === undefined) return;
    let time = -1; this.times.forEach((t, i) => { if (this.shows.includes(i) || (t.whole && keep(t.day))) return; if (time < 0 || !t.whole || (this.times[time].whole && Math.abs(t.day - day) > Math.abs(this.times[time].day - day))) time = i; }); if (time < 0) return;
    this.times[time] = { ...this.times[time], whole: false }; this.asked = { time, day }; const to = this.room.pop()!; this.ask({ at: Math.max(0, day), to }, buffers(to));
  }
  /** it has to go to quite another time, and does that at once */ private get jumps() { return this.at < 0 || this.want < this.at - 1e-6 || this.want - this.at > FAR; }
  /** the stand it needs next, and which of those it has it still needs. It goes on from one to the one after; and if it is late, to the one after that */
  private next(): [number | undefined, (day: number) => boolean] {
    const same = (a: number, b: number) => Math.abs(a - b) < 1e-6, has = (d: number) => this.times.some((t) => t.whole && same(t.day, d));
    if (this.jumps) { const a = Math.min(this.last, Math.floor(this.want / EVERY + 1e-6) * EVERY), b = Math.min(this.last, a + EVERY); return [has(a) ? (has(b) ? undefined : b) : a, (d) => same(d, a) || same(d, b)]; }
    const ahead = (d: number) => d > this.at - 1e-6 && d < this.at + 4.5 * EVERY, far = Math.max(this.at, ...this.times.filter((t) => t.whole && ahead(t.day)).map((t) => t.day)), on = Math.floor(far / EVERY + 1e-6) * EVERY;
    return [far >= this.last - 1e-6 ? undefined : Math.min(this.last, on + EVERY * (this.want - far > EVERY * 0.6 ? 2 : 1)), ahead];
  }
  /** it is to stand at a time, and goes there: `dt` is how long it has had for that, in seconds. Gives whether it has gone on */
  to(t: number, dt = 0.016, hurry = 1): boolean {
    this.want = Math.min(this.last, Math.max(0, t)); if (!this.laid.bone) return false; this.step(hurry); const { times, want } = this, was = this.at; if (!times.some((q) => q.whole)) return false;
    const under = (d: number) => { let a = -1; times.forEach((q, i) => { if (q.whole && q.day <= d + 1e-6 && (a < 0 || q.day > times[a].day)) a = i; }); return a; }, over = (d: number) => { let b = -1; times.forEach((q, i) => { if (q.whole && q.day > d + 1e-6 && (b < 0 || q.day < times[b].day)) b = i; }); return b; };
    if (this.jumps) {
      const a = under(want), b = over(want); if (a >= 0 && (want - times[a].day < 1e-6 || (b >= 0 && times[b].day - times[a].day < EVERY * 2.1))) this.at = want;
      else { let n = -1; times.forEach((q, i) => { if (q.whole && (n < 0 || Math.abs(q.day - want) < Math.abs(times[n].day - want))) n = i; }); if (this.at < 0 || Math.abs(times[n].day - want) < Math.abs(this.at - want) - 1e-6) this.at = times[n].day; }
    } else { const b = over(this.at), end = b >= 0 && times[b].day - this.at < 4.5 * EVERY ? Math.max(...times.filter((q) => q.whole && q.day > this.at && q.day - this.at < 4.5 * EVERY).map((q) => q.day)) : this.at; this.at = Math.min(want, end, this.at + CATCH * dt); }
    let a = under(this.at), b = over(this.at); if (a < 0) a = b; if (b < 0 || times[b].day - times[a].day > 4.5 * EVERY) b = a; const [A, B] = [times[a], times[b]], f = a === b ? 0 : (this.at - A.day) / (B.day - A.day), first = !this.ready, other = this.shows[0] !== a || this.shows[1] !== b; if (this.at === was && !first && !other) return false;
    const w = this.being.u.uWhen.value.set(0, 0, 0); w.setComponent(a, w.getComponent(a) + 1 - f); w.setComponent(b, w.getComponent(b) + f); if (other) { this.shows = [a, b]; this.look.live.up(this.laid.bone.mesh, B.faces, B.many, B.mids); this.laid.mass!.mesh.geometry.setDrawRange(0, B.lives); }
    this.look.live.went(this.being); if (first) this.isReady(); return true;
  }
  /** What comes out of it as something that can be touched: the ball each sac is blown to when it comes to another body, from day to day, and some places on its skin. It is laid out as `hull` and `tracks` are */
  static takes(o: Out, outs: Outs = {}): { hull: Float32Array; tracks: Uint32Array } {
    const { many, shown, own, each, stands } = o.sacs, hull: number[] = [], tracks: number[] = [], last = stands.length / STANDS / Math.max(1, many) - 1; const by = outs.sacs ?? 0, some = by < 0 ? shown * (1 + by) : shown + (many - shown) * by; for (let i = 0; i < some; i++) {
      const [wide, own1, , born, , large] = own.subarray(i * OWN, i * OWN + OWN), more = Math.max(FULLER, by), angle = large ? own1 + (large - own1) * more : own1, ball = angle > Math.PI / 2, sn = Math.max(0.04, Math.sin(angle)), R = ball ? wide / sn : wide * (1 - Math.cos(angle)) / sn, up0 = ball ? -wide / Math.tan(angle) : 0, places = large ? [[0, 0], ...[0, 1, 2, 3, 4, 5].map((k) => [1.05, k * Math.PI / 3])] : [[0, 0]], rows: number[][] = Array.from({ length: places.length + 1 }, () => []);
      for (let day = Math.ceil(born + 1); day * each <= last; day++) { const A = (day * each * many + i) * STANDS, [cx, cy, cz, nx, ny, nz, tx, ty, tz, s] = stands.subarray(A, A + STANDS), out = Math.min(1, (day - born) / 2.5), r = R * s * out * 0.9, h = up0 * s * out, bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx, x = cx + nx * h, y = cy + ny * h, z = cz + nz * h; rows[0].push(x, y, z, r, day); places.forEach(([up, round], k) => { const a = Math.sin(up) * Math.cos(round) * r, b = Math.sin(up) * Math.sin(round) * r, c = Math.cos(up) * r; rows[k + 1].push(x + tx * a + bx * b + nx * c, y + ty * a + by * b + ny * c, z + tz * a + bz * b + nz * c, 0.004, day); }); }
      for (const row of rows) if (row.length) { tracks.push(hull.length / 5); hull.push(...row); }
    }
    return { hull: Float32Array.from(hull), tracks: Uint32Array.from(tracks) };
  }
  /** how many points and pores it has by a time */
  counts(t: number) { const by = (days: Float32Array) => { let a = 0, b = days.length; while (a < b) { const m = (a + b) >> 1; if (days[m] <= t) a = m + 1; else b = m; } return a; }; return { points: by(this.came.points), pores: by(this.came.pores) }; }
  /** it is gone, and leaves nothing behind */
  leave() { this.gone = true; this.worker.terminate(); for (const l of Object.values(this.laid)) l?.drop(); this.look.live.leave(this.being); this.soft?.leave(); for (const g of this.rest) g.dispose(); }
}
