// The last month at a place, one row to a day: what a grown body is grown from (see src/grown/nature.ts).
//
// Asked for by coordinates, and by the number of a river gauge where there is one; nothing else is sent, and none of them asks for a
// key. The weather, the waves and most rivers are a model's account of that spot, and not an instrument standing in it.

import type { Row } from '../grown/nature.ts';

export interface Spot { lat: number; lon: number; /** a gauge of the USGS in a river there, which measures how much runs in it and how warm that is */ gauge?: string }

/** how many whole days, up to yesterday */
export const DAYS = 31;

const ask = async (url: string, wait = 9000): Promise<any> => {
  for (let k = 0; ; k++) {
    try {
      const r = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(wait) }); if (r.ok) return await r.json();
      // (there is no sea at most places, and no river at some: that is an answer too)
      if (r.status === 400) return null; throw new Error(`${r.status} from ${new URL(url).host}`);
    } catch (e) { if (k >= 1) throw e; await new Promise((d) => setTimeout(d, 700)); }
  }
};
type Some = (number | null)[];
const mean = (a: Some): number | null => { const b = a.filter((v): v is number => typeof v === 'number' && Number.isFinite(v)); return b.length ? b.reduce((s, v) => s + v, 0) / b.length : null; };
const round = (v: number | null | undefined, n = 1) => (v === null || v === undefined || !Number.isFinite(v) ? null : Math.round(v * 10 ** n) / 10 ** n), least = (v: number | null | undefined, n = 1) => round(v, n) ?? 0;

/** What a gauge measured, by day: how much runs in the river, in m³ a second, and how warm it is, in °C */
export async function gauged(gauge: string, from: string, to: string): Promise<{ river: Map<string, number>; warm: Map<string, number> }> {
  // (it takes its time to answer)
  const d = await ask(`https://waterservices.usgs.gov/nwis/dv/?format=json&sites=${gauge}&parameterCd=00060,00010&startDT=${from}&endDT=${to}&siteStatus=all`, 25000), by: Record<string, Map<string, number>> = {};
  // (by what is measured, and how the day was summed up: 1 the most, 2 the least, 3 the mean)
  for (const s of d?.value?.timeSeries ?? []) by[`${s.variable.variableCode[0].value}/${Number(s.variable.options?.option?.[0]?.optionCode ?? 0)}`] = new Map(s.values.flatMap((q: any) => q.value).filter((v: any) => Number(v.value) > -1000).map((v: any) => [v.dateTime.slice(0, 10), Number(v.value)]));
  const river = new Map([...(by['00060/3'] ?? [])].map(([k, v]) => [k, v * 0.0283168])), warm = new Map(by['00010/3'] ?? []);
  for (const [k, v] of by['00010/1'] ?? []) if (!warm.has(k) && by['00010/2']?.has(k)) warm.set(k, (v + by['00010/2'].get(k)!) / 2);
  return { river, warm };
}

