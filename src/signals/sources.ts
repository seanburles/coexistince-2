// The sources, read on the server. Each reader turns one provider's answer into samples;
// a reader that fails gives nothing, and the archive stands in for what it would have given.

import type { Sample, Signals } from './types';
import { ARCHIVE } from './archive';
import { moon } from './moon';

async function ask(url: string): Promise<any> {
  const r = await fetch(url, { signal: AbortSignal.timeout(7000) });
  if (!r.ok) throw new Error(`${r.status} from ${new URL(url).host}`);
  return r.json();
}

const FOREST = { name: 'Forest Park, Portland', lat: 45.56, lon: -122.76 };
const METEO = { provider: 'Open-Meteo', link: 'https://open-meteo.com/' };

/** Weather for a spot: a forecast model's values for that spot, not a gauge standing in it. */
async function weather(now: string, FOREST: { name: string; lat: number; lon: number }): Promise<Sample[]> {
  const d = await ask(
    `https://api.open-meteo.com/v1/forecast?latitude=${FOREST.lat}&longitude=${FOREST.lon}` +
      '&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,is_day,cloud_cover,cloud_cover_low,visibility' +
      '&hourly=precipitation,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,temperature_2m,soil_moisture_3_to_9cm' +
      '&daily=daylight_duration,precipitation_sum,temperature_2m_mean&past_days=31&forecast_days=1&timezone=GMT',
  );
  const at = `${d.current.time}:00Z`;
  const base = { place: FOREST.name, ...METEO, status: 'modelled' as const, received: now };
  // the hourly figure is the rain of the hour that has just ended
  const hours: string[] = d.hourly.time, fell: (number | null)[] = d.hourly.precipitation;
  let h = 0;
  while (h + 1 < hours.length && `${hours[h + 1]}:00Z` <= at) h++;
  const rain = fell[h] ?? 0;
  let week = 0;
  for (let i = Math.max(0, h - 167); i <= h; i++) week += fell[i] ?? 0;
  const light = d.daily.daylight_duration.at(-1) / 3600;
  // the two days before now, hour by hour
  const led = (key: string): [number, number][] => {
    const out: [number, number][] = [];
    for (let i = Math.max(0, h - 47); i <= h; i++) out.push([Date.parse(`${hours[i]}:00Z`), d.hourly[key][i] ?? 0]);
    return out;
  };
  // the thirty days before today, day by day: what the season has been doing
  const days: string[] = d.daily.time, fallen: (number | null)[] = d.daily.precipitation_sum, mean: (number | null)[] = d.daily.temperature_2m_mean;
  const month = days.slice(0, -1).slice(-30).map((_, i, a) => days.length - 1 - a.length + i);
  const rainMonth = month.reduce((s, i) => s + (fallen[i] ?? 0), 0);
  const kept = month.filter((i) => mean[i] !== null), tempMonth = kept.reduce((s, i) => s + (mean[i] as number), 0) / Math.max(1, kept.length);
  const daily = (a: (number | null)[]): [number, number][] => month.map((i) => [Date.parse(`${days[i]}T12:00:00Z`), a[i] ?? 0]);
  // the two days before now, as one figure each
  const two = (key: string) => { const t = led(key); return t.reduce((s, p) => s + p[1], 0) / Math.max(1, t.length); };
  const soil = d.hourly.soil_moisture_3_to_9cm?.[h] as number | null | undefined;
  const more: Sample[] = [
    { ...base, id: 'rainMonth', name: 'Rain, thirty days', value: rainMonth, unit: 'mm', text: `${rainMonth.toFixed(0)} mm`, valid: `${days.at(-2)}T23:59:00Z`, every: 1440, trace: daily(fallen) },
    { ...base, id: 'temperatureMonth', name: 'Temperature, thirty days', value: tempMonth, unit: '°C', text: `${tempMonth.toFixed(1)} °C`, valid: `${days.at(-2)}T23:59:00Z`, every: 1440, trace: daily(mean) },
    { ...base, id: 'humidityDays', name: 'Humidity, two days', value: two('relative_humidity_2m'), unit: '%', text: `${two('relative_humidity_2m').toFixed(0)}%`, valid: at, every: 60 },
    { ...base, id: 'windDays', name: 'Wind, two days', value: two('wind_speed_10m'), unit: 'km/h', text: `${two('wind_speed_10m').toFixed(1)} km/h`, valid: at, every: 60 },
    { ...base, id: 'gust', name: 'Gusts', value: d.current.wind_gusts_10m, unit: 'km/h', text: `${d.current.wind_gusts_10m.toFixed(0)} km/h`, valid: at, every: 15, ...(d.hourly.wind_gusts_10m ? { trace: led('wind_gusts_10m') } : {}) },
    { ...base, id: 'visibility', name: 'Visibility', value: d.current.visibility / 1000, unit: 'km', text: `${(d.current.visibility / 1000).toFixed(d.current.visibility < 10000 ? 1 : 0)} km`, valid: at, every: 15, note: d.current.visibility < 1000 ? 'fog' : d.current.visibility < 5000 ? 'mist' : 'clear' },
    { ...base, id: 'lowCloud', name: 'Low cloud', value: d.current.cloud_cover_low, unit: '%', text: `${d.current.cloud_cover_low}%`, valid: at, every: 15 },
    { ...base, id: 'cloud', name: 'Cloud', value: d.current.cloud_cover, unit: '%', text: `${d.current.cloud_cover}%`, valid: at, every: 15 },
    { ...base, id: 'sun', name: 'Sun', value: d.current.is_day, unit: '', text: d.current.is_day ? 'Up' : 'Down', status: 'calculated', valid: at, every: 15, note: d.current.is_day ? 'day' : 'night' },
  ];
  // (a cell of the model that is all sea holds no soil, and says so with a flat nought: that is no reading)
  if (typeof soil === 'number' && soil > 0) more.push({ ...base, id: 'soil', name: 'Soil moisture', value: soil, unit: 'm³/m³', text: `${(soil * 100).toFixed(0)}% water`, valid: `${hours[h]}:00Z`, every: 60, trace: led('soil_moisture_3_to_9cm').map(([t, v]) => [t, v * 100] as [number, number]) });
  return [
    ...more,
    { ...base, id: 'rain', name: 'Rain', value: rain, unit: 'mm/h', text: `${rain.toFixed(1)} mm/h`, valid: `${hours[h]}:00Z`, every: 60, trace: led('precipitation') },
    { ...base, id: 'rainWeek', name: 'Rain, seven days', value: week, unit: 'mm', text: `${week.toFixed(0)} mm`, valid: `${hours[h]}:00Z`, every: 60 },
    { ...base, id: 'humidity', name: 'Humidity', value: d.current.relative_humidity_2m, unit: '%', text: `${d.current.relative_humidity_2m}%`, valid: at, every: 15, trace: led('relative_humidity_2m') },
    { ...base, id: 'wind', name: 'Wind', value: d.current.wind_speed_10m, unit: 'km/h', text: `${d.current.wind_speed_10m.toFixed(1)} km/h`, valid: at, every: 15, trace: led('wind_speed_10m') },
    { ...base, id: 'temperature', name: 'Temperature', value: d.current.temperature_2m, unit: '°C', text: `${d.current.temperature_2m.toFixed(1)} °C`, valid: at, every: 15, trace: led('temperature_2m') },
    { ...base, id: 'daylight', name: 'Length of day', value: light, unit: 'h', text: `${Math.floor(light)} h ${Math.round((light % 1) * 60)} min`, status: 'calculated', valid: `${d.daily.time.at(-1)}T00:00:00Z`, every: 1440 },
  ];
}

