// What a grown body is made of, as light meets it: silica, living tissue, and the wet film across a young pore.
//
// It is drawn in two ways, by look.ts (which takes a photograph, when nothing moves) and by live.ts (which draws it at
// once, when something does). Both take their bone, flesh and film from here, and their lamps, so that the one passes for the other.

import * as THREE from 'three';
import { AMBER, type Colours } from './palette';
import { SKIN_STUFF } from './skin';

/** where it is, how large, how strong, and of what colour; and how much of it gleams on what is wet: a lamp behind a body would else turn all its edges white */
export interface Lamp { at: [number, number, number]; size: number; power: number; tint: [number, number, number]; wet: number }

/** the lamps go with the camera, so that a body is lit from behind however it is turned: x to the right, y up, z toward the viewer */
export const LAMPS: Lamp[] = [
  { at: [-1.9, 3.2, -3.0], size: 1.5, power: 620, tint: [0.78, 0.87, 1], wet: 0.30 },
  { at: [3.7, 0.4, -2.3], size: 1.3, power: 330, tint: [0.72, 0.83, 1], wet: 0.30 },
  { at: [-2.6, 2.9, 3.2], size: 0.7, power: 120, tint: [0.90, 0.93, 1], wet: 2 },
  { at: [1.9, -1.6, 4.4], size: 1.6, power: 34, tint: [1, 0.96, 0.94], wet: 2.6 },
];
/** the room itself: light from every side, very little of it */
export const ROOM = { tint: [0.55, 0.54, 0.86] as [number, number, number], power: 0.075 };

/** in how many places at the most the colour of another body can have come into it */
export const MARKS = 4;
/** what every part of a body answers to */
/** the colours it has where nothing else is said */
const firstColours = () => Object.fromEntries(Object.entries(AMBER).map(([k, v]) => [k, { value: new THREE.Vector3(...v) }])) as Record<keyof Colours, { value: THREE.Vector3 }>;
export const tuning = () => ({ ...firstColours(), /** how much of the lamps there is, and how far it has gone over to the black light and to the X-ray */ uDay: { value: new THREE.Vector3(1, 1, 1) }, uBlack: { value: 0 }, uXray: { value: 0 }, /** the colour that has come into it from another; where, and how far round; and how much of it there is (less than nothing: there its own has gone out of it) */ uGift: { value: new THREE.Vector3() }, uGiftAt: { value: Array.from({ length: MARKS }, () => new THREE.Vector4(0, 0, 0, 0)) }, uGiftIs: { value: new THREE.Vector4(0, 0, 0, 0) }, /** light that runs through it: the place that it runs from, or to, as that lies in the body, and how strong it is; how far off that place it is just now, and how wide (less than nothing: it comes nearer) */ uPass: { value: new THREE.Vector4(0, 0, 0, 0) }, uPassAt: { value: new THREE.Vector2(0, 0.3) }, /** the skin of a body that has one which answers to a shock (skin.ts): how much it is stirred, and how far that has gone on */ uSkin: { value: new THREE.Vector4(0, 0, 0, 0) }, uClear: { value: 1 }, /** how clear its thinnest wall is */ uGlass: { value: 0.78 }, uSoak: { value: 0.45 }, uWet: { value: 3 }, uSeen: { value: 0.10 }, uOwn: { value: 0.022 }, uDeep: { value: 0.7 }, uGold: { value: new THREE.Vector2(0.24, 0.50) }, uGlow: { value: 0.030 }, uSheen: { value: 0.62 }, uLeak: { value: 0.16 }, uRough: { value: 0.25 }, uMilk: { value: 0.10 } });

export const HEAD = /* glsl */ `
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D; precision highp sampler2DArray;
#define PI 3.14159265`;

/** What stands in the way of a light. (A film hardly does, and a clear crystal by about half: so much of them is left out there, point by point. Were salt as dark behind itself as bone, a row of flakes would stand over a black gap like teeth) */
export const LETS = /* glsl */ `kind.z > 1.5 && kind.z < 60. ? 1.65 : kind.x`;
export const SHADE_F = /* glsl */ `precision highp float; in float vFilm, vSince; out vec4 colour;
void main() { if (vSince < 0.) discard; if (vFilm > 1. && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) < .88 * (vFilm - 1.)) discard; colour = vec4(1.); }`;

