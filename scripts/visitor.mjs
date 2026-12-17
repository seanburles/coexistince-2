// Puts what reads the visitor where the site can serve it.
//
// The camera is read on the visitor's own device and nowhere else, so everything that does the reading is served by this
// site: nothing is asked of another. The two models are kept in public/visitor. What runs them comes with the
// @mediapipe/tasks-vision package, and is copied from there before the site is built or served, so it is never out of
// step with the package and is not kept twice.

import { cp, mkdir, readdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const from = fileURLToPath(new URL('../node_modules/@mediapipe/tasks-vision/wasm/', import.meta.url));
const to = fileURLToPath(new URL('../public/visitor/wasm/', import.meta.url));

await mkdir(to, { recursive: true });
let copied = 0;
for (const name of await readdir(from)) {
  const a = await stat(from + name), b = await stat(to + name).catch(() => null);
  if (b && b.size === a.size && b.mtimeMs >= a.mtimeMs) continue;
  await cp(from + name, to + name);
  copied++;
}
if (copied) console.log(`visitor: ${copied} file${copied === 1 ? '' : 's'} copied to public/visitor/wasm`);
