import { FavoritePace } from '../core/models';
import {
  findFavorite,
  kmhText,
  kmhToPace,
  paceParts,
  paceSplits,
  paceToKmh,
  paceValues,
  sortFavorites,
  speedRatio,
  speedTicks,
} from './paces';

const fav = (
  id: string,
  paceSec: number,
  createdAt = '2026-09-01T00:00:00.000Z',
): FavoritePace => ({
  id,
  name: id,
  unit: 'minkm',
  paceSec,
  createdAt,
});

describe('paces', () => {
  it('converts km/h ↔ seconds per km (0 if the value is not positive)', () => {
    expect(kmhToPace(12)).toBe(300);
    expect(paceToKmh(300)).toBe(12);
    expect(kmhToPace(12.5)).toBe(288);
    expect(paceToKmh(kmhToPace(24.1))).toBeCloseTo(24.1, 10);
    expect(kmhToPace(0)).toBe(0);
    expect(paceToKmh(-5)).toBe(0);
  });

  it('kmhText: at most two decimals, with a comma', () => {
    expect(kmhText(12)).toBe('12');
    expect(kmhText(12.5)).toBe('12,5');
    expect(kmhText(paceToKmh(255))).toBe('14,12'); // 4:15 /km
    expect(kmhText(paceToKmh(277))).toBe('13'); // 4:37 /km = 12,996 km/h
  });

  it('paceParts: minutes and two-digit seconds, rounded to the second', () => {
    expect(paceParts(287.7)).toEqual({ min: '4', sec: '48' });
    expect(paceParts(kmhToPace(13))).toEqual({ min: '4', sec: '37' });
    expect(paceParts(65)).toEqual({ min: '1', sec: '05' });
    expect(paceParts(-3)).toEqual({ min: '0', sec: '00' });
  });

  it('paceSplits: time for each distance at that pace', () => {
    expect(paceSplits(240).map((s) => [s.label, s.sec])).toEqual([
      ['400 m', 96],
      ['1 km', 240],
      ['5 km', 1200],
      ['8 km', 1920],
      ['10 km', 2400],
      ['Media maratón', 5063],
      ['Maratón', 10127],
    ]);
    expect(paceSplits(240)[3].detail).toBe('Running HYROX');
  });

  it('sortFavorites: from the slowest to the fastest; ties by creation date', () => {
    const list = [
      fav('rapido', 270),
      fav('lento', 345),
      fav('b', 300, '2026-09-02T00:00:00.000Z'),
      fav('a', 300, '2026-09-01T00:00:00.000Z'),
    ];
    expect(sortFavorites(list).map((f) => f.id)).toEqual(['lento', 'a', 'b', 'rapido']);
    expect(list[0].id).toBe('rapido');
  });

  it('findFavorite: same pace whatever the unit it was written in', () => {
    const list = [fav('cinta', 288), fav('z2', 345)];
    expect(findFavorite(list, kmhToPace(12.5))?.id).toBe('cinta');
    expect(findFavorite(list, 288.04)?.id).toBe('cinta');
    expect(findFavorite(list, 288.1)).toBeUndefined();
    expect(findFavorite([], 288)).toBeUndefined();
  });

  it('speed ruler: from 6 to 20 km/h, one mark every quarter', () => {
    expect(speedRatio(6)).toBe(0);
    expect(speedRatio(13)).toBe(0.5);
    expect(speedRatio(28)).toBe(1);
    const ticks = speedTicks(13);
    expect(ticks).toHaveLength(57);
    expect(ticks.filter((t) => t.on)).toHaveLength(29);
    // Sin velocidad, la regla queda en reposo
    const idle = speedTicks(0);
    expect(idle.some((t) => t.on)).toBe(false);
    expect(idle[0]).toEqual({ height: 0.5, on: false });
  });

  it('paceValues: the value as written and its conversion', () => {
    expect(paceValues({ unit: 'kmh', paceSec: 288 })).toEqual({
      main: '12,5 km/h',
      value: '12,5',
      unit: 'km/h',
      sub: '4:48 /km',
    });
    expect(paceValues({ unit: 'minkm', paceSec: 345 })).toEqual({
      main: '5:45 /km',
      value: '5:45',
      unit: '/km',
      sub: '10,4 km/h',
    });
    // Lo escrito en km/h no se redondea a un decimal
    expect(paceValues({ unit: 'kmh', paceSec: kmhToPace(12.25) })).toEqual({
      main: '12,25 km/h',
      value: '12,25',
      unit: 'km/h',
      sub: '4:54 /km',
    });
    expect(paceValues({ unit: 'kmh', paceSec: kmhToPace(12) }).main).toBe('12,0 km/h');
  });
});
