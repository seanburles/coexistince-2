// A skin drawn over a field of distances: wherever the field crosses zero, a surface.
// One point is placed in every small cube the surface passes through, and neighbours
// are joined. The result is closed wherever the body is closed, which is what a
// printed shell will later need.

export interface Skin {
  position: Float32Array;
  normal: Float32Array;
  index: Uint32Array;
}

// the twelve edges of a cube, as pairs of its eight corners
const EDGES = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7];

export function surfaceNets(
  F: Float32Array, nx: number, ny: number, nz: number,
  h: number, ox: number, oy: number, oz: number,
): Skin {
  let cap = 1 << 16, nv = 0;
  let pos = new Float32Array(cap * 3), nor = new Float32Array(cap * 3);
  let icap = 1 << 18, ni = 0;
  let idx = new Uint32Array(icap);
  const sxy = nx * ny;
  let prev = new Int32Array(sxy), cur = new Int32Array(sxy);
  const c = new Float32Array(8);

  const quad = (a: number, b: number, d: number, e: number, out: boolean) => {
    if (ni + 6 > icap) {
      icap *= 2;
      const next = new Uint32Array(icap);
      next.set(idx);
      idx = next;
    }
    if (out) {
      idx[ni++] = a; idx[ni++] = b; idx[ni++] = d;
      idx[ni++] = a; idx[ni++] = d; idx[ni++] = e;
    } else {
      idx[ni++] = a; idx[ni++] = d; idx[ni++] = b;
      idx[ni++] = a; idx[ni++] = e; idx[ni++] = d;
    }
  };

  for (let z = 0; z < nz - 1; z++) {
    for (let y = 0; y < ny - 1; y++) {
      for (let x = 0; x < nx - 1; x++) {
        const i = x + y * nx + z * sxy;
        const f0 = F[i], f1 = F[i + 1], f2 = F[i + nx], f3 = F[i + nx + 1];
        const f4 = F[i + sxy], f5 = F[i + sxy + 1], f6 = F[i + sxy + nx], f7 = F[i + sxy + nx + 1];
        const mask =
          (f0 < 0 ? 1 : 0) | (f1 < 0 ? 2 : 0) | (f2 < 0 ? 4 : 0) | (f3 < 0 ? 8 : 0) |
          (f4 < 0 ? 16 : 0) | (f5 < 0 ? 32 : 0) | (f6 < 0 ? 64 : 0) | (f7 < 0 ? 128 : 0);
        if (mask === 0 || mask === 255) continue;
        c[0] = f0; c[1] = f1; c[2] = f2; c[3] = f3; c[4] = f4; c[5] = f5; c[6] = f6; c[7] = f7;

        let sx = 0, sy = 0, sz = 0, n = 0;
        for (let e = 0; e < 24; e += 2) {
          const a = EDGES[e], b = EDGES[e + 1];
          const fa = c[a], fb = c[b];
          if ((fa < 0) === (fb < 0)) continue;
          const t = fa / (fa - fb);
          const ax = a & 1, ay = (a >> 1) & 1, az = (a >> 2) & 1;
          sx += ax + ((b & 1) - ax) * t;
          sy += ay + (((b >> 1) & 1) - ay) * t;
          sz += az + (((b >> 2) & 1) - az) * t;
          n++;
        }

        if (nv === cap) {
          cap *= 2;
          const p2 = new Float32Array(cap * 3), n2 = new Float32Array(cap * 3);
          p2.set(pos); n2.set(nor);
          pos = p2; nor = n2;
        }
        pos[nv * 3] = ox + (x + sx / n) * h;
        pos[nv * 3 + 1] = oy + (y + sy / n) * h;
        pos[nv * 3 + 2] = oz + (z + sz / n) * h;
        // the way the field climbs is the way the surface faces
        let gx = f1 - f0 + f3 - f2 + f5 - f4 + f7 - f6;
        let gy = f2 - f0 + f3 - f1 + f6 - f4 + f7 - f5;
        let gz = f4 - f0 + f5 - f1 + f6 - f2 + f7 - f3;
        const gl = Math.hypot(gx, gy, gz) || 1;
        nor[nv * 3] = gx / gl; nor[nv * 3 + 1] = gy / gl; nor[nv * 3 + 2] = gz / gl;

        const k = x + y * nx;
        cur[k] = nv++;
        const inside = f0 < 0;
        if (y > 0 && z > 0 && inside !== f1 < 0) quad(cur[k], cur[k - nx], prev[k - nx], prev[k], inside);
        if (x > 0 && z > 0 && inside !== f2 < 0) quad(cur[k], prev[k], prev[k - 1], cur[k - 1], inside);
        if (x > 0 && y > 0 && inside !== f4 < 0) quad(cur[k], cur[k - 1], cur[k - 1 - nx], cur[k - nx], inside);
      }
    }
    const swap = prev; prev = cur; cur = swap;
  }

  return { position: pos.slice(0, nv * 3), normal: nor.slice(0, nv * 3), index: idx.slice(0, ni) };
}
