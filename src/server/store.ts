// Where the dashboard keeps what is not yet a file of the site: the bodies a maker has saved
// and is still working on, each with its picture.
//
// On the site that is a Vercel Blob store, kept private (nothing in it has an address the
// public can read; the dashboard hands each thing out itself, to whoever has signed in).
// On a developer's machine it is a folder, `.data/`, which is not committed.
// A body that is published leaves here as plain files in the repository (see publish.ts):
// the site can be moved anywhere with those alone.
//
// Vercel says which store it is in one of two ways when a Blob store is joined to the project,
// and either will do:
//
//   BLOB_STORE_ID           the store's name; the site then proves who it is to the store by
//                           itself (Vercel's own identity for a deployment), with no key kept
//   BLOB_READ_WRITE_TOKEN   a key to the store, as older stores are joined

import { getSecret } from 'astro:env/server';

export interface Kept { path: string; at: string }
export interface Store {
  kind: 'blob' | 'disk';
  get(path: string): Promise<Uint8Array | null>;
  put(path: string, bytes: Uint8Array, type: string): Promise<void>;
  list(prefix: string): Promise<Kept[]>;
  del(path: string): Promise<void>;
}

/** only ever these: lower-case names in folders, with one of the endings the dashboard writes */
const PATH = /^[a-z0-9-]+(\/[a-z0-9-]+)*\.(json|jpg|body)$/;
const sound = (path: string) => { if (!PATH.test(path) || path.length > 120) throw new Error('Not a path of the store.'); return path; };

/** @param token a key to the store, or nothing where the deployment's own identity opens it */
async function blob(token?: string): Promise<Store> {
  const by = token ? { token } : {};
  const { get, put, list, del } = await import('@vercel/blob');
  return {
    kind: 'blob',
    async get(path) {
      // (asked of the store itself and not of a cache in front of it: a body just saved must be the one that is read back)
      const r = await get(sound(path), { access: 'private', useCache: false, ...by });
      if (!r || r.statusCode !== 200) return null;
      return new Uint8Array(await new Response(r.stream).arrayBuffer());
    },
    async put(path, bytes, type) {
      await put(sound(path), Buffer.from(bytes), { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: type, ...by });
    },
    async list(prefix) {
      const all: Kept[] = [];
      let cursor: string | undefined;
      do {
        const page = await list({ prefix, cursor, limit: 1000, ...by });
        for (const b of page.blobs) all.push({ path: b.pathname, at: new Date(b.uploadedAt).toISOString() });
        cursor = page.hasMore ? page.cursor : undefined;
      } while (cursor);
      return all;
    },
    async del(path) { await del(sound(path), by); },
  };
}

async function disk(): Promise<Store> {
  const fs = await import('node:fs/promises'), { join, dirname } = await import('node:path');
  const root = join(process.cwd(), '.data');
  return {
    kind: 'disk',
    async get(path) { try { return new Uint8Array(await fs.readFile(join(root, sound(path)))); } catch { return null; } },
    async put(path, bytes) { const at = join(root, sound(path)); await fs.mkdir(dirname(at), { recursive: true }); await fs.writeFile(at, bytes); },
    async list(prefix) {
      const dir = join(root, prefix);
      try {
        const names = await fs.readdir(dir);
        return await Promise.all(names.filter((n) => PATH.test(prefix + n)).map(async (n) => ({ path: prefix + n, at: (await fs.stat(join(dir, n))).mtime.toISOString() })));
      } catch { return []; }
    },
    async del(path) { await fs.rm(join(root, sound(path)), { force: true }); },
  };
}

let held: Promise<Store> | null = null;
/** The store, or null where there is none: the site, before a Blob store has been joined to it. */
export function store(): Promise<Store> | null {
  if (held) return held;
  const token = getSecret('BLOB_READ_WRITE_TOKEN');
  if (token || getSecret('BLOB_STORE_ID')) return (held = blob(token || undefined));
  if (import.meta.env.DEV) return (held = disk());
  return null;
}
