// Logica pura del listino corde: da righe del database a un elenco piatto e filtrabile.
// Separata dal caricamento (src/data/strings.ts) per poterla testare senza database.

/** Una riga della tabella "StringReel" dell'app rackets-db (solo le colonne lette). */
export interface ReelRow {
  brand: string | null;
  string: string | null;
  gauge: string | null;
  composition: string | null;
  size: string | null;
  jobsStrung: number | null;
}

export interface StringItem {
  brand: string;
  name: string;
  /** Tipologia in italiano, es. "Monofilamento"; null se non indicata. */
  type: string | null;
  /** Calibri in formato italiano, dal più sottile, es. ["1,25 mm", "1,30 mm"]. */
  gauges: string[];
}

export interface StringFilters {
  brands: string[];
  types: string[];
  gauges: string[];
}

const SET_12M = /\b12\s*m\b/i;

/** Un set da 12 metri basta per una sola incordatura: se è già stato usato, è finito. */
export function isUsedUp(row: ReelRow): boolean {
  return SET_12M.test(row.size ?? '') && (row.jobsStrung ?? 0) >= 1;
}

/** "1.25 mm" → "1,25 mm"; "1.25" → "1,25 mm"; valori vuoti → null. */
export function formatGauge(gauge: string | null): string | null {
  const g = gauge?.trim();
  if (!g) return null;
  const withComma = g.replace(/(\d)\.(\d)/g, '$1,$2');
  return /^\d+(,\d+)?$/.test(withComma) ? `${withComma} mm` : withComma;
}

/** Nomi italiani delle tipologie usate nell'app, nell'ordine in cui vanno mostrate. */
const TYPES: Record<string, string> = {
  monofilament: 'Monofilamento',
  multifilament: 'Multifilamento',
  'synthetic gut': 'Budello sintetico',
  'natural gut': 'Budello naturale',
};
const TYPE_ORDER = Object.values(TYPES);

/** "Monofilament" → "Monofilamento"; valori sconosciuti restano come sono; vuoti → null. */
export function formatType(composition: string | null): string | null {
  const c = composition?.trim();
  if (!c) return null;
  return TYPES[c.toLowerCase()] ?? c;
}

function gaugeValue(gauge: string): number {
  const n = Number.parseFloat(gauge.replace(',', '.'));
  return Number.isNaN(n) ? Number.POSITIVE_INFINITY : n;
}
const byGauge = (a: string, b: string) => gaugeValue(a) - gaugeValue(b);

const collator = new Intl.Collator('it', { sensitivity: 'base' });
const key = (s: string) => s.toLocaleLowerCase('it');

function typeRank(type: string): number {
  const i = TYPE_ORDER.indexOf(type);
  return i === -1 ? TYPE_ORDER.length : i;
}

/**
 * Elenco delle corde, una per marca + modello: esclude i set già usati e le righe senza
 * marca o modello, unisce i duplicati (anche con maiuscole diverse) e i loro calibri,
 * ordina per marca e poi per modello.
 */
export function listStrings(rows: ReelRow[]): StringItem[] {
  const items = new Map<string, { brand: string; name: string; type: string | null; gauges: Set<string> }>();

  for (const row of rows) {
    const brand = row.brand?.trim();
    const name = row.string?.trim();
    if (!brand || !name || isUsedUp(row)) continue;

    const id = `${key(brand)}|${key(name)}`;
    let item = items.get(id);
    if (!item) items.set(id, (item = { brand, name, type: null, gauges: new Set() }));

    item.type ??= formatType(row.composition);
    const gauge = formatGauge(row.gauge);
    if (gauge) item.gauges.add(gauge);
  }

  return [...items.values()]
    .map(({ gauges, ...rest }) => ({ ...rest, gauges: [...gauges].sort(byGauge) }))
    .sort((a, b) => collator.compare(a.brand, b.brand) || collator.compare(a.name, b.name));
}

/** Valori disponibili per i filtri, ricavati dall'elenco. */
export function stringFilters(items: StringItem[]): StringFilters {
  const unique = (values: (string | null)[]) => [...new Set(values.filter((v): v is string => !!v))];
  return {
    brands: unique(items.map((i) => i.brand)),
    types: unique(items.map((i) => i.type)).sort((a, b) => typeRank(a) - typeRank(b) || collator.compare(a, b)),
    gauges: unique(items.flatMap((i) => i.gauges)).sort(byGauge),
  };
}
