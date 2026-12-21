// No two of a kind are alike.
//
// A specimen's recipe is its kind: what was written down of it, and what its still was taken
// from. A body grown from it for a visitor is one of that kind: the same number of folds and
// ports, the same life inside, the same colours and the same things growing on it; but its
// cells fall elsewhere, it is a little longer or squatter, more or less spined, more or less
// uneven, and its cells more or less of a size. Body number 0 is the recipe itself.

import type { Recipe } from '../body/shell';
import { rng } from '../body/rng';

/**
 * A kind may have a second form, which a few of the bodies grown for visitors have (`rare`, in a specimen's file): as
 * an aphid colony, most of whose young are wingless, bears some with wings, and more of those when it is time to move
 * on. `share` of its bodies are of that form; and `more` of them, while the reading `when` stands at `over` or above
 * as the body is grown. Its skeleton, its look and the words for those are the form's own.
 */
export interface Rare<L = unknown> { share: number; when?: string; over?: number; more?: number; recipe: Recipe; look: L; view?: [number, number, number] }

/** how many of a kind's bodies are of its second form just now, 0 to 1, by how its reading stands (see `Rare`) */
export const shareOf = (rare: Pick<Rare, 'share' | 'when' | 'over' | 'more'>, levels: Partial<Record<string, number>> | null | undefined): number =>
  rare.when && rare.more !== undefined && levels && (levels[rare.when] ?? -1) >= (rare.over ?? 1) ? rare.more : rare.share;

/**
 * Whether body number n of a kind is of its second form, where `share` of them are. It is the body's own lot: the same
 * whenever that number is asked again, and a body that is of that form when few are is of it still when more are.
 * Body number 0 is the kind itself, and never is.
 */
export const isRare = (seed: number, n: number, share: number): boolean => !!n && rng(seed * 6007 + n * 15485863 + 11)() < share;

/** A number for a body no one has seen yet. */
export const anyone = () => 1 + Math.floor(Math.random() * 99990);

export function individual(recipe: Recipe, n: number): Recipe {
  if (!n) return recipe;
  const rand = rng(recipe.seed * 7919 + n * 104729), f = recipe.form;
  const about = (x: number, by: number) => x * (1 + by * (rand() * 2 - 1)), shift = (by: number) => by * (rand() * 2 - 1);
  return {
    ...recipe,
    seed: recipe.seed + n * 101,
    cells: Math.round(about(recipe.cells, 0.2)), rib: about(recipe.rib, 0.1), grade: recipe.grade + shift(0.12),
    spikes: Math.min(0.42, about(recipe.spikes, 0.45)), reach: about(recipe.reach, 0.2),
    mixed: recipe.mixed ?? 0.3 + 0.9 * rand(),
    form: {
      ...f,
      stretch: f.stretch.map((x) => about(x, 0.09)) as [number, number, number],
      bump: about(f.bump, 0.45), fold: about(f.fold, 0.17), twist: f.twist + shift(0.25), bend: f.bend + 0.08 * rand(), taper: f.taper + shift(0.06),
    },
  };
}
