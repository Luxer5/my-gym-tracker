import {
  DEFAULT_PERCENT,
  PERCENT_PRESETS,
  percentOf,
  rulerRatio,
  rulerTicks,
  stepPercent,
} from './percentages';

describe('percentages', () => {
  it('percentOf gives the weight for a percentage of a record', () => {
    expect(percentOf(115, 60)).toBe(69);
    expect(percentOf(115, 80)).toBe(92);
    expect(percentOf(140, 100)).toBe(140);
    expect(percentOf(100, 105)).toBe(105);
  });

  it('percentOf keeps two decimals at most', () => {
    expect(percentOf(115, 65)).toBe(74.75);
    expect(percentOf(52.5, 85)).toBe(44.63);
    expect(percentOf(100, 82.5)).toBe(82.5);
    expect(percentOf(137.5, 33.3)).toBe(45.79);
  });

  it('the presets go from 50 to 100 in fives and include the default one', () => {
    expect(PERCENT_PRESETS).toEqual([50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100]);
    expect(PERCENT_PRESETS).toContain(DEFAULT_PERCENT);
  });

  it('rulerRatio places a percentage on the ruler and stays on it', () => {
    expect([50, 75, 100, 20, 120].map(rulerRatio)).toEqual([0, 0.5, 1, 0, 1]);
  });

  it('stepPercent moves to the next whole percentage within the limits', () => {
    expect(stepPercent(80, 1)).toBe(81);
    expect(stepPercent(80, -1)).toBe(79);
    expect(stepPercent(82.5, 1)).toBe(83);
    expect(stepPercent(82.5, -1)).toBe(82);
    expect(stepPercent(200, 1)).toBe(200);
    expect(stepPercent(1, -1)).toBe(1);
  });

  it('rulerTicks has one tick per point, lit up to the cursor and higher around it', () => {
    const ticks = rulerTicks(80);
    expect(ticks).toHaveLength(51);
    expect(ticks.filter((t) => t.on)).toHaveLength(31);
    expect(ticks[30].height).toBe(1);
    expect(ticks[0].height).toBe(0.5);
    expect(ticks[5].height).toBe(0.38);
    expect(ticks[1].height).toBe(0.2);
  });
});
