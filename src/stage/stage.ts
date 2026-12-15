// The stage: a dark room with one soft key and one cool rim, in which bodies are stood,
// turned and looked through. Every page that shows a body shows it on one of these.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { growShellAside } from '../body/grow';
import { growTissue, type Tissue } from '../body/tissue';
import { growStrands, type Strands } from '../body/strands';
import { growCilia, growFungus, growMist, growNuclei, growVines, weave, type Extra } from '../body/elements';
import { growCore, growMantle, type Soft } from '../body/soft';
import { noise3, rng } from '../body/rng';

/** The colours and smaller things an inner body is given. A body with no look is one plain colour. */
export interface Look {
  /** the colours of its bladders: the ones at the ports first, then the ones between */
  tints?: string[];
  /** the colour of the core where its strands meet, and of the gel in the strands */
  core?: string;
  gel?: string;
  /** the way a mantle's open seam faces */
  seam?: [number, number, number];
  elements?: Element[];
}

/** What in the world a thing grows by. Each is a level from 0 to 1, made from a reading. */
export type By = 'wet' | 'damp' | 'moon' | 'tide' | 'warm' | 'light' | 'wind' | 'mist' | 'swell' | 'haze' | 'flow';
export type Levels = Partial<Record<By, number>>;
export type Inner = 'chambers' | 'strands' | 'mantle' | 'core' | 'none';

export interface Element {
  kind: 'nuclei' | 'cilia' | 'fungus' | 'vines' | 'drape' | 'mist';
  /** what it is rooted in: a part of the inner body, the bone itself, or under the wall */
  on: 'creases' | 'crowns' | 'nodes' | 'core' | 'edge' | 'sheet' | 'shell' | 'wall' | 'air';
  colour: string;
  /** a second colour, for the tips of hairs and vines */
  tip?: string;
  count: number;
  /** a nucleus's or a cap's width, a hair's length, or a vine's thickness, as a part of the body's size */
  size: number;
  /** how fat a hair is, as a part of its length */
  thick?: number;
  /** the reading it grows by; left out, it is always full grown */
  by?: By;
}
const hex = (c: string) => new THREE.Color(c).getHex();
import { boneMaterial } from '../body/bone';
import { studioEnvironment } from '../body/studio';
import { former, type Recipe, type Shell } from '../body/shell';

/** A small or touch-first screen is given a coarser shell and a plainer room, so it can keep up. */
export const LITE = typeof window !== 'undefined' && window.matchMedia('(max-width: 720px), (pointer: coarse)').matches;

export type Part = 'whole' | 'shell' | 'tissue';

export interface Body {
  recipe: Recipe;
  group: THREE.Group;
  shell: Shell;
  /** the inner body, of whichever kind it is: chambers that fill, or strands that carry gel */
  tissue: Tissue | null;
  strands: Strands | null;
  soft: Soft | null;
  /** the smaller things that ride on the inner body */
  extras: Extra[];
  /** tell it how the world stands: whatever grows by a reading grows toward its level */
  feed(levels: Levels): void;
  /** the middle of the body and how far it reaches, in its own space */
  centre: THREE.Vector3;
  radius: number;
  /** the place on it a label should point to: its leading port, or where it reaches furthest */
  mark: THREE.Vector3;
  show(part: Part): void;
  dispose(): void;
}

