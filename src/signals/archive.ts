// Kept readings. When a source cannot be reached, the last of these is shown in its place,
// and it is always labelled as archived, with the time it was really true.
// (Taken from the live sources on 15 December 2026.)

import type { Sample } from './types';

const kept = '2026-12-15T19:20:00Z';
const s = (o: Omit<Sample, 'status' | 'received'>): Sample => ({ ...o, status: 'archived', received: kept });

export const ARCHIVE: Record<string, Sample> = {
  rain: s({ id: 'rain', name: 'Rain', place: 'Forest Park, Portland', provider: 'Open-Meteo', link: 'https://open-meteo.com/', value: 0, unit: 'mm/h', text: '0.0 mm/h', valid: '2026-12-15T19:00:00Z', every: 60 }),
  rainWeek: s({ id: 'rainWeek', name: 'Rain, seven days', place: 'Forest Park, Portland', provider: 'Open-Meteo', link: 'https://open-meteo.com/', value: 44.6, unit: 'mm', text: '45 mm', valid: '2026-12-15T19:00:00Z', every: 60 }),
  humidity: s({ id: 'humidity', name: 'Humidity', place: 'Forest Park, Portland', provider: 'Open-Meteo', link: 'https://open-meteo.com/', value: 85, unit: '%', text: '85%', valid: '2026-12-15T19:15:00Z', every: 15 }),
  wind: s({ id: 'wind', name: 'Wind', place: 'Forest Park, Portland', provider: 'Open-Meteo', link: 'https://open-meteo.com/', value: 9.2, unit: 'km/h', text: '9.2 km/h', valid: '2026-12-15T19:15:00Z', every: 15 }),
  temperature: s({ id: 'temperature', name: 'Temperature', place: 'Forest Park, Portland', provider: 'Open-Meteo', link: 'https://open-meteo.com/', value: 6.8, unit: '°C', text: '6.8 °C', valid: '2026-12-15T19:15:00Z', every: 15 }),
  daylight: s({ id: 'daylight', name: 'Length of day', place: 'Forest Park, Portland', provider: 'Open-Meteo', link: 'https://open-meteo.com/', value: 8.73, unit: 'h', text: '8 h 44 min', valid: '2026-12-15T00:00:00Z', every: 1440 }),
  tide: s({ id: 'tide', name: 'Tide', place: 'South Beach, Oregon', provider: 'NOAA · 9435380', link: 'https://tidesandcurrents.noaa.gov/stationhome.html?id=9435380', value: 1.339, unit: 'm', text: '1.34 m above MLLW', valid: '2026-12-15T19:18:00Z', every: 6, note: 'rising' }),
  tideTrend: s({ id: 'tideTrend', name: 'Tide, change', place: 'South Beach, Oregon', provider: 'NOAA · 9435380', link: 'https://tidesandcurrents.noaa.gov/stationhome.html?id=9435380', value: 0.07, unit: 'm/h', text: '+0.07 m/h', valid: '2026-12-15T19:18:00Z', every: 6, note: 'rising' }),
  quake: s({ id: 'quake', name: 'Earthquake', place: 'Worldwide', provider: 'USGS', link: 'https://earthquake.usgs.gov/earthquakes/eventpage/pr71541618', value: 3.18, unit: 'M', text: 'M 3.2', valid: '2026-12-15T18:06:19Z', every: 0, note: '51 km N of Loíza, Puerto Rico', event: 'pr71541618' }),
};
