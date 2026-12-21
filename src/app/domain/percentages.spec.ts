import { DEFAULT_PERCENT, PERCENT_PRESETS, percentOf } from './percentages';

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

  it('the presets go up and include the default one', () => {
    expect([...PERCENT_PRESETS].sort((a, b) => a - b)).toEqual([...PERCENT_PRESETS]);
    expect(PERCENT_PRESETS).toContain(DEFAULT_PERCENT);
  });
});
