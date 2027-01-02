// The sheets of a body, and how they are drawn.
//
// How a sheet lies was settled when it was laid (sheets.ts, raw.ts): that is a list of places, row by row. What is drawn of it reaches from its
// root to where its edge is on the day, so it grows as smoothly as one likes. Between its ribs it is alive: it fills, and stands out there a little
// way, and its edge goes from drawn in to straight; and it slackens again. At its ribs and its root it is held, and never moves.
//
// Its holes are not in its surface but worked out for each point of the picture, from the row and the place along it. Each is a cell of its row.
// Where the row has got so long that a cell is too wide, there are two in its place: they part as cells do. So they are round and sharp from
// however near one looks; and where they are finer than the picture can show there is, in their place, as much of the sheet as there is between them.

import { clamp, mix, smooth, type Day } from './sim.ts';
import type { Panel } from './raw.ts';

/** how many panels a body can have at the most; from which part of its first row on one is there; how many steps outward each is drawn in; how many columns and steps one patch of it has (they are put down in order, the furthest first); and for every how many of them it is known how light comes to it */
export const PANELS = 48, /** from so far out on a sheet is laid thicker and thicker, until so far: clear by its root, and milky and nearly without a hole along its edge */ MILKY = [0.22, 0.56] as const, /** and on the way there its holes close, one sooner and another later: this one (`lot`, from nothing to 1) by so much */ SHUTS = [0.16, 0.44, 0.64] as const, BEGINS = 0.02, STEPS = 32, PATCH = [6, 4] as const, LIT = [3, 4] as const;
export interface Webs {
  many: number; /** a rib holds none of them at an odd column: so every other one can be left out, seen from afar */ even: boolean; /** and how far apart its columns are at the edge of the one where that is the most */ coarse: number; /** x, y, z, and how far a rib is off there (nothing at a rib, one midway between two), by column and row: `wide` columns to a row, and the rows of all panels one after another */ lay: Float32Array; wide: number; rows: number;
  /** by row: its day, how far out it lies, how long it is, and which row of holes that is; and how thick the walls are there, and what the water did then */ laws: Float32Array;
  /** by panel: its first row, how many rows and columns, and how many cells its first row of holes has; and when it breathes, which way it stands out, where its places for light begin, and a number by chance */ owns: Float32Array;
  /** by panel and row of holes: how long that row is, how high, how wide its holes are for their cells, and how far it is shifted */ holes: Float32Array; most: number;
  /** where light is looked for: column, step, panel */ at: Float32Array; /** by patch: the first of its columns and of its steps, the panel, and how many columns that has */ patches: Float32Array;
  /** where the middle of each patch lies on some days, for their order: x, y, z by patch, day by day */ mids: Float32Array; days: Float32Array;
  /** the days on which the rows of each panel were laid: from which of them on, for each panel, and then all of them */ from: Uint32Array; laid: Float32Array;
}

