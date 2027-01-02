// The shape of the threads that come out of a grown body, and what they are made of (out.ts says where they come out, soft.ts how they move).
//
// Each is as fine as a hair and draws down to nothing, clear toward its end, with lights in it and no knots. It leaves by an open pore, on
// a stalk of the body's own flesh. Where it is just now is a row of points, forty of them; the card lays a round skin about those.

/** how many points a thread has, and how many rows of numbers there are to each */
export const NODES = 40, THREAD_ROWS = 3;
export const THREAD_V = /* glsl */ `
in vec4 at; uniform sampler2D uThreads;                                    // at: how far along it (less than nothing in its stalk), how far round, and which of them
vec3 gP, gN; vec4 gK; float gLong; vec2 gTurn;
// For a picture that is drawn once, and not exposed many times over: which way out of it is and how far off the eye that way; where its lens is sharp, and how much anything is spread for each
// unit that it is off that. A thread out of focus is laid as broad as it is spread, soft, and fainter by as much: it is far too fine to be spread afterwards, as all the rest is
vec4 gSee = vec4(0.); vec2 gLens = vec2(0.); float gBlur = 0.;
#define position gP
#define normal gN
#define kind gK
vec4 node(int i, int k, int row) { return texelFetch(uThreads, ivec2(clamp(k, 0, ${NODES - 1}), i * ${THREAD_ROWS} + row), 0); }
// kind: how far along, how thick, a number by chance, and how much of another's colour is in it. \`wider\` is how much more there has to be of it for it to be seen at all
bool laidAs(float least) {
  int i = int(at.z + .5); vec4 own = node(i, 0, 2), more = node(i, 1, 2); gP = node(i, 0, 0).xyz; gN = vec3(0., 1., 0.); gK = vec4(0.); gLong = more.x; gTurn = vec2(1., 0.); if (own.w <= .004) return false;
  float s = at.x, rim = own.x, thick = own.z, r; vec3 p, t, x; vec3 n = node(i, 2, 2).xyz;
  if (s < 0.) { p = gP + n * own.y * s; t = n; x = node(i, 0, 1).xyz; r = rim * (.86 + .5 * s * s); gK.w = node(i, 0, 1).w; }
  else {
    float f = s * ${NODES - 1}., k = min(floor(f), ${NODES - 2}.), u = f - k; int q = int(k); vec4 b = node(i, q, 0), c = node(i, q + 1, 0), a = q > 0 ? node(i, q - 1, 0) : 2. * b - c, d = q < ${NODES - 2} ? node(i, q + 2, 0) : 2. * c - b; if (q == 0) a.xyz = b.xyz - n * length(c.xyz - b.xyz);
    p = .5 * ((2. * b + (c - a) * u + (2. * a - 5. * b + 4. * c - d) * u * u + (3. * b - a - 3. * c + d) * u * u * u)).xyz; t = normalize(.5 * ((c - a) + 2. * (2. * a - 5. * b + 4. * c - d) * u + 3. * (3. * b - a - 3. * c + d) * u * u).xyz + 1e-6 * n);
    vec4 e = mix(node(i, q, 1), node(i, q + 1, 1), u); x = e.xyz; gK.w = e.w; float way = s * more.x; r = thick * (.09 + .91 * pow(1. - s, 1.35)) + (rim * .86 - thick) * exp(-way * way / (rim * rim * 3.2) - way / (rim * 2.2)); r *= smoothstep(1., .985, s) * .9 + .1;
  }
  x = normalize(x - t * dot(x, t)); vec3 y = cross(t, x); gBlur = gLens.y * abs(gSee.w - dot(p, gSee.xyz) - gLens.x); float g = max(r, least) + .8 * gBlur; gN = x * cos(at.y) + y * sin(at.y); gP = p + gN * g; gTurn = vec2(cos(at.y), sin(at.y)); gK.x = s; gK.y = r / g; gK.z = more.y; return true;
}
bool laid() { return laidAs(0.); }`;

