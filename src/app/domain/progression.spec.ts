import { LiftRecord, RecordType } from '../core/models';
import { progression, timeline } from './progression';

const rec = (date: string, value: number, type: RecordType = 'PR'): LiftRecord => ({
  id: `${date}-${value}`,
  type,
  value,
  date,
});

describe('progression', () => {
  it('orders the records of a type and spaces them by days', () => {
    const p = progression(
      [
        rec('2026-01-31', 120),
        rec('2026-01-01', 100),
        rec('2026-01-11', 110),
        rec('2026-01-05', 80, '5RM'),
      ],
      'PR',
    );
    expect(p.map((x) => x.value)).toEqual([100, 110, 120]);
    expect(p.map((x) => +x.x.toFixed(3))).toEqual([0, 0.333, 1]);
    expect(p.map((x) => x.y)).toEqual([0, 0.5, 1]);
  });

  it('two records on the same day count as the best one', () => {
    const p = progression(
      [rec('2026-01-01', 100), rec('2026-02-01', 105), rec('2026-02-01', 107.5)],
      'PR',
    );
    expect(p.map((x) => x.value)).toEqual([100, 107.5]);
  });

  it('needs two different days', () => {
    expect(progression([], 'PR')).toEqual([]);
    expect(progression([rec('2026-01-01', 100)], 'PR')).toEqual([]);
    expect(progression([rec('2026-01-01', 100), rec('2026-01-01', 90)], 'PR')).toEqual([]);
    expect(progression([rec('2026-01-01', 100), rec('', 90)], 'PR')).toEqual([]);
  });

  it('equal marks draw a flat line in the middle', () => {
    const p = progression([rec('2026-01-01', 100), rec('2026-02-01', 100)], 'PR');
    expect(p.map((x) => x.y)).toEqual([0.5, 0.5]);
  });

  it('labels the ends and only the points between them that have room', () => {
    // Días 0, 5, 50, 88 y 100: el 5 pisa al primero y el 88 solo cabe con sitio de sobra
    const p = progression(
      [
        rec('2026-01-01', 100),
        rec('2026-01-06', 101),
        rec('2026-02-20', 102),
        rec('2026-03-30', 103),
        rec('2026-04-11', 104),
      ],
      'PR',
    );
    expect(p.map((x) => x.label)).toEqual(['auto', 'none', 'auto', 'wide', 'auto']);
  });
});

describe('timeline', () => {
  it('with times, the fastest goes on top and is the one that counts on its day', () => {
    const p = timeline(
      [
        { date: '2026-02-01', value: 228 },
        { date: '2026-02-01', value: 235 },
        { date: '2026-01-01', value: 241 },
      ],
      { lowerIsBetter: true },
    );
    expect(p.map((x) => x.value)).toEqual([241, 228]);
    expect(p.map((x) => x.y)).toEqual([0, 1]);
  });
});
