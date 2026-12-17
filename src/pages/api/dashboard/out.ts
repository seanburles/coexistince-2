// Sign out: the cookie is taken back.

import type { APIRoute } from 'astro';
import { COOKIE } from '../../../server/auth';

export const prerender = false;

export const POST: APIRoute = ({ cookies, redirect }) => {
  cookies.delete(COOKIE, { path: '/' });
  return redirect('/login', 303);
};
