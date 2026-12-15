// From a reading to a response. Each body answers to one thing in the world; this is where
// that thing becomes a number the body can use. Every value made here is the work's own
// invention: a simulation variable, shown as one, and never passed off as a measurement.

import type { Sample, Signals } from './types';
import { chamberPressure } from './read';

export type Reading = 'rain' | 'tide' | 'moon' | 'humidity' | 'quake';

export interface Drive {
  /** the readings it is made from, the first being the one the body is known by */
  from: Sample[];
  /** the invented variable: its name, its value from 0 to 1, and how it is written */
  name: string;
  value: number;
  text: string;
  /** what that does to the body just now, in a few words */
  says: string;
}

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/**
 * How wet the ground is, 0 to 1, from the water in the soil (m³ of water to a m³ of soil:
 * about 0.04 is dust and 0.38 is sodden) and a little more while rain is falling.
 */
export const wetness = (soil: number, rain: number) => clamp((soil - 0.04) / 0.34 + 0.15 * (1 - Math.exp(-rain / 2.5)));

/** What things grow by: each a level from 0 to 1, made from a reading, and each the work's own invention. */
export type Level = 'wet' | 'damp' | 'moon' | 'tide' | 'warm' | 'light' | 'wind' | 'mist' | 'swell' | 'haze' | 'flow';

/**
 * How much mist hangs about a body, 0 to 1. Fog (under a kilometre of sight) is all of it; from
 * there it thins to nothing at twelve kilometres. Low cloud over damp air adds a little, as it
 * does in a wood on a hill.
 */
export const mistiness = (km: number, lowCloud: number, humidity: number) => clamp(Math.max((12 - km) / 11, (lowCloud / 100) * clamp((humidity - 80) / 20) * 0.6));

/**
 * The levels as they stand. wet: how much water the ground holds, by the weather model's own
 * figure for the soil (or, where that is not to be had, by the last seven days' rain). damp: the
 * air's humidity. moon: the lit part of the moon. tide: which way the sea is going. warm, light
 * and wind: the hour's temperature, the length of the day, and the wind, each against a fixed span.
 */
export function levels(s: Signals): Partial<Record<Level, number>> {
  const g = s.samples, out: Partial<Record<Level, number>> = {};
  if (g.soil) out.wet = wetness(g.soil.value, g.rain?.value ?? 0);
  else if (g.rainWeek) out.wet = clamp(1 - Math.exp(-g.rainWeek.value / 30) + (g.rain ? 0.2 * (1 - Math.exp(-g.rain.value / 2.5)) : 0));
  if (g.humidity) out.damp = clamp((g.humidity.value - 20) / 75);
  if (g.moon) out.moon = clamp(g.moon.value);
  if (g.tideTrend) out.tide = 0.5 + clamp(g.tideTrend.value / 0.6, -1, 1) / 2;
  if (g.temperature) out.warm = clamp((g.temperature.value + 5) / 35);
  if (g.daylight) out.light = clamp((g.daylight.value - 4) / 14);
  if (g.wind) out.wind = clamp(g.wind.value / 40);
  if (g.visibility && g.humidity) out.mist = mistiness(g.visibility.value, g.lowCloud?.value ?? 0, g.humidity.value);
  return out;
}

export function drive(reading: Reading, s: Signals): Drive | null {
  const g = s.samples;
  switch (reading) {
    case 'rain': {
      if (!g.rain || !g.rainWeek) return null;
      const v = chamberPressure(g.rain.value, g.rainWeek.value);
      return {
        from: [g.rain, g.rainWeek], name: 'Chamber pressure', value: v, text: v.toFixed(2),
        says: g.rain.value >= 0.1 ? 'Rain is falling. The chambers load often and hard.' : v > 0.3 ? 'No rain this hour. A wet week keeps some pressure in.' : 'Dry. The chambers lie back and load seldom.',
      };
    }
    case 'tide': {
      if (!g.tide || !g.tideTrend) return null;
      // a spring tide at South Beach moves about 0.6 m in its fastest hour
      const f = clamp(g.tideTrend.value / 0.6, -1, 1), v = 0.5 + f / 2;
      return {
        from: [g.tide, g.tideTrend], name: 'Flow toward the tips', value: v, text: `${f >= 0 ? '+' : '−'}${Math.abs(f).toFixed(2)}`,
        says: g.tide.note === 'rising' ? 'The tide is rising. Gel is driven out toward the tips.' : g.tide.note === 'falling' ? 'The tide is falling. The network draws back and has room to receive.' : 'Slack water. The gel holds where it is.',
      };
    }
    case 'moon': {
      if (!g.moon) return null;
      const v = clamp(g.moon.value);
      return {
        from: [g.moon], name: 'Opening window', value: v, text: `${(v * 100).toFixed(0)}%`,
        says: v < 0.15 ? 'Near the new moon. A reach stops at its own port.' : v > 0.85 ? 'Near the full moon. The arms may reach their whole length.' : `The window is ${g.moon.note === 'waxing' ? 'opening' : 'closing'}, a little each night.`,
      };
    }
    case 'humidity': {
      if (!g.humidity || !g.wind) return null;
      const v = clamp((g.humidity.value - 20) / 75);
      return {
        from: [g.humidity, g.wind], name: 'Fold hold', value: v, text: v.toFixed(2),
        says: `${v > 0.6 ? 'Damp air. The mantle holds its folds long.' : 'Dry air. Folds are let go quickly.'} Wind sets the pace of the wave.`,
      };
    }
    case 'quake': {
      if (!g.quake) return null;
      // one event is one impulse, strongest at once and gone within the hour
      const age = (Date.parse(s.at) - Date.parse(g.quake.valid)) / 60000;
      const v = clamp((g.quake.value - 2) / 5) * Math.exp(-Math.max(0, age) / 20);
      return {
        from: [g.quake], name: 'Impulse', value: v, text: v.toFixed(2),
        says: v > 0.05 ? 'An event has just passed. The gel is tense.' : 'No recent event. The gel is at rest.',
      };
    }
  }
}
