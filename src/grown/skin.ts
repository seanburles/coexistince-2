// A skin that answers to a shock, as a squid's does.
//
// A squid's skin is set with small sacs of colour, each with a ring of muscle about it. Drawn out, a sac is a flat disc, many times as wide as it was; let go, it is a
// point again. (What is known of that, and where it was read, stands in ../body/signal.ts.) So all its patterns are made of dots, and none of them is painted on:
// dark shapes come up wherever the sacs of a neighbourhood are drawn out together, run on over it, take another form, and are gone.
//
// One kind of body has such a skin, and it answers to the earthquakes of its place: on the day of one it is stirred, by as much as that was felt there, and it takes
// some days to come to rest. Where the ground lay still nothing of it is to be seen. Whoever makes a body can have it stirred for good, or not at all.

import { clamp, smooth, type Day } from './sim.ts';
import type { Laid } from './laid.ts';

/** which kind it is */
export const hasSkin = (kind?: Laid): boolean => kind === 'rooms';
/** how long it takes to be stirred, and until about a third of that is left, in days; and an earthquake that is felt so strongly stirs all of it */
const COMES = 0.40, GOES = 2.0, FULL = 4;
/** the earthquakes of its days: when each of them was, and how much that stirs it */
export const shocksOf = (days: Day[]): [number, number][] => days.flatMap((d, i) => (d.quake > 0 ? [[i + 0.15, smooth(0.6, FULL, d.quake)] as [number, number]] : []));
/** How much it is stirred at a time. `by` is what its maker says to that: less, or for good */
export function stirred(shocks: [number, number][], t: number, by = 0): number {
  let s = 0; for (const [at, much] of shocks) { const on = t - at; if (on > 0) s = Math.max(s, much * smooth(0, COMES, on) * Math.exp(-Math.max(0, on - COMES) / GOES)); }
  s = by < 0 ? s * (1 + by) : Math.max(s, clamp(by)); return s < 0.02 ? 0 : clamp(s);
}

/** what is written into the stuff of a body (stuff.ts): needs \`cloud\` and \`edge\` */
export const SKIN_STUFF = /* glsl */ `
uniform vec4 uSkin;   // how much it is stirred, how far its shapes have gone on, how close its spots lie, and nothing
// how far the sacs of a neighbourhood are drawn out: in shapes that run on slowly and never come back
float roused(vec3 P, out float slow) {
  float t = uSkin.y; slow = cloud(P * 3.4 + vec3(.21, -.13, .17) * t, 2, .5); float w = cloud(P * 7.3 + vec3(-.10, .24, .19) * t + 5., 2, .5), band = cos(dot(P, vec3(5.2, 3.1, 4.4)) + 9. * slow - .9 * t);
  float x = .60 * slow + .40 * w + .035 * band, lo = .60 - .19 * uSkin.x; return smoothstep(lo, lo + .13, x);
}
vec3 dealt(vec3 c) { uvec3 q = uvec3(ivec3(c) + 8192) * uvec3(1597334673u, 3812015801u, 2798796415u); q = (q.x ^ q.y ^ q.z) * uvec3(1597334673u, 3812015801u, 2798796415u); return vec3(q >> 8) / 16777215.; }
// The sacs of one sort, each somewhere in the midst of a cell of space. Gives how much of one lies here, how far that is drawn out, and a number of its own
vec3 dotted(vec3 q, float open, float torn, float px) {
  vec3 i = floor(q - .5), best = vec3(0.); for (int k = 0; k < 8; k++) {
    vec3 c = i + vec3(k & 1, (k >> 1) & 1, k >> 2), h = dealt(c), d = q - (c + .5 + (h - .5) * .5); float l = dot(d, d); if (l > .64) continue;
    float e = clamp(open * (1. + .5 * (h.y - .5) + .14 * sin(uSkin.y * (1. + 1.6 * h.x) + h.z * 40.)), 0., 1.), r = .66 * pow(e, .75) * mix(.66, 1., h.x), a = smoothstep(r, r - max(.07, px), sqrt(l) + torn * e); if (a > best.x) best = vec3(a, e, h.z);
  } return best; }
struct Skin { vec3 c, sheen; float there, shines; };
Skin skinOf(vec3 P, float f, float fine) {
  Skin s; s.c = vec3(0.); s.sheen = vec3(1.); s.there = s.shines = 0.; float slow, open = roused(P, slow); if (open < .003) return s; float some = min(1., uSkin.x * 5.), torn = .20 * (cloud(P * 170., 2, .6) - .5);
  vec3 a = dotted(P * 28., open, torn, fine * 28.), b = a.x > .97 ? vec3(0.) : dotted(P * 44. + 9., smoothstep(.0, .8, open), torn, fine * 44.);
  // (the small ones lie below, and are golden or red; the large ones on top, and are all but black)
  vec3 low = mix(vec3(.44, .16, .035), mix(vec3(.20, .024, .105), vec3(.095, .032, .22), step(.58, b.z)), step(.07, b.z)); float under = b.x * mix(.94, .82, b.y), over = a.x * mix(.99, .95, a.y);
  s.c = mix(low, vec3(.020, .007, .026), over); s.there = some * (1. - (1. - under) * (1. - over));
  // (and under them all lies what shines as mother-of-pearl does, from blue over violet to rose, by the way one looks at it)
  float hue = .5 + .5 * cos(6.2832 * (1.1 * f + 1.6 * slow)); s.sheen = mix(vec3(.50, .92, 1.30), vec3(1.28, .82, 1.12), hue); s.shines = some * smoothstep(0., .6, open) * (1. - over); return s;
}`;