/** What the third number of flesh says: whether it is a cord, which moves less; and, above that, how far it is held back there, in fifteen steps: under a rib it is, and under a pore it is not. From sixty-four on there are no cords, and no steps: it says how much
 *  room there is. (A body that grows lies on the card at three times, and what is between them is mixed there: seventy comes out of that as 69.99999 now and then. Taken for whole, that is a cord of the step below, and all of the body would be of another
 *  colour for the length of one picture) */
export const HELD = /* glsl */ `
float heldOf(float z, out float cord) { if (z > 63.) { cord = 0.; return z * .5; } float held = floor(z * .5 + .02); cord = clamp(z - 2. * held, 0., 1.); return held; }`;

/** how light that has come through so much flesh, past so much bone, is left when it reaches bone, and when it reaches flesh */
export const THROUGH = /* glsl */ `
uniform vec3 uThick, uStain; uniform float uLeak;                                // how fast flesh takes each colour out of light that goes through it, and how much bone lets by
// (what has just been laid is as thin as a skin, and light goes on through it and all round in it: no sharp shadow lies on that)
vec3 toBone(float b, float m, float old, float soft) { return mix(1., mix(mix(1., .6, old) * uLeak, .86, .85 * min(soft, 1.)), b) * exp(-m * uStain); }  // (what comes to it through the flesh has its colour)
vec3 toFlesh(float b, float m, float k) { return mix(1., .30, b) * exp(-m * uThick * k); }
float toWet(float b, float m) { return exp(-m * 60.) * (1. - .75 * b); }`;

