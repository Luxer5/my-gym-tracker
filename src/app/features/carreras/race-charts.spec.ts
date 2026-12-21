import { TooltipItem } from 'chart.js';
import { demoData } from '../../core/data/demo-data';
import { compareRaces } from '../../domain/race';
import { raceGap } from '../../domain/race-replay';
import { RACE_COLORS, breakdownParts, deltaChart, gapChart, lapsChart } from './race-charts';

const [valencia, madrid] = demoData().races;

type Callback = (...args: unknown[]) => unknown;
/** Llama a un callback de las opciones de Chart.js con un tooltip de prueba */
const call = (fn: unknown, ...args: unknown[]) => (fn as Callback)(...args);
const item = (raw: number | null, dataIndex: number, datasetIndex = 0) =>
  ({ raw, dataIndex, datasetIndex }) as TooltipItem<'bar'>;

describe('race charts', () => {
  it('breakdownParts: running, stations and Roxzone with their colors', () => {
    expect(breakdownParts(madrid)).toEqual([
      { label: 'Running', value: 2333, color: RACE_COLORS.run, text: '38:53' },
      { label: 'Estaciones', value: 2144, color: RACE_COLORS.station, text: '35:44' },
      { label: 'Roxzone', value: 398, color: RACE_COLORS.roxzone, text: '6:38' },
    ]);
  });

  it('lapsChart with another race: its laps as a third line', () => {
    const c = lapsChart(madrid, valencia);
    expect(c.data.datasets).toHaveLength(3);
    expect(c.data.datasets[2].label).toBe('Valencia');
    expect(c.data.datasets[2].data).toEqual(valencia.runs);
    const tip = c.options!.plugins!.tooltip!.callbacks!;
    // Media de Madrid: 2333 / 8 ≈ 292
    expect(call(tip.label, item(262, 0, 0))).toBe('Vuelta: 4:22 (−0:30 vs. media)');
    expect(call(tip.label, item(272, 0, 2))).toBe('Valencia: 4:32 (−0:10)');
  });

  it('gapChart: cumulative advantage from the start to the finish', () => {
    const c = gapChart(raceGap(madrid, valencia), 'HYROX Valencia');
    expect(c.data.labels).toHaveLength(17);
    expect(c.data.labels?.[0]).toBe('Salida');
    expect(c.data.labels?.at(-1)).toBe('Meta');
    expect(c.data.datasets[0].data[0]).toBe(0);
    expect(c.data.datasets[0].data.at(-1)).toBe(365);
    const tip = c.options!.plugins!.tooltip!.callbacks!;
    expect(call(tip.title, [item(10, 1)])).toBe('Tras Running 1');
    expect(call(tip.label, item(365, 16))).toBe('6:05 por delante');
    expect(call(tip.label, item(-30, 3))).toBe('0:30 por detrás');
    expect(call(tip.label, item(0, 0))).toBe('Empatados');
  });

  it('lapsChart: laps plus the average line', () => {
    const c = lapsChart(madrid);
    expect(c.data.labels?.[0]).toBe('Km 1');
    expect(c.data.datasets[0].data).toEqual(madrid.runs);
    expect(c.data.datasets[1].label).toBe('Media');
    expect(c.data.datasets[0].borderColor).toBe(RACE_COLORS.mine);
    expect(new Set(c.data.datasets[1].data)).toEqual(new Set([292]));
  });

  it('deltaChart: from the biggest gain to the biggest loss, in diverging colors', () => {
    const rows = compareRaces(madrid, valencia);
    const c = deltaChart(rows, 'HYROX Valencia');
    // 16 tramos + Roxzone (el total va aparte)
    expect(c.data.labels).toHaveLength(17);
    expect(c.options!.indexAxis).toBe('y');
    const [faster, slower] = c.data.datasets;
    expect(faster.backgroundColor).toBe(RACE_COLORS.faster);
    expect(slower.backgroundColor).toBe(RACE_COLORS.slower);
    expect(c.data.labels?.slice(0, 3)).toEqual(['Roxzone', 'Wall Balls', 'Burpee Broad Jump']);
    expect(faster.data.slice(0, 3)).toEqual([-54, -51, -34]);
    expect(slower.data.every((v) => v === null)).toBe(true);
    expect(call(c.options!.plugins!.tooltip!.callbacks!.label, item(-51, 1))).toBe(
      '−0:51 (6:41 frente a 7:32 en HYROX Valencia)',
    );
  });
});