/** (`river`: the spot stands on a river that has a name, so its flow is said to be that river's and not 'the river nearest') */
type Spot = { name: string; lat: number; lon: number; river?: string };
const at = (spot: Spot) => `latitude=${spot.lat}&longitude=${spot.lon}`;
/** the last hour in a list of hours that has already begun */
const lately = (hours: string[], now: string) => { let h = 0; while (h + 1 < hours.length && `${hours[h + 1]}:00Z` <= now) h++; return h; };
const led48 = (hours: string[], values: (number | null)[], h: number): [number, number][] => {
  const out: [number, number][] = [];
  for (let i = Math.max(0, h - 47); i <= h; i++) if (typeof values[i] === 'number') out.push([Date.parse(`${hours[i]}:00Z`), values[i] as number]);
  return out;
};

/**
 * The sea off a place: a wave and ocean model's values for the nearest cell of open water. A
 * place with no open sea beside it gives nothing, and a fjord or a strait may give only part.
 */
async function sea(now: string, spot: Spot): Promise<Sample[]> {
  const d = await ask(`https://marine-api.open-meteo.com/v1/marine?${at(spot)}&current=wave_height,wave_period,sea_surface_temperature&hourly=wave_height,sea_level_height_msl&past_days=2&forecast_days=1&timezone=GMT`);
  const base = { place: `The sea off ${spot.name}`, provider: 'Open-Meteo Marine', link: 'https://open-meteo.com/en/docs/marine-weather-api', status: 'modelled' as const, received: now };
  const when = `${d.current.time}:00Z`, hours: string[] = d.hourly.time, h = lately(hours, when), out: Sample[] = [];
  const c = d.current;
  if (typeof c.wave_height === 'number') out.push({ ...base, id: 'waves', name: 'Waves', value: c.wave_height, unit: 'm', text: `${c.wave_height.toFixed(1)} m${typeof c.wave_period === 'number' ? ` · every ${c.wave_period.toFixed(0)} s` : ''}`, valid: when, every: 60, trace: led48(hours, d.hourly.wave_height, h) });
  if (typeof c.sea_surface_temperature === 'number') out.push({ ...base, id: 'seaTemperature', name: 'Sea temperature', value: c.sea_surface_temperature, unit: '°C', text: `${c.sea_surface_temperature.toFixed(1)} °C`, valid: when, every: 60 });
  const level: (number | null)[] = d.hourly.sea_level_height_msl;
  if (typeof level[h] === 'number' && typeof level[h - 1] === 'number') {
    // which way the sea is going, by the model's own tide: this hour's level less the last
    const change = (level[h] as number) - (level[h - 1] as number), going = Math.abs(change) < 0.02 ? 'slack' : change > 0 ? 'rising' : 'falling';
    out.push({ ...base, id: 'seaLevel', name: 'Sea level', value: level[h] as number, unit: 'm', text: `${(level[h] as number) < 0 ? '−' : '+'}${Math.abs(level[h] as number).toFixed(2)} m · ${going}`, valid: `${hours[h]}:00Z`, every: 60, note: going, trace: led48(hours, level, h) });
    out.push({ ...base, id: 'seaTrend', name: 'Sea level, change', value: change, unit: 'm/h', text: `${change < 0 ? '−' : '+'}${Math.abs(change).toFixed(2)} m/h`, valid: `${hours[h]}:00Z`, every: 60, note: going });
  }
  return out;
}

