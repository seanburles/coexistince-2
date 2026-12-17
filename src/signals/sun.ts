// The sun's height over a place, and the length of its day, worked out from the date: no feed
// is needed for either. (NOAA's short formulas for the sun's declination and the equation of
// time. Good to a fraction of a degree, which is finer than the work needs; shown as
// calculated, never as observed.)

const RAD = Math.PI / 180;

function sky(at: Date) {
  const day = Math.floor((at.getTime() - Date.UTC(at.getUTCFullYear(), 0, 0)) / 86400000);
  const hours = at.getUTCHours() + at.getUTCMinutes() / 60;
  const g = ((2 * Math.PI) / 365) * (day - 1 + (hours - 12) / 24);
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  return { decl, eq, minutes: hours * 60 };
}

/** How high the sun stands over a place, in degrees; below 0 it is down. */
export function sunHeight(at: Date, lat: number, lon: number): number {
  const { decl, eq, minutes } = sky(at);
  const angle = ((minutes + eq + 4 * lon) / 4 - 180) * RAD;
  const up = Math.sin(lat * RAD) * Math.sin(decl) + Math.cos(lat * RAD) * Math.cos(decl) * Math.cos(angle);
  return Math.asin(Math.max(-1, Math.min(1, up))) / RAD;
}

/** The length of the day at a place, sunrise to sunset, in hours. */
export function dayLength(at: Date, lat: number): number {
  const { decl } = sky(at);
  const c = Math.cos(90.833 * RAD) / (Math.cos(lat * RAD) * Math.cos(decl)) - Math.tan(lat * RAD) * Math.tan(decl);
  return (2 * Math.acos(Math.max(-1, Math.min(1, c)))) / RAD / 15;
}