export function websOf(panels: Panel[], days: Day[], pores = 1): Webs {
  const n = Math.max(1, panels.length), wide = Math.max(1, ...panels.map((p) => p.cols)), rows = Math.max(1, panels.reduce((s, p) => s + p.rows, 0)), most = 192, lay = new Float32Array(wide * rows * 4), laws = new Float32Array(rows * 8), owns = new Float32Array(n * 8), holes = new Float32Array(most * n * 4), at: number[] = [], patches: number[] = [], last = days.length, from = new Uint32Array(panels.length + 1), laid = new Float32Array(rows);
  let r0 = 0; const read = (name: 'wet' | 'cold' | 'own', t: number) => { const i = clamp(Math.floor(t), 0, last - 1), j = Math.min(last - 1, i + 1); return mix(days[i][name] ?? 0.5, days[j][name] ?? 0.5, clamp(t - i)); };
  panels.forEach((p, w) => {
    const { cols, held } = p, ribs = [0, ...held, cols - 1], off = Float32Array.from({ length: cols }, (_, c) => { let i = 0; while (i < ribs.length - 2 && ribs[i + 1] <= c) i++; return Math.sin(Math.PI * clamp((c - ribs[i]) / Math.max(1, ribs[i + 1] - ribs[i]))); });
    let J = 0; from[w] = r0; for (let r = 0; r < p.rows; r++) {
      const q = r0 + r, day = (laid[q] = p.day[r]), wet = read('wet', day - 0.5), cold = read('cold', day - 0.5), high = mix(0.0135, 0.0200, wet) * clamp(pores, 0.6, 1.7); for (let c = 0; c < cols; c++) { const o = (q * wide + c) * 4, i = (r * cols + c) * 3; lay[o] = p.P[i]; lay[o + 1] = p.P[i + 1]; lay[o + 2] = p.P[i + 2]; lay[o + 3] = off[c]; }
      const J0 = J; if (r) J += (p.far[r] - p.far[r - 1]) / high; laws.set([day, p.far[r], p.long[r], J], q * 4); laws.set([mix(0.16, 0.34, cold), read('own', day - 0.5), 0, 0], (rows + q) * 4);
      // (a row of holes belongs to the day on which its middle was laid)
      if (r) for (let j = Math.max(0, Math.ceil(J0 - 0.5)); j + 0.5 <= J && j < most; j++) { const f = clamp((j + 0.5 - J0) / Math.max(1e-6, J - J0)); holes.set([mix(p.long[r - 1], p.long[r], f), high, mix(0.66, 1.0, wet), (j & 1) * 0.5 + 0.23 * Math.sin(j * 2.4)], (w * most + j) * 4); }
    }
    for (let j = Math.max(1, Math.ceil(J - 0.5)); j < most; j++) holes.set(holes.slice((w * most + j - 1) * 4, (w * most + j) * 4), (w * most + j) * 4);
    owns.set([r0, p.rows, cols, Math.max(3, Math.round(p.long[0] / 0.016))], w * 4); owns.set([(p.ring * 0.17 + (p.side > 0 ? 0 : 0.03)) % 1, (p.taut ? -1 : 1) * (p.drawn ?? 0.13), at.length / 4, (w * 0.618034) % 1], (n + w) * 4);
    for (let s = 0; s <= STEPS; s += LIT[1]) for (let c = 0; c < cols; c += LIT[0]) at.push(c, s, w, 0);
    for (let s = 0; s < STEPS; s += PATCH[1]) for (let c = 0; c < cols - 1; c += PATCH[0]) patches.push(c, s, w, cols);
    r0 += p.rows;
  }); from[panels.length] = r0;
  // (where each patch is on some days: they come out from the root as the panel gets longer)
  const some = Array.from({ length: Math.ceil(last / 2) + 1 }, (_, i) => Math.min(last, i * 2)), many = patches.length / 4, mids = new Float32Array(many * some.length * 3); some.forEach((t, d) => { for (let k = 0; k < many; k++) { const p = panels[patches[k * 4 + 2]], e = edgeAt(p.day, 0, p.rows, t), r = clamp((patches[k * 4 + 1] + PATCH[1] / 2) / STEPS * e, 0, p.rows - 1), a = Math.min(p.rows - 2, Math.floor(r)), f = r - a, C = Math.min(p.cols - 1, patches[k * 4] + PATCH[0] / 2); for (let q = 0; q < 3; q++) mids[(d * many + k) * 3 + q] = mix(p.P[(a * p.cols + C) * 3 + q], p.P[((a + 1) * p.cols + C) * 3 + q], f); } });
  const coarse = panels.reduce((m, p) => { let s = 0; const o = (p.rows - 1) * p.cols * 3; for (let c = 1; c < p.cols; c++) s += Math.hypot(p.P[o + c * 3] - p.P[o + c * 3 - 3], p.P[o + c * 3 + 1] - p.P[o + c * 3 - 2], p.P[o + c * 3 + 2] - p.P[o + c * 3 - 1]); return Math.max(m, s / (p.cols - 1)); }, 0);
  return { many: panels.length, coarse, even: panels.every((p) => p.held.every((c) => c % 2 === 0)), lay, wide, rows, laws, owns, holes, most, at: Float32Array.from(at), patches: Float32Array.from(patches), mids, days: Float32Array.from(some), from, laid };
}
/** which of its rows is its edge at a time (and nothing, before the first of them is laid) */
export function edgeAt(laid: Float32Array, from: number, rows: number, t: number): number { let r = 0; while (r < rows - 1 && laid[from + r + 1] <= t) r++; return r >= rows - 1 ? rows - 1 : r + clamp((t - laid[from + r]) / (laid[from + r + 1] - laid[from + r] || 1)); }

