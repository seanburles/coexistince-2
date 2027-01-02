// The shape of the sacs that come out of a grown body, and what they are made of (out.ts says where they come out, soft.ts how far).
//
// It is worked out on the card, corner by corner, from a few numbers to each sac: so they can swell, lean and draw back at any moment
// and nothing has to be laid anew. A skin that is held by a round rim and blown up behind it is a piece of a ball, and which piece is
// said by one angle: the one it stands at on the rim. With little pressure it is not even smooth. It comes up pleated, as Mot's
// tissue does under an open pore, and the pleats go as it fills.

/** how a sac is given: it has its points one under another in a list, five of them */
export const ROWS = 5;
export const SAC_V = /* glsl */ `
in vec4 at; uniform sampler2D uSacs;                                       // at: how far up its skin, how far round, how wide the rim is that way, and which of them
vec3 gP, gN, gC, gOut; vec4 gK; vec2 gFoot;                                // (gFoot: how softly its foot ends, and whether it is one of a froth)
#define position gP
#define normal gN
#define kind gK
struct Sac { vec3 c, n, t, b; float angle, wide, foot, scale, there, pleat, phase, chance, gift; vec2 lean; };
Sac sacOf(int i) {
  vec4 a = texelFetch(uSacs, ivec2(i, 0), 0), b = texelFetch(uSacs, ivec2(i, 1), 0), c = texelFetch(uSacs, ivec2(i, 2), 0), d = texelFetch(uSacs, ivec2(i, 3), 0), e = texelFetch(uSacs, ivec2(i, 4), 0);
  Sac s; s.c = a.xyz; s.angle = a.w; s.n = b.xyz; s.wide = b.w; s.t = c.xyz; s.foot = c.w; s.b = cross(s.n, s.t); s.lean = d.xy; s.phase = d.z; s.pleat = d.w; s.scale = e.x; s.there = e.y; s.chance = e.z; s.gift = e.w; return s;
}
// where its skin is, seen from the middle of its rim: to the side, to the other side, and out
vec3 blown(Sac s, float u, float th, float rim) {
  float A = s.wide * s.scale, w = rim * s.scale, r, z, sn = max(sin(s.angle), .04), R = A / sn, H = R * (1. - cos(s.angle)); vec2 lean = vec2(0.);
  // (below the rim it is a stalk, that widens into the mass it comes from)
  if (u < 0.) { r = w * (1. + .5 * u * u); z = s.foot * s.scale * u; }
  else {
    float ps = s.angle * (1. - u); vec2 ball = vec2(R * sin(ps), R * (cos(ps) - cos(s.angle))), neck = vec2(A, A * u * min(1.2, s.angle)), q = mix(neck, ball, smoothstep(0., .35, u)); r = q.x * mix(w / A, 1., smoothstep(0., .75, u)); z = q.y;
    // (and none is quite round)
    float e = smoothstep(.05, .5, u) * smoothstep(1., .8, u); r *= 1. + e * (.050 * cos(2. * th + s.phase + 6. * s.chance) + .032 * cos(3. * th - 1.6 * s.phase + 17. * s.chance));
    float f = z / max(H, 1e-4); lean = s.lean * H * f * f; z -= .22 * dot(s.lean, s.lean) * H * f * f;
  }
  // (its folds are no two alike, and deeper on one side than on the other. Its bone holds it all the way round, so there are none at the rim itself)
  if (u > 0.) r *= 1. - s.pleat * (.5 - .5 * cos(floor(5. + 4. * s.chance) * th + 1.5 * sin(th + 21. * s.chance) + 1.1 * sin(2. * th + 1.4 * u + 9. * s.chance))) * (.62 + .38 * cos(th + 33. * s.chance)) * smoothstep(0., .22, u) * smoothstep(1., .35, u);
  return vec3(cos(th) * r + lean.x, sin(th) * r + lean.y, z);
}
// kind: how clear it is there (it holds its colour at the rim, and is clear toward the tip, the more so the fuller it is), how thick through, a number by chance (and before its point how far it bulges, in fifteenths), and how much of another's colour is in it
bool laid() {
  Sac s = sacOf(int(at.w + .5)); gP = gC = s.c; gOut = s.n; gN = dot(s.n, s.n) > .25 ? s.n : vec3(0., 1., 0.); gK = vec4(0.); gFoot = vec2(0.); if (s.there <= 0. || s.angle < .02) return false;
  float u = at.x, h = u < 0. ? .05 : .02, a = .07; vec3 p = blown(s, u, at.y, at.z), up = blown(s, min(u + h, .9995), at.y, at.z) - blown(s, u - h, at.y, at.z), on = blown(s, u, at.y + a, at.z) - blown(s, u, at.y - a, at.z), n = normalize(cross(on, up));
  gP = s.c + s.t * p.x + s.b * p.y + s.n * p.z; gN = s.t * n.x + s.b * n.y + s.n * n.z; float full = smoothstep(.6, 2.3, s.angle);
  gK = vec4(u < 0. ? u : smoothstep(-.05, .9, u) * mix(.30, 1., full), s.angle > 1.5708 ? s.wide * s.scale / max(sin(s.angle), .04) : s.wide * s.scale, floor(15.9 * smoothstep(.55, 1.50, s.angle)) + .02 + .96 * s.chance, s.gift);
  gFoot = step(1.2, s.there) * vec2(1. - smoothstep(1.35, 1.75, s.angle), 1.); return true;
}`;

