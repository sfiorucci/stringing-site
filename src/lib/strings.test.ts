import { describe, expect, it } from 'vitest';
import { formatGauge, formatType, isUsedUp, listStrings, stringFilters, type ReelRow } from './strings';

const row = (overrides: Partial<ReelRow>): ReelRow => ({
  brand: 'Luxilon',
  string: 'ALU Power',
  gauge: '1.25 mm',
  composition: 'Monofilament',
  size: 'Reel (200 m)',
  jobsStrung: 0,
  ...overrides,
});

describe('isUsedUp', () => {
  it('esclude i set da 12 m già usati', () => {
    expect(isUsedUp(row({ size: 'Set (12 m)', jobsStrung: 1 }))).toBe(true);
  });

  it('tiene i set da 12 m non ancora usati', () => {
    expect(isUsedUp(row({ size: 'Set (12 m)', jobsStrung: 0 }))).toBe(false);
    expect(isUsedUp(row({ size: 'Set (12 m)', jobsStrung: null }))).toBe(false);
  });

  it('tiene le matasse anche se già usate', () => {
    expect(isUsedUp(row({ size: 'Reel (200 m)', jobsStrung: 12 }))).toBe(false);
    expect(isUsedUp(row({ size: null, jobsStrung: 3 }))).toBe(false);
  });

  it('non confonde 12 m con 120 m', () => {
    expect(isUsedUp(row({ size: 'Reel (120 m)', jobsStrung: 1 }))).toBe(false);
  });
});

describe('formatGauge', () => {
  it('usa la virgola decimale', () => {
    expect(formatGauge('1.25 mm')).toBe('1,25 mm');
  });

  it('aggiunge "mm" ai valori solo numerici', () => {
    expect(formatGauge('1.3')).toBe('1,3 mm');
    expect(formatGauge(' 1.18 ')).toBe('1,18 mm');
  });

  it('restituisce null per valori vuoti', () => {
    expect(formatGauge(null)).toBeNull();
    expect(formatGauge('  ')).toBeNull();
  });

  it('lascia invariati i valori non numerici', () => {
    expect(formatGauge('16L')).toBe('16L');
  });
});

describe('formatType', () => {
  it('traduce le tipologie dell\'app, senza badare alle maiuscole', () => {
    expect(formatType('Monofilament')).toBe('Monofilamento');
    expect(formatType('multifilament')).toBe('Multifilamento');
    expect(formatType('Synthetic Gut')).toBe('Budello sintetico');
    expect(formatType(' Natural Gut ')).toBe('Budello naturale');
  });

  it('lascia come sono le tipologie sconosciute e restituisce null per quelle vuote', () => {
    expect(formatType('Hybrid')).toBe('Hybrid');
    expect(formatType(null)).toBeNull();
    expect(formatType('')).toBeNull();
  });
});

describe('listStrings', () => {
  it('ordina per marca e poi per modello, con calibri dal più sottile', () => {
    const result = listStrings([
      row({ brand: 'Yonex', string: 'Poly Tour Pro', gauge: '1.30 mm' }),
      row({ brand: 'Luxilon', string: 'ALU Power', gauge: '1.25 mm' }),
      row({ brand: 'Yonex', string: 'Poly Tour Pro', gauge: '1.20 mm' }),
      row({ brand: 'Babolat', string: 'Xcel', gauge: '1.30 mm', composition: 'Multifilament' }),
      row({ brand: 'Yonex', string: 'Poly Tour Fire', gauge: '1.25 mm' }),
    ]);

    expect(result).toEqual([
      { brand: 'Babolat', name: 'Xcel', type: 'Multifilamento', gauges: ['1,30 mm'] },
      { brand: 'Luxilon', name: 'ALU Power', type: 'Monofilamento', gauges: ['1,25 mm'] },
      { brand: 'Yonex', name: 'Poly Tour Fire', type: 'Monofilamento', gauges: ['1,25 mm'] },
      { brand: 'Yonex', name: 'Poly Tour Pro', type: 'Monofilamento', gauges: ['1,20 mm', '1,30 mm'] },
    ]);
  });

  it('unisce i duplicati, anche con maiuscole o spazi diversi', () => {
    const result = listStrings([
      row({ brand: 'Luxilon', string: 'ALU Power', gauge: '1.25 mm' }),
      row({ brand: 'luxilon ', string: ' alu power', gauge: '1.25 mm', size: 'Set (12 m)', jobsStrung: 0 }),
    ]);
    expect(result).toEqual([{ brand: 'Luxilon', name: 'ALU Power', type: 'Monofilamento', gauges: ['1,25 mm'] }]);
  });

  it('prende la tipologia dalla prima riga che ce l\'ha', () => {
    const result = listStrings([
      row({ string: 'ALU Power', composition: null }),
      row({ string: 'ALU Power', composition: 'Monofilament' }),
    ]);
    expect(result[0].type).toBe('Monofilamento');
  });

  it('esclude i set da 12 m già usati', () => {
    const result = listStrings([
      row({ brand: 'Head', string: 'Lynx Tour', size: 'Set (12 m)', jobsStrung: 1 }),
      row({ brand: 'Luxilon', string: 'ALU Power' }),
    ]);
    expect(result.map((i) => i.brand)).toEqual(['Luxilon']);
  });

  it('scarta le righe senza marca o modello e tiene quelle senza calibro o tipologia', () => {
    const result = listStrings([
      row({ brand: '', string: 'Senza marca' }),
      row({ brand: 'Head', string: null }),
      row({ brand: 'Tecnifibre', string: 'X-One Biphase', gauge: null, composition: null }),
    ]);
    expect(result).toEqual([{ brand: 'Tecnifibre', name: 'X-One Biphase', type: null, gauges: [] }]);
  });

  it('restituisce una lista vuota senza righe', () => {
    expect(listStrings([])).toEqual([]);
  });
});

describe('stringFilters', () => {
  it('elenca marche, tipologie e calibri senza ripetizioni, nell\'ordine giusto', () => {
    const items = listStrings([
      row({ brand: 'Yonex', string: 'Rexis', gauge: '1.30 mm', composition: 'Multifilament' }),
      row({ brand: 'Babolat', string: 'RPM Blast', gauge: '1.25 mm', composition: 'Monofilament' }),
      row({ brand: 'Babolat', string: 'RPM Blast', gauge: '1.18 mm', composition: 'Monofilament' }),
      row({ brand: 'Prince', string: 'Synthetic Gut', gauge: '1.30 mm', composition: 'Synthetic Gut' }),
      row({ brand: 'Prince', string: 'Senza tipo', gauge: null, composition: null }),
    ]);

    expect(stringFilters(items)).toEqual({
      brands: ['Babolat', 'Prince', 'Yonex'],
      types: ['Monofilamento', 'Multifilamento', 'Budello sintetico'],
      gauges: ['1,18 mm', '1,25 mm', '1,30 mm'],
    });
  });
});
