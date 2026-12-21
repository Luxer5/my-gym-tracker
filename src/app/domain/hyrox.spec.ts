import { HyroxTest } from '../core/models';
import {
  beatenHyrox,
  groupKey,
  hyroxGroups,
  hyroxLanes,
  hyroxSummary,
  hyroxTimeline,
  lastTestDate,
  paramLabel,
  split500,
  stationConfig,
} from './hyrox';

const t = (
  id: string,
  station: string,
  param: number | null,
  totalSec: number,
  date: string,
): HyroxTest => ({ id, station, param, totalSec, date, note: '' });

describe('hyrox', () => {
  it('stationConfig: unknown (custom) stations have no parameter', () => {
    expect(stationConfig('SkiErg').kind).toBe('distance');
    expect(stationConfig('Wall Balls').kind).toBe('weight');
    expect(stationConfig('Mi circuito').kind).toBe('none');
  });

  it('paramLabel and groupKey', () => {
    expect(paramLabel({ station: 'SkiErg', param: 1000 })).toBe('1000 m');
    expect(paramLabel({ station: "Farmer's Carry", param: 24 })).toBe('24 kg/mano');
    expect(paramLabel({ station: 'Burpee Broad Jump', param: null })).toBe('');
    expect(groupKey({ station: 'SkiErg', param: 1000 })).toBe('SkiErg|1000 m');
    expect(groupKey({ station: 'Burpee Broad Jump', param: null })).toBe('Burpee Broad Jump');
  });

  it('a weight of 0 still counts as a parameter', () => {
    expect(paramLabel({ station: 'Sled Push', param: 0 })).toBe('0 kg');
  });

  it('split500: pace per 500 m only for SkiErg and RowErg', () => {
    expect(split500({ station: 'SkiErg', param: 1000, totalSec: 228 })).toBe(114);
    expect(split500({ station: 'RowErg', param: 2000, totalSec: 480 })).toBe(120);
    expect(split500({ station: 'RowErg', param: 500, totalSec: 95 })).toBe(95);
    expect(split500({ station: 'Running', param: 1000, totalSec: 240 })).toBeNull();
    expect(split500({ station: 'Wall Balls', param: 6, totalSec: 300 })).toBeNull();
    expect(split500({ station: 'SkiErg', param: null, totalSec: 228 })).toBeNull();
    expect(split500({ station: 'SkiErg', param: 0, totalSec: 228 })).toBeNull();
  });

  describe('hyroxGroups', () => {
    const list = [
      t('h1', 'SkiErg', 1000, 240, '2026-09-01'),
      t('h2', 'SkiErg', 1000, 225, '2026-10-01'),
      t('h3', 'SkiErg', 500, 110, '2026-09-10'),
      t('h4', 'RowErg', 2000, 480, '2026-09-05'),
      t('h5', 'SkiErg', 1000, 250, '2026-08-01'),
    ];
    const groups = hyroxGroups(list);

    it('groups by station + parameter, in race order and then by parameter', () => {
      expect(groups.map((g) => g.key)).toEqual(['SkiErg|500 m', 'SkiErg|1000 m', 'RowErg|2000 m']);
    });

    it('running and custom stations go after the race ones', () => {
      const names = ['Zancadas', 'Running', 'Wall Balls', 'Circuito A', 'Sled Push'];
      const list = names.map((n, i) => t(`${i}`, n, null, 100, '2026-01-01'));
      expect(hyroxGroups(list).map((g) => g.station)).toEqual([
        'Sled Push',
        'Wall Balls',
        'Running',
        'Circuito A',
        'Zancadas',
      ]);
    });

    it('the pace per 500 m comes from the best test', () => {
      expect(groups.map((g) => g.bestSplit500)).toEqual([110, 112.5, 120]);
      const [wb] = hyroxGroups([t('w', 'Wall Balls', 6, 300, '2026-09-01')]);
      expect(wb.bestSplit500).toBeNull();
    });

    it('entries go from best to worst time', () => {
      const ski = groups[1];
      expect(ski.entries.map((e) => e.id)).toEqual(['h2', 'h1', 'h5']);
      expect(ski.best.id).toBe('h2');
      expect(ski.hasPB).toBe(true);
    });

    it('improvement compares the earliest test with the best one', () => {
      // primero (ago): 250 s → mejor: 225 s
      expect(groups[1].improvement).toBe(25);
      expect(groups[2].improvement).toBe(0);
      expect(groups[2].hasPB).toBe(false);
    });

    it('no improvement when the first test is the best', () => {
      const [g] = hyroxGroups([
        t('a', 'RowErg', 500, 100, '2026-01-01'),
        t('b', 'RowErg', 500, 120, '2026-02-01'),
      ]);
      expect(g.improvement).toBe(0);
      expect(g.hasPB).toBe(true);
    });

    it('the last test of a group is not always the best one', () => {
      expect(lastTestDate(groups[1])).toBe('2026-10-01');
      expect(lastTestDate(groups[2])).toBe('2026-09-05');
    });

    it('the tests of a group race each other and their times go up when they improve', () => {
      const { entries } = groups[1];
      expect(
        hyroxLanes(entries).map((l) => [l.id, +l.done.toFixed(4), l.best, l.text, l.gap]),
      ).toEqual([
        ['h2', 1, true, '3:45', ''],
        ['h1', 0.9375, false, '4:00', '+0:15'],
        ['h5', 0.9, false, '4:10', '+0:25'],
      ]);
      expect(hyroxTimeline(entries).map((p) => [p.value, +p.y.toFixed(2)])).toEqual([
        [250, 0],
        [240, 0.4],
        [225, 1],
      ]);
    });

    it('beatenHyrox: only a faster test of the same station and parameter', () => {
      const { id: _, ...faster } = t('', 'SkiErg', 1000, 220, '2026-10-05');
      expect(beatenHyrox(list, faster)?.id).toBe('h2');
      expect(beatenHyrox(list, { ...faster, totalSec: 225 })).toBeNull();
      expect(beatenHyrox(list, { ...faster, param: 2000 })).toBeNull();
      expect(beatenHyrox([], faster)).toBeNull();
    });

    it('empty list', () => {
      expect(hyroxGroups([])).toEqual([]);
    });
  });

  it('hyroxSummary counts tests and stations', () => {
    expect(
      hyroxSummary([
        t('a', 'SkiErg', 1000, 1, '2026-01-01'),
        t('b', 'SkiErg', 500, 1, '2026-01-01'),
        t('c', 'SkiErg', 500, 1, '2026-01-01'),
        t('d', 'Running', 400, 1, '2026-01-01'),
      ]),
    ).toEqual({ tests: 4, stations: 2 });
  });
});