/** What it is made of: a wall as thin as a bubble's, so that it is seen the most where one looks along it, and what fills it, which has the colour of the body and lets light through */
export const SAC_STUFF = /* glsl */ `
// (a bubble of a froth that is still pressed flat ends softly, or its edge would be as sharp as a coin's; and of what it stands on only the beginning is seen)
float footOf(float up, vec2 foot) { return up < 0. ? mix(1., smoothstep(-.7, -.05, up) * (1. - foot.x), foot.y) : mix(1., smoothstep(.02, .16, up), foot.x); }
struct Sack { vec3 N, c, own, ink; float wall, full, f, clear, wet; bool within; };
Sack sackOf(vec3 P, vec3 N, vec3 V, vec4 kind) {
  Sack s; s.within = dot(N, V) < 0.; if (s.within) N = -N;                                             // (its far wall is seen from within)
  vec3 w = vec3(cloud(P * 34., 2, .5), cloud(P * 34. + 13.7, 2, .5), cloud(P * 34. + 21.1, 2, .5)) - .5; s.N = N = normalize(N + .10 * w);
  float nv = max(dot(N, V), 0.); s.f = 1. - nv; s.clear = max(kind.x, 0.); float v = cloud(P * 21. + w * 5., 3, .55), vein = .5 * smoothstep(.60, .40, cloud(P * 13. + w * 3. + 3., 3, .5)) * (1. - s.clear);
  // (its stalk goes over into the mass that it comes from)
  float root = smoothstep(-.75, -.05, kind.x); s.wet = mix(.10, 1., smoothstep(-.30, .01, kind.x)) * mix(.03, 1., floor(kind.z) / 15.); // (and as long as it is flat all of it would show the same lamp: a white disc)
  s.wall = clamp(mix(.05, .72, pow(s.f, 3.)) * mix(1.2, .8, s.clear) + .34 * vein, 0., 1.) * root; s.full = s.within ? 0. : (1. - exp(-2. * kind.y * nv * mix(30., 5., smoothstep(0., .7, s.clear)) * (.5 + v))) * root;
  vec3 own = mix(uHigh, uAmber, .30 * smoothstep(.2, .8, (fract(kind.z) - .02) / .96)); s.c = mix(own, mix(uPale, vec3(1.), .30), .80 * smoothstep(.2, 1., s.clear) + .25 * vein); s.c = mix(s.c, uGift, kind.w * .85); s.ink = inked(kind.w * .85);
  s.own = mix(uAura, uFire, .6) * uOwn * (.35 + .65 * s.full);
  if (uBlack > 0.) { s.c = mix(s.c, vec3(.10, .09, .16), uBlack); s.own = mix(s.own, uAlive * (.10 + .75 * pow(s.f, 2.) + .35 * vein) * mix(1., .55, s.clear), uBlack); }
  if (uXray > 0.) { s.own = mix(s.own, mix(s.c, RAY, .5) * (.05 + .75 * s.f * s.f) * mix(.22, 1., smoothstep(.25, 1., floor(kind.z) / 15.)), uXray); } // (one that is still pressed flat is dim: a row of those, seen from the side, shone like teeth)
  s.own += mix(mix(s.c, mix(uFire, uGift, kind.w * .85), .4) * .50, s.own * .5, max(uBlack, uXray)) * passing(P) * (.15 + .75 * s.full + .45 * s.wall);
  return s;
}
// a lamp has a face, and what is wet and round shows it: a soft pane of light, bent as the skin is
float pane(vec3 P, vec3 Rf, vec3 at, vec3 aim, float size) {
  float k = dot(Rf, aim); if (k > -1e-3) return 0.; float t = dot(at - P, aim) / k; vec3 q = P + Rf * t - at, x = normalize(cross(vec3(0., 1., 0.), aim)), y = cross(aim, x); vec2 e = vec2(dot(q, x), dot(q, y)) / size; e *= e; return smoothstep(1.25, .72, dot(e, e));
}
// \`by\` is the light that comes to it, \`bare\` what of that reaches its wet skin, \`face\` how bright the lamp's own face is and how much of it is seen in the skin there
vec3 sackLit(Sack s, vec3 V, vec3 L, vec3 by, vec3 bare, vec3 face, float wide) { bare *= s.wet; face *= s.wet;
  float nl = dot(s.N, L), F = .035 + .965 * pow(s.f, 5.), through = pow(max(-nl, 0.), 2.);
  // (a lamp's face is far brighter than all else, and where one looks along the skin nearly all of it comes back: it stays a sheen that the colour is seen through)
  vec3 sheen = face * F * (s.within ? .5 : 1.); sheen /= 1. + max(sheen.r, max(sheen.g, sheen.b)) / .42;
  // (light that goes in at the back is gathered by it, as by a drop of water, and comes out on this side)
  vec3 wall = s.c / PI * by * (.60 * max(nl + .20, 0.) + .55 * max(-nl + .15, 0.)) * s.wall, in_ = s.c / PI * by * s.ink * (.07 + .95 * through + .30 * max(nl, 0.)) * s.full * mix(.72, .20, s.clear);
  vec3 hot = bare * uWet * (.55 * glint(s.N, V, L, sqrt(.0016 + wide)) + .22 * glint(s.N, V, L, sqrt(.03 + wide))) + sheen * smoothstep(0., .25, s.wall + s.full);
  return (wall + in_ + hot) * uDay;
}
float sackSeen(Sack s) { return 1. - (1. - s.wall * .85) * (1. - s.full * mix(.72, .16, s.clear)); }`;