/** The air over a place: an atmosphere model's values for dust, smoke and the sun's burning light. */
async function air(now: string, spot: Spot): Promise<Sample[]> {
  const d = await ask(`https://air-quality-api.open-meteo.com/v1/air-quality?${at(spot)}&current=pm2_5,dust,uv_index&hourly=pm2_5,dust&past_days=2&forecast_days=1&timezone=GMT`);
  const base = { place: spot.name, provider: 'Open-Meteo Air Quality · CAMS', link: 'https://open-meteo.com/en/docs/air-quality-api', status: 'modelled' as const, received: now };
  const when = `${d.current.time}:00Z`, hours: string[] = d.hourly.time, h = lately(hours, when), out: Sample[] = [], c = d.current;
  if (typeof c.pm2_5 === 'number') out.push({ ...base, id: 'smoke', name: 'Fine particles', value: c.pm2_5, unit: 'µg/m³', text: `${c.pm2_5.toFixed(0)} µg/m³`, valid: when, every: 60, trace: led48(hours, d.hourly.pm2_5, h) });
  if (typeof c.dust === 'number') out.push({ ...base, id: 'dust', name: 'Dust', value: c.dust, unit: 'µg/m³', text: `${c.dust.toFixed(0)} µg/m³`, valid: when, every: 60, trace: led48(hours, d.hourly.dust, h) });
  if (typeof c.uv_index === 'number') out.push({ ...base, id: 'uv', name: 'UV index', value: c.uv_index, unit: '', text: c.uv_index.toFixed(1), valid: when, every: 60 });
  return out;
}