export const STUFF = /* glsl */ `
uniform sampler3D uCloud; uniform vec3 uDay, uGift; uniform float uBlack, uXray; uniform vec4 uGiftAt[${MARKS}], uGiftIs, uPass; uniform vec2 uPassAt;
uniform vec3 uPlate, uYoung, uOld, uRim, uLow, uHigh, uAmber, uPale, uInk, uFlush, uDusk, uAura, uFire, uEmber, uVeil, uAlive, uDye; uniform vec2 uGold; uniform float uClear, uGlass, uGlow, uSheen, uRough, uMilk, uSoak, uWet, uSeen, uOwn, uDeep;
// How large one point of the picture is where it is just now, in units of the body; and how far one goes on a surface that lies so. This is worked out from the view, and not from one point to the next: the small faces of a body are hardly wider than a few
// points, and at every edge of theirs such a difference leaps. Whatever hung on it would sparkle as soon as something moves
float point_ = 1e-3; float wideOf(vec3 N, vec3 V) { float c = max(abs(dot(N, V)), .2); return 1.15 * point_ * sqrt(1. + 1. / (c * c)); }
float cloud(vec3 p, int n, float rough) { float s = 0., a = 1., t = 0.; for (int i = 0; i < n; i++) { s += a * texture(uCloud, p / 32. + float(i) * .37).r; t += a; a *= rough; p *= 2.03; } return s / t; }
float glint(vec3 N, vec3 V, vec3 L, float a) {
  vec3 H = normalize(L + V); float nh = max(dot(N, H), 0.), nl = max(dot(N, L), 0.), nv = max(dot(N, V), 0.) + 1e-3, a2 = a * a, d = nh * nh * (a2 - 1.) + 1., k = a * .5, F = .04 + .96 * pow(1. - max(dot(H, V), 0.), 5.);
  return a2 / (PI * d * d) * F * nl / (4. * (nl * (1. - k) + k) * (nv * (1. - k) + k));
}
float edge(vec3 N, vec3 V, float e) { return 1. - pow(abs(dot(N, V)), e); }
${SKIN_STUFF}

// how much there is here of what has come into it from another: it spreads from where they touched, unevenly, as ink does in water. And how far its own colour has gone out of it, where the two waters did not agree
vec2 given(vec3 P) { if (dot(uGiftIs, uGiftIs) <= 0.) return vec2(0.); vec2 g = vec2(0.); float v = .34 * (cloud(P * 9., 3, .55) - .5); for (int i = 0; i < ${MARKS}; i++) if (uGiftIs[i] != 0.) { float q = abs(uGiftIs[i]) * smoothstep(1., .08, distance(P, uGiftAt[i].xyz) / uGiftAt[i].w + v); if (uGiftIs[i] > 0.) g.x = max(g.x, q); else g.y = max(g.y, q); } return g; }
// What light goes through gives it its colour. Where there is something of another in it that is so too: blue flesh would let nothing red through
vec3 inked(float g) { return g > 0. ? mix(uInk, pow(uGift / max(max(uGift.r, uGift.g), max(uGift.b, 1e-3)), vec3(.45)), g) : uInk; }
// Now and then something goes through what is alive in it, to the place where it touches the other one, or on from there. There is no light in that but its own: a place is a little
// lighter for a while, in the colour that it has there. It comes and goes softly, here and there, and has no edge that one could follow
float passing(vec3 P) { if (uPass.w <= 0.) return 0.; float v = cloud(P * 4.5, 2, .5), a = (distance(P, uPass.xyz) + .44 * (v - .5) - uPassAt.x) / uPassAt.y; return uPass.w * smoothstep(.36, .62, v) * exp(-(a > 0. ? 2.6 : 1.3) * a * a); }
// The black light shows what is alive: that glows of itself, red, and what has set is dark. The X-ray lets everything be seen through, and what is thick from the side is brightest
const vec3 RAY = vec3(.50, .68, 1.);

// kind: how soft it still is, how old, how near the warm mass (or, from two on, which line of its growing runs there), and how thick. \`seen\` is how much of what is behind it it hides
struct Bone { vec3 N, c, own; float soft, old, seen; };
// a row of lines, and how steep it is: where they lie closer together than the picture can show there are none
vec2 lined(float d, float wide) { float a = d * 6.2831853; return vec2(cos(a), -sin(a) * 6.2831853) * smoothstep(.42, .16, wide); }
// Pores in it, of many sizes: each a small hollow somewhere in the midst of a cell of space. They lie in patches, close together here and none at all there, as in bone; and what is thin has only the finest. (Evenly strewn they were the spots of a dog.) Gives how far in one a place is, and which way its wall goes
vec4 pitted(vec3 P, float thick, out float r_) {
  r_ = 1.;  float many = smoothstep(.38, .66, cloud(P * 10. + 31., 2, .5)); vec4 best = vec4(0., 0., 1., -1.); if (many <= 0.) return best; vec3 q = P * 60., i = floor(q - .5); for (int k = 0; k < 8; k++) { vec3 c = i + vec3(k & 1, (k >> 1) & 1, k >> 2), h = fract(sin(vec3(dot(c, vec3(127.1, 311.7, 74.7)), dot(c, vec3(269.5, 183.3, 246.1)), dot(c, vec3(113.5, 271.9, 124.6)))) * 43758.5453), d = q - (c + .5 + (h - .5) * .5); float r = (.12 + .36 * h.x * h.x) * many * mix(.50, 1., thick), e = 1. - length(d) / max(r, 1e-3); if (e > best.w) { best = vec4(d / max(length(d), 1e-4), e); r_ = max(r, 1e-3); } } return best; }
Bone boneOf(vec3 P, vec3 N, vec3 V, vec4 kind) {
  Bone s; s.soft = min(kind.x, 1.); s.old = kind.y; float warm = kind.z > 1.5 ? .55 : kind.z, line = 0., pit = 0.; float over = wideOf(N, V); float set = (1. - s.soft) * (1. - s.soft); /* (none of them where it is still soft: it gets thicker there, and they would wander over it) */ if (uPlate.z * set > .01) { float r; vec4 h = pitted(P, kind.w, r); float e = 60. * over / r + 1e-4, fine = set * smoothstep(.9, .35, over * 95.); pit = uPlate.z * fine * (.30 * smoothstep(0., max(.05, e), h.w) + .70 * smoothstep(.22, .22 + max(.16, e), h.w)); N = normalize(N + (h.xyz - N * dot(h.xyz, N)) * -1.35 * uPlate.z * fine * smoothstep(-.10, .06, h.w) * smoothstep(.52, .24, h.w)); }
  // what is laid down day after day has lines in it, as every shell has: here a little higher and there a little lower, and some of them deeper than the rest
  if (uPlate.y > 0. && kind.z > 1.5) {
    vec3 px = dFdx(P), py = dFdy(P), r1 = cross(py, N), r2 = cross(N, px); float d = kind.z - 2., det = dot(px, r1); vec3 up = abs(det) > 1e-14 ? (dFdx(d) * r1 + dFdy(d) * r2) / det : vec3(0.); float e = length(up) * over; vec2 fine = lined(d, e), some = lined(d / 6., e / 6.); fine *= .55 + .9 * cloud(P * 9., 2, .5); line = uPlate.y * (.6 * fine.x + .4 * some.x);
    N = normalize(N - uPlate.y * .00052 * (fine.y + .55 * some.y) * up);
  }
  float f = edge(N, V, .8);
  // silica that has set is not smooth: it is laid down in grains
  float grain = cloud(P * 210., 2, .6) - .5; vec3 g = vec3(cloud(P * 150. + vec3(1.7, 0., 0.), 2, .5), cloud(P * 150. + vec3(0., 1.7, 0.), 2, .5), cloud(P * 150. + vec3(0., 0., 1.7), 2, .5)) - .5;
  s.N = normalize(N + g * mix(.10, .34, s.old) * uRough * (1. - .75 * uPlate.x));
  vec3 c = mix(uYoung, uOld, s.old * .9 + .1 * grain); c = mix(c, uRim, smoothstep(.35, 1., f) * .75); c *= 1. + .16 * grain * s.old + .07 * line; vec2 g2 = given(P); c = mix(c, c * mix(vec3(1.), uGift, .75), .8 * g2.x);
  // (where the two waters did not agree it is discoloured: clouded and dull, as what has lain in sour water is. It goes in where it can, in blots and bays, some of them paler and some darker, and it has no rings, and no middle that one could see. And it lets nothing through)
  float dull = 0.;
  if (g2.y > 0.) {
    float big = cloud(P * 13., 3, .55) - .5, small = cloud(P * 41. + 5.3, 2, .5) - .5; dull = smoothstep(.10, .62, g2.y + 1.7 * big + .6 * small) * smoothstep(0., .14, g2.y);
    c *= mix(vec3(1.), mix(vec3(.80, .785, .76), vec3(.43, .42, .415), smoothstep(-.22, .24, 1.1 * small + .9 * big)), dull); s.old = mix(s.old, 1., dull);
  }
  c *= mix(vec3(1.), mix(vec3(.30, .33, .38), uLow * .9, clamp(warm * 1.2, 0., 1.)), .86 * pit); s.c = c;
  // (where its wall is thin it is as clear as glass, and where it is thick it is milk: what is clear shows at its edges)
  float thin = 1. - clamp(kind.w + .10 * line, 0., 1.); s.seen = 1. - uClear * min(.94, max(mix(.36, .05, s.old) + .34 * s.soft, uGlass * smoothstep(.15, .95, thin))) * mix(1., .10, clamp(f / .85, 0., 1.)); float film = clamp(kind.x - 1., 0., 1.); s.seen *= 1. - .78 * film; /* (from one to two: it is only a film there) */ s.seen = mix(s.seen, max(s.seen, .97), dull); s.c *= mix(vec3(1.), uDye, smoothstep(.10, .55, warm) * max(smoothstep(.62, .92, thin), .40 * film * smoothstep(.45, .90, warm)) * (1. - .8 * g2.y));
  // (a skin lies over what is thin of it, right where something lives behind that, and leaves its ribs and its thorns bare, and every chamber that is empty: skin.ts)
  float skin = 0.; if (uSkin.x > 0.) { float fine = over, on = smoothstep(.72, .30, kind.w) * smoothstep(.22, .50, warm) * smoothstep(1., .85, s.soft); if (on > .004) { Skin k = skinOf(P, f, fine); s.c *= mix(vec3(1.), k.sheen, .62 * k.shines * on); s.c = mix(s.c, k.c, k.there * on); s.seen = mix(s.seen, max(s.seen, .94), k.there * on); skin = k.there * on; } }
  s.own = uEmber * warm * uGlow * (1. - .8 * g2.y) * (1. + 2. * max(dot(-s.N, V) * .5 + .5, 0.)) * c;
  if (uBlack > 0.) { s.c = mix(s.c, vec3(.11, .10, .20), uBlack); s.own = mix(s.own, uAlive * (.30 * warm * warm * (.25 + .75 * max(dot(-s.N, V) * .5 + .5, 0.)) + .11 * s.soft * (.35 + .65 * f)), uBlack); s.seen = mix(s.seen, max(s.seen, .93 * (1. - .6 * film)), uBlack); }
  if (uXray > 0.) { float r = edge(N, V, 1.1); s.own = mix(s.own, RAY * (.035 + .55 * r * r) * mix(1., .55, s.soft), uXray); s.seen = mix(s.seen, .12 + .40 * r, uXray); }
  s.own *= 1. - .90 * skin; s.own += mix(uHigh, uGift, g2.x) * passing(P) * .13 * warm * (.4 + .6 * max(dot(-s.N, V) * .5 + .5, 0.));   // (what goes through its flesh lights the wall from within, a little)
  s.seen *= 1. - clamp(kind.x - 2., 0., 1.);   // (and from two to three the glass goes, where an opening comes)
  return s;
}
// what one lamp makes of it. \`by\` is the light that reaches it, \`open\` how much of that comes straight from the lamp, and \`wide\` how much a glint is spread
vec3 boneLit(Bone s, vec3 V, vec3 L, vec3 by, float open, float wide) {
  float nl = dot(s.N, L), wrap = .16; vec3 sum = by * mix(max(nl + wrap, 0.), max(wrap - nl, 0.), mix(.50, .40, s.old)) / (1. + wrap);
  // (it is milky: some of what falls on it anywhere comes out all round)
  sum += by * uMilk * vec3(.86, .90, 1.);
  vec3 hot = by * open * (glint(s.N, V, L, sqrt(pow(mix(.13, .30, s.old) * (1. - .45 * uPlate.x), 2.) + wide)) + (.30 * (1. - s.old) + .85 * uPlate.x) * glint(s.N, V, L, sqrt(.0025 + .011 * (1. - s.old) * (1. - uPlate.x) + wide)));
  return (s.c / PI * sum * (1. + .25 * s.soft) * 1.5 + hot * uSheen) * uDay;
}
vec3 boneRoom(Bone s, vec3 by) { return s.c / PI * by * (1. + .25 * s.soft) * 1.5 * uDay; }

// kind: how high it stands over the creases, how near the skin, whether a cord, and a number of its own
struct Flesh { vec3 N, c, own, ink, flush; float deep, seen; };
Flesh fleshOf(vec3 P, vec3 N, vec3 V, vec4 kind) {
  Flesh s; float fold = clamp(kind.x, 0., 1.), cord = kind.z;
  // (cloudy within, and pale threads curl through it)
  vec3 w = vec3(cloud(P * 11., 3, .5), cloud(P * 11. + 13.7, 3, .5), cloud(P * 11. + 21.1, 3, .5)) - .5; float v = cloud(P * 24. + w * 7., 3, .55), vein = .8 * pow(1. - clamp(abs(cloud(P * 10. + w * 6. + 7., 2, .5) - .5) / .16, 0., 1.), 1.6);
  vec3 rough = vec3(cloud(P * 120. + vec3(.8, 0., 0.), 2, .55), cloud(P * 120. + vec3(0., .8, 0.), 2, .55), cloud(P * 120. + vec3(0., 0., .8), 2, .55)) - cloud(P * 120., 2, .55); N = s.N = normalize(N + rough * .045);
  float high = smoothstep(.30, .97, fold), f = edge(N, V, .9); s.deep = mix(1., smoothstep(.0, .75, fold) * mix(.40, 1., smoothstep(.1, .75, kind.y)), uDeep);
  high *= mix(.35, 1., smoothstep(.15, .80, kind.y)); vec2 g2 = given(P); float g = g2.x; vec3 top = mix(uHigh, uAmber, smoothstep(uGold.x, uGold.y, kind.w) * (1. - cord)), low = mix(uLow, uGift * .42, g), fire = mix(uFire, uGift, g); top = mix(top, uGift, g); s.ink = inked(g); s.flush = mix(uFlush, .5 + .5 * s.ink, g);  // the lobes that reach furthest are the lightest, and no two are quite one colour
  vec3 c = mix(low, top, high); c = mix(c, low, .45 * clamp((v - .44) / .22, 0., 1.)); c = mix(c, uPale, .42 * vein * (.3 + .7 * high)); c = mix(c, uPale, .55 * smoothstep(.3, 1., f)); s.c = mix(c, vec3(.92, .88, .83) * (.20 + .95 * dot(c, vec3(.36, .50, .14))), .92 * smoothstep(.1, .75, g2.y));
  float skin = 0.; if (uSkin.x > 0.) { Skin k = skinOf(P, f, wideOf(N, V)); skin = k.there * smoothstep(.945, .992, kind.y); s.c = mix(s.c, k.c, skin); }   // (not on its young end: dark spots on something round would be eyes)
  s.seen = 1. - uSeen * mix(.55, 1., high) * mix(1., .30, f) * smoothstep(.15, .6, kind.y) - .22 * cord;
  s.own = mix(uAura, fire, high) * mix(.2, 1., high) * uOwn * (1. - .85 * g2.y);
  // (it glows the most at its surface, where it is freshest, and least in the creases)
  if (uBlack > 0.) { s.own = mix(s.own, uAlive * (.05 + .62 * high + .30 * vein * high) * mix(.12, 1., s.deep) * mix(1.25, .75, f), uBlack); s.seen = mix(s.seen, max(s.seen, .9), uBlack); }
  if (uXray > 0.) { float r = edge(N, V, 1.2); s.own = mix(s.own, mix(s.c, fire, .5) * (.05 + .55 * r * r + .10 * vein), uXray); s.seen = mix(s.seen, .10 + .30 * r, uXray); }
  s.own *= 1. - .90 * skin; s.own += mix(mix(s.c, fire, .5) * .62, s.own * .5, max(uBlack, uXray)) * passing(P) * mix(.35, 1., high) * mix(.5, 1., s.deep);
  return s;
}
// light that falls on it (\`by\`) goes in, and comes out again redder and a little way off; light from behind (\`past\`) comes through where it is thin; and it is wet (\`bare\` is the light on its very surface)
vec3 fleshLit(Flesh s, vec3 V, vec3 L, vec3 by, vec3 past, vec3 bare, float wide) {
  float nl = dot(s.N, L); vec3 soak = s.ink, sum = by * max(vec3(nl) + uSoak * soak, 0.) / (1. + uSoak * soak) + past * soak * .42 * max(-nl + .30, 0.);
  vec3 hot = bare * uWet * (.70 * glint(s.N, V, L, sqrt(.008 + wide)) + .40 * glint(s.N, V, L, sqrt(.001225 + wide)) + .26 * glint(s.N, V, L, sqrt(.0484 + wide)));
  return (s.c / PI * sum * mix(uDusk, vec3(1.), s.deep) * .78 + hot * mix(.4, 1., s.deep)) * uDay;
}
vec3 fleshRoom(Flesh s, vec3 by) { return s.c / PI * by * s.flush * mix(uDusk, vec3(1.), s.deep) * .78 * uDay; }

// how much of a film is there is all it has of its own
float filmOf(vec3 N, vec3 V, float there) { return mix(.010, .17, edge(N, V, .7)) * there; }
vec3 filmLit(vec3 N, vec3 V, vec3 L, vec3 by, float shine, float a, float there, float wide) {
  return (uVeil / PI * by * .5 * (abs(dot(N, L)) + .4) * a * 1.1 + by * shine * (.7 * glint(N, V, L, sqrt(.0049 + wide)) + .6 * glint(N, V, L, sqrt(.000625 + wide))) * there) * uDay;
}`;

/** soft clouds to draw grain and veins from, the same everywhere. For a picture that is made in one go they come in every size, so that what is too fine for it to show is not there to flicker */
export function clouds(sized = false): THREE.Data3DTexture {
  const n = 32, a = new Uint8Array(n * n * n); let s = 1234567; for (let i = 0; i < a.length; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; a[i] = 255 * (0.03 + 0.94 * ((s >>> 0) / 4294967296)); }
  const t = new THREE.Data3DTexture(a, n, n, n); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.magFilter = THREE.LinearFilter; t.minFilter = sized ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = sized; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
