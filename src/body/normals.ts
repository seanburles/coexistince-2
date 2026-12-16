// Which way a moving surface faces, worked out afresh from where its points are.
//
// three.js has its own (computeVertexNormals), which is written for surfaces that are made
// once. A skin that moves every frame needs it every frame, and this does the same sums on
// the bare numbers: weighted by the size of each face, as three's are.

export function normalsInto(pos: ArrayLike<number>, index: ArrayLike<number>, nor: Float32Array) {
  nor.fill(0);
  for (let i = 0, n = index.length; i < n; i += 3) {
    const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3;
    const bx = pos[b], by = pos[b + 1], bz = pos[b + 2];
    const ux = pos[c] - bx, uy = pos[c + 1] - by, uz = pos[c + 2] - bz;
    const vx = pos[a] - bx, vy = pos[a + 1] - by, vz = pos[a + 2] - bz;
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    nor[a] += x; nor[a + 1] += y; nor[a + 2] += z;
    nor[b] += x; nor[b + 1] += y; nor[b + 2] += z;
    nor[c] += x; nor[c + 1] += y; nor[c + 2] += z;
  }
  for (let i = 0, n = nor.length; i < n; i += 3) {
    const x = nor[i], y = nor[i + 1], z = nor[i + 2], l = Math.sqrt(x * x + y * y + z * z) || 1;
    nor[i] = x / l; nor[i + 1] = y / l; nor[i + 2] = z / l;
  }
}
