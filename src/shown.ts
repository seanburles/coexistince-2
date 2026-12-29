// What of the work is shown, and what is kept but hidden.
//
// Mot's brief of 28 December 2026 asks for a calmer site, and asks that what is taken away be hidden and not deleted,
// so that it can be had back. This is the one place that says what is hidden. All of it is still here and still works:
// set its line to true and it is back.
//
// One page has all of it on: /lab/exhibition, the Exhibition as it was before the brief. Nothing links to it.
// (A specimen is hidden in its own file, with `hidden: true`: see src/model/listed.ts.)

export const shown = {
  /**
   * What grows on top of a body: fungi, moss and hanging threads, hairs and cilia, vines, nuclei, cups, the mist about
   * it. What is shown is bone and tissue, and nothing that sits on them. (Arms and sheets are tissue, and are shown.)
   * The growths are still in every recipe: they are only not grown.
   */
  growths: false,
  /** Hunting, harm, wear and death. A meeting is only attraction, hesitation or repulsion. */
  hunting: false,
  /** The figures the work makes up for itself (moisture, nutrients, charge and spores; pressure; room), so that only what was really read is on the page. */
  simulated: false,
  /** The button "Test impulse" on a specimen's page. */
  impulse: false,
  /** The Creator's lists of shapes and of walls: a form comes from a place and its readings. */
  shapes: false,
};

/** The kinds of thing that grow on top of a body, as against the soft tissue that comes out of it. */
const GROWTHS: readonly string[] = ['nuclei', 'cilia', 'fungus', 'vines', 'drape', 'mist', 'suckers'];

/** Whether a thing on a body is shown. */
export const grown = (e: { kind: string }): boolean => shown.growths || !GROWTHS.includes(e.kind);
