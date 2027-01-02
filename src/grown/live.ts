// A grown body as it is drawn while something moves.
//
// look.ts takes a photograph of it, which needs hundreds of exposures and a body that keeps still. This draws the same
// body in one go, and nothing in it is left to chance, so that nothing in it can flicker:
//
//   what can be seen through   is drawn in its order, the far side first and the near side last, and each is laid over
//                              what is behind it. Of the bone, and of the flesh, the furthest surface and the nearest are drawn
//   soft light                 is worked out on the body and not in the picture. For every one of its corners it is known how
//                              much light comes to it from each of many sides: past how much bone, and through how much flesh.
//                              A lamp is a few of those sides. So the body can be turned under its lamps and nothing has to be asked again
//   the lens                   what is out of focus is spread afterwards, by as much as the photograph would spread it
//   the bone                   is handed over plainly, with about four corners round a thread, and rounded here: a corner is put amid
//                              every edge and every face, and from near each of the small faces between them is drawn as a sheet that
//                              bends from corner to corner. It is the same surface that the photograph has

import * as THREE from 'three';
import type { Round } from './body';
import type { Out } from './out';
import { AMPLE, since } from './raw';
import { readied } from './air';
import { SAC_STUFF, SAC_V } from './sacs';
import type { Soft } from './soft';
import { clouds, HEAD, HELD, LAMPS, LETS, ROOM, SHADE_F, STUFF, THROUGH } from './stuff';
import { THREAD_STUFF, THREAD_V } from './threads';
import { BEGINS, PANELS, PATCH, WEB_LIGHT, WEB_STUFF, WEB_V, type Webs } from './webs';

/** how many sides light is looked for from, how many of them a lamp is made up of at the most, and how wide the net of corners is laid out */
const SIDES = 128, OF = 18, ACROSS = 1024;
/** Between one corner and the next the light is evened out, which lets too much of it come round a thread from behind; and of all that lies behind the nearest
 *  surface only the last is drawn. So less is made of the two lamps at the back, by as much as the photograph has it: for the nearest bone, the furthest, the nearest flesh and the furthest */
const FAIR = { bone: [[0.79, 0.79, 1, 1], [0.24, 0.24, 0.45, 0.45]], flesh: [[0.92, 0.92, 1, 1], [0.50, 0.50, 0.80, 0.80]] };
/** they are spread as seeds are in the head of a sunflower, but over a ball */
const WAYS = Array.from({ length: SIDES }, (_, i) => { const y = 1 - (2 * i + 1) / SIDES, r = Math.sqrt(1 - y * y), a = i * Math.PI * (3 - Math.sqrt(5)); return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); });
/** and asked for in an order in which any few of them come from all round */
const ORDER = Array.from({ length: SIDES }, (_, i) => (i * 47) % SIDES);

/** where something has its place in a picture that is no picture but a list */
const SPOT = /* glsl */ `
ivec2 spot(int i) { return ivec2(i % ${ACROSS}, i / ${ACROSS}); }
vec4 onto(ivec2 at, vec2 size) { return vec4((vec2(at) + .5) / size * 2. - 1., 0., 1.); }`;
/** which way a corner faces. (One that lies together with all those around it in a single place faces no way at all, and must not get a light that is no number: that would spread from there) */
const FACING = 'vec3 facing(vec3 n) { float l = dot(n, n); return l > 1e-16 ? n / sqrt(l) : vec3(0., 1., 0.); }';
/** What is given of a corner. A body that grows before one's eyes, in a room with another, is not handed over anew for every picture: that would be far too much. It lies on the card as it stood, or will stand, at three times, and where it is in between is worked out here. So it grows as smoothly from near as from afar */
const GIVEN = /* glsl */ `
${FACING}
#define LAID
#if defined(SAC)
${SAC_V}
#undef LAID
#define LAID laid();
#elif defined(THREAD)
${THREAD_V}
#undef LAID
#define LAID laid();
#elif defined(WEB)
${WEB_V}
#undef LAID
#define LAID laid();
#elif defined(TIMES)
in vec3 position0, position1, position2, normal0, normal1, normal2, raw0, raw1, raw2; in vec4 kind0, kind1, kind2; uniform vec3 uWhen;
#define position (position0 * uWhen.x + position1 * uWhen.y + position2 * uWhen.z)
#define normal (normal0 * uWhen.x + normal1 * uWhen.y + normal2 * uWhen.z + 1e-5)
#define kind (kind0 * uWhen.x + kind1 * uWhen.y + kind2 * uWhen.z)
#define RAW (raw0 * uWhen.x + raw1 * uWhen.y + raw2 * uWhen.z)
#else
in vec3 position, normal, raw; in vec4 kind;
#define RAW raw
#endif`;
const WHERE = /* glsl */ `
uniform mat4 uView, uLens; invariant gl_Position;
vec4 where(vec3 p) { return uLens * uView * vec4(p, 1.); }`;
const PLACE_V = HEAD + WHERE + /* glsl */ `
in vec3 position; void main() { gl_Position = where(position); }`;
/** What lives in it can swell and draw in without being laid anew: it comes out, or goes back, along the way it faces, the most where it faces what it feels for; and it is never quite still */
const STIR = HELD + /* glsl */ `
uniform vec4 uStir; uniform vec3 uToward;                                // how far all of it swells, how far the side that faces something does, how much it heaves, and how far on that is
vec3 stirred(vec3 p, vec3 n, vec4 k) {
  float a = dot(p, vec3(3.1, 5.3, 2.3)) - uStir.w, b = dot(p, vec3(-4.7, 2.9, 5.9)) + uStir.w * .618, face = smoothstep(-.1, .85, dot(normalize(n), uToward));
  float cord, held = heldOf(k.z, cord), much = uStir.x + uStir.y * face + uStir.z * (.6 * sin(a) + .4 * sin(b));
  // (and where it is said how much room it has there, above thirty-two, it goes as far as that and no further: it comes to lie against its wall, as softly as it began. Where
  // there is little room, as in a strand that is thin, the same push moves it by less, and not sooner to its end: else it would leap from thin to thick and back)
  if (held > 31.5) { float room = ${AMPLE.toFixed(3)} * (1. - (held - 32.) / 15.); return p + n * room * tanh(much / max(room, .028)); }
  return p + n * much * mix(1., .25, cord) * (1. - held / 15.);
}`;
const FLESH_PLACE_V = HEAD + GIVEN + WHERE + STIR + /* glsl */ `
void main() { gl_Position = where(stirred(position, normal, kind)); }`;
const PLACE_F = /* glsl */ `precision highp float; out vec4 colour; void main() { colour = vec4(0.); }`;

/** how a side is seen from: along it, everything as far away as it is */
const SHADE_V = 'precision highp float;' + GIVEN + /* glsl */ `
uniform mat4 uShade; out float vFilm, vSince; void main() { gl_Position = uShade * vec4(position, 1.); vFilm = ${LETS}; vSince = ${since('kind.y')}; }`;
/** at every corner: whether bone stands between it and that side, and how much flesh does. It is written into a place of its own, one corner to a point */
const ASK_V = HEAD + GIVEN + SPOT + /* glsl */ `
uniform mat4 uShade; uniform float uSpan, uTexel, uBlur; uniform sampler2D uBoneShade, uFleshShade; uniform vec2 uGrid; out vec2 vWay;
void main() {
  LAID
  vec3 s = (uShade * vec4(position + facing(normal) * .0022, 1.)).xyz * .5 + .5; float b = 0., m = 0.;
  for (int i = 0; i < 7; i++) {
    float a = float(i) * 2.399963, r = sqrt(float(i) / 6.) * uTexel * uBlur; vec2 q = s.xy + vec2(cos(a), sin(a)) * r;
    b += smoothstep(.0016, .0065, (s.z - textureLod(uBoneShade, q, 0.).r) * uSpan); m += max((s.z - textureLod(uFleshShade, q, 0.).r) * uSpan - .004, 0.);
  }
  vWay = vec2(b / 7., sqrt(m / 7.)); gl_Position = onto(spot(gl_VertexID), uGrid); gl_PointSize = 1.;
}`;
const ASK_F = /* glsl */ `precision highp float; in vec2 vWay; out vec4 colour; void main() { colour = vec4(vWay, 0., 1.); }`;
/** and what of the room's own light comes to it, from all sides together */
const roomV = (flesh: boolean, both = false) => HEAD + GIVEN + SPOT + THROUGH + /* glsl */ `
uniform sampler2DArray uBank; uniform vec3 uWays[${SIDES}], uTint, uSky, uGuestAt, uGuest; uniform vec2 uGrid; out vec3 vRoom;
void main() {
  // (and where another body stands near, some of the light that is in that one falls on this one's side)
  LAID ivec2 me = spot(gl_VertexID); vec3 N = facing(normal), sum = vec3(0.), G = uGuestAt - position; float d = length(G); G /= d; vec3 guest = uGuest / max(d * d, .05); bool some = uGuest.x + uGuest.y + uGuest.z > 0.;
  for (int k = 0; k < ${SIDES}; k++) { vec2 w = texelFetch(uBank, ivec3(me, k), 0).rg; float nl = dot(N, uWays[k]); vec3 by = uTint * (1. + .75 * dot(uWays[k], uSky)); if (some) { float g = max(dot(uWays[k], G), 0.); by += guest * g * g * g * g; } sum += by * ${both ? 'toFlesh(w.r, w.g * w.g, .5) * .5' : flesh ? 'toFlesh(w.r, w.g * w.g, .5) * (.42 + .42 * nl)' : 'toBone(w.r, w.g * w.g, max(kind.y, 0.), kind.x) * (.5 + .5 * nl)'}; }
  vRoom = sum / ${SIDES}.; gl_Position = onto(me, uGrid); gl_PointSize = 1.;
}`;
const ROOM_F = /* glsl */ `precision highp float; in vec3 vRoom; out vec4 colour; void main() { colour = vec4(vRoom, 1.); }`;

const LAMP = /* glsl */ `
uniform vec3 uEye, uAt[4], uAim[4], uTint[4]; uniform vec3 uMuch[4]; uniform vec4 uFair;     // (how strong each is, how large, and how much it gleams on what is wet; and see uMost and FAIR)
uniform float uMost[4]; uniform vec3 uBack, uSharp; in vec3 vWay;
void sized(vec3 P) { point_ = max(dot(uEye - P, uBack), 1e-3) / uSharp.x; }
vec3 lampOf(int i, vec3 P, out vec3 L, out float wide) { L = uAt[i] - P; float d = dot(L, L); L /= sqrt(d); wide = uMuch[i].y * uMuch[i].y / (9. * d); return uTint[i] * uMuch[i].x * max(dot(-L, uAim[i]), 0.) / (PI * d); }
// (a thread is so fine that a glint on it is finer than the picture: it is spread as far as the surface turns within one of its points)
// (this is read from vWay, that is not moved to where a point is covered as all the rest is: at the edge of a small face it would leap, and the glint with it)
float turned() { vec3 N = normalize(vWay), a = dFdx(N), b = dFdy(N); return min(.5 * (dot(a, a) + dot(b, b)), .12); }`;
/** For one picture: how much of each lamp comes to every corner. There are four points to a corner, one for each lamp, and they stand under one another; and for the bone one more, for what it is made of there */
const byV = (flesh: boolean) => HEAD + GIVEN + SPOT + THROUGH + /* glsl */ `
uniform sampler2DArray uBank; uniform float uTight; uniform vec3 uAt[4], uWays[${SIDES}]; uniform int uNear[${4 * OF}]; uniform vec2 uGrid; out vec4 vBy;
void main() {
  LAID ivec2 me = spot(gl_VertexID); int i = gl_InstanceID; gl_Position = onto(me + ivec2(0, i * int(uGrid.y)), vec2(uGrid.x, uGrid.y * ${flesh ? 4 : 5}.)); gl_PointSize = 1.; if (i > 3) { vBy = kind; return; }
  vec3 N = facing(normal), L = normalize(uAt[i] - position); vec4 sum = vec4(0.); float all = 1e-5, nl = dot(N, L);                  // (of the sides near a lamp, those count that the surface is turned to as it is to the lamp itself: else light creeps round to its far side)
  for (int j = 0; j < ${OF}; j++) { int k = uNear[i * ${OF} + j]; float w = max(dot(uWays[k], L) - .885, 0.); if (w <= 0.) continue; float q = dot(N, uWays[k]) - nl; w *= w * (max(1. - q * q * uTight, 0.) + .001); vec2 t = texelFetch(uBank, ivec3(me, k), 0).rg; float m = t.g * t.g; sum += w * ${flesh ? 'vec4(toFlesh(t.r, m, .82), toWet(t.r, m))' : 'vec4(toBone(t.r, m, max(kind.y, 0.), kind.x), 1. - .8 * t.r)'}; all += w; }
  vBy = sum / all;
}`;
const BY_F = /* glsl */ `precision highp float; in vec4 vBy; out vec4 colour; void main() { colour = vBy; }`;
const FLESH_V = HEAD + GIVEN + SPOT + WHERE + STIR + /* glsl */ `
uniform sampler2D uRoomAt, uBy; uniform vec2 uGrid; centroid out vec3 vP, vN, vRest; centroid out vec4 vK, vBy[4]; centroid out vec3 vRoom; out vec3 vWay;
void main() { vRest = position; vP = stirred(vRest, normal, kind); gl_Position = where(vP); vN = vWay = normal; vK = kind; heldOf(kind.z, vK.z); ivec2 at = spot(gl_VertexID); vRoom = texelFetch(uRoomAt, at, 0).rgb; for (int i = 0; i < 4; i++) vBy[i] = texelFetch(uBy, at + ivec2(0, i * int(uGrid.y)), 0); }`;

