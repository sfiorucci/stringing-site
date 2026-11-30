import { describe, expect, it } from 'vitest';
import { formatGauge, groupStrings, isUsedUp, type ReelRow } from './strings';

const row = (overrides: Partial<ReelRow>): ReelRow => ({
  brand: 'Luxilon',
  string: 'ALU Power',
  gauge: '1.25 mm',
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

describe('groupStrings', () => {
  it('raggruppa per marca e ordina marche, corde e calibri', () => {
    const result = groupStrings([
      row({ brand: 'Yonex', string: 'Poly Tour Pro', gauge: '1.30 mm' }),
      row({ brand: 'Luxilon', string: 'ALU Power', gauge: '1.25 mm' }),
      row({ brand: 'Yonex', string: 'Poly Tour Pro', gauge: '1.20 mm' }),
      row({ brand: 'Babolat', string: 'RPM Blast', gauge: '1.25 mm' }),
      row({ brand: 'Yonex', string: 'Poly Tour Fire', gauge: '1.25 mm' }),
    ]);

    expect(result).toEqual([
      { brand: 'Babolat', strings: [{ name: 'RPM Blast', gauges: ['1,25 mm'] }] },
      { brand: 'Luxilon', strings: [{ name: 'ALU Power', gauges: ['1,25 mm'] }] },
      {
        brand: 'Yonex',
        strings: [
          { name: 'Poly Tour Fire', gauges: ['1,25 mm'] },
          { name: 'Poly Tour Pro', gauges: ['1,20 mm', '1,30 mm'] },
        ],
      },
    ]);
  });

  it('unisce i duplicati, anche con maiuscole o spazi diversi', () => {
    const result = groupStrings([
      row({ brand: 'Luxilon', string: 'ALU Power', gauge: '1.25 mm' }),
      row({ brand: 'luxilon ', string: ' alu power', gauge: '1.25 mm', size: 'Set (12 m)', jobsStrung: 0 }),
    ]);
    expect(result).toEqual([{ brand: 'Luxilon', strings: [{ name: 'ALU Power', gauges: ['1,25 mm'] }] }]);
  });

  it('esclude i set da 12 m già usati', () => {
    const result = groupStrings([
      row({ brand: 'Head', string: 'Lynx Tour', size: 'Set (12 m)', jobsStrung: 1 }),
      row({ brand: 'Luxilon', string: 'ALU Power' }),
    ]);
    expect(result.map((b) => b.brand)).toEqual(['Luxilon']);
  });

  it('scarta le righe senza marca o modello e tiene le corde senza calibro', () => {
    const result = groupStrings([
      row({ brand: '', string: 'Senza marca' }),
      row({ brand: 'Head', string: null }),
      row({ brand: 'Tecnifibre', string: 'X-One Biphase', gauge: null }),
    ]);
    expect(result).toEqual([{ brand: 'Tecnifibre', strings: [{ name: 'X-One Biphase', gauges: [] }] }]);
  });

  it('restituisce una lista vuota senza righe', () => {
    expect(groupStrings([])).toEqual([]);
  });
});
