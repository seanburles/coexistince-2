// The moon's phase, worked out from the date: no feed is needed for it.
// (A mean lunar month from a known new moon. Good to a few hours, which is finer than the
// work needs; it is shown as calculated, never as observed.)

const MONTH = 29.530588853;
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14) / 86400000;

export function moon(at: Date) {
  const days = at.getTime() / 86400000 - NEW_MOON;
  const age = ((days % MONTH) + MONTH) % MONTH;
  const lit = (1 - Math.cos((2 * Math.PI * age) / MONTH)) / 2;
  return { age, lit, waxing: age < MONTH / 2, turn: age / MONTH };
}
