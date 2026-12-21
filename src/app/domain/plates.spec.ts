import { LiftRecord, WeightUnit } from '../core/models';
import { RIGS, describeLoad, guessRig, planLoad, rigLabel } from './plates';

const weights = (target: number, rig: (typeof RIGS)[number], unit: WeightUnit = 'kg') =>
  planLoad(target, rig, unit).plates.map((p) => p.weight);

describe('plates', () => {
  it('planLoad rounds to what can be loaded and splits it per side', () => {
    expect(planLoad(112, 'bar', 'kg').load).toBe(112.5);
    expect(weights(112, 'bar')).toEqual([25, 20, 1.25]);
    expect(planLoad(140, 'bar', 'kg').load).toBe(140);
    expect(weights(140, 'bar')).toEqual([25, 25, 10]);
  });

  it('every plan adds up to its load', () => {
    for (const unit of ['kg', 'lb'] as const)
      for (const rig of ['bar', 'light', 'loose'] as const)
        for (let target = 1; target <= 400; target += 3.7) {
          const { load, plates } = planLoad(target, rig, unit);
          const sum = plates.reduce((s, p) => s + p.weight, 0);
          const bar = rig === 'bar' ? { kg: 20, lb: 45 } : { kg: 15, lb: 35 };
          expect(rig === 'loose' ? sum : bar[unit] + 2 * sum).toBeCloseTo(load, 6);
          // Redondeo al más cercano: nunca más lejos que medio paso, salvo por debajo de la barra
          const half = (rig === 'loose' ? 0.5 : 1) * (unit === 'kg' ? 1.25 : 2.5);
          if (rig === 'loose' || target >= bar[unit])
            expect(Math.abs(load - target)).toBeLessThanOrEqual(half + 1e-9);
        }
  });

  it('never goes below the bar', () => {
    expect(planLoad(12, 'bar', 'kg')).toEqual({ load: 20, plates: [] });
    expect(planLoad(12, 'light', 'kg')).toEqual({ load: 15, plates: [] });
  });

  it('without a bar the plates are the whole load', () => {
    expect(planLoad(26, 'loose', 'kg').load).toBe(26.25);
    expect(weights(26, 'loose')).toEqual([25, 1.25]);
    expect(planLoad(26, 'free', 'kg')).toEqual({ load: 26, plates: [] });
  });

  it('uses the pound plates with a 45 lb bar', () => {
    expect(planLoad(226, 'bar', 'lb').load).toBe(225);
    expect(weights(226, 'bar', 'lb')).toEqual([45, 45]);
  });

  it('describeLoad says what to load, grouping equal plates', () => {
    expect(describeLoad(112, 'bar', 'kg')).toEqual({
      lead: 'Monta 112,5 kg:',
      detail: '25 + 20 + 1,25 por lado',
    });
    expect(describeLoad(140, 'bar', 'kg').detail).toBe('2×25 + 10 por lado');
    expect(describeLoad(26, 'loose', 'kg')).toEqual({
      lead: 'Monta 26,25 kg:',
      detail: '25 + 1,25',
    });
    expect(describeLoad(9, 'bar', 'kg')).toEqual({ lead: 'Monta 20 kg:', detail: 'solo la barra' });
    expect(describeLoad(0.3, 'loose', 'kg')).toEqual({ lead: 'Sin lastre', detail: '' });
    expect(describeLoad(22.4, 'free', 'kg')).toEqual({
      lead: 'Busca 22,4 kg',
      detail: 'o el peso más cercano que tengas',
    });
  });

  it('rigLabel names each option with its unit', () => {
    expect(RIGS.map((r) => rigLabel(r, 'kg'))).toEqual([
      'Barra de 20 kg',
      'Barra de 15 kg',
      'Discos sin barra',
      'Mancuernas o máquina',
    ]);
    expect(rigLabel('bar', 'lb')).toBe('Barra de 45 lb');
  });

  it('guessRig reads the name and then the weight of the records', () => {
    const rec = (value: number): LiftRecord => ({ id: 'r', type: 'PR', value, date: '2026-01-01' });
    const guess = (name: string, ...values: number[]) =>
      guessRig({ name, unit: 'kg', records: values.map(rec) });
    expect(guess('Sentadilla', 140)).toBe('bar');
    expect(guess('Sentadilla')).toBe('bar');
    expect(guess('Dominadas lastradas', 32.5)).toBe('loose');
    expect(guess('Prensa', 200)).toBe('loose');
    expect(guess('Press con mancuernas', 34)).toBe('free');
    expect(guess('Jalón al pecho', 80)).toBe('free');
    expect(guess('Elevación lateral', 12)).toBe('free');
    expect(guess('Curl', 14)).toBe('free');
    expect(guess('Curl con barra', 14)).toBe('bar');
  });
});