export const THREAD_STUFF = /* glsl */ `
struct Fine { vec3 N, c, ink, own; float f, wall, core, seen, root; };
float lensed = 0.;   // (how far the lens spreads it there)
// \`turn\` is how far round it one is, \`long_\` how long it is, \`beat\` how far the light in it has run, \`lit\` how strong that is, and \`step_\` how far one goes along it from one point of the picture to the next
Fine fineOf(vec3 P, vec3 N, vec3 V, vec4 kind, vec2 turn, float long_, float beat, float lit, float step_) {
  Fine s; s.N = N; float a = max(kind.x, 0.), l = a * long_, root = smoothstep(.055, -.015, kind.x), nv = max(dot(N, V), 0.), on = step(0., kind.x); s.f = 1. - nv; s.root = root;
  // It is a thread of clear flesh: one sees through its middle, and its edges are bright. There is a fine canal in it, that keeps the colour of the body for longer than the rest
  vec3 own = mix(uHigh, uAmber, .3 * kind.z), pale = mix(uPale, vec3(1.), .55); own = mix(own, uGift, kind.w * .9); pale = mix(pale, mix(uGift, vec3(1.), .45), kind.w * .8);
  s.core = smoothstep(.80, .97, nv) * mix(.55, .06, pow(a, .5)); s.wall = mix(.04, .80, pow(s.f, 2.2)); s.c = mix(mix(own, pale, clamp(.30 + 1.6 * a, 0., 1.)), own, max(.85 * root, .8 * s.core)); s.ink = mix(vec3(1.), inked(kind.w * .9), max(.6 * root, s.core));
  // (its skin has fine bands about it, none like the next, that catch the light: one sees them from quite near)
  float px = step_ + 1e-5, fine = smoothstep(.0060, .0018, max(px, lensed)), band = cloud(vec3(l * 190. + .55 * turn.x, kind.z * 40. + .35 * turn.y, 3.7), 2, .5) - .5; s.wall = max(0., s.wall + .30 * band * fine * on * (1. - root)); s.N = normalize(N + .16 * band * fine * on * (N - V * nv));
  s.seen = clamp(mix(mix(.95, .40, pow(a, .7)) * s.wall + s.core + .05, .90, root), 0., 1.) * mix(smoothstep(-1., -.35, kind.x), 1., on);
  // (and there are lights in its canal, each at its place: a beat runs along them from the body outward)
  float x = (fract(l / .085 - .8) - .5) * .085, w = max(max(.0041, .7 * px), .55 * lensed), dot_ = exp(-x * x / (w * w)) * (.0041 / w) * smoothstep(.35, .92, nv), halo = .16 * exp(-x * x / (.017 * .017)), wave = pow(.5 + .5 * cos(6.2832 * (a * 1.25 - beat + kind.z)), 4.), k = (dot_ + halo) * (.30 + 1.8 * lit * wave) * mix(1., .55, a) * smoothstep(.02, .09, a) * smoothstep(1., .93, a);
  vec3 fire = mix(mix(mix(uFire, uGift, kind.w), pale, .35), vec3(1.), .30 * wave); s.own = mix(uAura, uFire, .5) * uOwn * .5 + fire * k * 1.25; s.seen = max(s.seen, min(.9, k));
  if (uBlack > 0.) { s.c = mix(s.c, vec3(.10, .09, .16), uBlack); s.own = mix(s.own, uAlive * (.05 + .30 * s.core + .22 * s.wall + 1.7 * k) * mix(1., .55, a), uBlack); }
  if (uXray > 0.) { s.own = mix(s.own, mix(s.c, RAY, .6) * (.05 + .55 * s.f * s.f), uXray); }
  float there = clamp(kind.y, 0., 1.), soft = 1. - there; there *= mix(1., 1.5 * smoothstep(0., .85, nv), soft); s.own *= there; s.seen *= there; return s;   // (finer than a point of the picture it is drawn wider, with soft edges, and fainter by as much)
}
vec3 fineLit(Fine s, vec3 V, vec3 L, vec3 by, vec3 bare, float wide) {
  float nl = dot(s.N, L), F = .04 + .96 * pow(s.f, 5.); vec3 in_ = s.c / PI * by * s.ink * mix(.50 + .34 * max(nl, 0.) + .52 * max(-nl, 0.), .75 * max(nl + .2, 0.), s.root), hot = bare * uWet * .5 * (.55 * glint(s.N, V, L, sqrt(.004 + wide)) + .30 * glint(s.N, V, L, sqrt(.05 + wide))) * (1. + F);
  return (in_ * s.seen + hot * min(1., .35 + s.seen)) * clamp(s.seen * 4., 0., 1.) * uDay;
}`;
