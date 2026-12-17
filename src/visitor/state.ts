// The visitor, as the work knows them.
//
// Whatever watches the visitor (a webcam now; a depth camera in a gallery later) is boiled down to this and nothing
// more: a handful of numbers that say where they are, how they are moving, what their face and hands are doing, and
// how loud they are. No picture or sound is kept, nobody is told apart from anybody else, and no feeling is guessed at: a smile is a mouth that
// has gone up at the corners, and that is all it is here.
//
// An animal reads this the way it reads the weather. So does anything else that should answer to the visitor: a second
// screen, or a made model with motors in it, can be sent the same few numbers.

import { BANDS } from '../sound/bands';
import { untuned, type Tune } from '../sound/tune';

/** One hand that can be seen. */
export interface Hand {
  /** where it is across the screen as the visitor sees it, -1 at their left to 1 at their right; and up it, -1 to 1 */
  x: number;
  y: number;
  /** how near the screen it is held, 0 at arm's length from far off to 1 right up to it */
  near: number;
  /**
   * How fast it is going across the picture, 0 to 1: a slow wave is about 0.3, a brisk one 0.6, and 1 is as fast as a
   * hand is thrown about. (1 is 2.6 widths of the picture in a second.)
   */
  speed: number;
  /**
   * It is being waved, 0 to 1: held open, and gone from side to side and back at least once in the last second and a
   * half, at no great speed. A hand thrown about is not a wave.
   */
  wave: number;
  /** how far it is open, 0 a fist to 1 spread flat */
  open: number;
}

export interface Visitor {
  /** somebody is there, 0 to 1: it comes up as they are found and goes down a moment after they are lost */
  present: number;
  /** how near the screen they are, 0 from across a room to 1 right up to it */
  near: number;
  /**
   * How far off that is, in metres, as nearly as one eye can tell: by how far apart their eyes are in the picture when
   * their face is found, and by how wide their shoulders and how long their back when it is not, which is how they are
   * followed across a room, or with their back turned. Null while nobody is seen.
   */
  metres: number | null;
  /** how fast they are coming nearer, in `near` a second: above 0 they come, below 0 they go */
  approach: number;
  /** where their head is across the screen as they see it, -1 at their left to 1 at their right; and up it, -1 to 1 */
  x: number;
  y: number;
  /** how much they are moving, 0 to 1: their head, their hands, or the whole of them */
  moving: number;
  /** how many seconds they have kept still */
  still: number;
  /**
   * How much of the picture has only just changed, 0 to 1: nothing at 0, and 1 when something large has gone fast
   * across it, as a hand thrown about does, or somebody lurching at the screen. It is taken from the picture itself
   * and not from where a hand was found: a hand going fast is a blur, and is not found at all. It is up in a
   * twentieth of a second and gone in half of one.
   */
  burst: number;
  /** how far they are looking at the screen, 0 to 1: it falls as they turn away, and as they shut their eyes */
  watching: number;
  /** what their face is doing, each 0 to 1 */
  face: {
    /** the corners of the mouth are up */
    smile: number;
    /** the brows are drawn down, or the corners of the mouth */
    frown: number;
    /** the mouth is open */
    open: number;
    /** the brows are raised */
    brows: number;
    /** the eyes are shut */
    shut: number;
    /** how far their head is tipped to one side, -1 to their left to 1 to their right: 1 is 35 degrees */
    tilt: number;
  };
  /** how they are holding themselves, where enough of them can be seen to tell */
  body: {
    /** their shoulders are found, 0 to 1 */
    seen: number;
    /** how high their arms are, 0 hanging to 1 above their head */
    arms: number;
    /** how far their arms are spread, 0 at their sides to 1 as wide as they go */
    wide: number;
    /** their back is to the screen, 0 to 1 */
    turned: number;
  };
  /** the hands that can be seen: none, one or two */
  hands: Hand[];
  /**
   * What is heard of them, where a microphone is open as well as the camera. Only how loud it is, is kept, in all and
   * in twelve bands of pitch, with the time it keeps and the note it holds: no sound is stored, no word is made out,
   * and nobody's voice is told from anybody else's.
   */
  sound: {
    /** a microphone is open, 0 or 1 */
    open: number;
    /** how loud the room they are in is, 0 to 1 */
    level: number;
    /** a sudden sound, 0 to 1: a clap, a shout, something dropped. It is up at once and gone in half a second */
    burst: number;
    /** a soft sound that goes on, 0 to 1: somebody talking quietly, or humming. A loud one is not this */
    soft: number;
    /** how far each band of its pitch stands above its own quiet just now, 0 to 1 each, low to high (see sound/bands.ts) */
    bands: Float32Array;
    /** the time it keeps and the note it holds, where it does either (see sound/tune.ts): a steady clapping, a hum */
    tune: Tune;
  };
}

/** Nobody there. */
export const nobody = (): Visitor => ({
  present: 0, near: 0, metres: null, approach: 0, x: 0, y: 0, moving: 0, still: 0, burst: 0, watching: 0,
  face: { smile: 0, frown: 0, open: 0, brows: 0, shut: 0, tilt: 0 },
  body: { seen: 0, arms: 0, wide: 0, turned: 0 },
  hands: [],
  sound: { open: 0, level: 0, burst: 0, soft: 0, bands: new Float32Array(BANDS), tune: untuned() },
});

/**
 * How near a distance in metres counts as: 0 at 4 m and beyond, 1 at 45 cm, and the same step for every halving of the
 * way between (so about 0.32 at 2 m, 0.63 at 1 m, 0.87 at 60 cm). A step toward it from across a room and a lean
 * toward it from a chair are then both felt.
 */
export const nearness = (metres: number) => Math.min(1, Math.max(0, Math.log(4 / Math.max(0.05, metres)) / Math.log(4 / 0.45)));
