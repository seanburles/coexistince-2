// What the Exhibition has to know of a body that was published from the Creator, for the two that it is one of: its days, and those of
// the one it meets. Asked for when its turn has come. (The body itself lies beside this: public/bodies.)

import type { APIRoute } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';

export async function getStaticPaths() { return (await getCollection('grown')).filter((e) => e.data.beside).map((e) => ({ params: { slug: e.id }, props: { e } })); }
export const GET: APIRoute = ({ props }) => { const { e } = props as { e: CollectionEntry<'grown'> }, { name, place, other, days, hands, tint, beside } = e.data; return Response.json({ slug: e.id, name, place, other, days, hands, tint, beside }); };
