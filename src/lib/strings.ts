// Logica pura del listino corde: da righe del database a gruppi per marca.
// Separata dal caricamento (src/data/strings.ts) per poterla testare senza database.

/** Una riga della tabella "StringReel" dell'app rackets-db (solo le colonne lette). */
export interface ReelRow {
  brand: string | null;
  string: string | null;
  gauge: string | null;
  size: string | null;
  jobsStrung: number | null;
}

export interface StringEntry {
  name: string;
  /** Calibri in formato italiano, dal più sottile, es. ["1,25 mm", "1,30 mm"]. */
  gauges: string[];
}

export interface BrandGroup {
  brand: string;
  strings: StringEntry[];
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

function gaugeValue(gauge: string): number {
  const n = Number.parseFloat(gauge.replace(',', '.'));
  return Number.isNaN(n) ? Number.POSITIVE_INFINITY : n;
}

const collator = new Intl.Collator('it', { sensitivity: 'base' });
const key = (s: string) => s.toLocaleLowerCase('it');

/**
 * Raggruppa le corde per marca: esclude i set già usati e le righe senza marca o modello,
 * unisce i duplicati (anche con maiuscole diverse) e ordina marche, corde e calibri.
 */
export function groupStrings(rows: ReelRow[]): BrandGroup[] {
  const brands = new Map<string, { brand: string; strings: Map<string, { name: string; gauges: Set<string> }> }>();

  for (const row of rows) {
    const brand = row.brand?.trim();
    const name = row.string?.trim();
    if (!brand || !name || isUsedUp(row)) continue;

    let group = brands.get(key(brand));
    if (!group) brands.set(key(brand), (group = { brand, strings: new Map() }));

    let entry = group.strings.get(key(name));
    if (!entry) group.strings.set(key(name), (entry = { name, gauges: new Set() }));

    const gauge = formatGauge(row.gauge);
    if (gauge) entry.gauges.add(gauge);
  }

  return [...brands.values()]
    .map(({ brand, strings }) => ({
      brand,
      strings: [...strings.values()]
        .map(({ name, gauges }) => ({
          name,
          gauges: [...gauges].sort((a, b) => gaugeValue(a) - gaugeValue(b)),
        }))
        .sort((a, b) => collator.compare(a.name, b.name)),
    }))
    .sort((a, b) => collator.compare(a.brand, b.brand));
}
