// What made a grown body: its days, and what was moved by hand. The home page asks for it when a body's turn has come; and of one that was
// published from the Creator the Exhibition does too, with the days of the one that it meets there. (The body itself lies beside this:
// public/bodies.)

import type { APIRoute } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';

export async function getStaticPaths() { return (await getCollection('grown')).map((e) => ({ params: { slug: e.id }, props: { e } })); }
export const GET: APIRoute = ({ props }) => { const { e } = props as { e: CollectionEntry<'grown'> }, { name, place, other, days, kind, usual, ph, marks, hands, tint, beside } = e.data; return Response.json({ slug: e.id, name, place, other, days, kind, usual, ph, marks, hands, tint, beside }); };