/**
 * The river nearest a place: a flood model's figure for how much water it is carrying, day by
 * day. It is the river of the model's five-kilometre cell, which may be a stream or a dry bed.
 */
async function river(now: string, spot: Spot): Promise<Sample[]> {
  const d = await ask(`https://flood-api.open-meteo.com/v1/flood?${at(spot)}&daily=river_discharge&past_days=30&forecast_days=1`);
  const days: string[] = d.daily.time, flow: (number | null)[] = d.daily.river_discharge;
  const trace: [number, number][] = [];
  days.forEach((day, i) => { if (typeof flow[i] === 'number') trace.push([Date.parse(`${day}T12:00:00Z`), flow[i] as number]); });
  if (trace.length < 5) return [];
  const v = trace.at(-1)![1], low = Math.min(...trace.map((t) => t[1])), high = Math.max(...trace.map((t) => t[1]));
  const where = high - low < 1e-6 ? 0.5 : (v - low) / (high - low);
  return [{
    id: 'river', name: spot.river ? 'River flow' : 'River nearby', place: spot.river ?? `The river nearest ${spot.name}`, provider: 'Open-Meteo Flood · GloFAS', link: 'https://open-meteo.com/en/docs/flood-api', status: 'modelled', received: now,
    value: v, unit: 'm³/s', text: `${v >= 100 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : v.toFixed(2)} m³/s`, valid: `${days[trace.length - 1] ?? days.at(-1)}T12:00:00Z`, every: 1440,
    note: high < 0.05 ? 'a dry bed' : where > 0.66 ? 'high for the month' : where < 0.33 ? 'low for the month' : 'middling for the month', trace,
  }];
}

/** The ground about a place: the strongest earthquake within 300 km in the last seven days, by the USGS catalogue. */
async function shaking(now: string, spot: Spot): Promise<Sample[]> {
  const from = new Date(Date.parse(now) - 7 * 864e5).toISOString().slice(0, 19);
  const d = await ask(`https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&${at(spot)}&maxradiuskm=300&starttime=${from}&minmagnitude=2.5&orderby=magnitude&limit=1`);
  const base = { id: 'shaking', name: 'Earthquakes within 300 km', place: `The ground about ${spot.name}`, provider: 'USGS', link: 'https://earthquake.usgs.gov/earthquakes/map/', status: 'observed' as const, received: now, unit: 'M', every: 0 };
  const f = d.features?.[0];
  if (!f) return [{ ...base, value: 0, text: 'None above M 2.5 in seven days', valid: now, note: 'quiet' }];
  const days = (Date.parse(now) - f.properties.time) / 864e5;
  return [{ ...base, value: f.properties.mag, text: `M ${f.properties.mag.toFixed(1)} · ${days < 1 ? `${Math.max(1, Math.round(days * 24))} h ago` : `${Math.round(days)} d ago`}`, valid: new Date(f.properties.time).toISOString(), note: f.properties.place, event: f.id }];
}

/** The sea at South Beach: a gauge's own six-minute readings, and which way they are going. */
async function tide(now: string): Promise<Sample[]> {
  const d = await ask(
    'https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?station=9435380&product=water_level' +
      '&datum=MLLW&units=metric&time_zone=gmt&format=json&range=24&application=coexistence',
  );
  const rows = (d.data as { t: string; v: string }[]).filter((r) => r.v !== '').map((r) => ({ t: Date.parse(`${r.t.replace(' ', 'T')}:00Z`), v: Number(r.v) }));
  if (rows.length < 2) throw new Error('no water levels');
  const last = rows[rows.length - 1];
  // the change over the hour before the last reading
  const then = rows.find((r) => r.t >= last.t - 3600000) ?? rows[0];
  const rate = last.t > then.t ? ((last.v - then.v) / (last.t - then.t)) * 3600000 : 0;
  const going = Math.abs(rate) < 0.02 ? 'slack' : rate > 0 ? 'rising' : 'falling';
  const base = {
    place: 'South Beach, Oregon', provider: 'NOAA · 9435380', link: 'https://tidesandcurrents.noaa.gov/stationhome.html?id=9435380',
    status: 'observed' as const, valid: new Date(last.t).toISOString(), received: now, every: 6, note: going,
  };
  return [
    { ...base, id: 'tide', name: 'Tide', value: last.v, unit: 'm', text: `${last.v.toFixed(2)} m above MLLW`, trace: rows.map((r) => [r.t, r.v] as [number, number]) },
    { ...base, id: 'tideTrend', name: 'Tide, change', value: rate, unit: 'm/h', text: `${rate < 0 ? '−' : '+'}${Math.abs(rate).toFixed(2)} m/h` },
  ];
}

