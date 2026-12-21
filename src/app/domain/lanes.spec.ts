import { inverse, lanes } from './lanes';

const t = (date: string, sec: number) => ({ id: date, date, sec });
type Test = ReturnType<typeof t>;
const race = (tests: Test[], max?: number) =>
  lanes(tests, {
    speed: (x) => inverse(x.sec),
    text: (x) => `${x.sec} s`,
    gap: (x, best) => `+${x.sec - best.sec}`,
    max,
  });

describe('lanes', () => {
  it('newest first; each one stops where it was when the best finishes', () => {
    const l = race([t('2026-08-14', 250), t('2026-09-25', 200), t('2026-09-01', 400)]);
    expect(l.map((x) => x.date)).toEqual(['2026-09-25', '2026-09-01', '2026-08-14']);
    expect(l.map((x) => +x.done.toFixed(3))).toEqual([1, 0.5, 0.8]);
    expect(l.map((x) => x.best)).toEqual([true, false, false]);
    expect(l.map((x) => [x.text, x.gap])).toEqual([
      ['200 s', ''],
      ['400 s', '+200'],
      ['250 s', '+50'],
    ]);
  });

  it('with many tests: the best one and the most recent', () => {
    const tests = [
      t('2026-01-01', 200),
      t('2026-02-01', 260),
      t('2026-03-01', 250),
      t('2026-04-01', 240),
      t('2026-05-01', 230),
    ];
    expect(race(tests, 3).map((x) => x.date)).toEqual(['2026-05-01', '2026-04-01', '2026-01-01']);
  });

  it('a tie belongs to whoever got there first', () => {
    const l = race([t('2026-02-01', 200), t('2026-01-01', 200)]);
    expect(l.find((x) => x.best)!.date).toBe('2026-01-01');
    expect(l.map((x) => x.done)).toEqual([1, 1]);
  });

  it('needs two tests with a result to race', () => {
    expect(race([])).toEqual([]);
    expect(race([t('2026-01-01', 200)])).toEqual([]);
    expect(race([t('2026-01-01', 0), t('2026-02-01', 0)])).toEqual([]);
  });
});
