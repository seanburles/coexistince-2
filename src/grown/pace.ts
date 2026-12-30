// How large the moving picture is drawn: whole, for as long as the machine has the time for it.
//
// Where most pictures come late they are drawn smaller, by as much as it should take; where only some do, by a tenth and no more, as it is
// better sharp than quite even. Once there has been time enough for a while they are drawn larger again, each time later than the last.
//
// But it is not always the drawing that takes so long. Another program may need the card; and a browser that saves power shows thirty
// pictures a second and no more, whatever is drawn. A smaller one would only be a blurred one then. So after each step it is looked at
// whether that has helped, and where it has not, it is drawn as it was before, and left so for a while: the first time for less than a
// minute, as something else may just have been in the way, and after that for ten. And when there is something new to be drawn, it is
// looked at anew.

export interface Sized { scale: number; resize(): void }

/** as small as it may become; where a machine shows thirty pictures a second and more as it is (it is better sharp there than quite even); and where only some are late; and how long a picture should take, in seconds */
const LEAST = 0.45, SHARP = 0.68, SOME = 0.9, GOAL = 0.0158;

export class Pace {
  /** how long each of the last pictures took, since it was last changed */ private all: number[] = []; private skip = 0;
  private clock = 0; private ease = 0; private wait = 4; private grew = -1e9; private rests = 0; private vainly = 0;
  /** the last step, until it is judged; how many in a row were in vain, and what it was before them */ private step: { took: number; by: number; tries: number } | null = null; private vain = 0; private from = 1;
  private of: Sized; constructor(of: Sized) { this.of = of; }

  private to(scale: number) { this.of.scale = scale; this.of.resize(); this.all.length = 0; this.ease = 0; /* (to change it takes a moment itself) */ this.skip = 6; }
  private mean(n: number) { const a = this.all, k = Math.min(n, a.length); let s = 0; for (let i = a.length - k; i < a.length; i++) s += a[i]; return s / k; }
  private middle(n: number) { return this.all.slice(-n).sort((a, b) => a - b)[Math.min(n, this.all.length) >> 1]; }

  /** something has come into the picture, or has gone from it: what was found before no longer holds. (And the moment in which it comes says nothing) */
  anew() { this.rests = 0; this.vain = 0; this.step = null; this.all.length = 0; this.ease = 0; this.skip = 90; }

  /** a picture took so many seconds */
  took(s: number) {
    this.clock += s; if (this.skip > 0) { this.skip--; return; } const a = this.all, was = this.of.scale; a.push(Math.min(s, 0.05)); if (a.length > 90) a.shift(); if (this.clock < this.rests) return;
    if (this.step && a.length >= 20) {
      // (so much less was drawn: a third of that at least should have been saved)
      const { took, by, tries } = this.step; this.step = null; if (this.mean(20) <= took * (1 - 0.35 * (1 - by * by))) this.vain = 0; else if (++this.vain >= tries) { this.vain = 0; this.rests = this.clock + (this.vainly++ ? 600 : 45); this.to(this.from); return; }
    }
    if (this.step) return;
    // (most of them are late by half and more, or it is only a few that are, but that for some time)
    const much = a.length >= 12 && this.middle(12) > 0.0235, some = !much && a.length === 90 && this.mean(90) > 0.019, least = this.mean(12) > 0.031 ? LEAST : SHARP;
    if ((much && was > least) || (some && was > SOME)) {
      const took = this.mean(much ? 12 : 90), by = Math.max((much ? least : SOME) / was, Math.min(0.94, Math.max(0.6, Math.sqrt(GOAL / took)))); if (this.clock - this.grew < 6) this.wait = Math.min(120, this.wait * 2); if (!this.vain) this.from = was;
      this.step = { took, by, tries: much ? 2 : 1 }; this.to(was * by); return;
    }
    this.ease = a.length === 90 && this.mean(90) < 0.0176 ? this.ease + s : 0;
    if (was < 1 && this.ease > this.wait) { this.grew = this.clock; this.to(Math.min(1, was / 0.88)); }
  }
}
