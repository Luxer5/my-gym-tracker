import { toExercise, toFavoritePace, toHyrox, toRace, toRecord, toRunTest } from './normalize';

describe('normalize', () => {
  it('races: always 8 laps and 8 stations; wrong values become empty', () => {
    expect(
      toRace({ id: 'r', event: 'HYROX Madrid', runs: [250, '260'], stations: 'x', totalSec: 4800 }),
    ).toEqual({
      id: 'r',
      event: 'HYROX Madrid',
      date: '',
      division: '',
      ageGroup: '',
      athlete: '',
      runs: [250, 0, 0, 0, 0, 0, 0, 0],
      stations: [0, 0, 0, 0, 0, 0, 0, 0],
      roxzoneSec: null,
      totalSec: 4800,
      rankOverall: null,
      rankAgeGroup: null,
      note: '',
      createdAt: '',
    });
  });

  it('keeps well-formed documents as they are', () => {
    expect(
      toExercise({
        id: 'e1',
        name: 'Sentadilla',
        category: 'Piernas',
        unit: 'lb',
        createdAt: '2026-01-01T00:00:00.000Z',
      }),
    ).toEqual({
      id: 'e1',
      name: 'Sentadilla',
      category: 'Piernas',
      unit: 'lb',
      createdAt: '2026-01-01T00:00:00.000Z',
    });
  });

  it('fills missing or wrong fields of old documents', () => {
    expect(toExercise({ id: 'x' })).toEqual({
      id: 'x',
      name: 'Sin nombre',
      category: 'Otro',
      unit: 'kg',
      createdAt: '',
    });
    expect(toRecord({ id: 'r', type: '7RM', value: '100' })).toEqual({
      id: 'r',
      type: 'PR',
      value: 0,
      date: '',
      note: '',
    });
    expect(toHyrox({ id: 'h', station: 'SkiErg', param: '1000', totalSec: 90 })).toEqual({
      id: 'h',
      station: 'SkiErg',
      param: null,
      totalSec: 90,
      date: '',
      note: '',
    });
  });

  it('records saved as 1RM (a type that no longer exists) are read as PR, with their data', () => {
    const saved = { id: 'r', value: 137.5, date: '2026-08-30', note: 'competición interna' };
    expect(toRecord({ ...saved, type: '1RM' })).toEqual({ ...saved, type: 'PR' });
    expect(toRecord({ ...saved, type: '3RM' }).type).toBe('3RM');
  });

  it('run tests: unknown kind → VAM; missing or wrong numbers → null', () => {
    expect(toRunTest({ id: 't', kind: 'vance30', paceSec: 347, lthr: '181' })).toEqual({
      id: 't',
      kind: 'vance30',
      distanceM: null,
      paceSec: 347,
      lthr: null,
      powerW: null,
      date: '',
      note: '',
    });
    expect(toRunTest({ id: 'u', kind: 'cooper', distanceM: 1400 }).kind).toBe('vam');
  });

  it('favourite paces: unknown unit → min/km; a pace that is not a positive number → 0', () => {
    const cinta = {
      id: 'p',
      name: 'Cinta',
      unit: 'kmh',
      paceSec: 288,
      createdAt: '2026-08-20T19:00:00.000Z',
    } as const;
    expect(toFavoritePace(cinta)).toEqual(cinta);
    expect(toFavoritePace({ id: 'q', unit: 'mph', paceSec: '300' })).toEqual({
      id: 'q',
      name: '',
      unit: 'minkm',
      paceSec: 0,
      createdAt: '',
    });
    expect(toFavoritePace({ id: 'r', paceSec: -5 }).paceSec).toBe(0);
  });
});
