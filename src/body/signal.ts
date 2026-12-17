// What a body shows in its skin: colour that changes while you watch, as a squid's and an octopus's does.
//
// It is drawn from how theirs works, in two layers, and each layer does what the real one does.
//
//   spots   A cuttlefish's skin is set with colour organs: each a small elastic sac of pigment, ringed by muscle.
//           Nerves pull the muscles, the sac is drawn out flat into a disc many times its width, and the pigment
//           shows; let go, it springs back to a point too small to see. It takes a fraction of a second. They come
//           in three sizes and colours, the smallest yellow, then red, and the largest brown to black, and the dark
//           ones lie on top. So the skin goes dark by opening its spots, and pale by shutting them, and what is seen
//           is always made of dots. Here every soft part of a body carries the same three sizes of spot, scattered
//           through it, each opened by how far the body is darkening where it lies.
//   sheen   Under the spots lie cells that hold no pigment at all: stacks of thin clear plates that send back one
//           colour by how far apart they stand, as a film of oil does. A squid can change that spacing: roused, the
//           plates draw together, and the colour they send back goes from red and gold through green to blue, and
//           gets brighter as it goes. It is slow: seconds, where the spots take a fraction of one. The colour also
//           shifts toward blue as the surface turns from the eye. Where a spot is open over it, it is hidden.
//
// And what is done with them, each of which is something those animals do:
//
//   darkening        all the spots open: a threat, or a mood
//   blanching        all of them shut, at once: fright
//   passing clouds   bands of dark that travel over the body and out along its arms, one after another. A cuttlefish
//                    does it stalking, and to something it means to be seen by
//   the warning face blanched, with a few large dark spots ringed in pale: eyes that are not eyes, to startle whatever startled it
//   flicker          each spot opening and shutting in its own time: a shimmer over the whole of it
//
// A body is set these (see `Body.signal`) by whatever it is answering: a visitor (stage/visitor.ts), or the other
// body in a meeting (stage/encounter.ts). Hairs, tendrils, tentacles and arms carry it with the rest, because they
// are drawn through the same light (light.ts); bone does not, having no skin. At rest nothing is drawn, and a body
// looks as it always did. The colours given to each feeling are the work's own choice: the organs are the animal's.
//
// From: Messenger, Cephalopod chromatophores (Biological Reviews, 2001); Hanlon and Messenger, Cephalopod Behaviour;
// Reiter and others on the cuttlefish's spots (Nature, 2018); Laan and others on passing clouds (Current Biology,
// 2014); Wardill and others, and DeMartini and others, on the squid's tunable sheen (2012, 2013).

import * as THREE from 'three';

/** What a body is showing in its skin just now. Set its parts; left alone, it shows nothing. */
export interface Signal {
  /** how far its spots are open: 1 all of them, and it is dark; -1 all shut, and it is blanched pale; 0 as it is at rest */
  dark: number;
  /** bands of dark passing over it, 0 to 1 */
  cloud: number;
  /** the place in the room the bands travel toward */
  to: THREE.Vector3;
  /** how fast they travel, as a part of their usual pace: 1 crosses the body in about five seconds */
  pace: number;
  /** how far it has put on its warning face, 0 to 1 */
  warn: number;
  /** how far its sheen is roused, 0 to 1: gold when it is a little, blue when it is fully */
  sheen: number;
  /** how far its spots are flickering, each in its own time, 0 to 1 */
  flicker: number;
}

export const quiet = (): Signal => ({ dark: 0, cloud: 0, to: new THREE.Vector3(), pace: 1, warn: 0, sheen: 0, flicker: 0 });

/** Set a signal back to nothing. */
export function hush(s: Signal) { s.dark = s.cloud = s.warn = s.sheen = s.flicker = 0; s.pace = 1; }

/**
 * A signal as it is shown: what every soft material of one body is given to draw from. `step` brings it toward what
 * is asked, each part at its own speed: spots open in a fifth of a second and shut in most of one; the warning face
 * is on at once and is slow to go; the sheen takes seconds each way.
 */
