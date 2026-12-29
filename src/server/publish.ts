// How a saved body becomes a specimen of the site: as two plain files, its words and
// recipe in src/content/specimens/ and its picture in public/stills/. The site is built
// from files like these and from nothing else, so it can be moved with its repository alone.
//
// On the site, the files are committed to the repository by GitHub's API, and the site
// builds itself again from that commit: a new specimen is on the public pages a minute or
// two after. On a developer's machine they are written into the working folder, to be
// committed by hand.
//
//   GITHUB_TOKEN    a token that may write contents to the one repository, and nothing more
//   GITHUB_REPO     owner/name
//   GITHUB_BRANCH   left out, main

import { getSecret } from 'astro:env/server';
import { commit, type File } from './github';

export interface Sent { how: 'github' | 'disk'; commit?: string }

/** 'github', 'disk' (a developer's machine), or null where publishing has not been set up */
export function road(): 'github' | 'disk' | null {
  if (getSecret('GITHUB_TOKEN') && getSecret('GITHUB_REPO')) return 'github';
  return import.meta.env.DEV ? 'disk' : null;
}

export const publish = (slug: string, file: string, picture: Uint8Array | null, message: string): Promise<Sent> =>
  send([{ path: `src/content/specimens/${slug}.md`, bytes: new TextEncoder().encode(file) }, ...(picture ? [{ path: `public/stills/${slug}.jpg`, bytes: picture }] : [])], message);

/** Take a specimen off the site: its two files are taken out of the repository. (They stay in its history, as everything does.) */
export const withdraw = (slug: string, message: string): Promise<Sent> =>
  send([{ path: `src/content/specimens/${slug}.md`, bytes: null }, { path: `public/stills/${slug}.jpg`, bytes: null }], message);

/** A grown body (src/grown/made.ts) is three files: what it is, its picture, and the body itself, so that nobody has to wait while it is grown */
const three = (slug: string) => [`src/content/grown/${slug}.json`, `public/stills/grown/${slug}.jpg`, `public/bodies/${slug}.body`];
export const publishGrown = (slug: string, file: string, picture: Uint8Array, body: Uint8Array, message: string): Promise<Sent> => { const [at, shot, kept] = three(slug); return send([{ path: at, bytes: new TextEncoder().encode(file) }, { path: shot, bytes: picture }, { path: kept, bytes: body }], message); };
export const withdrawGrown = (slug: string, message: string): Promise<Sent> => send(three(slug).map((path) => ({ path, bytes: null })), message);

async function send(files: File[], message: string): Promise<Sent> {
  const by = road();
  if (by === 'github') {
    const sha = await commit({ repo: getSecret('GITHUB_REPO')!, branch: getSecret('GITHUB_BRANCH') || 'main', token: getSecret('GITHUB_TOKEN')! }, files, message);
    return { how: 'github', commit: sha };
  }
  if (by === 'disk') {
    const fs = await import('node:fs/promises'), { join, dirname } = await import('node:path');
    for (const f of files) {
      const at = join(process.cwd(), f.path);
      if (!f.bytes) { await fs.rm(at, { force: true }); continue; }
      await fs.mkdir(dirname(at), { recursive: true });
      await fs.writeFile(at, f.bytes);
    }
    return { how: 'disk' };
  }
  throw Object.assign(new Error('Publishing has not been set up on this site yet.'), { status: 503 });
}
