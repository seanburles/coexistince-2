// A grown body as a file of the site: JSON, a line to each thing and a line to each day, so that people can read it too.

const line = (o: unknown): string => (Array.isArray(o) ? `[${o.map(line).join(', ')}]` : o && typeof o === 'object' ? `{${Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => `${JSON.stringify(k)}: ${line(v)}`).join(', ')}}` : JSON.stringify(o));
const rows = (all: unknown[], pad: string) => `[\n${all.map((r) => `${pad}  ${line(r)}`).join(',\n')}\n${pad}]`;
export const written = (o: Record<string, unknown>): string => `{\n${Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => {
  const b = v as { place?: string; days?: unknown[] }; return `  ${JSON.stringify(k)}: ${k === 'days' ? rows(v as unknown[], '  ') : k === 'beside' ? `{"place": ${JSON.stringify(b.place)}, "days": ${rows(b.days!, '  ')}}` : line(v)}`;
}).join(',\n')}\n}\n`;
