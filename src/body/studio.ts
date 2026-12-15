// The room the specimens are lit by: a dark gallery with a few soft light
// panels, baked once into a reflection map. Every lit surface picks it up, so
// glossy skin, wet tissue and polished bone show real highlights and the bone
// gets soft, directional fill instead of flat ambient light. Nothing in the
// room is ever drawn; only its reflections are seen.

import * as THREE from 'three';

export function studioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const room = new THREE.Scene();
  // the walls: near black, a touch lighter overhead than underfoot
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(50, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec3 vP; void main(){ float h = normalize(vP).y; gl_FragColor = vec4(mix(vec3(0.012, 0.011, 0.012), vec3(0.05, 0.05, 0.058), smoothstep(-0.4, 0.9, h)), 1.0); }',
    })
  );
  room.add(shell);
  const panel = (w: number, h: number, colour: [number, number, number], strength: number, pos: [number, number, number]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...colour).multiplyScalar(strength), side: THREE.DoubleSide }));
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  panel(34, 14, [1, 0.9, 0.78], 5, [-8, 40, 14]);     // the warm softbox overhead, a little in front
  panel(70, 22, [0.32, 0.52, 1], 1.4, [-6, 6, -44]);  // the cool projection wall behind
  panel(4, 40, [1, 0.86, 0.7], 3.2, [42, 10, 8]);     // a tall warm strip to the right, for edge highlights
  panel(4, 30, [0.7, 0.8, 1], 1.6, [-42, 4, 10]);     // and a cooler one to the left
  panel(40, 10, [0.45, 0.85, 0.3], 0.5, [10, -40, 8]); // living green from the plinth below

  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(room, 0.035).texture;
  pmrem.dispose();
  room.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    (m.material as THREE.Material | undefined)?.dispose();
  });
  return tex;
}
