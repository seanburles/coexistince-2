// A published specimen, as a body of the dashboard: what its file says, in the shape a body is kept in.

import type { CollectionEntry } from 'astro:content';
import { plain } from '../model/design';

export function bodyOf(e: CollectionEntry<'specimens'>, name = e.data.name) {
  const d = e.data;
  return {
    name,
    // (a specimen from before the dashboard was not asked for by weights: its skeleton is kept as it is)
    design: d.design ?? { ...plain(d.from ?? 'forest-park', 0), frozen: true },
    body: { recipe: d.recipe, inner: d.inner, look: d.look, scale: d.scale ?? 1, build: /^[a-z]*$/.test(d.kind ?? '') ? (d.kind ?? '') : '' },
    life: { carries: d.carries, needs: d.needs, harmed: d.harmed, reaches: d.reaches, hunts: d.hunts, ...(d.gives ? { gives: d.gives } : {}) },
    words: { signal: d.signal, action: d.action, innerName: d.innerName, exoskeleton: d.exoskeleton, innerBody: d.innerBody, response: d.response, encounter: d.encounter },
    reading: d.reading, ...(d.view ? { view: d.view } : {}),
  };
}
