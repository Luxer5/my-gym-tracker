import { HyroxRace, HyroxTest } from '../core/models';
import {
  avgRun,
  beatenRace,
  blockGains,
  compareRaces,
  previousRace,
  raceBreakdown,
  raceCards,
  raceInsights,
  raceLanes,
  raceSegments,
  racesOverview,
  roxzoneOf,
  runExtremes,
  runFade,
  runTotal,
  slowestStation,
  sortRaces,
  stationTotal,
  trainingComparison,
} from './race';

const race = (patch: Partial<HyroxRace> = {}): HyroxRace => ({
  id: 'a',
  event: 'HYROX Valencia',
  date: '2025-11-15',
  division: 'HYROX Men',
  ageGroup: '30-34',
  athlete: 'Atleta Demo',
  runs: [272, 298, 305, 310, 302, 315, 331, 322],
  stations: [272, 205, 268, 395, 281, 128, 332, 452],
  roxzoneSec: 452,
  totalSec: 5240,
  rankOverall: 812,
  rankAgeGroup: 143,
  note: '',
  createdAt: '2025-11-16T10:00:00.000Z',
  ...patch,
});

const madrid = race({
  id: 'b',
  event: 'HYROX Madrid',
  date: '2026-04-18',
  runs: [262, 285, 290, 296, 288, 299, 312, 301],
  stations: [262, 186, 241, 361, 270, 118, 305, 401],
  roxzoneSec: 398,
  totalSec: 4875,
  createdAt: '2026-04-19T10:00:00.000Z',
});

