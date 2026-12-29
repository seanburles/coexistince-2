// The light switch on a page: its buttons, and the key that goes with the X-ray.

import type { Mode } from '../body/light';
import { STUFFS, type Stuff } from '../body/flow';
import type { Stage } from './stage';

/** Wire a page's light switch to its stage. Gives back how to turn the lights from elsewhere. */
export function wireLights(stage: Stage, root: ParentNode = document): (mode: Mode) => void {
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-light]')];
  const set = (mode: Mode) => {
    stage.light(mode);
    document.body.dataset.light = mode;
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.light === mode));
  };
  // (where there is no button for the room's own lamps, the one that is on is pressed again to have them back)
  const lamps = buttons.some((b) => b.dataset.light === 'room');
  for (const b of buttons) b.addEventListener('click', () => { const to = b.dataset.light as Mode; set(!lamps && stage.lighting === to ? 'room' : to); });
  const asked = new URLSearchParams(location.search).get('light');
  if (asked === 'black' || asked === 'xray') set(asked);
  return set;
}

/** Show, in the key, how much of each thing is moving. */
export function showCarried(levels: Partial<Record<Stuff, number>>, root: ParentNode = document) {
  for (const s of STUFFS) {
    const bar = root.querySelector<HTMLElement>(`.legend [data-stuff='${s}'] .rail b`);
    if (bar) bar.style.width = `${Math.round(Math.min(1, Math.max(0, levels[s] ?? 0)) * 100)}%`;
  }
}

/**
 * What a body standing alone carries, from the levels it grows by: moisture by how wet its
 * ground is (or, by the sea, how the tide is going), nutrients by the light of the day,
 * charge by the wind, and spores by the damp of the air.
 */
export const carried = (l: Partial<Record<string, number>>): Record<Stuff, number> => ({
  water: l.wet ?? l.tide ?? 0.3,
  food: l.light ?? 0.4,
  charge: l.wind ?? 0.2,
  spores: 0.8 * (l.damp ?? 0.4),
});