/** A whole body from a recipe: the shell is grown aside, the inner body once the shell is back. */
export async function growBody(recipe: Recipe, inner: boolean | Inner, look: Look = {}): Promise<Body> {
  if (LITE && recipe.res > 176) recipe = { ...recipe, res: 176 };
  const shell = await growShellAside(recipe);
  const group = new THREE.Group();
  const bone = new THREE.Mesh(shell.geometry, boneMaterial());
  bone.castShadow = bone.receiveShadow = true;
  group.add(bone);
  const tissue = inner === true || inner === 'chambers' ? growTissue(recipe, shell.wall, look.tints?.map(hex)) : null;
  const strands = inner === 'strands' ? growStrands(recipe, shell.wall, look.core ? hex(look.core) : undefined, look.gel ? hex(look.gel) : undefined) : null;
  if (tissue) {
    tissue.mesh.frustumCulled = false;
    group.add(tissue.mesh);
  }
  if (strands) group.add(strands.mesh);
  const tints = look.tints?.map(hex);
  const soft = inner === 'mantle' ? growMantle(recipe, shell.wall, tints && tints.length >= 4 ? tints : [0x7a4fc0, 0x5a3aa8, 0x4fc4b8, 0xf08a4b], new THREE.Vector3(...(look.seam ?? [0.45, 0, 1])))
    : inner === 'core' ? growCore(recipe, shell.wall, tints && tints.length >= 2 ? tints : [0x3d2f8f, 0xbfe6e2]) : null;
  if (soft) group.add(soft.mesh);
  const form = former(recipe.form, recipe.seed);
  const b = shell.geometry.boundingSphere!;
  const extras: Extra[] = [], grows: { extra: Extra; by: By }[] = [], onBone = new Set<Extra>();

  // the bone itself, as somewhere to root things: it does not move, so it is read once
  const bonePos = shell.geometry.getAttribute('position').array as Float32Array, boneNor = shell.geometry.getAttribute('normal').array as Float32Array;
  const boneSpots = (count: number, seed: number, apart: number, under = false) => {
    const pick = rng(seed), got: number[] = [], n = bonePos.length / 3, apart2 = apart * apart;
    for (let tries = 0; got.length < count && tries < count * 400; tries++) {
      const v = Math.floor(pick() * n), o = v * 3;
      const x = bonePos[o] - b.center.x, y = bonePos[o + 1] - b.center.y, z = bonePos[o + 2] - b.center.z, l = Math.hypot(x, y, z) || 1;
      if (under) {
        // on the underside of a rib, anywhere on the body, so that what is rooted there hangs clear
        if (boneNor[o + 1] > -0.75) continue;
      } else {
        // on the outside of a rib, facing out; and only in the patches where it has taken hold
        if ((boneNor[o] * x + boneNor[o + 1] * y + boneNor[o + 2] * z) / l < 0.72) continue;
        if (noise3(x * 2.1 + 13, y * 2.1 + 13, z * 2.1 + 13, seed) < 0.12) continue;
      }
      if (got.some((g) => (bonePos[g * 3] - bonePos[o]) ** 2 + (bonePos[g * 3 + 1] - bonePos[o + 1]) ** 2 + (bonePos[g * 3 + 2] - bonePos[o + 2]) ** 2 < apart2)) continue;
      got.push(v);
    }
    return got;
  };
  // cells a vine must keep out of: the ports and the open end belong to the inner body
  const size = new Map<number, number>();
  shell.wall.group.forEach((g) => size.set(g, (size.get(g) ?? 0) + 1));
  const barred = (i: number) => (size.get(shell.wall.group[i]) ?? 1) > 1;

  (look.elements ?? []).forEach((e, i) => {
    const seed = recipe.seed * 31 + i * 7 + 5;
    let extra: Extra | null = null;
    if (e.kind === 'mist') {
      extra = growMist((d, s, out) => form.place(d, s, 0, out), e.size, hex(e.colour), LITE ? Math.round(e.count / 2) : e.count, seed);
    } else if (e.kind === 'drape') {
      const spots = boneSpots(e.count, seed, e.size * 0.12, true);
      if (spots.length > 0) extra = growCilia({ pos: bonePos, normals: () => boneNor }, spots, hex(e.colour), e.size, seed, { tip: e.tip ? hex(e.tip) : undefined, thick: e.thick ?? 0.03, hang: 1 });
    } else if (e.kind === 'vines') {
      const pick = rng(seed), routes: THREE.Vector3[][] = [];
      const second = shell.wall.depth > 0 ? { cells: shell.wall.inner, depth: shell.wall.depth } : null;
      // rooted in the core where there is one, and under the wall where not
      const depth = soft?.kind === 'core' ? shell.wall.depth * 0.3 : second ? second.depth * 0.8 : 0.6;
      for (let k = 0, tries = 0; k < e.count && tries < e.count * 12; tries++) {
        const y = pick() * 1.7 - 0.85, a = pick() * Math.PI * 2, c = Math.sqrt(1 - y * y);
        const route = weave(form, shell.wall.sites, barred, new THREE.Vector3(Math.cos(a) * c, y, Math.sin(a) * c), depth, 3 + Math.floor(pick() * 5), seed + tries * 13, second);
        if (route.length < 4) continue;
        routes.push(route);
        k++;
      }
      if (routes.length > 0) extra = growVines(routes, hex(e.colour), hex(e.tip ?? e.colour), e.size, seed);
    } else {
      let skin = null, spots: number[] = [], wave: number[] | undefined;
      if (e.on === 'shell') {
        skin = { pos: bonePos, normals: () => boneNor };
        spots = boneSpots(e.count, seed, e.size * 0.7);
      } else if (tissue && (e.on === 'creases' || e.on === 'crowns')) {
        tissue.step(0, 0);
        skin = tissue.skin;
        spots = tissue.spots(e.on, e.count, seed, e.kind === 'nuclei' ? e.size * 2.4 : e.kind === 'fungus' ? e.size * 0.8 : e.size * 0.22);
      } else if (strands && (e.on === 'nodes' || e.on === 'core')) {
        skin = strands.skin;
        spots = strands.spots(e.on, e.count, seed);
      } else if (soft && (e.on === 'edge' || e.on === 'sheet' || e.on === 'core')) {
        skin = soft.skin;
        spots = soft.spots(e.on, e.count, seed);
        if (e.on === 'edge') wave = spots.map((v) => soft.phase(v));
      }
      if (!skin || spots.length === 0) return;
      extra = e.kind === 'nuclei' ? growNuclei(skin, spots, hex(e.colour), e.size, seed)
        : e.kind === 'fungus' ? growFungus(skin, spots, hex(e.colour), e.size, seed)
        : growCilia(skin, spots, hex(e.colour), e.size, seed, { tip: e.tip ? hex(e.tip) : undefined, thick: e.thick, wave });
    }
    if (!extra) return;
    if (e.by) grows.push({ extra, by: e.by });
    if (e.on === 'shell' || e.on === 'air') onBone.add(extra);
    extras.push(extra);
    group.add(extra.mesh);
  });
  const mark = new THREE.Vector3(), d = new THREE.Vector3(), p = new THREE.Vector3();
  if (tissue && tissue.chambers.length > 0) {
    form.place(tissue.chambers[0].dir, 1, 0.05, mark);
  } else if (strands) {
    form.place(strands.way(0, d), 1, 0.05, mark);
  } else if (soft?.kind === 'mantle' && recipe.form.open > 0) {
    // its lip, where it stands out of the open end
    form.place(d.set(0.3, 0.95, 0.1).normalize(), 0.75, 0, mark);
  } else {
    // no port to point at: the place the wall stands furthest out, among the directions toward the viewer's side
    let far = 0;
    for (let i = 0; i < 600; i++) {
      const y = 1 - (2 * (i + 0.5)) / 600, c = Math.sqrt(1 - y * y), a = i * 2.399963;
      d.set(Math.cos(a) * c, y, Math.sin(a) * c);
      const l = form.place(d, 1, 0, p).length();
      if (l > far) { far = l; mark.copy(p); }
    }
  }
  return {
    recipe, group, shell, tissue, strands, soft, extras, mark,
    centre: b.center.clone(),
    radius: b.radius,
    feed(levels) {
      for (const g of grows) { const l = levels[g.by]; if (l !== undefined) g.extra.grow = l; }
      if (soft?.kind === 'mantle') {
        if (levels.damp !== undefined) soft.hold = levels.damp;
        if (levels.wind !== undefined) soft.pace = 0.5 + 1.8 * levels.wind;
      }
      // a core draws in more often the more of the moon is lit
      if (soft?.kind === 'core' && levels.moon !== undefined) soft.pace = 0.6 + 0.9 * levels.moon;
    },
    show(part) {
      bone.visible = part !== 'tissue';
      if (tissue) tissue.mesh.visible = part !== 'shell';
      if (strands) strands.mesh.visible = part !== 'shell';
      if (soft) soft.mesh.visible = part !== 'shell';
      // what is rooted in the bone is shown with the bone, and with nothing else
      for (const x of extras) x.mesh.visible = onBone.has(x) ? part === 'whole' : part !== 'shell';
    },
    dispose() {
      shell.geometry.dispose();
      (bone.material as THREE.Material).dispose();
      tissue?.dispose();
      strands?.dispose();
      soft?.dispose();
      for (const x of extras) x.dispose();
    },
  };
}