describe('race', () => {
  it('raceSegments interleaves runs and stations in race order', () => {
    const seg = raceSegments(race());
    expect(seg).toHaveLength(16);
    expect(seg.slice(0, 4).map((s) => s.label)).toEqual([
      'Running 1',
      'SkiErg',
      'Running 2',
      'Sled Push',
    ]);
    expect(seg[15]).toMatchObject({ kind: 'station', label: 'Wall Balls', short: 'WB', sec: 452 });
  });

  it('totals, Roxzone (stored or derived) and average pace', () => {
    expect(runTotal(race())).toBe(2455);
    expect(stationTotal(race())).toBe(2333);
    expect(roxzoneOf(race())).toBe(452);
    expect(roxzoneOf(race({ roxzoneSec: null }))).toBe(452);
    expect(roxzoneOf(race({ roxzoneSec: null, totalSec: 100 }))).toBe(0);
    expect(avgRun(race())).toBeCloseTo(306.875);
  });

  it('raceBreakdown shares add up to one', () => {
    const parts = raceBreakdown(race());
    expect(parts.map((p) => [p.key, p.sec])).toEqual([
      ['run', 2455],
      ['stations', 2333],
      ['roxzone', 452],
    ]);
    expect(parts.reduce((s, p) => s + p.share, 0)).toBeCloseTo(1);
  });

  it('run extremes, fade and slowest station', () => {
    expect(runExtremes(race())).toEqual({
      best: { index: 0, sec: 272 },
      worst: { index: 6, sec: 331 },
    });
    // (302+315+331+322)/4 − (272+298+305+310)/4 = 317.5 − 296.25
    expect(runFade(race())).toBeCloseTo(21.25);
    expect(slowestStation(race())).toEqual({ index: 7, sec: 452 });
  });

  it('raceInsights describes pace, extremes, fade, slowest station and Roxzone', () => {
    expect(raceInsights(race())).toEqual([
      'Corriste 40:55 (47 % del total) a una media de 5:07 /km.',
      'Tu vuelta más rápida fue la 1 (4:32) y la más lenta la 7 (5:31).',
      'En la segunda mitad perdiste 0:21 por km respecto a la primera.',
      'La estación más larga fue Wall Balls (7:32).',
      'En la Roxzone pasaste 7:32 (9 % del total).',
    ]);
  });

  it('raceInsights: even pace and negative split', () => {
    const even = race({ runs: Array(8).fill(300) });
    expect(raceInsights(even)[2]).toBe('Mantuviste el ritmo de running de principio a fin.');
    const negative = race({ runs: [320, 320, 320, 320, 300, 300, 300, 300] });
    expect(raceInsights(negative)[2]).toBe(
      'Acabaste más fuerte: la segunda mitad fue 0:20 por km más rápida.',
    );
  });

  it('compareRaces gives per-segment deltas plus Roxzone and total', () => {
    const rows = compareRaces(madrid, race());
    expect(rows).toHaveLength(18);
    expect(rows[0]).toEqual({
      label: 'Running 1',
      kind: 'run',
      sec: 262,
      otherSec: 272,
      delta: -10,
    });
    expect(rows.at(-2)).toMatchObject({ label: 'Roxzone', delta: -54 });
    expect(rows.at(-1)).toMatchObject({ label: 'Total', delta: -365 });
  });

  it('blockGains: where the time comes from, block by block', () => {
    expect(blockGains(race(), madrid)).toEqual([
      {
        key: 'run',
        label: 'Running',
        from: 2455,
        to: 2333,
        delta: -122,
        size: expect.closeTo(122 / 189),
      },
      { key: 'stations', label: 'Estaciones', from: 2333, to: 2144, delta: -189, size: 1 },
      {
        key: 'roxzone',
        label: 'Roxzone',
        from: 452,
        to: 398,
        delta: -54,
        size: expect.closeTo(54 / 189),
      },
    ]);
    expect(blockGains(madrid, madrid).map((g) => g.size)).toEqual([0, 0, 0]);
  });

  it('sorting and previous race of the same division', () => {
    const pro = race({ id: 'p', division: 'HYROX PRO Men', date: '2026-01-10' });
    const list = [race(), pro, madrid];
    expect(sortRaces(list).map((r) => r.id)).toEqual(['b', 'p', 'a']);
    expect(previousRace(madrid, list)?.id).toBe('a');
    expect(previousRace(race(), list)).toBeNull();
    expect(previousRace(pro, list)).toBeNull();
  });

  it('raceCards marks the PB per division and the delta with the previous race', () => {
    const cards = raceCards([race(), madrid]);
    expect(cards.map((c) => [c.race.id, c.isPB, c.deltaPrev])).toEqual([
      ['b', true, -365],
      ['a', false, null],
    ]);
    // Con una sola carrera no hay «PB» que destacar
    expect(raceCards([race()])[0].isPB).toBe(false);
  });

  it('racesOverview: the best race and how it was reached', () => {
    expect(racesOverview([])).toMatchObject({ count: 0, best: null, points: [], gains: [] });
    const s = racesOverview([madrid, race()]);
    expect(s).toMatchObject({ count: 2, improvement: 365 });
    expect(s.best?.id).toBe('b');
    expect(s.first?.id).toBe('a');
    expect(s.points.map((p) => [p.value, p.y])).toEqual([
      [5240, 0],
      [4875, 1],
    ]);
    expect(s.gains.map((g) => g.delta)).toEqual([-122, -189, -54]);
  });

  it('racesOverview only compares races of the same division', () => {
    const doubles = race({ id: 'd', division: 'HYROX Doubles Men', totalSec: 4200 });
    const s = racesOverview([race(), madrid, doubles]);
    expect(s.count).toBe(3);
    expect(s.best?.id).toBe('d');
    expect(s).toMatchObject({ improvement: 0, points: [], gains: [] });
  });

  it('beatenRace: the best of the division, only if the new one is faster', () => {
    const list = [race(), madrid];
    expect(beatenRace(list, race({ totalSec: 4765 }))?.id).toBe('b');
    expect(beatenRace(list, race({ totalSec: 4875 }))).toBeNull();
    expect(beatenRace(list, race({ totalSec: 4000, division: 'HYROX PRO Men' }))).toBeNull();
  });

  it('raceLanes: where each race would be when the best one finishes', () => {
    const rows = raceLanes([race(), madrid]);
    expect(rows.map((l) => [l.text, l.gap, l.best])).toEqual([
      ['1:21:15', '', true],
      ['1:27:20', '+6:05', false],
    ]);
    expect(rows[1].done).toBeCloseTo(4875 / 5240);
  });

  it('trainingComparison matches SkiErg, Row and Running 1000 m tests', () => {
    const t = (
      station: string,
      param: number,
      totalSec: number,
      date = '2026-09-01',
    ): HyroxTest => ({
      id: station + totalSec,
      station,
      param,
      totalSec,
      date,
      note: '',
    });
    const rows = trainingComparison(madrid, [
      t('SkiErg', 1000, 241),
      t('SkiErg', 1000, 228, '2026-09-25'),
      t('SkiErg', 500, 100),
      t('Running', 1000, 229),
      t('RowErg', 2000, 480),
    ]);
    expect(rows).toEqual([
      {
        label: 'Running',
        detail: 'mejor vuelta de 1 km',
        raceSec: 262,
        trainingSec: 229,
        trainingDate: '2026-09-01',
      },
      {
        label: 'SkiErg',
        detail: '1000 m',
        raceSec: 262,
        trainingSec: 228,
        trainingDate: '2026-09-25',
      },
    ]);
    expect(trainingComparison(madrid, [])).toEqual([]);
  });
});