// --- the bone, rounded where it is drawn ---
/** From how near a skeleton is bent, and from how near altogether: in points of the picture to one unit. So many triangles are drawn of what is bent, at the most. And its faces go to the card in bundles of so many */
const NEAR = [900, 1300], MOST = 1.2e6, BUNDLE = 32;
/** what touches what in it (see `Meets`). Of its corners the old ones come first, then one to each edge, then one to each face; and of its faces only the first `uUp` are there */
const NET = SPOT + /* glsl */ `
uniform highp usampler2D uEdge, uFace, uQuad, uAround, uSoft, uRaw, uFresh; uniform int uFew, uEdges, uUp;
vec3 raw(uint v) { return uintBitsToFloat(texelFetch(uRaw, spot(int(v)), 0).xyz); }
vec3 soft(uint v) { return uintBitsToFloat(texelFetch(uSoft, spot(int(v)), 0).xyz); }
vec3 fresh(uint v) { return uintBitsToFloat(texelFetch(uFresh, spot(int(v) - uFew), 0).xyz); }
uvec4 edge(int e) { return texelFetch(uEdge, spot(e), 0); }
uvec4 quad(int k) { return texelFetch(uQuad, spot(k), 0); }
int around(int i) { return int(texelFetch(uAround, spot(i), 0).r); }
int face(uint f, out int n) { uint w = texelFetch(uFace, spot(int(f)), 0).r; n = 3 + int(w & 1u); return int(w >> 1); }
vec3 middle(uint f) { int n, k = face(f, n); vec3 s = vec3(0.); for (int i = 0; i < n; i++) s += raw(quad(k + i).x); return s / float(n); }`;
/** the old corners, kept twice: where they stood, and where they stand now */
const OLD_V = HEAD + GIVEN + SPOT + /* glsl */ `
uniform vec2 uGrid; flat out uvec4 vOne, vTwo;
void main() { vOne = uvec4(floatBitsToUint(position), 0u); vTwo = uvec4(floatBitsToUint(RAW), 0u); gl_Position = onto(spot(gl_VertexID), uGrid); gl_PointSize = 1.; }`;
const OLD_F = /* glsl */ `precision highp float; precision highp int; flat in uvec4 vOne, vTwo; layout(location = 0) out uvec4 one; layout(location = 1) out uvec4 two; void main() { one = vOne; two = vTwo; }`;
/** the new ones, where Catmull and Clark put them. (While it grows an edge may have no second face yet: then it stays straight) */
const NEW_V = HEAD + NET + /* glsl */ `
uniform vec2 uSize; flat out uvec4 vOne;
void main() {
  int i = gl_VertexID; vec3 p; if (i >= uEdges) p = middle(uint(i - uEdges)); else { uvec4 e = edge(i); p = int(e.w) < uUp ? (raw(e.x) + raw(e.y) + middle(e.z) + middle(e.w)) / 4. : (soft(e.x) + soft(e.y)) / 2.; }
  vOne = uvec4(floatBitsToUint(p), 0u); gl_Position = onto(spot(i), uSize); gl_PointSize = 1.;
}`;
const ONE_F = /* glsl */ `precision highp float; precision highp int; flat in uvec4 vOne; out uvec4 one; void main() { one = vOne; }`;
/** which way a surface faces is kept in two numbers of eleven bits, as if on an octahedron that is folded open; and in the ten that are left, how much deeper it would lie there if it were rounded for ever */
const DEEP = '.004';
const FOLD = FACING + /* glsl */ `
uint folded(vec3 n, float deep) { n /= abs(n.x) + abs(n.y) + abs(n.z); vec2 o = n.z < 0. ? (1. - abs(n.yx)) * vec2(n.x < 0. ? -1. : 1., n.y < 0. ? -1. : 1.) : n.xy; uvec2 q = uvec2(clamp(o * .5 + .5, 0., 1.) * 2047. + .5); return q.x | q.y << 11 | uint(clamp(deep / ${DEEP} * 511. + 512.5, 0., 1023.)) << 22; }
vec3 unfolded(uint w, out float deep) { vec2 o = vec2(w & 2047u, (w >> 11) & 2047u) / 2047. * 2. - 1.; vec3 n = vec3(o, 1. - abs(o.x) - abs(o.y)); if (n.z < 0.) n.xy = (1. - abs(n.yx)) * vec2(n.x < 0. ? -1. : 1., n.y < 0. ? -1. : 1.); deep = (float(w >> 22) - 512.) / 511. * ${DEEP}; return normalize(n); }`;
/** and all of them once more, now that they all stand: which way the surface faces there, as the small faces round it have it, and how deep it would lie (that is Catmull and Clark's again) */
const TURN_V = HEAD + NET + FOLD + /* glsl */ `
uniform vec2 uSize; flat out uvec4 vOne;
// what the two small faces on one side of an edge have to say, of which it is the middle
void beside(uint f, uint me, vec3 p, inout vec3 n, inout vec3 far) {
  int m, k = face(f, m), j = 0; uvec4 q = quad(k); for (; j < m - 1 && q.y != me; q = quad(k + ++j)); uvec4 r = quad(k + (j + 1) % m); vec3 c = fresh(q.z), x = fresh(q.w), y = fresh(r.y);
  n += cross(c - soft(q.x), x - p) + cross(c - soft(r.x), p - y); far += x + y + 4. * c;
}
void main() {
  int i = gl_VertexID; vec3 p, n = vec3(0.), e = vec3(0.), f = vec3(0.); float m = 0., deep = 0.;
  if (i < uFew) {
    p = soft(uint(i)); for (int j = around(i), z = around(i + 1); j < z; j++) { uvec4 q = quad(around(uFew + 1 + j)); if (int(q.z) - uFew - uEdges >= uUp) continue; vec3 x = fresh(q.y), c = fresh(q.z); n += cross(c - p, fresh(q.w) - x); e += x; f += c; m++; }
    n = facing(n); if (m > 2.) deep = dot(p - (m * m * p + 4. * e + f) / (m * (m + 5.)), n);
  } else if (i < uFew + uEdges) {
    uvec4 q = edge(i - uFew); p = fresh(uint(i)); f = 4. * (soft(q.x) + soft(q.y)); beside(q.z, uint(i), p, n, f); bool both = int(q.w) < uUp; if (both) beside(q.w, uint(i), p, n, f); n = facing(n); if (both) deep = dot(p - (16. * p + f) / 36., n);
  } else {
    p = fresh(uint(i)); int c, k = face(uint(i - uFew - uEdges), c); m = float(c); for (int j = 0; j < c; j++) { uvec4 q = quad(k + j); vec3 v = soft(q.x), x = fresh(q.y); n += cross(p - v, fresh(q.w) - x); e += x; f += v; } n = facing(n); deep = dot(p - (m * m * p + 4. * e + f) / (m * (m + 5.)), n);
  }
  vOne = uvec4(floatBitsToUint(p), folded(n, deep)); gl_Position = onto(spot(i), uSize); gl_PointSize = 1.;
}`;
/** (its small faces come in bundles: where in a face this is, which one of its bundle, and in how many steps each way; and from which face to which the bundle goes) */
const PACK = /* glsl */ `
uniform highp usampler2D uForm; in vec4 at; in uvec2 from; uint which;`;
/** One of its small faces is as flat as its four corners are, if it is seen from afar. The nearer it comes and the sharper it is seen, the more it is bent: between two corners it rises over the straight line as it must to leave them both the way they face. This is worked out once for a picture, and kept */
const BEND_V = HEAD + NET + FOLD + PACK + /* glsl */ `
uniform vec3 uEye, uBack, uSharp; uniform vec2 uBend, uSize; flat out uvec4 vOne;                          // (which way is out of the picture; how many points there are to a unit that is one unit away, where it is sharp, and how fast it blurs from there)
uvec4 Q; vec3 C[4], F[4]; float B[4];
vec3 rise(int i, int j, float t) { vec3 d = C[j] - C[i]; float u = 1. - t; return (B[i] + B[j]) * .5 * u * t * (t * dot(d, F[j]) * F[j] - u * dot(d, F[i]) * F[i]); }
// (two faces go along the edge they share from the same end, so that they come by the very same points)
vec3 along(int i, int j, float k) { if (Q[i] > Q[j]) { int h = i; i = j; j = h; k = at.w - k; } float t = k / at.w; return mix(C[i], C[j], t) + rise(i, j, t); }
void main() {
  gl_Position = onto(spot(gl_InstanceID * ${BUNDLE} * int((at.w + 1.) * (at.w + 1.)) + gl_VertexID), uSize); gl_PointSize = 1.; which = from.x + uint(at.z); if (which >= from.y) { vOne = uvec4(0u); return; } Q = quad(int(which));
  for (int i = 0; i < 4; i++) {
    uvec4 t = texelFetch(uForm, spot(int(Q[i])), 0); float deep; F[i] = unfolded(t.w, deep); C[i] = uintBitsToFloat(t.xyz);
    float z = max(dot(uEye - C[i], uBack), .01), s = uSharp.x / z; B[i] = smoothstep(uBend.x, uBend.y, s / (1. + s * uSharp.z * abs(z - uSharp.y))); C[i] -= F[i] * deep * B[i];
  }
  bool side = at.x == 0. || at.x == at.w; ivec4 w = side ? ivec4(0, 3, 1, 2) : ivec4(0, 1, 3, 2); vec2 k = side ? at.yx : at.xy, q = k / at.w; vec3 n = normalize(mix(mix(F[w.x], F[w.y], q.x), mix(F[w.z], F[w.w], q.x), q.y));
  vOne = uvec4(floatBitsToUint(mix(along(w.x, w.y, k.x), along(w.z, w.w, k.x), q.y) + mix(rise(w.x, w.z, q.y), rise(w.y, w.w, q.y), q.x)), folded(n, 0.));
}`;
const THERE = SPOT + FOLD + WHERE + PACK + /* glsl */ `
uniform highp usampler2D uQuad, uBent;
vec3 there(out vec3 n) {
  which = from.x + uint(at.z); n = vec3(0.); if (which >= from.y) return n; uvec4 t; float deep;
  if (at.w > 1.5) t = texelFetch(uBent, spot(gl_InstanceID * ${BUNDLE} * int((at.w + 1.) * (at.w + 1.)) + gl_VertexID), 0); else { uvec4 q = texelFetch(uQuad, spot(int(which)), 0); t = texelFetch(uForm, spot(int(q[at.y > .5 ? (at.x > .5 ? 2 : 3) : (at.x > .5 ? 1 : 0)])), 0); }
  n = unfolded(t.w, deep); return uintBitsToFloat(t.xyz);
}`;
/** (How long ago a place was laid is known at the old corners, and between them as its light is: see BONE_F) */
const BONE_PLACE_V = HEAD + THERE + /* glsl */ `
uniform highp usampler2D uFace; uniform sampler2D uBy; uniform vec2 uGrid; uniform int uFew, uEdges; uniform float uCut; out float vSince; centroid out float vThere;
float old(int k) { return texelFetch(uBy, spot(int(texelFetch(uQuad, spot(k), 0).x)) + ivec2(0, 4 * int(uGrid.y)), 0).y; }
void main() {
  vec3 m; gl_Position = where(there(m)); vSince = vThere = 1.; if (uCut <= 0. || which >= from.y) return;
  int i = int(which); uint w = texelFetch(uFace, spot(int(texelFetch(uQuad, spot(i), 0).z) - uFew - uEdges), 0).r; int n = 3 + int(w & 1u), k = int(w >> 1), j = i - k; vec2 a = at.xy / at.w; float all = a.x * a.y / float(n), l = a.x * (1. - a.y) * .5, r = (1. - a.x) * a.y * .5;
  float y = old(i) * ((1. - a.x) * (1. - a.y) + l + r + all) + old(k + (j + 1) % n) * (l + all) + old(k + (j + n - 1) % n) * (r + all) + (n > 3 ? old(k + (j + 2) % n) * all : 0.); vSince = vThere = ${since('y')};
}`;
/** Where a wall ends that is still being laid it is cut off, as softly as any other edge in the picture: of the parts of a point as many are there as lie on the near side of that line */
const EDGE_F = /* glsl */ `precision highp float; in float vSince; centroid in float vThere; out vec4 colour; void main() { colour = vec4(0., 0., 0., clamp(vThere / clamp(fwidth(vSince), 1e-5, .3) + .5, 0., 1.)); }`; // (from the side a face goes on by days from one point to the next: it is there or not all the same)
const BONE_V = HEAD + THERE + /* glsl */ `
centroid out vec3 vP, vN; centroid out vec2 vAt; flat out uint vWhich; out vec3 vWay;
void main() { vP = there(vN); vWay = vN; gl_Position = where(vP); vAt = at.xy / at.w; vWhich = which; }`;
/** Light is known at the old corners, and at a new one it is the mean of those that it lies between. (It is asked for by each point of the picture: a corner that carried all of it along would be far too heavy) */
const BONE_F = HEAD + NET + THROUGH + STUFF + LAMP + /* glsl */ `
uniform sampler2D uRoomAt, uBy; uniform vec2 uGrid; centroid in vec3 vP, vN; centroid in vec2 vAt; flat in uint vWhich; out vec4 colour; vec3 room = vec3(0.); vec4 kind = vec4(0.), by[4];
void add(uint v, float w) { ivec2 q = spot(int(v)); int t = int(uGrid.y); room += texelFetch(uRoomAt, q, 0).rgb * w; kind += texelFetch(uBy, q + ivec2(0, 4 * t), 0) * w; for (int i = 0; i < 4; i++) by[i] += texelFetch(uBy, q + ivec2(0, i * t), 0) * w; }
void main() {
  uvec4 q = quad(int(vWhich)); int n, k = face(q.z - uint(uFew + uEdges), n), j = int(vWhich) - k; vec2 a = clamp(vAt, 0., 1.); float all = a.x * a.y / float(n), l = a.x * (1. - a.y) * .5, r = (1. - a.x) * a.y * .5; for (int i = 0; i < 4; i++) by[i] = vec4(0.);
  add(q.x, (1. - a.x) * (1. - a.y) + l + r + all); add(quad(k + (j + 1) % n).x, l + all); add(quad(k + (j + n - 1) % n).x, r + all); if (n > 3) add(quad(k + (j + 2) % n).x, all);
  vec3 V = normalize(uEye - vP), N = normalize(vN), L; float v = turned(), wide; sized(vP); if (dot(N, V) < 0.) N = -N;
  kind.y = max(kind.y, 0.); Bone s = boneOf(vP, N, V, kind); vec3 sum = boneRoom(s, room * uFair.w) + s.own;
  for (int i = 0; i < 4; i++) { vec3 E = lampOf(i, vP, L, wide); sum += min(boneLit(s, V, L, E * by[i].rgb * uFair[i], by[i].a, wide + v), vec3(uMost[i])); }
  colour = vec4(sum * s.seen, s.seen);
}`;
/** From afar a thread is hardly wider than a point of the picture, and there is nothing in it to be rounded: then its own corners are drawn, with what they carry, and nothing is worked out beforehand. (They lie on the rounded thread, and the straight lines between them inside of it: so it is drawn a little stouter) */
const AFAR = 640, /** and two columns of a sheet may be so many points apart, before there has to be another between them */ CLOSE = 5, STOUT = '.00055';
const PLAIN_PLACE_V = HEAD + GIVEN + WHERE + /* glsl */ `
uniform float uCut; out float vSince; centroid out float vThere; void main() { gl_Position = where(position + normalize(normal) * ${STOUT}); vSince = vThere = uCut > 0. ? ${since('kind.y')} : 1.; }`;
const PLAIN_V = HEAD + GIVEN + SPOT + WHERE + /* glsl */ `
uniform sampler2D uRoomAt, uBy; uniform vec2 uGrid; centroid out vec3 vP, vN; centroid out vec4 vK, vBy[4]; centroid out vec3 vRoom; out vec3 vWay;
void main() { vP = position + normalize(normal) * ${STOUT}; gl_Position = where(vP); vN = vWay = normal; vK = kind; ivec2 at = spot(gl_VertexID); vRoom = texelFetch(uRoomAt, at, 0).rgb; for (int i = 0; i < 4; i++) vBy[i] = texelFetch(uBy, at + ivec2(0, i * int(uGrid.y)), 0); }`;
const PLAIN_F = HEAD + THROUGH + STUFF + LAMP + /* glsl */ `
centroid in vec3 vP, vN; centroid in vec4 vK, vBy[4]; centroid in vec3 vRoom; out vec4 colour;
void main() {
  vec3 V = normalize(uEye - vP), N = normalize(vN), L; float v = turned(), wide; sized(vP); if (dot(N, V) < 0.) N = -N;
  Bone s = boneOf(vP, N, V, vec4(vK.x, max(vK.y, 0.), vK.zw)); vec3 sum = boneRoom(s, vRoom * uFair.w) + s.own;
  for (int i = 0; i < 4; i++) { vec3 E = lampOf(i, vP, L, wide); sum += min(boneLit(s, V, L, E * vBy[i].rgb * uFair[i], vBy[i].a, wide + v), vec3(uMost[i])); }
  colour = vec4(sum * s.seen, s.seen);
}`;
const FLESH_F = HEAD + THROUGH + STUFF + LAMP + /* glsl */ `
centroid in vec3 vP, vN, vRest; centroid in vec4 vK, vBy[4]; centroid in vec3 vRoom; out vec4 colour;
void main() {
  vec3 V = normalize(uEye - vP), N = normalize(vN), L; float v = turned(), wide; sized(vP); if (dot(N, V) < 0.) N = -N;
  Flesh s = fleshOf(vRest, N, V, vK); /* (its grain lies fast in it, however it breathes) */ vec3 sum = fleshRoom(s, vRoom * uFair.w) + s.own;
  for (int i = 0; i < 4; i++) { vec3 E = lampOf(i, vP, L, wide); E *= uFair[i]; sum += min(fleshLit(s, V, L, E * vBy[i].rgb, E * vBy[i].rgb, E * vBy[i].a * uMuch[i].z, wide + v), vec3(uMost[i])); }
  colour = vec4(sum * s.seen, s.seen);
}`;
const FILM_V = HEAD + GIVEN + WHERE + /* glsl */ `
centroid out vec3 vP, vN; centroid out vec4 vK; out vec3 vWay; void main() { gl_Position = where(position); vP = position; vN = vWay = normal; vK = kind; }`;
const FILM_F = HEAD + STUFF + LAMP + /* glsl */ `
centroid in vec3 vP, vN; centroid in vec4 vK; out vec4 colour;
void main() {
  vec3 V = normalize(uEye - vP), N = normalize(vN), L, sum = vec3(0.); float v = turned(), wide; sized(vP); if (dot(N, V) < 0.) N = -N; float a = filmOf(N, V, vK.x);
  for (int i = 0; i < 4; i++) { vec3 E = lampOf(i, vP, L, wide); sum += min(filmLit(N, V, L, E * .7, 1., a, vK.x, wide + v), vec3(uMost[i])); }
  colour = vec4(sum, a);
}`;

