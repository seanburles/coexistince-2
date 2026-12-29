// What the water did, day by day, at the three of the places where an instrument stands in it and says so: on the sea floor at Axial
// Seamount, in the Rio Negro at Manaus, and in the Great Salt Lake. (The Firehole River by Grand Prismatic is read in month.ts, with its
// gauge; at Dallol and at Blood Falls it is the pictures of a satellite that are measured, by hand and once a month: see src/grown/own.json.)
//
// Each is asked by the number of its station and by dates; nothing else is sent, and none of them wants a key.

const ask = async (url: string, wait: number, tries = 3): Promise<string | null> => {
  for (let k = 0; ; k++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(wait) }); if (r.ok) return await r.text();
      // (for a time in which nothing was measured this is how one of them says so)
      if (r.status === 404 || r.status === 400) return null; throw new Error(`${r.status} from ${new URL(url).host}`);
    } catch (e) { if (k >= tries - 1) throw e; await new Promise((d) => setTimeout(d, 1500 * (k + 1))); }
  }
};
export type Levels = Map<string, number>;
const kept = (v: number, n: number) => Math.round(v * 10 ** n) / 10 ** n;

/** The sensors on the sea floor at Axial Seamount, which weigh the water above them: how deep it is there, in metres below the surface, less than nothing. The tide is taken out of it by those who run them */
export const FLOOR = { ashes: 'ooi-rs03ashs-mj03b-09-botpta304', caldera: 'ooi-rs03ccal-mj03f-05-botpta301' } as const;
export async function seafloor(sensor: keyof typeof FLOOR, from: string, to: string): Promise<Levels> {
  const said = await ask(`https://erddap.dataexplorer.oceanobservatories.org/erddap/tabledap/${FLOOR[sensor]}.csv?time,botsflu_daydepth&time%3E=${from}T00:00:00Z&time%3C=${to}T23:59:59Z&orderByMean(%22time/1day%22)`, 40000), out: Levels = new Map();
  for (const line of (said ?? '').trim().split('\n').slice(2)) { const [t, v] = line.split(','); if (v && v !== 'NaN' && Number.isFinite(Number(v))) out.set(t.slice(0, 10), kept(Number(v), 4)); } return out;
}
/** How high the Rio Negro stands at Manaus, in metres, as the middle of what its gauge said in a day. It is asked for a month at a time, and has to be asked more than once now and then: a month that did not come is left out */
export async function negro(from: string, to: string): Promise<Levels> {
  const out: Levels = new Map(), day = (d: string) => d.split('-').reverse().join('/'); let failed: unknown = null;
  for (let [y, m] = from.split('-').map(Number); `${y}-${String(m).padStart(2, '0')}` <= to.slice(0, 7); m++) {
    if (m > 12) { m = 1; y++; if (`${y}-01` > to.slice(0, 7)) break; } const month = `${y}-${String(m).padStart(2, '0')}`, end = `${month}-${new Date(Date.UTC(y, m, 0)).getUTCDate()}`, a = from > `${month}-01` ? from : `${month}-01`, b = to < end ? to : end, by = new Map<string, number[]>(); let said: string | null = null;
    try { said = await ask(`https://telemetriaws1.ana.gov.br/ServiceANA.asmx/DadosHidrometeorologicos?codEstacao=14990000&dataInicio=${day(a)}&dataFim=${day(b)}`, 90000, 2); } catch (e) { failed = e; }
    for (const one of (said ?? '').match(/<DadosHidrometereologicos .*?<\/DadosHidrometereologicos>/gs) ?? []) { const t = one.match(/<DataHora>\s*(\d{4}-\d\d-\d\d)/)?.[1], v = one.match(/<Nivel>\s*([\d.]+)/)?.[1]; if (t && v) by.set(t, [...(by.get(t) ?? []), Number(v) / 100]); }
    for (const [d, v] of [...by].sort(([p], [q]) => (p < q ? -1 : 1))) if (d >= from && d <= to) out.set(d, kept(v.sort((p, q) => p - q)[v.length >> 1], 2));
  }
  if (!out.size && failed) throw failed; return out;
}
/** How high the Great Salt Lake stands at Saltair, in metres above the sea. (They measure it in feet) */
export async function saltLake(from: string, to: string): Promise<Levels> {
  const said = await ask(`https://waterservices.usgs.gov/nwis/dv/?format=json&sites=10010000&parameterCd=62614&statCd=00003&startDT=${from}&endDT=${to}&siteStatus=all`, 40000), out: Levels = new Map();
  for (const s of said ? JSON.parse(said).value.timeSeries : []) for (const b of s.values) for (const v of b.value) if (Number(v.value) > 0) out.set(v.dateTime.slice(0, 10), kept(Number(v.value) * 0.3048, 3)); return out;
}