/** The newest earthquake of magnitude 2.5 or more, anywhere. */
async function quake(now: string): Promise<Sample[]> {
  const d = await ask('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson');
  const all = d.features as { id: string; properties: { mag: number; place: string; time: number; url: string } }[];
  if (all.length === 0) return [];
  const f = all.reduce((a, b) => (b.properties.time > a.properties.time ? b : a));
  return [{
    id: 'quake', name: 'Earthquake', place: 'Worldwide', provider: 'USGS', link: f.properties.url,
    value: f.properties.mag, unit: 'M', text: `M ${f.properties.mag.toFixed(1)}`, status: 'observed',
    valid: new Date(f.properties.time).toISOString(), received: now, every: 0, note: f.properties.place, event: f.id,
    trace: all.map((q) => [q.properties.time, q.properties.mag] as [number, number]).sort((a, b) => a[0] - b[0]),
  }];
}

function sky(now: string): Sample[] {
  const m = moon(new Date(now));
  // the cycle it is part of: a fortnight back and a fortnight on, day by day
  const t0 = Date.parse(now), cycle: [number, number][] = [];
  for (let k = -14; k <= 15; k++) cycle.push([t0 + k * 86400000, moon(new Date(t0 + k * 86400000)).lit]);
  return [{
    id: 'moon', name: 'Moon', place: 'The sky', provider: 'Calculated', link: 'https://aa.usno.navy.mil/data/MoonPhases',
    value: m.lit, unit: '', text: `${(m.lit * 100).toFixed(0)}% lit · ${m.waxing ? 'waxing' : 'waning'}`, status: 'calculated',
    valid: now, received: now, every: 0, note: m.waxing ? 'waxing' : 'waning', trace: cycle,
  }];
}

let held: { at: number; data: Signals } | null = null;

/** Everything, read together. Kept for five minutes, so the sources are not asked on every visit. */
export async function readSignals(): Promise<Signals> {
  if (held && Date.now() - held.at < 300000) return held.data;
  const now = new Date().toISOString();
  const got = await Promise.allSettled([weather(now, FOREST), tide(now), quake(now)]);
  const samples: Record<string, Sample> = { ...ARCHIVE };
  for (const g of got) if (g.status === 'fulfilled') for (const s of g.value) samples[s.id] = s;
  for (const s of sky(now)) samples[s.id] = s;
  const data = { at: now, samples };
  // (a reading that is all archive is not kept: the next visit asks again)
  if (got.some((g) => g.status === 'fulfilled')) held = { at: Date.now(), data };
  return data;
}

const places = new Map<string, { at: number; data: Signals }>();

/**
 * A place as it stands, for a body grown from that place: its weather, the sea off it where
 * there is one, the dust and smoke in its air, the river nearest it, the earthquakes about it,
 * and the moon. Five sources asked together, kept for ten minutes a place. Whatever cannot be
 * had is left out: there is no archive for these, and the page says what is missing.
 */
export async function readPlace(id: string, spot: Spot): Promise<Signals> {
  const kept = places.get(id);
  if (kept && Date.now() - kept.at < 600000) return kept.data;
  const now = new Date().toISOString();
  const samples: Record<string, Sample> = {};
  const got = await Promise.allSettled([weather(now, spot), sea(now, spot), air(now, spot), river(now, spot), shaking(now, spot)]);
  for (const g of got) if (g.status === 'fulfilled') for (const s of g.value) samples[s.id] = s;
  for (const s of sky(now)) samples[s.id] = s;
  const data = { at: now, samples };
  if (samples.rain) places.set(id, { at: Date.now(), data });
  return data;
}