/** The sacs. Those that look away from the eye are drawn before all of the body and the others after all of it, and of each the far wall before the near one */
const SACK_V = HEAD + GIVEN + SPOT + WHERE + /* glsl */ `
uniform sampler2D uRoomAt, uBy; uniform vec2 uGrid; uniform vec3 uEye; uniform float uSide; centroid out vec3 vP, vN; centroid out vec4 vK, vBy[4]; centroid out vec3 vRoom; out vec2 vUnder, vFoot; out vec3 vWay;
void main() {
  Sac s = sacOf(int(at.w + .5)); bool none = s.there <= 0. || dot(s.n, uEye - s.c) * uSide < 0.; float glass = clamp(s.there - 2., 0., 1.);
#ifdef UNDER
  vUnder = vec2(mix(1., smoothstep(.25, .65, dot(normalize(s.n + 1e-6), normalize(uEye - s.c))), glass), glass); none = none || s.there < 1.5;
#else
  vUnder = vec2(uSide < 0. ? 1. - glass : 1., 0.); // (what lies under a floor on the far side would be seen from below, through the clear wall)
#endif
  gFoot = vec2(0.); if (!none && vUnder.x > 0.) none = !laid(); else none = true; vFoot = gFoot; // (each of them is seen in one or two of these six turns at most: only there is its shape worked out)
  if (none) { gl_Position = vec4(2., 2., 2., 1.); vP = vN = vWay = vec3(1.); vK = vec4(0.); vRoom = vec3(0.); for (int i = 0; i < 4; i++) vBy[i] = vec4(0.); return; }
  vP = position; gl_Position = where(vP); vN = vWay = normal; vK = kind; ivec2 me = spot(gl_VertexID); vRoom = texelFetch(uRoomAt, me, 0).rgb; for (int i = 0; i < 4; i++) vBy[i] = texelFetch(uBy, me + ivec2(0, i * int(uGrid.y)), 0); }`;
const SACK_F = HEAD + STUFF + LAMP + SAC_STUFF + /* glsl */ `
centroid in vec3 vP, vN; centroid in vec4 vK, vBy[4]; centroid in vec3 vRoom; in vec2 vUnder, vFoot; out vec4 colour;
void main() {
  float there = vUnder.x * footOf(vK.x, vFoot);
#ifdef UNDER
  there *= mix(1., smoothstep(.40, .85, floor(vK.z) / 15.), vUnder.y); // (as long as it is flat there is nothing to be seen of it but a disc, and from the side no more than a block)
#endif
  if (there < .004) { colour = vec4(0.); return; }
  vec3 V = normalize(uEye - vP), N = normalize(vN), L; float v = turned(), wide; sized(vP); Sack s = sackOf(vP, N, V, vK); vec3 Rf = reflect(-V, s.N), sum = s.own + s.c / PI * vRoom * (s.wall + .5 * s.full * mix(.72, .20, s.clear)) * uDay;
  for (int i = 0; i < 4; i++) { vec3 E = lampOf(i, vP, L, wide), face = uTint[i] * uMuch[i].x / (PI * PI * uMuch[i].y * uMuch[i].y) * pane(vP, Rf, uAt[i], uAim[i], uMuch[i].y); sum += min(sackLit(s, V, L, E * vBy[i].rgb, E * vBy[i].a * uMuch[i].z, face * vBy[i].a, wide + v), vec3(uMost[i])); }
  colour = vec4(sum, sackSeen(s)) * there;
}`;

/** The threads. What of them lies beyond the middle of the body is drawn before all of it, and the rest after. Then they are put down once more, only as to how deep they are, for the lens */
const FINE_V = HEAD + GIVEN + SPOT + WHERE + /* glsl */ `
uniform sampler2D uRoomAt, uBy; uniform vec2 uGrid; uniform vec3 uEye, uBack, uSharp; centroid out vec3 vP, vN; centroid out vec4 vK, vBy[4]; centroid out vec3 vRoom; centroid out vec3 vTurn; flat out vec3 vLight; out vec3 vWay; out float vAlong;
void main() {
  gSee = vec4(uBack, dot(uEye, uBack)); gLens = vec2(uSharp.y, 2. * uSharp.z); vTurn = vec3(1., 0., 0.); int i = int(at.z + .5); if (!laidAs(1.1 * distance(uEye, node(i, 10, 0).xyz) / uSharp.x)) { gl_Position = vec4(2., 2., 2., 1.); vP = vN = vWay = vec3(1.); vAlong = 0.; vK = vec4(0.); vRoom = vLight = vec3(0.); for (int i = 0; i < 4; i++) vBy[i] = vec4(0.); return; }
  vP = position; gl_Position = where(vP); vN = vWay = normal; vK = kind; vAlong = kind.x; vTurn = vec3(gTurn, gBlur); vLight = vec3(gLong, node(i, 1, 2).zw); ivec2 me = spot(gl_VertexID); vRoom = texelFetch(uRoomAt, me, 0).rgb; for (int i = 0; i < 4; i++) vBy[i] = texelFetch(uBy, me + ivec2(0, i * int(uGrid.y)), 0); }`;