export function shown(group: THREE.Object3D, centre: THREE.Vector3) {
  const a = new THREE.Vector4(0, 0, 0, 0), b = new THREE.Vector4(0, 1, 0, 0), c = new THREE.Vector4(0, 0, 0, 0);
  const way = new THREE.Vector3();
  return {
    uniforms: { a, b, c },
    /** how much is showing at all: nothing need be done while it is 0 */
    get any() { return Math.abs(a.x) + a.y + a.z + a.w + b.w; },
    step(ask: Signal, dt: number, alive = 1) {
      const k = (secs: number) => 1 - Math.exp(-dt / secs), unit = (x: number) => Math.min(1, Math.max(0, x)) * alive;
      const dark = Math.min(1, Math.max(-1, ask.dark)) * alive;
      a.x += (dark - a.x) * k(Math.abs(dark) > Math.abs(a.x) || dark * a.x < 0 ? 0.2 : 0.7);
      a.y += (unit(ask.cloud) - a.y) * k(0.6);
      a.z += (unit(ask.warn) - a.z) * k(unit(ask.warn) > a.z ? 0.12 : 1.4);
      a.w += (unit(ask.sheen) - a.w) * k(unit(ask.sheen) > a.w ? 2.2 : 4);
      b.w += (unit(ask.flicker) - b.w) * k(0.35);
      // (what has all but gone is gone: so that a body at rest draws nothing of this at all)
      if (dark === 0 && Math.abs(a.x) < 0.002) a.x = 0;
      if (ask.cloud <= 0 && a.y < 0.002) a.y = 0;
      if (ask.warn <= 0 && a.z < 0.002) a.z = 0;
      if (ask.sheen <= 0 && a.w < 0.002) a.w = 0;
      if (ask.flicker <= 0 && b.w < 0.002) b.w = 0;
      if (a.y > 0.003) {
        // (which way the bands run: toward the place it is given, as that lies from its own middle, in its own space)
        group.worldToLocal(way.copy(ask.to)).sub(centre);
        if (way.lengthSq() > 1e-8) { way.normalize(); const f = k(0.8); b.x += (way.x - b.x) * f; b.y += (way.y - b.y) * f; b.z += (way.z - b.z) * f; const l = Math.hypot(b.x, b.y, b.z) || 1; b.x /= l; b.y /= l; b.z /= l; }
        c.x = (c.x + dt * 1.5 * Math.max(0.2, ask.pace)) % (Math.PI * 2);
      }
    },
  };
}

/** what a material is given to draw it by (see `lit`) */
export const SIGNAL_UNIFORMS = 'uniform vec4 uSig;\nuniform vec4 uSigB;\nuniform vec4 uSigC;\nuniform float uSigK;\n/* how far a spot is open over this point, 0 to 1 */\nfloat sgCover = 0.0;\n';

/**
 * The spots. It is drawn after the skin, on the colour the skin left, in the body's own space (so it lies in the body,
 * and what moves through it moves through hairs and arms alike). `uGotB.w` is how large the body is.
 */
