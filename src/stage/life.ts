// What a body does when nobody is touching it. The world sets how much; the body keeps its own time.

import type { Body, Stage } from './stage';

/**
 * A body of chambers under rain. The pressure it is given lifts every chamber a little and
 * sets how often, and how hard, one of them loads: seldom and lightly when dry, often and
 * fully in rain. `pressure` is read each time, so a new reading is felt without a restart.
 */
export function liveByPressure(stage: Stage, body: Body, pressure: () => number, first = 2.5) {
  if (!body.tissue) return;
  let wait = first;
  stage.each((dt) => {
    const p = pressure();
    body.tissue!.pressure = p;
    if (stage.calm) return;
    if ((wait -= dt) > 0) return;
    wait = 15 - 9 * p + Math.random() * 4;
    body.tissue!.press(0.75 + 0.6 * p + Math.random() * 0.25);
  });
}

/**
 * A body that answers to the ground shaking. `impulse` is how strong the last earthquake still is, 0 to 1: it leaps
 * when one is reported and dies away over some minutes. A leap is a jolt: the body is stirred where it meets others,
 * as hard as the leap was high. Read each time, so a new report is felt without a restart.
 */
export function liveByTremor(stage: Stage, body: Body, impulse: () => number) {
  let was = impulse();
  stage.each(() => {
    const now = impulse();
    if (now > was + 0.04) body.stir(body.mark, Math.min(1, 0.45 + 0.6 * now));
    was = now;
  });
}

/** Read a recipe that a page was built with. */
export const recipeOf = <T>(el: HTMLElement): T => JSON.parse(el.dataset.recipe!) as T;