const FINE_F = HEAD + STUFF + LAMP + THREAD_STUFF + /* glsl */ `
uniform vec3 uMid; uniform float uSide; in float vAlong; centroid in vec3 vP, vN; centroid in vec4 vK, vBy[4]; centroid in vec3 vRoom; centroid in vec3 vTurn; flat in vec3 vLight; out vec4 colour;
void main() {
  if (dot(vP - uMid, uBack) * uSide < 0.) discard; vec3 V = normalize(uEye - vP), N = normalize(vN), L; float v = turned(), wide; sized(vP); lensed = vTurn.z; Fine s = fineOf(vP, N, V, vK, vTurn.xy, vLight.x, vLight.y, vLight.z, fwidth(vAlong) * vLight.x); if (uSide == 0.) { if (s.seen < .12 || vTurn.z * uSharp.x > .6 * dot(uEye - vP, uBack)) discard; colour = vec4(0.); return; } vec3 sum = s.own + s.c / PI * vRoom * s.seen * uDay;
  for (int i = 0; i < 4; i++) { vec3 E = lampOf(i, vP, L, wide); sum += min(fineLit(s, V, L, E * vBy[i].rgb, E * vBy[i].a * uMuch[i].z, wide + v), vec3(uMost[i])); }
  colour = vec4(sum, s.seen);
}`;

/** The sheets. They are put down in small patches, the furthest first, once the bone is there: what of them is nearer than that is laid over it, and what is behind it under it. Then they are put down once more, only as to how deep they are, for the lens */
const WEBS_V = HEAD + GIVEN + SPOT + WHERE + WEB_LIGHT + /* glsl */ `
uniform sampler2D uRoomAt, uBy; uniform vec2 uGrid; centroid out vec3 vP, vN; centroid out vec4 vWeb, vOn, vOut, vBy[4]; centroid out vec3 vRoom, vRest; centroid out vec2 vEdge; out vec3 vWay;
void main() {
  vRoom = vec3(0.); for (int i = 0; i < 4; i++) vBy[i] = vec4(0.); if (!laid()) { gl_Position = vec4(2., 2., 2., 1.); vP = vN = vRest = vWay = vec3(1.); vWeb = vOn = vOut = vec4(0.); vEdge = vec2(0.); return; }
  vP = position; gl_Position = where(vP); vN = vWay = normal; vWeb = gWeb; vEdge = gEdge; vOn = gOn; vOut = gOut; vRest = gRest; ivec4 q; vec4 much; lights(q, much);
  for (int k = 0; k < 4; k++) { ivec2 me = spot(q[k]); vRoom += much[k] * texelFetch(uRoomAt, me, 0).rgb; for (int i = 0; i < 4; i++) vBy[i] += much[k] * texelFetch(uBy, me + ivec2(0, i * int(uGrid.y)), 0); } }`;
