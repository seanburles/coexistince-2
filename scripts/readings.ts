// Asks for the readings of one month at Grand Prismatic and writes them down, one row to a day: `npm run readings 2025-07`.
// Nothing is sent but the place's coordinates, the number of the river gauge and the days. None of the three asks for a key.
// (A second argument writes them somewhere else than beside the others.)

import { writeFileSync } from 'node:fs';

const [month = '', to] = process.argv.slice(2);
if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error('Say which month, as 2025-07');
const LAT = 44.525, LON = -110.838, GAUGE = '06036905', ZONE = 'America/Denver', [Y, M] = month.split('-').map(Number), many = new Date(Date.UTC(Y, M, 0)).getUTCDate();
const dates = Array.from({ length: many }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`), last = dates[many - 1], tenth = (v: number) => Math.round(v * 10) / 10;
const ask = async (address: string) => { const r = await fetch(address); if (!r.ok) throw new Error(`${r.status} from ${new URL(address).host}`); return r.json(); };
const [air, river, shakes] = await Promise.all([
  ask(`https://archive-api.open-meteo.com/v1/archive?latitude=${LAT}&longitude=${LON}&start_date=${month}-01&end_date=${last}&daily=temperature_2m_mean,snowfall_sum,rain_sum,precipitation_sum&hourly=wind_speed_10m,wind_direction_10m&timezone=${encodeURIComponent(ZONE)}`),
  ask(`https://waterservices.usgs.gov/nwis/dv/?format=json&sites=${GAUGE}&startDT=${month}-01&endDT=${last}&siteStatus=all`),
  ask(`https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&latitude=${LAT}&longitude=${LON}&maxradiuskm=50&starttime=${month}-01T07:00:00&endtime=${new Date(Date.UTC(Y, M, 1, 7)).toISOString().slice(0, 19)}`),
]);

// the river, by what is measured (00060 is its flow in cubic feet a second, 00010 its warmth) and how the day was summed up (1 the most, 2 the least, 3 the mean)
const gauge: Record<string, Map<string, number>> = {};
for (const s of river.value.timeSeries) gauge[`${s.variable.variableCode[0].value}/${Number(s.variable.options?.option?.[0]?.optionCode ?? 0)}`] = new Map(s.values.flatMap((q: { value: { value: string; dateTime: string }[] }) => q.value).filter((v: { value: string }) => Number(v.value) > -1000).map((v: { value: string; dateTime: string }) => [v.dateTime.slice(0, 10), Number(v.value)]));
const warmth = (d: string) => gauge['00010/3']?.get(d) ?? ((gauge['00010/1']?.get(d) ?? NaN) + (gauge['00010/2']?.get(d) ?? NaN)) / 2;

const here = new Intl.DateTimeFormat('en-CA', { timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }), H = air.hourly;
const days = dates.map((date, i) => {
  // (the wind of a day is the mean of its hours, and where it blew to is that of their arrows)
  let wind = 0, u = 0, v = 0, n = 0; H.time.forEach((t: string, k: number) => { const s = H.wind_speed_10m[k], a = H.wind_direction_10m[k] * Math.PI / 180; if (!t.startsWith(date) || s === null) return; wind += s; u -= s * Math.sin(a); v -= s * Math.cos(a); n++; });
  const quakes = shakes.features.filter((q: { properties: { time: number } }) => here.format(new Date(q.properties.time)) === date).map((q: { properties: { mag: number | null } }) => q.properties.mag ?? 0);
  return { date, water: tenth(warmth(date)), flow: Math.round((gauge['00060/3']?.get(date) ?? NaN) * 0.0283168 * 100) / 100, air: tenth(air.daily.temperature_2m_mean[i]), snow: tenth(air.daily.snowfall_sum[i]), rain: tenth(air.daily.rain_sum[i]), wet: tenth(air.daily.precipitation_sum[i]), wind: tenth(wind / n), u: tenth(u / n), v: tenth(v / n), quakes: quakes.length, magnitude: Math.round(Math.max(0, ...quakes) * 100) / 100 };
});
// (a day that the gauge missed has the reading of the day before)
for (const k of ['water', 'flow'] as const) days.forEach((d, i) => { if (Number.isNaN(d[k])) d[k] = i ? days[i - 1][k] : days.find((q) => !Number.isNaN(q[k]))?.[k] ?? NaN; });
const gap = days.find((d) => Object.values(d).some((v) => typeof v === 'number' && !Number.isFinite(v))); if (gap) throw new Error(`There is no reading for ${gap.date}: ${JSON.stringify(gap)}`);

const said = {
  place: 'Grand Prismatic, Yellowstone', about: `One row to a day. River: USGS gauge ${GAUGE}, the Firehole River downstream of the spring. Weather: Open-Meteo, modelled. Earthquakes: USGS catalogue, within 50 km.`,
  units: { water: '°C', flow: 'm³/s', air: '°C', snow: 'cm', rain: 'mm', wet: 'mm, rain and snow together', wind: 'km/h', u: 'km/h, toward the east', v: 'km/h, toward the north', magnitude: 'the largest of the day' },
}, row = (o: object) => JSON.stringify(o).replace(/":/g, '": ').replace(/,"/g, ', "');
writeFileSync(to ?? new URL(`../src/grown/grand-prismatic-${month}.json`, import.meta.url), `{\n  "place": ${JSON.stringify(said.place)},\n  "about": ${JSON.stringify(said.about)},\n  "units": { ${row(said.units).slice(1, -1)} },\n  "days": [\n${days.map((d) => `    ${row(d)}`).join(',\n')}\n  ]\n}\n`);
const mean = (k: 'water' | 'flow' | 'air' | 'wind') => tenth(days.reduce((a, d) => a + d[k], 0) / many); console.log(`Grand Prismatic, ${month}: river ${mean('water')} °C and ${mean('flow')} m³/s, air ${mean('air')} °C, wind ${mean('wind')} km/h`);
