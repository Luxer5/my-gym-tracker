import {
  fmtClock,
  fmtDecimal,
  fmtDelta,
  fmtDmy,
  fmtDay,
  fmtDmyShort,
  fmtDuration,
  fmtGap,
  fmtKmh,
  fmtKmhExact,
  fmtMinSec,
  fmtPace,
  fmtSplit500,
  fmtTime,
  num,
  parseDuration,
  plural,
  todayIso,
} from './format';

describe('format', () => {
  it('todayIso uses the local day, not the UTC one', () => {
    // 00:30 hora local del 8 de octubre: en UTC (Madrid, +2) aún sería el día 7
    expect(todayIso(new Date(2026, 9, 8, 0, 30))).toBe('2026-10-08');
    expect(todayIso(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('fmtDmy formats ISO dates as dd/mm/yyyy', () => {
    expect(fmtDmy('2026-10-07')).toBe('07/10/2026');
    expect(fmtDmy('')).toBe('');
    expect(fmtDmy(null)).toBe('');
    expect(fmtDmy('raro')).toBe('raro');
  });

  it('fmtTime formats seconds as mm:ss', () => {
    expect(fmtTime(0)).toBe('00:00');
    expect(fmtTime(65)).toBe('01:05');
    expect(fmtTime(3725)).toBe('62:05');
    expect(fmtTime(-3)).toBe('00:00');
  });

  it('fmtSplit500 formats the pace per 500 m', () => {
    expect(fmtSplit500(114)).toBe('1:54 /500 m');
    expect(fmtSplit500(112.5)).toBe('1:53 /500 m');
    expect(fmtSplit500(95)).toBe('1:35 /500 m');
  });

  it('fmtDuration switches to h:mm:ss from one hour', () => {
    expect(fmtDuration(262)).toBe('04:22');
    expect(fmtDuration(3599)).toBe('59:59');
    expect(fmtDuration(3600)).toBe('1:00:00');
    expect(fmtDuration(4875)).toBe('1:21:15');
  });

  it('fmtClock: without leading zeros, hours only when there are', () => {
    expect(fmtClock(5)).toBe('0:05');
    expect(fmtClock(262)).toBe('4:22');
    expect(fmtClock(3483)).toBe('58:03');
    expect(fmtClock(3600)).toBe('1:00:00');
    expect(fmtClock(4875)).toBe('1:21:15');
  });

  it('fmtDelta shows the sign (real minus sign for faster)', () => {
    expect(fmtDelta(-12)).toBe('−0:12');
    expect(fmtDelta(65)).toBe('+1:05');
    expect(fmtDelta(0)).toBe('±0:00');
    expect(fmtDelta(-3725)).toBe('−1:02:05');
  });

  it('fmtGap says it in words', () => {
    expect(fmtGap(-110)).toBe('1:50 más rápido');
    expect(fmtGap(175)).toBe('2:55 más lento');
    expect(fmtGap(0.2)).toBe('mismo tiempo');
  });

  it('fmtDay: day and month in words', () => {
    expect(fmtDay('2026-10-07')).toBe('7 oct 2026');
    expect(fmtDay('2026-01-31', false)).toBe('31 ene');
    expect(fmtDay(null)).toBe('');
    expect(fmtDay('raro')).toBe('raro');
  });

  it('fmtDmyShort: two-digit year for chart axes', () => {
    expect(fmtDmyShort('2026-09-15')).toBe('15/09/26');
    expect(fmtDmyShort('raro')).toBe('raro');
  });

  it('fmtMinSec and fmtKmh', () => {
    expect(fmtMinSec(271)).toBe('4:31');
    expect(fmtMinSec(59.6)).toBe('1:00');
    expect(fmtKmh(14)).toBe('14,0 km/h');
    expect(fmtKmh(13.333)).toBe('13,3 km/h');
    // Tal como se escribió: uno o dos decimales
    expect(fmtKmhExact(12)).toBe('12,0 km/h');
    expect(fmtKmhExact(12.5)).toBe('12,5 km/h');
    expect(fmtKmhExact(12.25)).toBe('12,25 km/h');
    expect(fmtKmhExact(3600 / (3600 / 24.1))).toBe('24,1 km/h');
    expect(fmtKmhExact(3600 / 277)).toBe('13,0 km/h');
  });

  it('fmtPace', () => {
    expect(fmtPace(271)).toBe('4:31 /km');
    expect(fmtPace(300.4)).toBe('5:00 /km');
  });

  it('parseDuration accepts the usual ways of writing a time', () => {
    expect(parseDuration('4:12')).toBe(252);
    expect(parseDuration('04:12')).toBe(252);
    expect(parseDuration('00:04:12')).toBe(252);
    expect(parseDuration('1:21:15')).toBe(4875);
    expect(parseDuration('4.12')).toBe(252);
    expect(parseDuration(' 4:12.6 ')).toBe(253);
    expect(parseDuration('62:05')).toBe(3725);
  });

  it('parseDuration rejects anything else', () => {
    for (const bad of ['', '4', '4:7', '4:75', '1:75:00', 'abc', '12:34:56:78', null])
      expect(parseDuration(bad)).toBeUndefined();
  });

  it('fmtDecimal uses a comma and two decimals at most', () => {
    expect(fmtDecimal(92)).toBe('92');
    expect(fmtDecimal(74.75)).toBe('74,75');
    expect(fmtDecimal(82.5)).toBe('82,5');
    expect(fmtDecimal(45.787)).toBe('45,79');
  });

  it('plural', () => {
    expect(plural(1, 'test')).toBe('1 test');
    expect(plural(3, 'test')).toBe('3 tests');
  });

  it('num accepts decimal commas and rejects junk', () => {
    expect(num('82,5')).toBe(82.5);
    expect(num(' 100 ')).toBe(100);
    expect(num('')).toBeUndefined();
    expect(num('abc')).toBeUndefined();
    expect(num(7)).toBe(7);
    expect(num(NaN)).toBeUndefined();
    expect(num(null)).toBeUndefined();
  });
});