const WEBS_F = HEAD + STUFF + LAMP + WEB_STUFF + /* glsl */ `
centroid in vec3 vP, vN; centroid in vec4 vWeb, vOn, vOut, vBy[4]; centroid in vec3 vRoom, vRest; centroid in vec2 vEdge; out vec4 colour;
void main() {
  vec3 V = normalize(uEye - vP), N = normalize(vN), L; float v = turned(), wide; sized(vP); if (dot(N, V) < 0.) N = -N; Web s = webOf(vP, vRest, N, V, vWeb, vEdge, vOn, vOut); vec3 sum = webRoom(s, vRoom) + s.own;
  for (int i = 0; i < 4; i++) { vec3 E = lampOf(i, vP, L, wide); sum += min(webLit(s, V, L, E * vBy[i].rgb, E * vBy[i].a * mix(1., uMuch[i].z, .5), wide + v), vec3(uMost[i])); }
  colour = vec4(sum * s.seen, s.seen);
}`;
const WEBS_PLACE_V = HEAD + GIVEN + WHERE + /* glsl */ `
void main() { gl_Position = laid() ? where(position) : vec4(2., 2., 2., 1.); }`;
/** one patch, to be put down over and over: `of` says which piece of which sheet each of them is. After its faces come those that it is drawn with from afar, with every other step only (and every other column, if `even`): there they would be hardly larger than a point of the picture. And then those for when it is near: with a column midway between every two */
export function patched(of: Float32Array, even = false, coarse = 0): THREE.InstancedBufferGeometry {
  const [a, b] = PATCH, g = new THREE.InstancedBufferGeometry(), step: number[] = [], index: number[] = []; for (let y = 0; y <= b; y++) for (let x = 0; x <= a; x++) step.push(x, y); const own = step.length / 2; for (let y = 0; y <= b; y++) for (let x = 0; x <= 2 * a; x++) step.push(x / 2, y);
  const faces = (dx: number, dy: number, first = 0, a_: number = a): [number, number] => { const from = index.length; for (let y = 0; y < b; y += dy) for (let x = 0; x < a_; x += dx) { const v = first + y * (a_ + 1) + x, w = v + dy * (a_ + 1); index.push(v, v + dx, w + dx, v, w + dx, w); } return [from, index.length - from]; }; g.userData = { near: faces(1, 1), afar: faces(even ? 2 : 1, 2), close: faces(1, 1, own, 2 * a), coarse, as: 'near' }; g.setDrawRange(...(g.userData.near as [number, number]));
  g.setAttribute('step_', new THREE.Float32BufferAttribute(step, 2)); g.setIndex(index); g.setAttribute('patch_', new THREE.InstancedBufferAttribute(of.slice(), 4).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = of.length / 4; return g;
}

/** a layer that it has grown through: a thin glass, of which hardly more can be seen than its rim. It comes when its day has gone by */
const LAYER_V = HEAD + WHERE + /* glsl */ `
in vec3 position, normal; centroid out vec3 vP, vN; void main() { gl_Position = where(position); vP = position; vN = normal; }`;
const LAYER_F = HEAD + /* glsl */ `
uniform vec3 uEye, uTone; uniform float uXray, uThere; centroid in vec3 vP, vN; out vec4 colour;
void main() { float e = 1. - abs(dot(normalize(vN), normalize(uEye - vP))); colour = vec4(uTone * (.012 + .11 * e * e + .34 * e * e * e * e * e) * uXray * uThere, 0.); }`;
const SHEET_V = /* glsl */ `precision highp float; in vec3 position; void main() { gl_Position = vec4(position.xy, 0., 1.); }`;
const LENS = /* glsl */ `
precision highp float; precision highp sampler2D; uniform sampler2D uDepth; uniform vec4 uLensOf;   // near, far, where it is sharp, and by how many points something is spread that is twice as far as that
float deep(vec2 q) { float z = textureLod(uDepth, q, 0.).r; return z >= 1. ? 1e4 : uLensOf.x * uLensOf.y / (uLensOf.y - z * (uLensOf.y - uLensOf.x)); }
float spread(float z) { return z > 9e3 ? 0. : uLensOf.w * abs(z - uLensOf.z) / z; }`;
/** how far anything is spread near here: the picture is looked at in squares of eight points */
const NEAR_F = LENS + /* glsl */ `
uniform vec2 uSize; out vec4 colour;
void main() { vec2 q = floor(gl_FragCoord.xy) * 8.; float m = 0.; for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) m = max(m, spread(deep((q + vec2(x, y) * 2. + 1.) / uSize))); colour = vec4(m, 0., 0., 1.); }`;
const WIDE_F = /* glsl */ `precision highp float; precision highp sampler2D; uniform sampler2D uSpread; out vec4 colour;
void main() { ivec2 q = ivec2(gl_FragCoord.xy), e = textureSize(uSpread, 0) - 1; float m = 0.; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { float s = texelFetch(uSpread, clamp(q + ivec2(x, y), ivec2(0), e), 0).r; if (s + 1.5 > (length(vec2(x, y)) - 1.42) * 8.) m = max(m, s); } colour = vec4(m, 0., 0., 1.); }`;
/** what is bright shines a little beyond its edges: the picture an eighth as large, with only its light that is left when some is taken off; and that spread, once across and once up */
const LIT_F = /* glsl */ `precision highp float; precision highp sampler2D; uniform sampler2D uPicture; uniform vec2 uSize; out vec4 colour;
void main() { vec2 q = floor(gl_FragCoord.xy) * 8.; vec3 s = vec3(0.); for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) s += min(textureLod(uPicture, (q + vec2(x, y) * 2. + 1.) / uSize, 0.).rgb, 4.); colour = vec4(s / 16., 1.); }`;
const SHINE_F = /* glsl */ `precision highp float; precision highp sampler2D; uniform sampler2D uPicture; uniform vec2 uStep; out vec4 colour;
void main() { vec2 e = 1. / vec2(textureSize(uPicture, 0)); vec3 s = vec3(0.); float n = 0.; for (int i = -9; i <= 9; i++) { float w = exp(-float(i * i) / 26.) + .22 * exp(-float(i * i) / 160.); s += textureLod(uPicture, gl_FragCoord.xy * e + float(i) * uStep * e, 0.).rgb * w; n += w; } colour = vec4(s / n, 1.); }`;
/** what is nearer than a point and out of focus is laid over it, as much as it covers there; and what is as far or further is spread no further than the point itself is */
const FOCUS_F = LENS + /* glsl */ `
uniform sampler2D uPicture, uSpread; uniform vec2 uSize; out vec4 colour; const int N = 28;
void main() {
  vec2 q = gl_FragCoord.xy / uSize; float R = texture(uSpread, q).r; vec4 own = texture(uPicture, q); if (R < .6) { colour = own; return; }
  float z0 = deep(q), s0 = max(spread(z0), .5), front = 0., n = 1., part = R * R / float(N); vec3 before = vec3(0.), here = own.rgb;
  for (int i = 0; i < N; i++) {
    float r = sqrt((float(i) + .5) / float(N)) * R, a = float(i) * 2.399963; vec2 p = q + vec2(cos(a), sin(a)) * r / uSize; float z = deep(p), s = spread(z); vec3 c = textureLod(uPicture, p, 0.).rgb;
    if (z < z0 - .03) { float w = clamp(s + .5 - r, 0., 1.) * min(part / max(s * s, .25), 1.); before += c * w; front += w; }
    else { float w = clamp(min(s > 0. ? s : s0, s0) + .5 - r, 0., 1.); here += c * w; n += w; }
  }
  float k = min(front, 1.); colour = vec4(before * (k / max(front, 1e-4)) + (1. - k) * here / n, 1.);
}`;

type Kind = 'bone' | 'flesh' | 'film' | 'sac' | 'thread' | 'web';
const OUT = { sac: 'SAC', thread: 'THREAD', web: 'WEB' } as Partial<Record<Kind, string>>;
type Own = Record<string, { value: any }>;
/** what it takes to round a skeleton: the lists of what touches what, where its corners stand once it is rounded, and how those are found; and which of its faces are drawn, in how many steps */
interface Net { round: Round; faces: number; stale: boolean; lists: THREE.Texture[]; old: THREE.WebGLRenderTarget; fresh: THREE.WebGLRenderTarget; form: THREE.WebGLRenderTarget; passes: [THREE.Points, THREE.WebGLRenderTarget][]; /** what is bent, worked out for this picture */ bend: THREE.Points; bent: THREE.WebGLRenderTarget; /** all of its faces; and those in the picture, the plain ones and the bent */ all: Pack; some: [Pack, Pack]; /** what was found of each run: 0 it is outside, 1 it is plain, 2 bent */ on: Uint8Array; many: [number, number]; upTo: number; steps: number }
/** faces in bundles, and the shapes they are drawn in, by the number of steps (and less than none for the mere points of them) */
interface Pack { from: THREE.InstancedBufferAttribute; bundles: number; shapes: Map<number, THREE.InstancedBufferGeometry> }
interface Part { being: Being; of: THREE.Mesh; as: Kind; few: number; /** whether it is given at three times */ times: boolean; /** where the runs of its faces have their middles just now, where that cannot be read from its corners */ mids?: Float32Array; /** what is drawn of it, in its order; and of a skeleton once more, for what is bent */ drawn: THREE.Mesh[]; bent: THREE.Mesh[]; /** and as it is drawn from afar */ plain: THREE.Mesh[]; afar: boolean; /** as it is seen from the side of a lamp: plainly */ cast: THREE.Mesh; net?: Net; bank?: THREE.WebGLArrayRenderTarget; room?: THREE.WebGLRenderTarget; by?: THREE.WebGLRenderTarget; ask?: THREE.Points; four?: THREE.Points; own: Own; stale: Set<number>; roomStale: boolean; /** it is only asked once more, as it has moved a little: that can be done by and by */ again: boolean; /** it has changed while they went round it: so they have to go round once more */ more: boolean; /** what it is asked with how light comes to it, where that is not what the others are asked with */ asks?: THREE.RawShaderMaterial; /** of sheets: the pieces they are put down in, and what says how they are just now */ webs?: { of: Webs; soft: Soft; shape: THREE.InstancedBufferGeometry; order: Uint32Array; keys: Uint16Array } }
/** a number between nothing and that */ const clampTo = (v: number, most: number) => Math.min(most, Math.max(0, v));
const over = { transparent: true, depthWrite: false, depthFunc: THREE.EqualDepth, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;

/** what of it is drawn when: its far bone, its far flesh, what is near of both; and between those how deep the picture is is forgotten (see `forget`) */
const FORGET = [[0, 0], [20, 0], [30, 1]] as const, EACH = 100, PLACED = 30.5, LAYER = 25;
/** What goes in and out of others, as a net between two of them does (knit.ts), is drawn after them; and whatever of it lies behind their near side is left out, its far side too. How deep that is has been put down before */
const among = (f: string) => f.replace('void main() {', 'uniform highp sampler2D uOthers; void main() { if (gl_FragCoord.z > texelFetch(uOthers, ivec2(gl_FragCoord.xy), 0).r + .0008) discard;');
/** One body of those in the picture. All that is said of it (its corners, the light that comes to them, its lamps) is said as it lies in itself; and it stands in the room at a place, turned some way, and so large. That can change at any moment, and nothing has to be asked again */
export class Being {
  /** the ball it fits in, in itself: its lamps stand about that */ centre = new THREE.Vector3(); radius = 1.4;
  /** what of it stands at its place in the room, and turns there; where that place is, which way round it stands, and how large */ pivot = new THREE.Vector3(); at = new THREE.Vector3(); readonly way = new THREE.Quaternion(); size = 1;
  readonly u: Record<string, { value: any }>; parts: Part[] = []; turn = 0; shown = true; /** how far from the eye it is, and which of them it is from the furthest on */ far = 0; rank = -1; /** nothing is known of its lamps yet */ fresh = true; /** it goes in and out of the others */ amid = false; /** the layers it has grown through, and the day of each */ layers: { mesh: THREE.Mesh; day: number }[] = []; /** its skin alone, as long as there is nothing more of it (see `bud`) */ bud: THREE.Mesh | null = null;
  constructor(shared: Record<string, { value: any }>, tune: Record<string, { value: unknown }>) {
    const v = () => new THREE.Vector3(), four = <T>(f: () => T) => [0, 1, 2, 3].map(f);
    this.u = { ...shared, ...(tune as Record<string, { value: any }>), uView: { value: new THREE.Matrix4() }, uEye: { value: v() }, uMid: { value: v() }, uBack: { value: v() }, uSharp: { value: v() }, uAt: { value: four(v) }, uAim: { value: four(v) }, uMuch: { value: four(v) }, uNear: { value: new Int32Array(4 * OF) }, uSky: { value: new THREE.Vector3(0, 1, 0) }, uStir: { value: new THREE.Vector4() }, uToward: { value: new THREE.Vector3(0, 1, 0) }, uGuestAt: { value: v() }, uGuest: { value: v() }, uWhen: { value: new THREE.Vector3(1, 0, 0) } };
  }
  /** from itself into the room */ matrix(to = new THREE.Matrix4()) { return to.compose(this.at, this.way, new THREE.Vector3(this.size, this.size, this.size)).multiply(new THREE.Matrix4().makeTranslation(-this.pivot.x, -this.pivot.y, -this.pivot.z)); }
  /** a place in the room as it lies in it, and a way */
  within(p: THREE.Vector3) { return p.sub(this.at).applyQuaternion(this.way.clone().invert()).divideScalar(this.size).add(this.pivot); }
  toward(v: THREE.Vector3) { return v.applyQuaternion(this.way.clone().invert()); }
  /** and a place in it as it lies in the room */ without(p: THREE.Vector3) { return p.sub(this.pivot).multiplyScalar(this.size).applyQuaternion(this.way).add(this.at); }
}

export class Live {
  /** the picture it made last, as light and not yet as the colours of a screen */
  get picture(): THREE.Texture { return this.sharp ? this.ms.texture : this.soft.texture; }
  /** how deep that picture was, and between what: for what is laid over it */ get depth(): THREE.Texture | null { return this.ms?.depthTexture ?? null; } range: [number, number] = [1, 9];
  /** by how much it is smaller than the photograph, where a machine has not the time for all of it */ scale = 1; sharp = false; /** how much nearer than otherwise its bone has to be before it is bent as well as rounded */ coarser = 1;
  readonly beings: Being[] = []; /** the one that is there where nothing is said of more than one */ readonly first: Being; private marks: THREE.Mesh[] = []; private get parts() { return this.beings.flatMap((b) => b.parts); } private scene = new THREE.Scene(); private one = new THREE.Scene(); private none = new THREE.Camera(); private r: THREE.WebGLRenderer;
  /** how much what is bright shines beyond its edges; and that, for whoever finishes the picture */ shine = 0; get shone(): THREE.Texture { return this.lit[0]?.texture; } private lit: THREE.WebGLRenderTarget[] = [];
  private ms!: THREE.WebGLRenderTarget; private soft!: THREE.WebGLRenderTarget; private near8!: THREE.WebGLRenderTarget; private wide8!: THREE.WebGLRenderTarget; private w = 0; private h = 0; /** how deep the others are, for what goes in and out of them */ private others: THREE.WebGLRenderTarget | null = null; private deep: { value: THREE.Texture | null } = { value: null }; private full: [number, number] = [1, 1];
  private u: Record<string, { value: any }>; private shade: { bone: THREE.WebGLRenderTarget; flesh: THREE.WebGLRenderTarget; stuff: THREE.RawShaderMaterial; stuffs: THREE.RawShaderMaterial }; private asks: THREE.RawShaderMaterial; private askt: THREE.RawShaderMaterial; private sheet: THREE.Mesh; private sheets: Record<'near' | 'wide' | 'focus' | 'lit' | 'spread', THREE.RawShaderMaterial>;

  constructor(r: THREE.WebGLRenderer, tune: Record<string, { value: unknown }>, maps: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget], size: number) {
    this.r = r; const raw = (vertexShader: string, fragmentShader: string, uniforms: object, more: object = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms: uniforms as never, side: THREE.DoubleSide, ...more });
    this.u = { uLens: { value: new THREE.Matrix4() }, uBend: { value: new THREE.Vector2(...NEAR) }, uTint: { value: LAMPS.map((l) => new THREE.Vector3(...l.tint)) }, uMost: { value: [2.25, 1.125, 1.125, 1.125] }, uWays: { value: WAYS }, uTight: { value: 9 }, uCloud: { value: clouds(true) } };
    this.shade = { bone: maps[0], flesh: maps[1], stuff: raw(SHADE_V, SHADE_F, { uShade: { value: new THREE.Matrix4() } }, { colorWrite: false }), stuffs: null as never }; this.shade.stuffs = raw(SHADE_V, SHADE_F, { uShade: this.shade.stuff.uniforms.uShade, uWhen: { value: new THREE.Vector3() } }, { colorWrite: false, defines: { TIMES: 1 } });
    this.asks = raw(ASK_V, ASK_F, { uShade: this.shade.stuff.uniforms.uShade, uSpan: { value: 1 }, uTexel: { value: 1 / size }, uBlur: { value: 2.2 }, uBoneShade: { value: maps[0].depthTexture }, uFleshShade: { value: maps[1].depthTexture }, uGrid: { value: new THREE.Vector2() } }, { depthTest: false, depthWrite: false }); this.askt = raw(ASK_V, ASK_F, { ...this.asks.uniforms, uWhen: { value: new THREE.Vector3() } }, { depthTest: false, depthWrite: false, defines: { TIMES: 1 } });
    const plane = new THREE.BufferGeometry(); plane.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const flat = { depthTest: false, depthWrite: false }, lens = { uDepth: { value: null }, uLensOf: { value: new THREE.Vector4() }, uSize: { value: new THREE.Vector2() } };
    this.sheets = { near: raw(SHEET_V, NEAR_F, { ...lens }, flat), wide: raw(SHEET_V, WIDE_F, { uSpread: { value: null } }, flat), focus: raw(SHEET_V, FOCUS_F, { ...lens, uPicture: { value: null }, uSpread: { value: null } }, flat), lit: raw(SHEET_V, LIT_F, { uPicture: { value: null }, uSize: { value: new THREE.Vector2() } }, flat), spread: raw(SHEET_V, SHINE_F, { uPicture: { value: null }, uStep: { value: new THREE.Vector2() } }, flat) }; this.sheet = new THREE.Mesh(plane, this.sheets.near); this.sheet.frustumCulled = false;
    this.first = this.being(tune);
  }
  /** one more body, of colours of its own */
  being(tune: Record<string, { value: unknown }>): Being {
    // (between the far side of its bone, the far side of its flesh, and the near side of them both, how deep the picture is is forgotten)
    const b = new Being(this.u, tune), k = this.beings.push(b) - 1, bare = new THREE.BufferGeometry(); bare.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); bare.setDrawRange(0, 0);
    for (const [order, deep] of FORGET) { const m = new THREE.Mesh(bare, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: PLACE_V, fragmentShader: PLACE_F, uniforms: b.u as never, side: THREE.DoubleSide, transparent: true, colorWrite: false })); m.frustumCulled = false; m.renderOrder = k * EACH + order; m.onBeforeRender = () => this.forget(deep); this.marks.push(m); this.scene.add(m); }
    return b;
  }
  /** and one that is gone */
  leave(b: Being) { this.bud(b, null); this.leaveLayers(b); for (const p of [...b.parts]) this.drop(p.of); this.beings.splice(this.beings.indexOf(b), 1); for (const m of this.marks.splice(this.beings.length * FORGET.length)) { m.removeFromParent(); (m.material as THREE.Material).dispose(); } }
  /** and only the layers it has grown through are let go */ leaveLayers(b: Being) { for (const l of b.layers.splice(0)) { l.mesh.removeFromParent(); l.mesh.geometry.dispose(); (l.mesh.material as THREE.Material).dispose(); } }
  /** the layers a body has grown through are laid into it, to be seen by the X-ray: the oldest are the warmest */
  layer(b: Being, l: { index: Uint32Array; days: number[]; pos: Float32Array[]; nor: Float32Array[] }) {
    const index = new THREE.BufferAttribute(l.index, 1); l.days.forEach((day, i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(l.pos[i], 3)); g.setAttribute('normal', new THREE.BufferAttribute(l.nor[i], 3)); g.setIndex(index);
      const k = i / Math.max(1, l.days.length - 1), own = new THREE.Vector3().copy(b.u.uFire.value).lerp(new THREE.Vector3(0.42, 0.62, 1), 0.15 + 0.85 * k), m = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: LAYER_V, fragmentShader: LAYER_F, uniforms: { ...b.u, uTone: { value: own }, uThere: { value: 0 } } as never, side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }));
      m.frustumCulled = false; m.visible = false; m.renderOrder = Math.max(0, b.rank) * EACH + LAYER; this.scene.add(m); b.layers.push({ mesh: m, day }); });
  }
  /** The skin of a body that is still being grown: a thin glass, as those layers are. `there` says how much of it is seen */
  bud(b: Being, m: { pos: Float32Array; nor: Float32Array; index: Uint16Array | Uint32Array } | null, there = 1) {
    if (!m) { if (b.bud) { b.bud.removeFromParent(); b.bud.geometry.dispose(); (b.bud.material as THREE.Material).dispose(); b.bud = null; } return; }
    if (!b.bud) { b.bud = new THREE.Mesh(undefined, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: LAYER_V, fragmentShader: LAYER_F, uniforms: { ...b.u, uTone: { value: new THREE.Vector3() }, uThere: { value: 0 }, uXray: { value: 1 } } as never, side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); b.bud.frustumCulled = false; b.bud.renderOrder = Math.max(0, b.rank) * EACH + EACH - 1; this.scene.add(b.bud); }
    const g = new THREE.BufferGeometry(), u = (b.bud.material as THREE.RawShaderMaterial).uniforms; g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.nor, 3)); g.setIndex(new THREE.BufferAttribute(m.index, 1)); b.bud.geometry.dispose(); b.bud.geometry = g;
    // (it is pale as its young bone will be, and has a little already of the colour that will live in it)
    u.uTone.value.copy(b.u.uYoung.value).lerp(b.u.uFire.value, 0.14).multiplyScalar(1.6); u.uThere.value = there;
  }
  /** how much is seen of it */ fade(b: Being, there: number) { if (b.bud) (b.bud.material as THREE.RawShaderMaterial).uniforms.uThere.value = there; }
  private forget(deep: number) { const d = this.r.state.buffers.depth, gl = this.r.getContext(); d.setMask(true); d.setClear(deep); gl.clear(gl.DEPTH_BUFFER_BIT); d.setClear(1); }

  /** The first `few` of its corners make the surface, by the index `plain` if it has one; and if it is known what touches what in it (`round`), it is rounded where it is drawn */
  add(of: THREE.Mesh, as: Kind, few = of.geometry.getAttribute('position').count, plain?: Uint32Array, round?: Round, being = this.first, lists: Record<string, THREE.Texture | null> = {}) {
    const own: Own = { ...Object.fromEntries(Object.entries(lists).map(([k, value]) => [k, { value }])), uBank: { value: null }, uRoomAt: { value: null }, uBy: { value: null }, uGrid: { value: new THREE.Vector2() }, uCut: { value: round?.cut ? 1 : 0 } }, all = { ...being.u, ...own }, flat = { depthTest: false, depthWrite: false }, holds = { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }, tall = Math.ceil(few / ACROSS);
    const out = OUT[as] ?? null, times = !out && !of.geometry.getAttribute('position'), make = (vertexShader: string, fragmentShader: string, more: object, uniforms: object = all) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms: uniforms as never, side: THREE.DoubleSide, ...(times || out ? { defines: { [out ?? 'TIMES']: 1 } } : {}), ...more }), points = (g: THREE.BufferGeometry, m: THREE.Material) => { const q = new THREE.Points(g, m); q.frustumCulled = false; return q; };
    const some = <T extends THREE.BufferGeometry>(g: T, names: string[]) => { for (const k of times ? names.flatMap((n) => [0, 1, 2].map((i) => n + i)) : names) g.setAttribute(k, of.geometry.getAttribute(k)); g.setDrawRange(0, few); return g; };
    let shape = (of.userData.shape as THREE.BufferGeometry | undefined) ?? of.geometry; if (plain) { shape = some(new THREE.BufferGeometry(), ['position', 'kind']); shape.setIndex(new THREE.BufferAttribute(plain, 1)); shape.setDrawRange(0, Infinity); }
    const p: Part = { being, of, as, few, times, drawn: [], bent: [], plain: [], afar: false, cast: new THREE.Mesh(shape), own, stale: new Set(), roomStale: true, again: false, more: false }; p.cast.frustumCulled = false; if (round) p.net = this.net(round, own, all, make, points, some, holds);
    const put = (order: number, m: THREE.RawShaderMaterial, only?: THREE.Mesh[]) => { if (being.amid) { m.fragmentShader = among(m.fragmentShader); m.uniforms = { ...m.uniforms, uOthers: this.deep }; } for (const to of only ? [only] : round ? [p.drawn, p.bent] : [p.drawn]) { const d = new THREE.Mesh(shape, m); d.frustumCulled = false; d.userData.order = order; d.renderOrder = Math.max(0, being.rank) * EACH + order; this.scene.add(d); to.push(d); } };
    if (as === 'film') put(40, make(FILM_V, FILM_F, { ...over, depthFunc: THREE.LessDepth }));
    else if (as === 'thread') { const side = { side: THREE.FrontSide }, uniforms = (way: number) => ({ ...all, uSide: { value: way } }); put(0.5, make(FINE_V, FINE_F, { ...over, ...side, depthTest: false }, uniforms(-1))); put(54, make(FINE_V, FINE_F, { ...over, ...side, depthFunc: THREE.LessEqualDepth }, uniforms(1))); put(55, make(FINE_V, FINE_F, { transparent: true, colorWrite: false, depthFunc: THREE.LessEqualDepth, ...side }, uniforms(0))); }
    else if (as === 'web') { const defines = { defines: { WEB: 1, PATCHED: 1 } }; put(56, make(WEBS_V, WEBS_F, { ...over, depthFunc: THREE.LessEqualDepth, ...defines })); put(57, make(WEBS_V, WEBS_F, { ...over, depthFunc: THREE.GreaterDepth, blendSrc: THREE.OneMinusDstAlphaFactor, blendDst: THREE.OneFactor, ...defines })); put(58, make(WEBS_PLACE_V, PLACE_F, { transparent: true, colorWrite: false, depthWrite: true, depthFunc: THREE.LessDepth, ...defines })); }
    else if (as === 'sac') for (const [order, way, side] of [[0.3, -1, THREE.BackSide], [0.4, -1, THREE.FrontSide], [52, 1, THREE.BackSide], [53, 1, THREE.FrontSide]] as const) put(order, make(SACK_V, SACK_F, { ...over, side, depthTest: way > 0, depthFunc: THREE.LessEqualDepth, depthWrite: order === 53 }, { ...all, uSide: { value: way } }));
    // (and those over which a floor still lies are seen through it: they are laid down after it is known where the nearest bone is, and before that is laid over them)
    if (as === 'sac') for (const [order, side] of [[50.3, THREE.BackSide], [50.4, THREE.FrontSide]] as const) put(order, make(SACK_V, SACK_F, { ...over, side, depthFunc: THREE.GreaterDepth, defines: { SAC: 1, UNDER: 1 } }, { ...all, uSide: { value: 1 } }));
    if (as !== 'film' && as !== 'thread' && as !== 'web' && as !== 'sac') {
      // (bone is closed all round: so its furthest surface is always seen from behind, and its nearest from in front. But at the living ends of one that grows, where its threads are only just coming, some of it still lies the wrong way round: so of that both sides are drawn, or there would be holes)
      const flesh = as === 'flesh', side = (k: number) => ({ side: flesh || times ? THREE.DoubleSide : k ? THREE.BackSide : THREE.FrontSide }), ends = { alphaToCoverage: !!round?.cut }, place = (k: number) => make(flesh ? FLESH_PLACE_V : BONE_PLACE_V, flesh ? PLACE_F : EDGE_F, { transparent: true, colorWrite: false, depthWrite: true, depthFunc: k ? THREE.GreaterDepth : THREE.LessDepth, ...side(k), ...ends }), lit = (k: number) => make(flesh ? FLESH_V : BONE_V, flesh ? FLESH_F : BONE_F, { ...over, ...side(k) }, { ...all, uFair: { value: new THREE.Vector4(...FAIR[as][k]) } }), [far, near] = flesh ? [21, 31] : [1, 50];
      put(far, place(1)); put(far + 1, lit(1)); put(near, place(0)); put(near + 1, lit(0)); put(PLACED, place(0)); // (the last of them for when another body stands before it: that is drawn over it, but must know how deep it is)
      if (times && !flesh) { const place = (k: number) => make(PLAIN_PLACE_V, EDGE_F, { transparent: true, colorWrite: false, depthWrite: true, depthFunc: k ? THREE.GreaterDepth : THREE.LessDepth, ...side(k), ...ends }), lit = (k: number) => make(PLAIN_V, PLAIN_F, { ...over, ...side(k) }, { ...all, uFair: { value: new THREE.Vector4(...FAIR.bone[k]) } }); put(far, place(1), p.plain); put(far + 1, lit(1), p.plain); put(near, place(0), p.plain); put(near + 1, lit(0), p.plain); put(PLACED, place(0), p.plain); }
    }
    if (as !== 'film') {
      const flesh = as !== 'bone', rows = flesh ? 4 : 5; p.bank = new THREE.WebGLArrayRenderTarget(ACROSS, tall, SIDES, { ...holds, format: THREE.RGFormat, type: THREE.UnsignedByteType }); p.room = new THREE.WebGLRenderTarget(ACROSS, tall, { ...holds, type: THREE.HalfFloatType }); p.by = new THREE.WebGLRenderTarget(ACROSS, tall * rows, { ...holds, type: THREE.HalfFloatType });
      own.uBank.value = p.bank.texture; own.uRoomAt.value = p.room.texture; own.uBy.value = p.by.texture; own.uGrid.value.set(ACROSS, tall); const names = out ? ['at'] : ['position', 'normal', 'kind'], g4 = some(new THREE.InstancedBufferGeometry(), names); g4.instanceCount = rows;
      p.ask = points(some(new THREE.BufferGeometry(), names), times ? this.askt : this.asks); p.ask.userData.room = make(roomV(flesh, as === 'web'), ROOM_F, flat, { ...all, uTint: { value: new THREE.Vector3(...ROOM.tint).multiplyScalar(ROOM.power * Math.PI) } }); p.four = points(g4, make(byV(flesh), BY_F, flat));
      if (out) p.asks = make(ASK_V, ASK_F, flat, { ...this.asks.uniforms, ...Object.fromEntries(Object.keys(lists).map((k) => [k, own[k]])), uGrid: own.uGrid });
    }
    being.parts.push(p); this.touch(of);
  }
  /** what comes out of a body, its sacs and its threads: how they are is said in `soft` from moment to moment */
  comes(o: Out, soft: Soft, being = this.first): THREE.Mesh<THREE.BufferGeometry, THREE.Material>[] {
    return ([['sac', o.sacs, { uSacs: soft.list }], ['thread', o.threads, { uThreads: soft.ropes }]] as const).map(([as, s, lists]) => { const g = new THREE.BufferGeometry(); g.setAttribute('at', new THREE.BufferAttribute(s.at, 4)); g.setIndex(new THREE.BufferAttribute(s.index, 1)); const m = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(g); m.name = as; m.frustumCulled = false; if (s.many) this.add(m, as, s.at.length / 4, undefined, undefined, being, lists); return m; }).concat(o.webs && soft.sheets ? [this.webs(o.webs, soft, being)] : []);
  }
  /** and its sheets */
  private webs(of: Webs, soft: Soft, being: Being) {
    const g = new THREE.BufferGeometry(), shape = patched(of.patches, of.even, of.coarse), m = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(g), n = of.patches.length / 4; g.setAttribute('at', new THREE.BufferAttribute(of.at, 4)); m.name = 'web'; m.frustumCulled = false; m.userData.shape = shape; g.addEventListener('dispose', () => shape.dispose());
    this.add(m, 'web', of.at.length / 4, undefined, undefined, being, soft.sheets as unknown as Record<string, THREE.Texture>); being.parts[being.parts.length - 1].webs = { of, soft, shape, order: new Uint32Array(n), keys: new Uint16Array(n) }; return m;
  }
  /** the patches of its sheets are put in order, the furthest first; and those that are not there yet are left out */
  private inOrder({ of, soft, shape, order, keys }: NonNullable<Part['webs']>, eye: THREE.Vector3, back: THREE.Vector3) {
    const { patches, mids, days } = of, n = order.length, ends = soft.sheets!.uEnds, day = clampTo(soft.day / (days[1] - days[0] || 1), days.length - 1), o = Math.round(day) * n * 3, KEYS = 1024, many = new Uint32Array(KEYS + 1); let lo = 1e9, hi = -1e9;
    const far = (k: number) => (eye.x - mids[o + k * 3]) * back.x + (eye.y - mids[o + k * 3 + 1]) * back.y + (eye.z - mids[o + k * 3 + 2]) * back.z; for (let k = 0; k < n; k++) { const d = far(k); if (d < lo) lo = d; if (d > hi) hi = d; }
    let here = 0; for (let k = 0; k < n; k++) { if (ends[patches[k * 4 + 2]] < BEGINS) { keys[k] = 65535; continue; } here++; many[(keys[k] = Math.min(KEYS - 1, Math.floor((hi - far(k)) / (hi - lo || 1) * KEYS))) + 1]++; } for (let i = 0; i < KEYS; i++) many[i + 1] += many[i];
    for (let k = 0; k < n; k++) if (keys[k] !== 65535) order[many[keys[k]]++] = k; const a = shape.getAttribute('patch_') as THREE.InstancedBufferAttribute, to = a.array as Float32Array; for (let i = 0; i < here; i++) { const k = order[i] * 4, q = i * 4; to[q] = patches[k]; to[q + 1] = patches[k + 1]; to[q + 2] = patches[k + 2]; to[q + 3] = patches[k + 3]; } a.clearUpdateRanges(); a.addUpdateRange(0, here * 4); a.needsUpdate = true; shape.instanceCount = here;
  }
  /** a skeleton's lists are laid out, and it is said how it is rounded with them */
  private net(round: Round, own: Own, all: Own, make: (v: string, f: string, more: object, uniforms?: object) => THREE.RawShaderMaterial, points: (g: THREE.BufferGeometry, m: THREE.Material) => THREE.Points, some: <T extends THREE.BufferGeometry>(g: T, names: string[]) => T, holds: object): Net {
    const faces = round.quads.length / 4, edges = round.edges.length / 4, corners = round.few + edges + round.faces.length, flat = { depthTest: false, depthWrite: false, blending: THREE.NoBlending }, bits = { ...holds, format: THREE.RGBAIntegerFormat, type: THREE.UnsignedIntType }, lists: THREE.Texture[] = [], rows = (n: number) => Math.ceil(n / ACROSS);
    const list = (name: string, a: Uint32Array, wide: 1 | 4) => { const n = Math.max(1, rows(a.length / wide)), d = new Uint32Array(ACROSS * n * wide); d.set(a); const t = new THREE.DataTexture(d, ACROSS, n, wide > 1 ? THREE.RGBAIntegerFormat : THREE.RedIntegerFormat, THREE.UnsignedIntType); t.needsUpdate = true; lists.push(t); own[name] = { value: t }; };
    list('uEdge', round.edges, 4); list('uFace', round.faces, 1); list('uQuad', round.quads, 4); list('uAround', round.around, 1);
    const old = new THREE.WebGLRenderTarget(ACROSS, rows(round.few), { ...bits, count: 2 }), fresh = new THREE.WebGLRenderTarget(ACROSS, rows(corners - round.few), bits), form = new THREE.WebGLRenderTarget(ACROSS, rows(corners), bits), bent = new THREE.WebGLRenderTarget(ACROSS, 1, bits), size = (t: THREE.WebGLRenderTarget) => ({ ...all, uSize: { value: new THREE.Vector2(t.width, t.height) } });
    for (const [k, value] of Object.entries({ uSoft: old.textures[0], uRaw: old.textures[1], uFresh: fresh.texture, uForm: form.texture, uBent: bent.texture, uFew: round.few, uEdges: edges, uUp: 0 })) own[k] = { value }; Object.assign(all, own);
    this.r.initRenderTarget(bent); // (it is looked into before anything is put there)
    const bare = (n: number) => { const g = new THREE.BufferGeometry(); g.setDrawRange(0, n); return g; }, { from, mid } = round.runs, room = mid.reduce((n, _, i) => n + Math.ceil((from[i + 1] - from[i]) / BUNDLE), 0), pack = (a: Uint32Array, usage: THREE.Usage): Pack => ({ from: new THREE.InstancedBufferAttribute(a, 2).setUsage(usage) as THREE.InstancedBufferAttribute, bundles: a.length / 2, shapes: new Map() });
    return { round, faces, stale: true, lists, old, fresh, form, bend: points(new THREE.BufferGeometry(), make(BEND_V, ONE_F, flat, size(bent))), bent, passes: [[points(some(new THREE.BufferGeometry(), ['position', 'raw']), make(OLD_V, OLD_F, flat)), old], [points(bare(corners - round.few), make(NEW_V, ONE_F, flat, size(fresh))), fresh], [points(bare(corners), make(TURN_V, ONE_F, flat, size(form))), form]],
      all: pack(Uint32Array.from({ length: Math.ceil(faces / BUNDLE) * 2 }, (_, i) => Math.min(faces, ((i + 1) >> 1) * BUNDLE)), THREE.StaticDrawUsage), some: [pack(new Uint32Array(room * 2), THREE.DynamicDrawUsage), pack(new Uint32Array(room * 2), THREE.DynamicDrawUsage)], on: new Uint8Array(mid.length), many: [0, 0], upTo: -1, steps: 1 };
  }
  /** a bundle of small faces, each in so many steps each way */ private grids = new Map<number, [THREE.BufferAttribute, THREE.BufferAttribute]>();
  private shape(p: Pack, steps: number, bundles = p.bundles, bare = false) {
    let g = p.shapes.get(bare ? -steps : steps); if (!g) {
      let grid = this.grids.get(steps); if (!grid) { const at: number[] = [], index: number[] = [], w = steps + 1; for (let k = 0; k < BUNDLE; k++) for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { at.push(x, y, k, steps); if (x < steps && y < steps) { const a = (k * w + y) * w + x; index.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); } } this.grids.set(steps, (grid = [new THREE.BufferAttribute(Uint8Array.from(at), 4), new THREE.BufferAttribute(Uint16Array.from(index), 1)])); }
      g = new THREE.InstancedBufferGeometry(); g.setAttribute('at', grid[0]); if (!bare) g.setIndex(grid[1]); else g.setDrawRange(0, grid[0].count); g.setAttribute('from', p.from); p.shapes.set(bare ? -steps : steps, g);
    }
    g.instanceCount = bundles; return g;
  }
  /** What is to be drawn of a skeleton, seen from there, and how finely. `s` is how many points there are to a unit that is one unit away */
  private finely(p: Part, s: number, sharp: number, blur: number, eye: THREE.Vector3, right: THREE.Vector3, up: THREE.Vector3, back: THREE.Vector3, wide: number, high: number) {
    const net = p.net!, { round, on } = net, { from, mid, reach } = round.runs, all = net.faces; p.own.uUp.value = round.cut ? round.faces.length : all ? round.quads[all * 4 - 2] - round.few - round.edges.length / 4 + 1 : 0; const plain = (g: THREE.BufferGeometry) => { for (const d of p.drawn) d.geometry = g; };
    const near = NEAR[0] * this.coarser; if (s / sharp < near || (p.times && !p.mids)) { plain(this.shape(net.all, 1, Math.ceil(all / BUNDLE))); for (const d of p.bent) d.visible = false; return; }
    // (a run of its faces that lies outside of the picture is left out, and one that would hardly be bent anywhere is left plain)
    const pos = p.times ? null : p.of.geometry.getAttribute('position').array, mids = p.mids, W = Math.hypot(1, wide), H = Math.hypot(1, high); let changed = net.upTo !== all;
    for (let i = 0; i < mid.length && from[i] < all; i++) {
      const from3 = pos ?? mids!, o = (pos ? mid[i] : i) * 3, x = from3[o] - eye.x, y = from3[o + 1] - eye.y, z = from3[o + 2] - eye.z, far = -(x * back.x + y * back.y + z * back.z), r = reach[i]; let is = 0;
      if (far > -r && Math.abs(x * right.x + y * right.y + z * right.z) - far * wide * 1.02 < r * W && Math.abs(x * up.x + y * up.y + z * up.z) - far * high * 1.02 < r * H) { const q = s / Math.max(0.01, far - r); is = q / (1 + q * blur * Math.max(0, Math.abs(far - sharp) - r)) > near ? 2 : 1; }
      if (on[i] !== is) { on[i] = is; changed = true; }
    }
    if (changed) { net.upTo = all; for (const k of [0, 1] as const) { const a = net.some[k].from, to = a.array; let n = 0, m = 0; for (let i = 0; i < mid.length && from[i] < all; i++) if (on[i] === k + 1) for (let f = from[i], z = Math.min(from[i + 1], all); f < z; f += BUNDLE) { to[n++] = f; m += (to[n++] = Math.min(z, f + BUNDLE)) - f; } a.clearUpdateRanges(); a.addUpdateRange(0, n); a.needsUpdate = true; net.many[k] = m; net.some[k].bundles = n / 2; } }
    const steps = Math.max(2, Math.min(Math.ceil(Math.sqrt(s / sharp / 1100 / this.coarser)), Math.floor(Math.sqrt(MOST / 2 / Math.max(1, net.many[1]))))); plain(this.shape(net.some[0], 1));
    net.steps = steps; if (!net.many[1]) { for (const d of p.bent) d.visible = false; return; }
    const g = this.shape(net.some[1], steps), tall = Math.ceil(net.some[1].bundles * BUNDLE * (steps + 1) ** 2 / ACROSS); for (const d of p.bent) d.geometry = g; if (tall > net.bent.height) net.bent.setSize(ACROSS, Math.ceil(tall * 1.25)); net.bend.geometry = this.shape(net.some[1], steps, undefined, true); (net.bend.material as THREE.RawShaderMaterial).uniforms.uSize.value.set(ACROSS, net.bent.height);
  }
  /** What was only there to warm it up is let go, once something real is drawn with the same. (Not what it was drawn with: a body that comes later may have threads, or sheets, where these have none, and the page would have to wait for that in the midst of it all) */
  settle() { for (const m of this.idle.splice(0)) this.drop(m, true); }
  drop(of: THREE.Mesh, ready = false) { const done = (m?: THREE.Material | THREE.Material[]) => { if (!ready) (m as THREE.Material | undefined)?.dispose(); }; for (const b of this.beings) b.parts = b.parts.filter((p) => { if (p.of !== of) return true; for (const d of [...p.drawn, ...p.bent, ...p.plain]) { d.removeFromParent(); done(d.material); } if (p.net) { done(p.net.bend.material); for (const t of [...p.net.lists, p.net.old, p.net.fresh, p.net.form, p.net.bent, ...[p.net.all, ...p.net.some].flatMap((k) => [...k.shapes.values()])]) t.dispose(); for (const [q] of p.net.passes) { q.geometry.dispose(); done(q.material); } } p.bank?.dispose(); p.room?.dispose(); p.by?.dispose(); done(p.ask?.userData.room); done(p.four?.material); done(p.asks); return false; }); }
  /** makes ready what it will draw with, while there is nothing to draw yet: that takes a while, and nobody should see it */
  warm(times = false): Promise<unknown> {
    const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['kind', 4], ['raw', 3]] as const) for (const i of times ? ['0', '1', '2'] : ['']) g.setAttribute(k + i, new THREE.BufferAttribute(new Float32Array(n * 3), n)); g.setAttribute('at', new THREE.BufferAttribute(new Float32Array(12), 4)); const kinds: Kind[] = ['bone', 'flesh', 'film', 'sac', 'thread', 'web'], none = (n: number) => new Uint32Array(n), nothing: Round = { few: 3, edges: none(4), faces: none(1), around: none(4), quads: none(4), runs: { from: none(2), mid: none(1), reach: new Float32Array(1) } }, own = kinds.map((as) => { const m = new THREE.Mesh(g); m.visible = false; if (as === 'web') m.userData.shape = patched(new Float32Array(4)); this.add(m, as, 3, undefined, as === 'bone' ? nothing : undefined, this.first, as === 'sac' ? { uSacs: null } : as === 'thread' ? { uThreads: null } : as === 'web' ? { uLay: null, uLaws: null, uOwns: null, uHoles: null, uBreath: new THREE.Vector4(), uEnds: new Array(PANELS).fill(0) } as never : {}); return m; });
    const all = new THREE.Scene(); all.add(new THREE.Mesh(g, times ? this.shade.stuffs : this.shade.stuff), new THREE.Points(g, times ? this.askt : this.asks), ...this.parts.filter((p) => p.ask).flatMap((p) => [new THREE.Points(g, p.ask!.userData.room), new THREE.Points(g, p.four!.material as THREE.Material), ...(p.asks ? [new THREE.Points(g, p.asks)] : []), ...(p.net ? [p.net.bend, ...p.net.passes.map(([q]) => q)] : []).map((q) => new THREE.Points(g, q.material))]), ...Object.values(this.sheets).map((m) => new THREE.Mesh(g, m)));
    this.r.setRenderTarget(this.ms); const done = Promise.all([readied(this.r, this.scene, this.none), readied(this.r, all, this.none)]); this.r.setRenderTarget(null); this.idle.push(...own); return done;
  }
  /** the lamps have been changed */
  lamps() { LAMPS.forEach((l, i) => { this.u.uTint.value[i].set(...l.tint); }); for (const p of this.parts) if (p.ask) { p.ask.userData.room.uniforms.uTint.value.fromArray(ROOM.tint).multiplyScalar(ROOM.power * Math.PI); p.roomStale = true; } this.light(0); }
  private idle: THREE.Mesh[] = []; private nth = 0;
  /** something stands otherwise than it did: what light comes to them all has to be asked again, a little at a time. And of a skeleton that grows so many faces are there now */
  touch(of: THREE.Mesh, faces?: number) { const b = this.beings.find((b) => b.parts.some((p) => p.of === of)); for (const p of b?.parts ?? []) { if (p.net && p.of === of) { p.net.stale = true; if (faces !== undefined) p.net.faces = faces; } if (p.bank) { for (let k = 0; k < SIDES; k++) p.stale.add(k); p.roomStale = true; p.again = p.more = false; } } }
  /** a body that lies there at three times has gone on between them: so its bone has to be rounded again. And how its light stands is asked again, once all of what was asked last is known */
  went(b: Being) { for (const p of b.parts) { if (p.net) p.net.stale = true; if (!p.bank) continue; if (p.stale.size) p.more = true; else for (let k = 0; k < SIDES; k++) p.stale.add(k); } }
  /** What comes out of a body has moved, and nothing else: so what light comes to that is asked again, once all of what was asked last is known */
  stirred(b: Being = this.first) { for (const p of b.parts) if ((p.as === 'sac' || p.as === 'thread') && !p.stale.size) { p.again = true; for (let k = 0; k < SIDES; k++) p.stale.add(k); } }
  /** so many faces of a skeleton are there (and so many of its corners in triangles); and there the runs of them have their middles */
  up(of: THREE.Mesh, faces: number, many: number, mids: Float32Array) { of.geometry.setDrawRange(0, many); for (const b of this.beings) for (const p of b.parts) if (p.of === of && p.net) { p.net.faces = faces; p.mids = mids; } }
  /** how much is still to be asked */
  get dark(): number { return Math.max(0, ...this.parts.filter((p) => p.of.visible).map((p) => p.stale.size)); }

  /** Asks from so many more sides how the light comes to it. While it changes from moment to moment a few to a picture are enough: they all come round again in no time. And from no more than `few`, where it is only what has moved that asks again */
  light(times: number, being = this.first, room = true, few = times) {
    const r = this.r, seen = being.parts.filter((p) => p.bank && p.of.visible); if (!seen.length) return; const three = seen.some((p) => p.times), stuff = three ? this.shade.stuffs : this.shade.stuff, asks = three ? this.askt : this.asks, u = asks.uniforms, look = new THREE.Matrix4(), box = new THREE.Matrix4(), at = new THREE.Vector3(), up = new THREE.Vector3(), centre = being.centre, R = being.radius * 1.04, D = R * 2; let done = 0, again = 0; if (three) stuff.uniforms.uWhen.value = u.uWhen.value = being.u.uWhen.value;
    for (let i = 0; i < SIDES && done < times; i++) {
      const k = ORDER[being.turn++ % SIDES], asking = seen.filter((p) => p.stale.has(k)); if (!asking.length || (asking.every((p) => p.again) && ++again > few)) continue; done++;
      at.copy(centre).addScaledVector(WAYS[k], D); up.set(0, 1, 0); if (Math.abs(WAYS[k].y) > 0.94) up.set(1, 0, 0); look.lookAt(at, centre, up).setPosition(at).invert(); box.makeOrthographic(-R, R, R, -R, D - R, D + R); (u.uShade.value as THREE.Matrix4).multiplyMatrices(box, look); u.uSpan.value = 2 * R;
      for (const [as, to] of [['bone', this.shade.bone], ['flesh', this.shade.flesh]] as const) { r.setRenderTarget(to); r.clear(true, true, false); this.one.overrideMaterial = stuff; this.one.children = seen.filter((p) => p.as === as).map((p) => p.cast); r.render(this.one, this.none); }
      this.one.overrideMaterial = null; for (const p of asking) { if (!p.asks) { u.uGrid.value.copy(p.own.uGrid.value); asks.uniformsNeedUpdate = true; } p.ask!.material = p.asks ?? asks; this.one.children = [p.ask!]; r.setRenderTarget(p.bank!, k); r.render(this.one, this.none); p.stale.delete(k); p.roomStale = true; if (!p.stale.size && p.more) { p.more = false; for (let k = 0; k < SIDES; k++) p.stale.add(k); } }
    }
    if (room) for (const p of seen) if (p.roomStale) { p.ask!.material = p.ask!.userData.room; this.one.children = [p.ask!]; r.setRenderTarget(p.room!); r.render(this.one, this.none); p.roomStale = false; }
    this.one.children = [];
  }

  size(w: number, h: number) {
    this.full = [w, h]; w = Math.max(1, Math.round(w * this.scale)); h = Math.max(1, Math.round(h * this.scale)); if (w === this.w && h === this.h) return; this.w = w; this.h = h; for (const t of [this.ms, this.soft, this.near8, this.wide8, ...this.lit]) { t?.depthTexture?.dispose(); t?.dispose(); }
    const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }, d = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.NearestFilter;
    this.ms = new THREE.WebGLRenderTarget(w, h, { ...o, samples: 4, depthTexture: d }); this.soft = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: false }); const small = { ...o, depthBuffer: false, format: THREE.RedFormat, minFilter: THREE.NearestFilter }; this.near8 = new THREE.WebGLRenderTarget(Math.ceil(w / 8), Math.ceil(h / 8), small); this.wide8 = new THREE.WebGLRenderTarget(Math.ceil(w / 8), Math.ceil(h / 8), small); this.lit = [0, 1].map(() => new THREE.WebGLRenderTarget(Math.ceil(w / 8), Math.ceil(h / 8), { ...o, depthBuffer: false }));
  }
  resize() { this.size(...this.full); }
  /** it takes its turn among them: what is behind is drawn first. (And what another stands before is put down once more, only as to how deep it is, when the last of them comes to its near side) */
  private stand(b: Being, rank: number, of: number) {
    if (rank < 0) return; if (b.rank === rank && b.parts.every((p) => p.drawn.every((d) => d.userData.of === of))) return; b.rank = rank; for (const l of b.layers) l.mesh.renderOrder = rank * EACH + LAYER; if (b.bud) b.bud.renderOrder = rank * EACH + EACH - 1; for (const p of b.parts) for (const d of [...p.drawn, ...p.bent, ...p.plain]) { d.userData.of = of; d.renderOrder = (d.userData.order === PLACED || d.userData.order > 51 ? of - 1 : rank) * EACH + d.userData.order + (p.as === 'web' ? (d.userData.order === 57 ? -0.01 : 0.01) * rank : 0); }
  }

  /** how deep the near side is of all that something goes in and out of */
  private measures() {
    const { r, w, h } = this; if (!this.others || this.others.width !== w || this.others.height !== h) { this.others?.depthTexture?.dispose(); this.others?.dispose(); const d = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.NearestFilter; this.others = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, samples: 4, depthTexture: d }); this.deep.value = d; }
    const seen = this.scene.children.filter((m) => m.visible); for (const m of seen) m.visible = m.userData.order === PLACED; r.setRenderTarget(this.others); r.setClearColor(0, 0); r.clear(true, true, false); r.render(this.scene, this.none); for (const m of seen) m.visible = true;
  }

  draw(s: { camera: THREE.PerspectiveCamera; focus: number; open: number }) {
    this.nth++; const r = this.r, cam = s.camera, all = this.beings.filter((b) => b.shown && (b.bud || b.parts.some((p) => p.of.visible))); cam.updateMatrixWorld(); const axes = [0, 1, 2].map((k) => new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, k)), view = cam.matrixWorld.clone().invert(), L = new THREE.Vector3();
    // (what stands nearest is drawn last)
    for (const b of all) b.far = -b.without(b.centre.clone()).sub(cam.position).dot(axes[2]); const row = all.filter((b) => !b.amid).sort((a, b) => b.far - a.far), amid = all.filter((b) => b.amid); if (row.length === 2 && row[0].rank === 1 && row[1].rank === 0 && row[0].far - row[1].far < 0.05) row.reverse(); /* (two that stand side by side keep their order: they would change it to and fro) */ row.push(...amid); for (const b of this.beings) this.stand(b, row.indexOf(b), row.length); this.marks.forEach((m, i) => { m.visible = i < row.length * FORGET.length; });
    const near = Math.max(0.05, all.length > 1 ? Math.min(...all.map((b) => b.far - b.radius * b.size * 1.15)) : s.focus - this.first.radius * 2.2), far = all.length > 1 ? Math.max(...all.map((b) => b.far + b.radius * b.size * 1.15)) : s.focus + this.first.radius * 3, top = near * Math.tan(cam.fov * Math.PI / 360) / cam.zoom, wide = top * this.w / this.h, fine = this.h * near / top / 2;
    // (two of them share the machine: there it is bent only from half as near again, which a face of a point or two does not show)
    this.coarser = row.length > 1 ? 1.5 : 1; this.u.uBend.value.set(NEAR[0] * this.coarser, NEAR[1] * this.coarser); this.u.uLens.value.makePerspective(-wide, wide, top, -top, near, far); this.range = [near, far];
    const list = (q: THREE.Points, to: THREE.WebGLRenderTarget) => { this.one.children = [q]; r.setRenderTarget(to); r.render(this.one, this.none); }; this.one.overrideMaterial = null;
    for (const b of this.beings) { for (const p of b.parts) for (const d of [...p.drawn, ...p.bent, ...p.plain]) d.visible = false; for (const l of b.layers) l.mesh.visible = b.rank >= 0 && b.u.uXray.value > 0.002 && ((l.mesh.material as THREE.RawShaderMaterial).uniforms.uThere.value as number) > 0.002; }
    for (const b of all) {
      const u = b.u, eye = b.within(u.uEye.value.copy(cam.position)), [right, up, back] = axes.map((v) => b.toward(v.clone())), k = Math.max(1, b.radius / 1.45), focus = s.focus / b.size;
      u.uView.value.multiplyMatrices(view, b.matrix()); u.uBack.value.copy(back); u.uSharp.value.set(fine, focus, this.sharp ? 0 : 0.5 * s.open / s.focus); b.toward(u.uSky.value.set(0, 1, 0)); u.uMid.value.copy(b.centre);
      // (the lamps stand about each of them alike, and further off from one that is large)
      LAMPS.forEach((l, i) => { const at = u.uAt.value[i].copy(b.centre).addScaledVector(right, l.at[0] * k).addScaledVector(up, l.at[1] * k).addScaledVector(back, l.at[2] * k) as THREE.Vector3; u.uAim.value[i].copy(b.centre).sub(at).normalize(); u.uMuch.value[i].set(l.power * k * k, l.size * k, l.wet); L.copy(u.uAim.value[i]).negate(); WAYS.map((v, n) => [v.dot(L), n]).sort((a, c) => c[0] - a[0]).slice(0, OF).forEach(([, n], j) => { u.uNear.value[i * OF + j] = n; }); });
      // (how the lamps come to it is worked out anew for every picture; but where there are two of them, or three, they take turns)
      const lamps = (this.nth + b.rank) % Math.max(1, row.length) === 0 || b.fresh; b.fresh = false;
      for (const p of b.parts) {
        const before = b.rank < row.length - 1; for (const d of [...p.drawn, ...p.bent, ...p.plain]) d.visible = p.of.visible && (p.net ? p.net.faces : p.of.geometry.drawRange.count) !== 0 && (d.userData.order !== PLACED || before); if (!p.of.visible) continue;
        const afar = fine / b.far * b.size < AFAR * (p.afar ? 1.06 : 1); if (p.webs) { this.inOrder(p.webs, eye, back); p.afar = afar; const g = p.webs.shape; const u = g.userData; u.as = afar ? 'afar' : u.coarse * fine / b.far > CLOSE * (u.as === 'close' ? 0.92 : 1) ? 'close' : 'near'; g.setDrawRange(...(u[u.as] as [number, number])); }
        if (p.net) { p.afar = p.plain.length > 0 && afar; for (const d of p.plain) d.visible &&= p.afar; if (p.afar) { for (const d of [...p.drawn, ...p.bent]) d.visible = false; if (p.four && lamps) list(p.four, p.by!); continue; }
          this.finely(p, fine, focus, 0.5 * s.open / s.focus, eye, right, up, back, wide / near, top / near); if (p.net.stale) { for (const [q, to] of p.net.passes) list(q, to); p.net.stale = false; } if (p.bent[0].visible) list(p.net.bend, p.net.bent); } if (p.four && lamps) list(p.four, p.by!);
      }
    }
    this.one.children = []; if (amid.length) this.measures();
    r.setRenderTarget(this.ms); r.setClearColor(0, 0); r.clear(true, true, false); r.render(this.scene, this.none);
    if (!this.sharp) {
      const f = this.sheets, draw = (m: THREE.RawShaderMaterial, to: THREE.WebGLRenderTarget) => { this.sheet.material = m; this.one.overrideMaterial = null; this.one.children = [this.sheet]; r.setRenderTarget(to); r.render(this.one, this.none); this.one.children = []; };
      f.near.uniforms.uDepth.value = f.focus.uniforms.uDepth.value = this.ms.depthTexture; f.near.uniforms.uLensOf.value.set(near, far, s.focus, s.open / s.focus * near / top * this.h / 2); f.near.uniforms.uSize.value.set(this.w, this.h); f.wide.uniforms.uSpread.value = this.near8.texture; f.focus.uniforms.uSpread.value = this.wide8.texture; f.focus.uniforms.uPicture.value = this.ms.texture;
      draw(f.near, this.near8); draw(f.wide, this.wide8); draw(f.focus, this.soft);
      if (this.shine > 0) { f.lit.uniforms.uPicture.value = this.soft.texture; f.lit.uniforms.uSize.value.set(this.w, this.h); draw(f.lit, this.lit[0]); for (const [x, y, a, b] of [[1, 0, 0, 1], [0, 1, 1, 0]]) { f.spread.uniforms.uPicture.value = this.lit[a].texture; f.spread.uniforms.uStep.value.set(x, y); draw(f.spread, this.lit[b]); } }
    }
  }
}