export interface Stage {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  renderer: THREE.WebGLRenderer;
  bodies: Body[];
  /** true where the visitor has asked for less motion: nothing turns or is pressed on its own */
  calm: boolean;
  paused: boolean;
  add(body: Body): void;
  remove(body: Body): void;
  /** stand back far enough to hold everything on the stage */
  fit(pad?: number): void;
  /** called every frame the stage is not paused */
  each(fn: (dt: number, secs: number) => void): void;
  /** called after every frame is drawn, paused or not: for labels that follow a body */
  drawn(fn: () => void): void;
  /** the body under a point of the page, if there is one */
  pick(clientX: number, clientY: number): Body | null;
  /** look from one side: `dir` is the way from the middle to the camera; `near` under 1 comes closer than a fit */
  face(dir: THREE.Vector3, near?: number, toward?: THREE.Vector3): void;
  /** put the camera back where the last fit or facing left it */
  home(): void;
  /** where a point of the room falls on the page, in pixels from the canvas's corner */
  onPage(p: THREE.Vector3): { x: number; y: number; shown: boolean };
  /** the picture as it stands, as a PNG */
  still(): string;
  dispose(): void;
}

export function createStage(canvas: HTMLCanvasElement, o: { turn?: boolean; ground?: number; motes?: boolean } = {}): Stage {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(LITE ? 1.5 : 2, window.devicePixelRatio));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const ground = o.ground ?? 0x0c0c0e;
  const scene = new THREE.Scene();
  // the room is a little lighter behind the middle of the picture, so a body is seen against depth
  const back = document.createElement('canvas');
  back.width = back.height = 256;
  const pen = back.getContext('2d')!, glow = pen.createRadialGradient(128, 128, 0, 128, 128, 180);
  const lit = new THREE.Color(ground).offsetHSL(0, 0, 0.055);
  glow.addColorStop(0, `#${lit.getHexString()}`);
  glow.addColorStop(0.75, `#${new THREE.Color(ground).getHexString()}`);
  pen.fillStyle = glow;
  pen.fillRect(0, 0, 256, 256);
  const wallpaper = new THREE.CanvasTexture(back);
  wallpaper.colorSpace = THREE.SRGBColorSpace;
  scene.background = wallpaper;
  // a reflection map of a dark gallery: soft, directional fill, and highlights that read as a room
  scene.environment = studioEnvironment(renderer);
  // the far side of a body sinks into the dark, so the near ribs read against it
  const dark = new THREE.Fog(ground, 1, 10);
  scene.fog = dark;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 60);
  camera.position.set(2.6, 1.1, 3.6);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.enablePan = false;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  controls.autoRotate = (o.turn ?? true) && !calm;
  controls.autoRotateSpeed = 0.5;

  const sky = new THREE.HemisphereLight(0xdfe6ff, 0x2a211a, 0.35);
  const key = new THREE.DirectionalLight(0xfff4e6, 1.9);
  // the lattice shades itself: ribs cast onto the ribs and the tissue behind them
  key.castShadow = true;
  key.shadow.mapSize.setScalar(LITE ? 1024 : 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.006;
  const rim = new THREE.DirectionalLight(0x9db4ff, 0.8);
  scene.add(sky, key, key.target, rim, rim.target);

  // the shade a rib throws on what lies close behind and beside it
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType }));
  composer.addPass(new RenderPass(scene, camera));
  const close = new GTAOPass(scene, camera, 1, 1);
  close.updateGtaoMaterial({ radius: 0.14, thickness: 1.2, scale: 1.1, distanceExponent: 1.4 });
  close.blendIntensity = 0.75;
  close.enabled = !LITE;
  composer.addPass(close);
  composer.addPass(new OutputPass());

  // what hangs in the liquid: a few pale specks that rise slowly and sway
  const drift = { uTime: { value: 0 }, uSize: { value: 1 } };
  let motes: THREE.Points | null = null;
  if (o.motes) {
    const N = LITE ? 90 : 190, at = new Float32Array(N * 3), seed = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      at[i * 3] = (Math.random() * 2 - 1) * 2.4;
      at[i * 3 + 1] = (Math.random() * 2 - 1) * 1.3;
      at[i * 3 + 2] = (Math.random() * 2 - 1) * 2.4;
      seed[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(at, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    motes = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: drift, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute float aSeed; uniform float uTime; uniform float uSize; varying float vA;
        void main() {
          vec3 p = position;
          p.y = mod(p.y + uTime * 0.012 * (0.4 + aSeed) + 1.3, 2.6) - 1.3;
          p += 0.07 * vec3(sin(uTime * 0.21 + aSeed * 31.0), sin(uTime * 0.13 + aSeed * 17.0), cos(uTime * 0.17 + aSeed * 23.0));
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = max(1.0, uSize * (0.4 + aSeed) / -mv.z);
          // faint at the top and bottom of their rise, so none is seen to appear
          vA = (0.3 + 0.7 * fract(aSeed * 7.3)) * smoothstep(1.3, 0.9, abs(p.y));
        }`,
      fragmentShader: `
        varying float vA;
        void main() {
          float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
          gl_FragColor = vec4(vec3(0.86, 0.9, 1.0), a * a * vA * 0.2);
        }`,
    }));
    motes.frustumCulled = false;
    scene.add(motes);
  }

  const bodies: Body[] = [];
  const fns: ((dt: number, secs: number) => void)[] = [];
  const after: (() => void)[] = [];
  const middle = new THREE.Vector3(), v = new THREE.Vector3(), from = new THREE.Vector3(), held = new THREE.Vector3();
  const ray = new THREE.Raycaster(), ball = new THREE.Sphere(), ndc = new THREE.Vector2();
  let reach = 1, fitted = 1;
  const specks = () => { drift.uSize.value = (0.009 * reach * renderer.domElement.height) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))); };

  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w === 0 || h === 0) return;
    renderer.setSize(w, h, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    specks();
  };
  const watch = new ResizeObserver(size);
  watch.observe(canvas);
  size();

  const stage: Stage = {
    scene, camera, controls, renderer, bodies, calm, paused: false,
    add(body) {
      bodies.push(body);
      scene.add(body.group);
    },
    remove(body) {
      const i = bodies.indexOf(body);
      if (i >= 0) bodies.splice(i, 1);
      scene.remove(body.group);
    },
    fit(pad = 1.12) {
      if (bodies.length === 0) return;
      middle.set(0, 0, 0);
      for (const b of bodies) middle.add(b.group.localToWorld(v.copy(b.centre)));
      middle.divideScalar(bodies.length);
      reach = 0;
      for (const b of bodies) reach = Math.max(reach, b.group.localToWorld(v.copy(b.centre)).distanceTo(middle) + b.radius);
      // a wide stage is fitted by its width, a tall one by its height
      const half = THREE.MathUtils.degToRad(camera.fov / 2);
      const narrow = Math.min(half, Math.atan(Math.tan(half) * camera.aspect));
      const away = (reach * pad) / Math.sin(narrow);
      camera.position.sub(controls.target).setLength(away).add(middle);
      controls.target.copy(middle);
      controls.minDistance = away * 0.35;
      controls.maxDistance = away * 2.2;
      key.target.position.copy(middle);
      const sc = key.shadow.camera;
      sc.left = sc.bottom = -reach * 1.1;
      sc.right = sc.top = reach * 1.1;
      sc.near = reach * 0.5;
      sc.far = reach * 9;
      sc.updateProjectionMatrix();
      from.copy(camera.position);
      held.copy(middle);
      fitted = away;
      if (motes) { motes.position.copy(middle); motes.scale.setScalar(reach); }
      specks();
    },
    each(fn) { fns.push(fn); },
    drawn(fn) { after.push(fn); },
    pick(x, y) {
      const r = canvas.getBoundingClientRect();
      ray.setFromCamera(ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), camera);
      let hit: Body | null = null, near = Infinity;
      for (const b of bodies) {
        ball.set(b.group.localToWorld(v.copy(b.centre)), b.radius * 0.92);
        const at = ray.ray.intersectSphere(ball, v);
        if (at && at.distanceTo(camera.position) < near) { near = at.distanceTo(camera.position); hit = b; }
      }
      return hit;
    },
    face(dir, near = 1, toward) {
      const away = fitted * near;
      controls.target.copy(toward ?? middle);
      camera.position.copy(controls.target).addScaledVector(v.copy(dir).normalize(), away);
      controls.minDistance = Math.min(controls.minDistance, away * 0.5);
      held.copy(controls.target);
      from.copy(camera.position);
    },
    home() {
      camera.position.copy(from);
      controls.target.copy(held);
    },
    onPage(p) {
      v.copy(p).project(camera);
      return { x: (v.x * 0.5 + 0.5) * canvas.clientWidth, y: (-v.y * 0.5 + 0.5) * canvas.clientHeight, shown: v.z < 1 };
    },
    still() {
      composer.render();
      return canvas.toDataURL('image/png');
    },
    dispose() {
      renderer.setAnimationLoop(null);
      watch.disconnect();
      for (const b of bodies) b.dispose();
      composer.dispose();
      renderer.dispose();
    },
  };

  let last = performance.now(), secs = 0;
  renderer.setAnimationLoop(() => {
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!stage.paused) {
      secs += dt;
      drift.uTime.value = secs;
      for (const b of bodies) {
        if (b.tissue?.mesh.visible) b.tissue.step(dt, secs);
        if (b.strands?.mesh.visible) b.strands.step(dt, secs);
        if (b.soft?.mesh.visible) b.soft.step(dt, secs);
        for (const x of b.extras) if (x.mesh.visible) x.step(dt, secs);
      }
      for (const fn of fns) fn(dt, secs);
    }
    controls.update();
    // the key stands over the viewer's left shoulder and the rim behind the body, wherever the viewer goes
    const round = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z);
    key.position.set(Math.sin(round - 0.75) * 2.6, 3, Math.cos(round - 0.75) * 2.6).multiplyScalar(reach).add(middle);
    rim.position.set(Math.sin(round + 2.5) * 2, 0.4, Math.cos(round + 2.5) * 2).add(middle);
    rim.target.position.copy(middle);
    const d = camera.position.distanceTo(controls.target);
    dark.near = d - reach * 0.5;
    dark.far = d + reach * 3;
    composer.render();
    for (const fn of after) fn();
  });

  return stage;
}
