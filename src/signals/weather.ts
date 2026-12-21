// The weather of a place as a body is made from it and lives by it, out of what the server
// sent of that place (see pages/api/place). The Creator and the public pages read it the
// same way, so a body lives on the site by what it was made from in the Creator.

import type { Place, Weather } from '../model/creature';
import type { Levels } from '../stage/stage';
import type { Signals } from './types';

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** the weather out of what the server sent, or null where it could not be had */
export function weatherOf(s: Signals | null): Weather | null {
  const g = s?.samples;
  if (!g || !g.rain || !g.rainMonth) return null;
  // (which day of the year it was read on: a body's season is its place's, by this and by which side of the equator it is)
  const read = new Date(s!.at), day = Number.isNaN(read.getTime()) ? null : Math.floor((read.getTime() - Date.UTC(read.getUTCFullYear(), 0, 0)) / 864e5);
  return {
    ...(day ? { day } : {}),
    rain: g.rain.value, week: g.rainWeek.value, humidity: g.humidity.value, wind: g.wind.value, temperature: g.temperature.value,
    daylight: g.daylight.value, moon: g.moon.value, soil: g.soil ? g.soil.value : null, sun: g.sun ? g.sun.value : 1,
    visibility: g.visibility ? g.visibility.value : 30, lowCloud: g.lowCloud ? g.lowCloud.value : 0,
    humidityDays: g.humidityDays.value, windDays: g.windDays.value, rainMonth: g.rainMonth.value, temperatureMonth: g.temperatureMonth.value,
    waves: g.waves?.value ?? null, seaTrend: g.seaTrend?.value ?? null, smoke: g.smoke?.value ?? null, dust: g.dust?.value ?? null,
    gust: g.gust?.value ?? null, cloud: g.cloud?.value ?? null, uv: g.uv?.value ?? null, seaTemperature: g.seaTemperature?.value ?? null,
    river: g.river?.trace?.length ? (() => { const t = g.river.trace!.map((p) => p[1]), lo = Math.min(...t), hi = Math.max(...t); return hi < 0.05 ? 0 : hi - lo < 1e-6 ? 0.5 : (g.river.value - lo) / (hi - lo); })() : null,
    // (and the mean of what it carried over those thirty days: what says whether it is a river or a brook)
    riverFlow: g.river?.trace?.length ? g.river.trace.reduce((sum, p) => sum + p[1], 0) / g.river.trace.length : null,
  };
}

/**
 * How the place stands this hour, as levels for its body to grow by. Wetness is the water in
 * the soil, by the weather model's own figure. Warmth and light are each read against the
 * place's own year: that is what the year is for.
 */
export function levelsAt(place: Place, w: Weather): Levels {
  const c = place.climate, span = c.longestDay - c.shortestDay;
  const rain = 0.15 * (1 - Math.exp(-w.rain / 2.5));
  return {
    wet: w.soil !== null ? clamp((w.soil - 0.04) / 0.34 + rain) : clamp(1 - Math.exp(-w.week / Math.max(1.5, c.rain / 52)) + rain),
    damp: clamp((w.humidity - 20) / 75),
    wind: clamp(w.wind / 40),
    warm: clamp((w.temperature - c.coldest) / Math.max(4, c.warmest - c.coldest), 0.05, 1),
    light: span < 1 ? 0.7 : clamp((w.daylight - c.shortestDay) / span, 0.05, 1),
    moon: clamp(w.moon),
    mist: clamp(Math.max((12 - w.visibility) / 11, (w.lowCloud / 100) * clamp((w.humidity - 80) / 20) * 0.6)),
    // (four metres of sea is a gale's; half a metre an hour is a fast tide)
    ...(typeof w.waves === 'number' ? { swell: clamp(w.waves / 4, 0.05, 1) } : {}),
    ...(typeof w.seaTrend === 'number' ? { tide: 0.5 + clamp(w.seaTrend / 0.5, -1, 1) / 2 } : {}),
    // (150 µg/m³ of fine particles is hazardous air; 600 of dust is a dust storm)
    ...(typeof w.smoke === 'number' || typeof w.dust === 'number' ? { haze: clamp(Math.sqrt(Math.max((w.smoke ?? 0) / 150, (w.dust ?? 0) / 600))) } : {}),
    ...(typeof w.river === 'number' ? { flow: clamp(w.river) } : {}),
  };
}