export const SIGNAL_SPOTS = /* glsl */ `
if (uSigK > 0.0 && abs(uSig.x) + uSig.y + uSig.z + uSigB.w > 0.003) {
  vec3 sgP = vLtObj / uGotB.w;
  // (laid over a slow warp, so that nothing lines up with anything)
  vec3 sgQ = sgP + 0.1 * vec3(sin(sgP.y * 5.1 + 1.0), sin(sgP.z * 4.7 + 2.0), sin(sgP.x * 5.3));
  float sgL = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
  // passing clouds: bands of dark, one after another, travelling the way they are sent, their fronts never quite straight
  float sgS = dot(sgQ, uSigB.xyz) + 0.2 * sin(sgQ.x * 3.1 + sgQ.z * 2.3) * sin(sgQ.y * 2.7 + 1.0);
  float sgBand = pow(0.5 + 0.5 * sin(sgS * 6.5 - uSigC.x), 2.2);
  float sgCloud = uSig.y * sgBand;
  // the warning face: a few large dark eyes, ringed in pale
  float sgEye = 0.0, sgRing = 0.0;
  if (uSig.z > 0.003) { vec2 sgE = ltNear(sgQ * 1.45 + 5.0); float sgOn = step(0.52, fract(sgE.y * 5.3)), sgR = 0.17 + 0.07 * fract(sgE.y * 9.1);
    sgEye = (1.0 - smoothstep(sgR * 0.8, sgR, sgE.x)) * sgOn * uSig.z;
    sgRing = smoothstep(sgR * 0.9, sgR * 1.1, sgE.x) * (1.0 - smoothstep(sgR * 1.5, sgR * 1.8, sgE.x)) * sgOn * uSig.z; }
  // blanched: its pigment is drawn into points too small to see, and what is left is the pale ground under it
  float sgPale = clamp(max(max(-uSig.x, uSig.z), sgRing) * (1.0 - 0.7 * sgBand * uSig.y), 0.0, 1.0);
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, vec3(sgL), 0.5) * 0.4 + 0.6 * mix(vec3(sgL), vec3(1.0, 0.975, 0.94), 0.65), 0.86 * sgPale * uSigK);
  // how far its spots are opened here: all over by how far it is darkening, more under a cloud, and wide in an eye
  float sgOpen = clamp(max(uSig.x, 0.0) + sgCloud + sgEye, 0.0, 1.0);
  if (sgOpen + uSigB.w > 0.003) {
    // (between the discs too it is a little darker: the spots do not quite close, and there are more of them than are drawn)
    diffuseColor.rgb *= 1.0 - 0.3 * sgOpen * uSigK;
    vec3 sgOwn = diffuseColor.rgb;
    // the smallest, yellow; then red; then the largest, brown to black, which lie on top. Each opens to a disc, in its own time
    vec2 sg1 = ltNear(sgQ * 27.0 + 11.0), sg2 = ltNear(sgQ * 15.5 + 3.0), sg3 = ltNear(sgQ * 8.6 + 7.0);
    float sgF1 = sin(uLtTime * (2.6 + 3.4 * fract(sg1.y * 7.1)) + sg1.y * 61.0), sgF2 = sin(uLtTime * (2.0 + 2.6 * fract(sg2.y * 5.3)) + sg2.y * 47.0), sgF3 = sin(uLtTime * (1.3 + 2.0 * fract(sg3.y * 3.7)) + sg3.y * 53.0);
    float sgO1 = clamp(smoothstep(0.0, 0.5, sgOpen) * (0.82 + 0.18 * sgF1) + uSigB.w * (0.2 + 0.65 * sgF1), 0.0, 1.0);
    float sgO2 = clamp(smoothstep(0.12, 0.72, sgOpen) * (0.82 + 0.18 * sgF2) + uSigB.w * (0.1 + 0.6 * sgF2), 0.0, 1.0);
    float sgO3 = clamp(smoothstep(0.38, 1.0, sgOpen) * (0.85 + 0.15 * sgF3) + uSigB.w * (0.55 * sgF3 - 0.1), 0.0, 1.0);
    float sgR1 = 0.56 * sqrt(sgO1), sgR2 = 0.56 * sqrt(sgO2), sgR3 = 0.58 * sqrt(sgO3);
    float sgD1 = (1.0 - smoothstep(sgR1 * 0.72, sgR1, sg1.x)) * step(0.01, sgO1), sgD2 = (1.0 - smoothstep(sgR2 * 0.74, sgR2, sg2.x)) * step(0.01, sgO2), sgD3 = (1.0 - smoothstep(sgR3 * 0.78, sgR3, sg3.x)) * step(0.01, sgO3);
    // (pigment is densest at the middle of a disc; and each is the animal's own colour gone toward the pigment's, not paint laid over it)
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(sgOwn, vec3(0.95, 0.67, 0.16), 0.72) * (0.86 + 0.14 * smoothstep(0.0, sgR1 + 0.001, sg1.x)), 0.9 * sgD1 * uSigK);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(sgOwn, vec3(0.6, 0.12, 0.09), 0.8) * (0.72 + 0.28 * smoothstep(0.0, sgR2 + 0.001, sg2.x)), 0.92 * sgD2 * uSigK);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(sgOwn, vec3(0.085, 0.04, 0.045), 0.9) * (0.7 + 0.3 * smoothstep(0.0, sgR3 + 0.001, sg3.x)), 0.95 * sgD3 * uSigK);
    sgCover = max(sgD3, max(sgD2, 0.6 * sgD1)) * uSigK;
  }
  // (under a black light the pale rings of its warning face stand out)
  ltMark = max(ltMark, sgRing * 0.8 * uSigK);
}
`;

/** The sheen. It is light sent back, so it is added once the lamps have been worked out. */
export const SIGNAL_SHEEN = /* glsl */ `
if (uSig.w * uSigK > 0.003) {
  vec3 sgP2 = vLtObj / uGotB.w;
  float sgF = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));
  // (the cells that make it lie in patches and streaks, and not all over)
  float sgPatch = smoothstep(-0.3, 0.45, sin(sgP2.x * 6.3 + 2.0 * sin(sgP2.y * 3.1)) * sin(sgP2.y * 5.1 + 1.0) + 0.6 * sin(sgP2.z * 7.7 + sgP2.x * 2.0));
  // its colour: gold when it is a little roused, through green to blue when it is fully; bluer as the surface turns away; never quite the same in two places
  float sgT = 0.1 + 0.36 * uSig.w * uSig.w + 0.26 * sgF + 0.07 * sin(sgP2.x * 4.0 + sgP2.z * 3.0 + 0.3 * uLtTime);
  vec3 sgHue = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) - sgT));
  float sgI = uSig.w * uSigK * sgPatch * (0.35 + 0.65 * smoothstep(0.0, 0.8, sgF)) * (1.0 - 0.8 * sgCover);
  float sgLt = dot(outgoingLight, vec3(0.3, 0.55, 0.15));
  outgoingLight = mix(outgoingLight, outgoingLight * mix(vec3(1.0), sgHue * 1.7, 0.65), sgI) + sgHue * sgI * (0.07 + 0.55 * sgLt) * (1.0 - 0.5 * uBlack);
}
`;
