// Shells are grown aside, off the page's own thread, so nothing on the page waits for one.

import { growShell, type Recipe } from './shell';

self.onmessage = (e: MessageEvent<{ id: number; recipe: Recipe }>) => {
  const s = growShell(e.data.recipe);
  const g = s.geometry;
  const position = g.getAttribute('position').array as Float32Array;
  const normal = g.getAttribute('normal').array as Float32Array;
  const ao = g.getAttribute('aAO').array as Float32Array;
  const axis = g.getAttribute('aAxis').array as Float32Array, born = g.getAttribute('aBorn').array as Float32Array;
  const index = g.getIndex()!.array as Uint32Array;
  // (which of it is pearl, where it has pearls)
  const bead = (g.getAttribute('aBead')?.array as Float32Array | undefined) ?? null;
  const flat = (v: { x: number; y: number; z: number }[]) => {
    const out = new Float32Array(v.length * 3);
    v.forEach((p, i) => { out[i * 3] = p.x; out[i * 3 + 1] = p.y; out[i * 3 + 2] = p.z; });
    return out;
  };
  const sites = flat(s.wall.sites), inner = flat(s.wall.inner);
  const out = { id: e.data.id, position, normal, ao, axis, born, bead, index, sites, inner, depth: s.wall.depth, group: s.wall.group, ports: s.wall.ports, veiled: s.wall.veiled ?? null, margins: s.wall.margins ?? null, stands: s.wall.stands ?? null, counts: s.counts, ms: s.ms };
  (self as unknown as Worker).postMessage(out, [position.buffer, normal.buffer, ao.buffer, axis.buffer, born.buffer, index.buffer, sites.buffer, inner.buffer, s.wall.group.buffer, ...(bead ? [bead.buffer] : []), ...(s.wall.stands ? [s.wall.stands.buffer] : [])]);
};
