import { ExerciseWithRecords, WeightUnit } from '../core/models';
import { fmtDecimal } from './format';

/**
 * Montar un peso: qué discos hay que poner para acercarse a los kilos que pide un porcentaje.
 * Los colores son los de los discos de competición (IWF): cada color es siempre el mismo peso.
 */

/** Con qué se carga un ejercicio */
export const RIGS = ['bar', 'light', 'loose', 'free'] as const;
/**
 * bar = barra olímpica · light = barra de 15 kg · loose = discos sin barra (lastre, prensa) ·
 * free = mancuernas o máquina de placas (no se montan discos)
 */
export type Rig = (typeof RIGS)[number];

export type PlateColor = 'red' | 'blue' | 'yellow' | 'green' | 'white' | 'steel' | 'silver';

export interface Plate {
  weight: number;
  color: PlateColor;
  /** Diámetro respecto al disco más grande (0–1) */
  size: number;
  /** Grosor en píxeles cuando el disco más grande mide 180 */
  thick: number;
}

const KG_PLATES: readonly Plate[] = [
  { weight: 25, color: 'red', size: 1, thick: 27 },
  { weight: 20, color: 'blue', size: 1, thick: 24 },
  { weight: 15, color: 'yellow', size: 0.89, thick: 20 },
  { weight: 10, color: 'green', size: 0.72, thick: 17 },
  { weight: 5, color: 'white', size: 0.51, thick: 13 },
  { weight: 2.5, color: 'steel', size: 0.42, thick: 10 },
  { weight: 1.25, color: 'silver', size: 0.36, thick: 8 },
];
const LB_PLATES: readonly Plate[] = [
  { weight: 45, color: 'blue', size: 1, thick: 24 },
  { weight: 35, color: 'yellow', size: 0.89, thick: 20 },
  { weight: 25, color: 'green', size: 0.72, thick: 17 },
  { weight: 10, color: 'white', size: 0.51, thick: 13 },
  { weight: 5, color: 'steel', size: 0.42, thick: 10 },
  { weight: 2.5, color: 'silver', size: 0.36, thick: 8 },
];
const PLATES: Record<WeightUnit, readonly Plate[]> = { kg: KG_PLATES, lb: LB_PLATES };

const BAR_WEIGHT: Record<WeightUnit, Record<Rig, number>> = {
  kg: { bar: 20, light: 15, loose: 0, free: 0 },
  lb: { bar: 45, light: 35, loose: 0, free: 0 },
};

/** Lo que pesa la barra (0 si no se usa) */
export const barWeight = (rig: Rig, unit: WeightUnit): number => BAR_WEIGHT[unit][rig];

export const hasBar = (rig: Rig): boolean => rig === 'bar' || rig === 'light';

/** «Barra de 20 kg», «Discos sin barra»… */
export const rigLabel = (rig: Rig, unit: WeightUnit): string =>
  hasBar(rig)
    ? `Barra de ${barWeight(rig, unit)} ${unit}`
    : rig === 'loose'
      ? 'Discos sin barra'
      : 'Mancuernas o máquina';

export interface LoadPlan {
  /** Peso que se puede montar: el más cercano al pedido con los discos que hay */
  load: number;
  /** Discos de mayor a menor: los de cada lado si hay barra, todos si no la hay */
  plates: Plate[];
}

/** Discos (de mayor a menor) que suman `weight` */
function split(weight: number, unit: WeightUnit): Plate[] {
  const out: Plate[] = [];
  let left = weight;
  for (const p of PLATES[unit])
    while (left >= p.weight - 1e-9) {
      out.push(p);
      left -= p.weight;
    }
  return out;
}

/**
 * Lo que hay que montar para `target`. Con barra se redondea a dos discos pequeños (uno por lado) y
 * nunca baja de lo que pesa la barra; con mancuernas o máquina no hay discos que calcular.
 */
export function planLoad(target: number, rig: Rig, unit: WeightUnit): LoadPlan {
  if (rig === 'free') return { load: target, plates: [] };
  const smallest = PLATES[unit][PLATES[unit].length - 1].weight;
  const bar = barWeight(rig, unit);
  const step = hasBar(rig) ? smallest * 2 : smallest;
  // Se redondea lo que va sobre la barra: la de 35 lb o la de 15 kg no son múltiplos del paso
  const load = bar + Math.max(0, Math.round((target - bar) / step) * step);
  return { load, plates: split(hasBar(rig) ? (load - bar) / 2 : load, unit) };
}

/** Lista de discos: [25, 25, 10] → «2×25 + 10» */
function plateList(plates: readonly Plate[]): string {
  const parts: { weight: number; n: number }[] = [];
  for (const { weight } of plates) {
    const last = parts[parts.length - 1];
    if (last?.weight === weight) last.n++;
    else parts.push({ weight, n: 1 });
  }
  return parts
    .map(({ weight, n }) => (n > 1 ? `${n}×${fmtDecimal(weight)}` : fmtDecimal(weight)))
    .join(' + ');
}

/** El plan en palabras: qué se monta y con qué discos */
export function describeLoad(
  target: number,
  rig: Rig,
  unit: WeightUnit,
): { lead: string; detail: string } {
  if (rig === 'free')
    return {
      lead: `Busca ${fmtDecimal(target)} ${unit}`,
      detail: 'o el peso más cercano que tengas',
    };
  const { load, plates } = planLoad(target, rig, unit);
  const lead = `Monta ${fmtDecimal(load)} ${unit}:`;
  if (!plates.length)
    return hasBar(rig) ? { lead, detail: 'solo la barra' } : { lead: 'Sin lastre', detail: '' };
  return { lead, detail: plateList(plates) + (hasBar(rig) ? ' por lado' : '') };
}

/**
 * Con qué se carga un ejercicio si no se ha elegido: por el nombre (lastre, mancuernas, poleas…) y,
 * si no dice nada, con la barra, salvo que sus marcas pesen menos que ella.
 */
export function guessRig(ex: Pick<ExerciseWithRecords, 'name' | 'unit' | 'records'>): Rig {
  const name = ex.name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (/\bbarra\b/.test(name)) return 'bar';
  if (/dominad|fondos|\bdips?\b|lastrad|pull.?up|chin.?up|muscle.?up|prensa/.test(name))
    return 'loose';
  if (/mancuerna|polea|maquina|kettlebell|pesa rusa|goblet|jalon|elevacion/.test(name))
    return 'free';
  const best = Math.max(0, ...ex.records.map((r) => r.value));
  return best > 0 && best < barWeight('bar', ex.unit) ? 'free' : 'bar';
}
