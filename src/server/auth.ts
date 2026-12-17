// Who may come into the dashboard.
//
// There is no database of people. The makers are named in one setting, each with a password
// that is kept only as a salted scrypt hash, and whoever signs in carries a cookie that says
// who they are and until when, signed with a secret only the server has. Nothing is kept on
// the server between requests.
//
//   DASHBOARD_USERS   name:salt:hash, name:salt:hash   (made by `node scripts/maker.mjs`)
//   DASHBOARD_SECRET  forty or more random characters   (the same script offers one)
//
// On a developer's own machine, with neither set, the dashboard stands open and says so.
// Anywhere else, with either missing, it is shut: nobody can sign in.

import { createHmac, scryptSync, timingSafeEqual } from 'node:crypto';
import { getSecret } from 'astro:env/server';

export const COOKIE = 'coexistence_maker';
/** how long a sign-in lasts, in seconds: thirty days */
export const LASTS = 30 * 24 * 3600;

export interface Maker { name: string; /** true where nobody had to sign in: a developer's own machine */ open?: boolean }

const NAME = /^[a-z0-9][a-z0-9-]{0,23}$/;
const makers = () =>
  (getSecret('DASHBOARD_USERS') ?? '').split(',').map((s) => s.trim().split(':')).filter((p) => p.length === 3 && NAME.test(p[0]) && /^[0-9a-f]{32}$/.test(p[1]) && /^[0-9a-f]{64}$/.test(p[2]))
    .map(([name, salt, hash]) => ({ name, salt, hash }));
const secret = () => { const s = getSecret('DASHBOARD_SECRET') ?? ''; return s.length >= 32 ? s : null; };

/** 'ready': people are named and may sign in. 'open': a developer's machine with nobody named. 'shut': not set up, and not a developer's machine. */
export function standing(): 'ready' | 'open' | 'shut' {
  if (makers().length > 0 && secret()) return 'ready';
  return import.meta.env.DEV && makers().length === 0 ? 'open' : 'shut';
}

const b64 = (s: string | Buffer) => Buffer.from(s).toString('base64url');
const sign = (body: string, key: string) => createHmac('sha256', key).update(body).digest('base64url');
const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

/** The cookie for a maker who has just signed in, or null if the name and password are not a maker's. */
export function signIn(name: string, password: string): string | null {
  const key = secret();
  if (!key || typeof name !== 'string' || typeof password !== 'string' || password.length < 1 || password.length > 200) return null;
  const who = makers().find((m) => m.name === name.trim().toLowerCase());
  // (the work is done whether or not there is such a maker, so the time taken does not say which)
  const hash = scryptSync(password, Buffer.from(who?.salt ?? '00000000000000000000000000000000', 'hex'), 32).toString('hex');
  if (!who || !same(hash, who.hash)) return null;
  const body = b64(JSON.stringify({ n: who.name, x: Math.floor(Date.now() / 1000) + LASTS }));
  return `${body}.${sign(body, key)}`;
}

/** Who a cookie says its bearer is, if it is one of ours, unspoiled, in date, and still names a maker. */
export function who(cookie: string | undefined): Maker | null {
  const state = standing();
  if (state === 'open') return { name: 'dev', open: true };
  const key = secret();
  if (state !== 'ready' || !key || !cookie || cookie.length > 400) return null;
  const [body, mark] = cookie.split('.');
  if (!body || !mark || !same(mark, sign(body, key))) return null;
  try {
    const said = JSON.parse(Buffer.from(body, 'base64url').toString()) as { n?: unknown; x?: unknown };
    if (typeof said.n !== 'string' || typeof said.x !== 'number' || said.x < Date.now() / 1000) return null;
    // (a maker taken out of the setting is out at once, whatever their cookie says)
    return makers().some((m) => m.name === said.n) ? { name: said.n } : null;
  } catch {
    return null;
  }
}
