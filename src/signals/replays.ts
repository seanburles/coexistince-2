// Conditions kept for replaying an encounter. Each is a real hour: the rain is Open-Meteo's
// figure for Forest Park for that hour, and the tide is NOAA's gauge at South Beach at the
// same time, with its change over the hour before. The moon is worked out for the same hour. A replay is always shown with its own
// date and marked as archive, never as what is happening now.
// (Read from both sources on 16 December 2026.)

import type { Sample, Signals } from './types';
import { moon } from './moon';

const METEO = { place: 'Forest Park, Portland', provider: 'Open-Meteo', link: 'https://open-meteo.com/', every: 60 };
const NOAA = { place: 'South Beach, Oregon', provider: 'NOAA · 9435380', link: 'https://tidesandcurrents.noaa.gov/stationhome.html?id=9435380', every: 6 };

function hour(at: string, rain: number, week: number, level: number, change: number): Signals {
  const s = (o: Omit<Sample, 'status' | 'received' | 'valid'>): Sample => ({ ...o, status: 'archived', valid: at, received: '2026-12-16T00:00:00Z' });
  const going = Math.abs(change) < 0.02 ? 'slack' : change > 0 ? 'rising' : 'falling';
  const m = moon(new Date(at));
  return {
    at,
    samples: {
      moon: { id: 'moon', name: 'Moon', place: 'The sky', provider: 'Calculated', link: 'https://aa.usno.navy.mil/data/MoonPhases', value: m.lit, unit: '', text: `${(m.lit * 100).toFixed(0)}% lit · ${m.waxing ? 'waxing' : 'waning'}`, status: 'calculated', valid: at, received: '2026-12-16T00:00:00Z', every: 0, note: m.waxing ? 'waxing' : 'waning' },
      rain: s({ ...METEO, id: 'rain', name: 'Rain', value: rain, unit: 'mm/h', text: `${rain.toFixed(1)} mm/h` }),
      rainWeek: s({ ...METEO, id: 'rainWeek', name: 'Rain, seven days', value: week, unit: 'mm', text: `${week.toFixed(0)} mm` }),
      tide: s({ ...NOAA, id: 'tide', name: 'Tide', value: level, unit: 'm', text: `${level.toFixed(2)} m above MLLW`, note: going }),
      tideTrend: s({ ...NOAA, id: 'tideTrend', name: 'Tide, change', value: change, unit: 'm/h', text: `${change < 0 ? '−' : '+'}${Math.abs(change).toFixed(2)} m/h`, note: going }),
    },
  };
}

export interface Replay { id: string; name: string; about: string; signals: Signals }

export const REPLAYS: Replay[] = [
  {
    id: 'fusion', name: 'Fusion',
    about: 'The wettest hour of the month, at low water, under a thin moon. Orilia had far more than it could hold and Maévia had room: they joined, and divided again.',
    signals: hour('2026-12-15T06:00:00Z', 11.5, 54.8, 0.46, -0.07),
  },
  {
    id: 'offspring', name: 'Fusion and a bud',
    about: 'Heavy rain on a falling tide, two days after the full moon. They joined, and left a bud between them when they divided.',
    signals: hour('2026-11-26T14:00:00Z', 10.1, 24.8, 1.75, -0.25),
  },
  {
    id: 'exchange', name: 'Exchange',
    about: 'Steady rain at the end of a wet week, on a fast-falling tide. Tissue went one way and gel came back the other.',
    signals: hour('2026-11-28T01:00:00Z', 1.8, 55.2, 1.66, -0.7),
  },
  {
    id: 'transfer', name: 'Partial transfer',
    about: 'Light rain on a falling tide. A little passed before the strand let go.',
    signals: hour('2026-12-13T15:00:00Z', 0.7, 36.0, 1.57, -0.23),
  },
  {
    id: 'withdrawal', name: 'Withdrawal',
    about: 'A dry hour on a fast-rising tide. Maévia’s gel was already driven to its tips and had no room.',
    signals: hour('2026-12-13T08:00:00Z', 0, 30.6, 1.25, 0.47),
  },
];
