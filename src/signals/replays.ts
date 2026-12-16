// Conditions kept for replaying an encounter. Each is a real hour: the rain, the gusts, the
// humidity and the wind are Open-Meteo's figures for Forest Park for that hour, and the tide
// is NOAA's gauge at South Beach at the same time, with its change over the hour before. The
// moon is worked out for it. A replay is always shown with its own date and marked as
// archive, never as what is happening now.
// (Read from both sources on 16 December 2026.)
//
// The same hour is not the same meeting for every two bodies: what it does depends on which
// of the readings each of them answers to, and on whether they fit (see src/stage/rule.ts).

import type { Sample, Signals } from './types';
import { moon } from './moon';

const METEO = { place: 'Forest Park, Portland', provider: 'Open-Meteo', link: 'https://open-meteo.com/', every: 60 };
const NOAA = { place: 'South Beach, Oregon', provider: 'NOAA · 9435380', link: 'https://tidesandcurrents.noaa.gov/stationhome.html?id=9435380', every: 6 };

function hour(at: string, rain: number, week: number, level: number, change: number, gust: number, humidity: number, wind: number): Signals {
  const s = (o: Omit<Sample, 'status' | 'received' | 'valid'>): Sample => ({ ...o, status: 'archived', valid: at, received: '2026-12-16T00:00:00Z' });
  const going = Math.abs(change) < 0.02 ? 'slack' : change > 0 ? 'rising' : 'falling';
  const m = moon(new Date(at));
  return {
    at,
    samples: {
      moon: { id: 'moon', name: 'Moon', place: 'The sky', provider: 'Calculated', link: 'https://aa.usno.navy.mil/data/MoonPhases', value: m.lit, unit: '', text: `${(m.lit * 100).toFixed(0)}% lit · ${m.waxing ? 'waxing' : 'waning'}`, status: 'calculated', valid: at, received: '2026-12-16T00:00:00Z', every: 0, note: m.waxing ? 'waxing' : 'waning' },
      gust: s({ ...METEO, id: 'gust', name: 'Gusts', value: gust, unit: 'km/h', text: `${gust.toFixed(0)} km/h` }),
      humidity: s({ ...METEO, id: 'humidity', name: 'Humidity', value: humidity, unit: '%', text: `${humidity.toFixed(0)}%` }),
      wind: s({ ...METEO, id: 'wind', name: 'Wind', value: wind, unit: 'km/h', text: `${wind.toFixed(1)} km/h` }),
      rain: s({ ...METEO, id: 'rain', name: 'Rain', value: rain, unit: 'mm/h', text: `${rain.toFixed(1)} mm/h` }),
      rainWeek: s({ ...METEO, id: 'rainWeek', name: 'Rain, seven days', value: week, unit: 'mm', text: `${week.toFixed(0)} mm` }),
      tide: s({ ...NOAA, id: 'tide', name: 'Tide', value: level, unit: 'm', text: `${level.toFixed(2)} m above MLLW`, note: going }),
      tideTrend: s({ ...NOAA, id: 'tideTrend', name: 'Tide, change', value: change, unit: 'm/h', text: `${change < 0 ? '−' : '+'}${Math.abs(change).toFixed(2)} m/h`, note: going }),
    },
  };
}

export interface Replay { id: string; /** what kind of hour it was, in a few words */ name: string; about: string; signals: Signals }

export const REPLAYS: Replay[] = [
  {
    id: 'fusion', name: 'The wettest hour',
    about: 'The wettest hour of the month, at low water, under a thin moon, in gusts of 82 km/h.',
    signals: hour('2026-12-15T06:00:00Z', 11.5, 54.8, 0.46, -0.07, 82.4, 93, 35.8),
  },
  {
    id: 'offspring', name: 'Heavy rain, bright moon',
    about: 'Heavy rain on a falling tide, two days after the full moon.',
    signals: hour('2026-11-26T14:00:00Z', 10.1, 24.8, 1.75, -0.25, 22.3, 96, 16),
  },
  {
    id: 'exchange', name: 'Steady rain, falling tide',
    about: 'Steady rain at the end of a wet week, on a fast-falling tide.',
    signals: hour('2026-11-28T01:00:00Z', 1.8, 55.2, 1.66, -0.7, 32.8, 97, 12.7),
  },
  {
    id: 'transfer', name: 'A dry hour, a wet week',
    about: 'A dry hour after a wet week, on a falling tide, the moon two thirds lit.',
    signals: hour('2026-11-30T06:00:00Z', 0, 58.5, 0.47, -0.23, 29.2, 85, 17.3),
  },
  {
    id: 'gift', name: 'The fastest-rising tide',
    about: 'A dry hour in a dry week, on the fastest-rising tide of the month, under a full moon.',
    signals: hour('2026-11-25T05:00:00Z', 0, 10.1, 1.15, 0.63, 21.2, 80, 13.6),
  },
  {
    id: 'circling', name: 'A gale',
    about: 'Gusts of 78 km/h at the end of a wet week. Nothing can be held out in that.',
    signals: hour('2026-11-30T18:00:00Z', 0, 76.6, 1.89, -0.28, 78.1, 85, 41.4),
  },
  {
    id: 'withdrawal', name: 'Light rain, rising tide',
    about: 'Light rain in air that can hold no more, on a fast-rising tide.',
    signals: hour('2026-11-27T09:00:00Z', 0.7, 42.8, 2.32, 0.53, 25.6, 100, 8.1),
  },
  {
    id: 'dry-moon', name: 'A dry evening, full moon',
    about: 'Five in the afternoon at the end of July. No rain to speak of for a week, the air at 32% humidity, a falling tide, and the moon full.',
    signals: hour('2026-07-30T00:00:00Z', 0, 2.1, 1.4, -0.33, 23.4, 32, 6.9),
  },
];