/** How strongly an earthquake is felt so far off: what `daysOf` takes from its strength for that (see nature.ts) */
const felt = (magnitude: number, km: number) => magnitude - 1.6 * Math.log10(Math.max(1, km / 30));
const apart = (a: Spot, lat: number, lon: number) => { const r = Math.PI / 180, h = Math.sin((lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(lat * r) * Math.sin((lon - a.lon) * r / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(h))); };

/** Its last whole days: up to yesterday by its own clock, or to the day that is said. What could not be read is left out, and never put in the
 *  place of by something else; but where it has to be whole (`sure`) that is an error */
export async function readMonth(p: Spot, { to, sure = false }: { to?: string; sure?: boolean } = {}): Promise<Row[]> {
  // (two more are asked for than are wanted: the rivers are reckoned by another clock. A month that ended some time ago can be had as long as they have it: three months back in all)
  const back = Math.min(92, DAYS + 2 + (to ? Math.max(0, Math.floor((Date.now() - Date.parse(`${to}T00:00:00Z`)) / 864e5)) : 0)), at = `latitude=${p.lat}&longitude=${p.lon}`, past = `past_days=${back}&forecast_days=1&timezone=auto`;
  const w = await ask(`https://api.open-meteo.com/v1/forecast?${at}&daily=temperature_2m_mean,snowfall_sum,rain_sum,precipitation_sum,shortwave_radiation_sum&hourly=wind_speed_10m,wind_direction_10m,soil_temperature_6cm&${past}`);
  if (!w?.daily) throw new Error('The weather there could not be read');
  const dates: string[] = w.daily.time.slice(0, -1).filter((d: string) => !to || d <= to).slice(-DAYS), first = w.daily.time.indexOf(dates[0]), none = (e: Error) => { if (sure) throw e; return null; };
  const [sea, flood, shakes, gauge] = await Promise.all([
    ask(`https://marine-api.open-meteo.com/v1/marine?${at}&hourly=wave_height,sea_surface_temperature&${past}`).catch(none),
    p.gauge ? null : ask(`https://flood-api.open-meteo.com/v1/flood?${at}&daily=river_discharge&past_days=${back}&forecast_days=1`).catch(none),
    ask(`https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&${at}&maxradiuskm=300&starttime=${dates[0]}T00:00:00&minmagnitude=2.5`).catch(none),
    p.gauge ? gauged(p.gauge, dates[0], dates.at(-1)!).catch(none) : null,
  ]);
  const hours = (o: any, key: string, date: string): number | null => { const v: Some | undefined = o?.hourly?.[key]; return v ? mean(v.filter((_, k) => o.hourly.time[k].startsWith(date))) : null; };
  // (a day in the place's own time)
  const own = (t: number) => new Date(t + (w.utc_offset_seconds ?? 0) * 1000).toISOString().slice(0, 10);
  const shocks: { on: string; magnitude: number; off: number }[] = (shakes?.features ?? []).map((q: any) => ({ on: own(q.properties.time), magnitude: q.properties.mag ?? 0, off: apart(p, q.geometry.coordinates[1], q.geometry.coordinates[0]) }));
  let ran: number | null = null, warm: number | null = null;
  return dates.map((date, i) => {
    // (the wind of a day is the mean of its hours, and where it blew to is that of their arrows)
    const H = w.hourly; let wind = 0, u = 0, v = 0, n = 0; H.time.forEach((t: string, k: number) => { const s = H.wind_speed_10m[k], a = H.wind_direction_10m[k] * Math.PI / 180; if (!t.startsWith(date) || s === null) return; wind += s; u -= s * Math.sin(a); v -= s * Math.cos(a); n++; }); n = Math.max(1, n);
    const j = first + i, r = flood?.daily ? flood.daily.river_discharge[flood.daily.time.indexOf(date)] ?? null : null, q = shocks.filter((s) => s.on === date).sort((a, b) => felt(b.magnitude, b.off) - felt(a.magnitude, a.off));
    // (a day that the gauge missed has the reading of the day before)
    ran = p.gauge ? gauge?.river.get(date) ?? ran : r; warm = p.gauge ? gauge?.warm.get(date) ?? warm : hours(w, 'soil_temperature_6cm', date);
    return {
      date, air: least(w.daily.temperature_2m_mean[j]), snow: least(w.daily.snowfall_sum[j]), rain: least(w.daily.rain_sum[j]), wet: least(w.daily.precipitation_sum[j]), sun: least(w.daily.shortwave_radiation_sum[j], 2),
      wind: least(wind / n), u: least(u / n), v: least(v / n), ground: round(warm, 2), sea: round(hours(sea, 'sea_surface_temperature', date), 2), waves: round(hours(sea, 'wave_height', date), 2), river: ran === null ? null : Number(ran.toPrecision(3)), quakes: q.length, magnitude: least(q[0]?.magnitude ?? 0), ...(q.length ? { off: Math.round(q[0].off) } : {}),
    };
  });
}