/** Where a corner of it lies. It is said by its column, its step outward and its panel: of a patch, or of a place where light is looked for */
export const WEB_V = /* glsl */ `
#ifdef PATCHED
in vec2 step_; in vec4 patch_;
#define AT vec3(min(patch_.x + step_.x, patch_.w - 1.), patch_.y + step_.y, patch_.z)
#else
in vec4 at;
#define AT at.xyz
#endif
uniform sampler2D uLay, uOwns, uLaws; uniform vec4 uBreath; uniform float uEnds[${PANELS}];   // (how far on its breath is, how far it stands out, how much later each piece of it is than the last, and how far its edge is drawn in; and which row is the edge of each panel)
// (and of each place: where it was laid; which way its row goes on there, and which way is out, and how far it really is that way for every unit that it is said to be)
vec3 gP, gN, gRest; vec4 gK, gWeb, gOn, gOut; vec2 gEdge;
#define position gP
#define normal gN
#define kind gK
// (midway between two of its columns it lies on the smooth line through the four about that place: so its edge is round from near, too)
float last_;
vec4 column(int x, int y, float f) { return mix(texelFetch(uLay, ivec2(x, y), 0), texelFetch(uLay, ivec2(x, y + 1), 0), f); }
vec4 lies(float r0, float rows, float c, float r) { float a = min(floor(r), rows - 2.), f = r - a; int x = int(c + .25), y = int(r0 + a + .5); vec4 p = column(x, y, f); if (c - float(x) < .25) return p;
  vec4 q = column(x + 1, y, f), o = x > 0 ? column(x - 1, y, f) : 2. * p - q, s = float(x) + 1.5 < last_ ? column(x + 2, y, f) : 2. * q - p; return (9. * (p + q) - o - s) / 16.; }
vec2 lawOf(float r0, float rows, float r) { float a = min(floor(r), rows - 2.); int q = int(r0 + a + .5); return mix(texelFetch(uLaws, ivec2(q, 0), 0).yz, texelFetch(uLaws, ivec2(q + 1, 0), 0).yz, r - a); }
float fills(float late) { float a = 6.2831853 * (uBreath.x - late * uBreath.z); return .5 + .5 * sin(a) * (1. - .22 * sin(a)); }
bool laid() {
  vec3 A = AT; int w = int(A.z + .5); vec4 a = texelFetch(uOwns, ivec2(w, 0), 0), b = texelFetch(uOwns, ivec2(w, 1), 0); float end = uEnds[w], c = A.x, v = A.y / ${STEPS}.; last_ = a.z - 1.; gN = vec3(0., 0., 1.); gK = vec4(0.); gWeb = vec4(0.); gEdge = vec2(0.); vec4 root = lies(a.x, a.y, c, 0.); gP = gRest = root.xyz; gOn = vec4(1., 0., 0., 1.); gOut = vec4(0., 1., 0., 1.); if (end < ${BEGINS}) return false;
  float full = fills(b.x), off = root.w, m = v * end, drawn = v * v * (abs(b.y) + uBreath.w * (1. - full)), r = m * (1. - off * drawn), c0 = max(c - 1., 0.), c1 = min(c + 1., a.z - 1.), h = .75, r0 = max(r - h, 0.), r1 = min(r + h, a.y - 1.); vec4 p = lies(a.x, a.y, c, r); vec3 tu = lies(a.x, a.y, c1, r).xyz - lies(a.x, a.y, c0, r).xyz, tv = lies(a.x, a.y, c, r1).xyz - lies(a.x, a.y, c, r0).xyz, n = cross(tu, tv); n /= max(length(n), 1e-9);
  // (it stands out the most in the middle between its ribs, and nothing at its root)
  float deep = uBreath.y * (full - .35) * smoothstep(0., .5, v) * min(end / 24., 1.), o0 = lies(a.x, a.y, c0, 0.).w, o1 = lies(a.x, a.y, c1, 0.).w; gP = p.xyz + n * deep * off * off; gN = normalize(n - tu / max(dot(tu, tu), 1e-8) * deep * (o1 * o1 - o0 * o0) + 1e-7);
  gWeb = vec4(c / (a.z - 1.), m, a.x, float(w)); gEdge = vec2(end, off); gK = vec4(.5, 1., 0., b.w); gRest = lies(a.x, a.y, c, m).xyz;
  // (this is said here, at the corners, and not found out from one point of the picture to the next: else the rim of a hole would have a step at every one of the small faces, and those steps would run along it as the sheet moves)
  float m0 = max(m - h, 0.), m1 = min(m + h, a.y - 1.); vec3 way = tv / max(r1 - r0, 1e-4); tu = tu / max(c1 - c0, 1.) - way * m * drawn * (o1 - o0) / max(c1 - c0, 1.); gOut = vec4(tv / max(length(tv), 1e-9), length(way) * max(1. - 3. * off * drawn, .1) * (m1 - m0) / max(lawOf(a.x, a.y, m1).x - lawOf(a.x, a.y, m0).x, 1e-6)); gOn = vec4(tu / max(length(tu), 1e-9), length(tu) * (a.z - 1.) / max(lawOf(a.x, a.y, m).y, 1e-5)); return true;
}`;
/** which of the places where light is known a corner of a patch lies between, and how much it has of each */
export const WEB_LIGHT = /* glsl */ `
void lights(out ivec4 q, out vec4 much) { vec3 A = AT; float first = texelFetch(uOwns, ivec2(int(A.z + .5), 1), 0).z, L = (patch_.w - 1.) / ${LIT[0]}. + 1.; vec2 g = A.xy / vec2(${LIT[0]}., ${LIT[1]}.), i = min(floor(g), vec2(L - 2., ${STEPS / LIT[1] - 1}.)), f = g - i; int o = int(first + i.y * L + i.x + .5), l = int(L + .5); q = ivec4(o, o + 1, o + l, o + l + 1); much = vec4((1. - f.x) * (1. - f.y), f.x * (1. - f.y), (1. - f.x) * f.y, f.x * f.y); }`;

