import { demoData } from '../core/data/demo-data';
import { HyroxRace } from '../core/models';
import {
  RACE_LEGS,
  leadAt,
  placeAt,
  placeName,
  raceGap,
  raceTrack,
  timeAtPlace,
} from './race-replay';

const [valencia, madrid] = demoData().races;
/** 16 tramos de 100 s y 150 s de Roxzone: 10 s entre tramo y tramo */
const even = (patch: Partial<HyroxRace> = {}): HyroxRace => ({
  ...madrid,
  runs: Array(8).fill(100),
  stations: Array(8).fill(100),
  roxzoneSec: 150,
  totalSec: 1750,
  ...patch,
});

describe('race replay', () => {
  it('puts the 16 legs on the clock, with the Roxzone shared between them', () => {
    const track = raceTrack(even());
    expect(track.legs).toHaveLength(RACE_LEGS);
    expect(track.legs[0]).toEqual({ start: 0, end: 100 });
    expect(track.legs[1]).toEqual({ start: 110, end: 210 });
    expect(track.legs[15]).toEqual({ start: 1650, end: 1750 });
  });

  it('always ends at the official time, even if the splits add up to more', () => {
    expect(raceTrack(even({ totalSec: 1600 })).legs[15].end).toBe(1600);
    const short = raceTrack(even({ totalSec: 1592 }));
    expect(short.legs[0].end).toBeCloseTo(99.5);
    expect(short.legs[15]).toEqual({ start: expect.closeTo(1492.5), end: 1592 });
    // Sin tiempo oficial, la suma de los tramos
    expect(raceTrack(even({ totalSec: 0 })).total).toBe(1600);
  });

  it('placeAt: legs done plus the part of the current one; still during the Roxzone', () => {
    const track = raceTrack(even());
    expect(placeAt(track, 0)).toBe(0);
    expect(placeAt(track, 50)).toBeCloseTo(0.5);
    expect(placeAt(track, 105)).toBe(1);
    expect(placeAt(track, 160)).toBeCloseTo(1.5);
    expect(placeAt(track, 1750)).toBe(16);
    expect(placeAt(track, 9999)).toBe(16);
  });

  it('timeAtPlace is the way back', () => {
    const track = raceTrack(madrid);
    for (const p of [0, 0.25, 3.5, 8, 15.9]) {
      expect(placeAt(track, timeAtPlace(track, p))).toBeCloseTo(p);
    }
    expect(timeAtPlace(track, 16)).toBe(4875);
  });

  it('a leg without time does not break the clock', () => {
    const track = raceTrack(even({ runs: [100, 0, 100, 100, 100, 100, 100, 100] }));
    for (let t = 0; t <= 1750; t += 7) expect(placeAt(track, t)).toBeGreaterThanOrEqual(0);
    expect(Number.isFinite(leadAt(track, raceTrack(even()), 225))).toBe(true);
  });

  it('leadAt: seconds ahead at every moment, without jumps in the Roxzone', () => {
    const mine = raceTrack(madrid);
    const theirs = raceTrack(valencia);
    expect(leadAt(mine, theirs, 0)).toBe(0);
    // Al acabar el primer kilómetro: 272 s de Valencia − 262 s de Madrid
    expect(leadAt(mine, theirs, 262)).toBeCloseTo(10);
    expect(leadAt(mine, theirs, 4875)).toBe(365);
    expect(leadAt(theirs, mine, 5240)).toBe(-365);
    let last = 0;
    for (let t = 0; t <= 4875; t += 5) {
      const lead = leadAt(mine, theirs, t);
      expect(Math.abs(lead - last)).toBeLessThan(2);
      last = lead;
    }
  });

  it('names the place in words', () => {
    expect([0, 1, 4.7, 15.2, 16].map(placeName)).toEqual([
      'kilómetro 1',
      'SkiErg',
      'kilómetro 3',
      'Wall Balls',
      'meta',
    ]);
  });

  it('raceGap accumulates the advantage leg by leg and ends at the official gap', () => {
    const gap = raceGap(madrid, valencia);
    // Salida + 16 tramos (el último es la meta)
    expect(gap).toHaveLength(17);
    expect(gap[0]).toEqual({ label: 'Salida', short: 'Salida', gap: 0 });
    expect(gap[1]).toEqual({ label: 'Tras Running 1', short: 'R1', gap: 10 });
    // 10 + 10 de los tramos y 3,6 de su parte de la Roxzone
    expect(gap[2]).toEqual({ label: 'Tras SkiErg', short: 'Ski', gap: 24 });
    expect(gap.at(-1)).toEqual({ label: 'Meta', short: 'Meta', gap: 365 });
    expect(raceGap(valencia, madrid).at(-1)?.gap).toBe(-365);
  });
});