/** What it is made of. `Q`: where it was laid (its grain stays with it, however it moves); `web`: how far along its row a place is, which row that is, the first row of its panel, and which panel; `edge`: which row is its edge just now, and how far a rib is off; and `on` and `out_`: see gOn */
export const WEB_STUFF = /* glsl */ `
uniform sampler2D uLaws, uOwns, uHoles;
struct Web { vec3 N, c, own; float seen, thick, colour; };
float lot(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// How far inside of an oval a place is (x), over how much of that one point of the picture goes there (y), and how many points it is wide, the narrow way, from its middle to its rim (z); and which way it goes out of it. (at: from its middle; half_: half of how
// wide and how high it is; ax, ay: how far one point of the picture goes along the row and outward)
vec3 oval(vec2 at, vec2 half_, vec2 ax, vec2 ay, out vec2 g) { float size = min(half_.x, half_.y); if (size <= 1e-5) { g = vec2(0.); return vec3(-1., 1e-4, 0.); } float q = length(at / half_); g = at / (half_ * half_) / max(q, 1e-4); float e = length(g.x * ax + g.y * ay) * size + 1e-7; g /= length(g) + 1e-6; return vec3((1. - q) * size, e, 1. / (length(vec2(length(ax) / half_.x, length(ay) / half_.y)) + 1e-6)); }
// how far one point of the picture goes along its row and outward there, as it is seen just now: across the picture, and up it
void steps(vec3 V, vec3 N, vec4 on, vec4 out_, out vec2 ax, out vec2 ay) {
  vec3 X = normalize(abs(V.y) < .9 ? vec3(-V.z, 0., V.x) : vec3(0., V.z, -V.y)), Y = cross(X, V), u = normalize(on.xyz + 1e-7), w = normalize(out_.xyz + 1e-7); float nv = max(dot(N, V), .15), c = dot(u, w), k = 1. / max(1. - c * c, .1); vec3 dx = point_ * (X - V * dot(N, X) / nv), dy = point_ * (Y - V * dot(N, Y) / nv);
  vec2 a = vec2(dot(dx, u), dot(dy, u)), b = vec2(dot(dx, w), dot(dy, w)); ax = (a - c * b) * k / max(on.w, .05); ay = (b - c * a) * k / max(out_.w, .05); }
Web webOf(vec3 P, vec3 Q, vec3 N, vec3 V, vec4 web, vec2 edge, vec4 on, vec4 out_) {
  float w = floor(web.w + .5); vec4 own = texelFetch(uOwns, ivec2(int(w), 0), 0); float m = clamp(web.y, 0., own.y - 1.001), ra = floor(m), f = m - ra, end = clamp(edge.x, 0., own.y - 1.001); ivec2 q = ivec2(int(web.z + ra + .5), 0), z = ivec2(int(web.z + floor(end) + .5), 0); int all = textureSize(uLaws, 0).x;
  vec4 before = texelFetch(uLaws, q, 0), after = texelFetch(uLaws, q + ivec2(1, 0), 0), law = mix(before, after, f), more = mix(texelFetch(uLaws, q + ivec2(0, 1), 0), texelFetch(uLaws, q + ivec2(1, 1), 0), f), last = mix(texelFetch(uLaws, z, 0), texelFetch(uLaws, z + ivec2(1, 0), 0), end - floor(end));
  float milk = smoothstep(${MILKY[0].toFixed(3)}, ${MILKY[1].toFixed(3)}, law.y), side = texelFetch(uOwns, ivec2(int(w), 1), 0).y < 0. ? 9. : min(web.x, 1. - web.x) * law.z, rim = min(max(last.y - law.y, 0.), side), off = edge.y;
  // --- the cell that this place lies in ---
  float J = law.w, j = floor(J), y = fract(J) - .5; vec4 row = texelFetch(uHoles, ivec2(int(min(j, float(textureSize(uHoles, 0).x - 1)) + .5), int(w)), 0); float high = row.y, u = web.x * own.w, wide = row.x / own.w; u += row.w / exp2(floor(log2(max(wide / (high * 1.3), 1.)) + .5)); float cell = floor(u), x = u - cell; for (int i = 0; i < 9; i++) { if (wide < high * (1.12 + .62 * lot(vec2(cell + 7.3 * float(i), j + 31. * w)))) break; x *= 2.; float s = step(1., x); x -= s; cell = cell * 2. + s; wide *= .5; }
  float chance = lot(vec2(cell * 1.7 + 3., j * 2.3 + 17. * w)), chance2 = lot(vec2(cell * 2.9 + 11., j * 1.9 + 5. * w)); vec2 at = vec2((x - .5) * wide, y * high) - vec2(chance - .5, chance2 - .5) * .13 * vec2(wide, high), half_ = .5 * vec2(wide, high) * (1. - more.x) * row.z * (.82 + .24 * chance2);
  // (a hole is widest when it has just been laid, and its wall comes in on it with the days. The edge itself has none, nor the root, nor what lies along a rib: each hole opens as a whole, once its middle is clear of those)
  vec2 ax, ay; steps(V, N, on, out_, ax, ay); vec2 real = max(vec2(on.w, out_.w), .3), mid = vec2(web.x * law.z, law.y) - at; half_ *= real * (1. - smoothstep(${SHUTS[0].toFixed(3)}, ${SHUTS[1].toFixed(3)}, smoothstep(${MILKY[0].toFixed(3)}, ${MILKY[1].toFixed(3)}, mid.y) - ${SHUTS[2].toFixed(3)} * lot(vec2(cell * 3.7 + 5., j * 1.3 + 29. * w)))); half_ = min(half_, min(half_.x, half_.y) * 1.32) / real;
  float close_ = smoothstep(.34, .80, out_.w), hem = min(.040, .15 * last.y), clear_of = min(last.y - mid.y, side > 8. ? 9. : min(mid.x, law.z - mid.x)) - hem * .92; half_ *= smoothstep(0., .9 * high, clear_of) * smoothstep(.012, .050, mid.y) * (1. - smoothstep(.10, .02, off) * step(.004, side)) * close_;
  vec2 g; vec3 d = oval(at, half_, ax, ay, g); float mean = clamp(3.1416 * half_.x * half_.y / (wide * high), 0., .8), size = min(half_.x, half_.y);
  // (along its edge, that is thick and clear, lies one row of larger ones. As the edge gets longer they get wider; and one that has got too wide draws in at its middle, and there are two)
  if (rim < hem * .92 && hem > .004) {
    float n0 = max(3., floor(own.w * .4)), hu = web.x * n0, parts = 1.; vec3 now = vec3(floor(hu), fract(hu), last.z / n0), was = now; for (int i = 0; i < 9; i++) { float most_ = hem * 1.02 * (1.05 + .75 * lot(vec2(now.x + 3.1 * float(i), 57. + 13. * w))); if (now.z < most_) break; parts = smoothstep(1., 1.16, now.z / most_); was = now; float s = step(.5, now.y); now = vec3(now.x * 2. + s, now.y * 2. - s, now.z * .5); }
    float much = close_ * smoothstep(.02, .10, off + step(side, .004)) * smoothstep(.006, .014, hem); d = vec3(0.); mean = 0.; size = 0.; g = vec2(0.);
    for (int i = 0; i < 2; i++) { vec3 h = i > 0 ? was : now; float by = i > 0 ? 1. - parts : parts, c1 = lot(vec2(h.x * 1.9 + 1., 91. + 7. * w)); if (by <= 0.) continue; at = vec2((h.y - .5) * h.z, rim - hem * (.50 + .10 * (c1 - .5))); half_ = vec2(min(.30 * h.z, hem * .42), hem * .23) * (.72 + .56 * c1) * (1. - smoothstep(.05, .50, milk)) * much * real; half_ = min(half_, min(half_.x, half_.y) * 1.45) / real; vec2 to; d += by * oval(at, half_, ax, -ay, to); g += by * vec2(to.x, -to.y); size += by * min(half_.x, half_.y); mean += by * clamp(3.1416 * half_.x * half_.y / (h.z * hem), 0., .8); }
    wide = now.z; high = hem; }
  // (one that is hardly wider than a point of the picture would sparkle as it moves: it goes over into what there is of it on the whole)
  float e = sqrt(max(dot(ax, ax), dot(ay, ay))) + 1e-7, far = max(smoothstep(.24, .58, e / high), smoothstep(2.0, .8, d.z)), hole = mix(smoothstep(-.6 * d.y, .6 * d.y, d.x), mean, far);
  // --- and the wall between: where it is thin it is clear, and dark as water is; its hem, and what lies along a rib or by the root, is thick, and milky ---
  Web s; vec3 way = normalize(out_.xyz + 1e-7); if (rim < hem) { float h = clamp(1. - 2. * rim / max(hem, 1e-5), -1., 1.); h *= h < 0. ? 1. - smoothstep(.05, .50, milk) : 1.; N = normalize(N * sqrt(1. - .72 * h * h) + way * .72 * h * abs(h)); }
  // (its holes have a lip that stands up a little: it is what gleams on it)
  float lip = 0.; if (far < 1. && size > 1e-5) { lip = smoothstep(-.34 * high, -.01 * high, d.x) * (1. - hole) * (1. - far) * smoothstep(0., .12 * high, size); N = normalize(N + lip * .55 * (normalize(on.xyz + 1e-7) * g.x + way * g.y)); }
  s.N = normalize(N + .05 * (vec3(cloud(Q * 60., 2, .5), cloud(Q * 60. + 9.1, 2, .5), cloud(Q * 60. + 17.3, 2, .5)) - .5)); float fr = 1. - abs(dot(s.N, V));
  s.thick = clamp(.62 * (1. - .6 * milk) * smoothstep(hem * 1.15, hem * .55, rim) + .85 * smoothstep(.11, .0, law.y) + .50 * smoothstep(.24, .0, off) * smoothstep(1.2, .3, rim / .3) + .78 * milk, 0., 1.);
  // (every day has left a line in it; and near its root it still has the colour of what lives in the body)
  float day = law.x, line = smoothstep(.20, .0, abs(fract(day + .5) - .5)) * (1. - smoothstep(.10, .5, 1.3 * length(ay) * (after.x - before.x) / max(after.y - before.y, 1e-4))), grain = cloud(Q * 34., 3, .55) - .5; s.colour = clamp(exp(-law.y / .17) * (.55 + .75 * more.y) + .08 * line + .22 * grain, 0., 1.);
  vec3 clear_ = uRim * mix(vec3(.058, .098, .140), vec3(.36, .49, .59), pow(fr, 1.5)); s.c = mix(clear_, mix(uYoung, uOld, .45) * vec3(.72, .80, .86), clamp(s.thick * .60 + .22 * lip, 0., 1.)) * (1. + .22 * grain); s.c = mix(s.c, mix(uYoung, uOld, .30) * vec3(.97, .98, .98) * (1. + .12 * grain), .72 * milk); s.c = mix(s.c, mix(uHigh, uPale, .30), .60 * s.colour); vec2 g2 = given(P); s.c = mix(s.c, uGift, .5 * g2.x); s.c = mix(s.c, vec3(.42, .41, .40), .7 * g2.y);
  float wall = mix(.34 + .06 * line + .14 * grain, .88, pow(fr, 1.6)); wall = mix(wall, .93, s.thick); wall = mix(wall, .75, .5 * lip); s.seen = clamp(wall, 0., 1.) * (1. - hole * (.97 - .08 * fr)); s.own = mix(uAura, uFire, .5) * uOwn * .8 * s.colour;
  if (uBlack > 0.) { s.c = mix(s.c, vec3(.08, .08, .15), uBlack); s.own = mix(s.own, uAlive * (.05 + .22 * line + .30 * s.colour + .20 * fr * fr), uBlack); }
  if (uXray > 0.) { s.own = mix(s.own, RAY * (.03 + .30 * fr * fr + .16 * s.thick), uXray); s.seen = mix(s.seen, s.seen * .5, uXray); }
  s.own += mix(uHigh, uGift, g2.x) * passing(P) * .10; return s;
}
// it is so thin that light which falls on one side comes out on both. \`by\` is the light that reaches it, and \`bare\` how much of that comes straight from the lamp
vec3 webLit(Web s, vec3 V, vec3 L, vec3 by, vec3 bare, float wide) {
  float nl = dot(s.N, L); vec3 through = mix(vec3(1.), mix(vec3(.90, .95, 1.), uHigh, .7 * s.colour), .6), sum = by * (.62 * max(nl, 0.) + (.52 - .34 * s.thick) * max(-nl, 0.) * through + .07);
  vec3 hot = bare * (.80 * glint(s.N, V, L, sqrt(.040 + wide)) + .70 * glint(s.N, V, L, sqrt(.0060 + wide))); return (s.c / PI * sum * 1.5 + hot * uSheen * 1.7) * uDay;
}
vec3 webRoom(Web s, vec3 by) { return s.c / PI * by * uDay; }`;
