import { LiftRecord, RecordType } from '../core/models';

/** Un valor de un día: el peso de un registro, el tiempo de un test… */
export interface DatedValue {
  /** ISO `YYYY-MM-DD` */
  date: string;
  value: number;
}

/**
 * Evolución de una marca: sus registros en el tiempo, con el hueco entre puntos proporcional a los
 * días que pasaron, y qué puntos llevan etiqueta para que las cifras no se pisen.
 */
export interface ProgressPoint extends DatedValue {
  /** Posición en el eje del tiempo (0 = primer registro, 1 = último) */
  x: number;
  /** Altura (0 = la peor marca, 1 = la mejor) */
  y: number;
  /** auto = cabe siempre · wide = solo con sitio de sobra · none = sin etiqueta */
  label: 'auto' | 'wide' | 'none';
}

const DAY_MS = 86_400_000;
/** Separación mínima entre dos etiquetas, en fracción del ancho: en el móvil y con sitio */
const GAP_NARROW = 0.24;
const GAP_WIDE = 0.11;

const dayOf = (iso: string): number => Date.parse(`${iso}T00:00:00Z`) / DAY_MS;

/** Índices con etiqueta: el primero, el último y los intermedios que quepan entre ellos */
function labelled(xs: readonly number[], gap: number): Set<number> {
  const last = xs.length - 1;
  const out = new Set([last]);
  if (xs[last] - xs[0] >= gap) out.add(0);
  let prev = 0;
  for (let i = 1; i < last; i++)
    if (xs[i] - xs[prev] >= gap && xs[last] - xs[i] >= gap) {
      out.add(i);
      prev = i;
    }
  return out;
}

/**
 * Puntos de una evolución, del más antiguo al más reciente. Dos valores del mismo día cuentan como
 * uno, el mejor. Con `lowerIsBetter` (tiempos y ritmos) los bajos van arriba: subir es mejorar.
 * Vacío con menos de dos días: aún no hay evolución que dibujar.
 */
export function timeline(
  values: readonly DatedValue[],
  { lowerIsBetter = false }: { lowerIsBetter?: boolean } = {},
): ProgressPoint[] {
  const best = lowerIsBetter ? Math.min : Math.max;
  const byDay = new Map<string, number>();
  for (const { date, value } of values)
    if (date && !Number.isNaN(dayOf(date))) byDay.set(date, best(value, byDay.get(date) ?? value));
  const days = [...byDay].sort(([a], [b]) => a.localeCompare(b));
  if (days.length < 2) return [];

  const from = dayOf(days[0][0]);
  const span = dayOf(days[days.length - 1][0]) - from;
  const all = days.map(([, v]) => v);
  const min = Math.min(...all);
  const range = Math.max(...all) - min;
  const xs = days.map(([date]) => (dayOf(date) - from) / span);
  const narrow = labelled(xs, GAP_NARROW);
  const wide = labelled(xs, GAP_WIDE);
  const height = (v: number) => (v - min) / range;
  return days.map(([date, value], i) => ({
    date,
    value,
    x: xs[i],
    y: !range ? 0.5 : lowerIsBetter ? 1 - height(value) : height(value),
    label: narrow.has(i) ? 'auto' : wide.has(i) ? 'wide' : 'none',
  }));
}

/** Evolución de un tipo de marca (PR, 3RM o 5RM) de un ejercicio */
export const progression = (records: readonly LiftRecord[], type: RecordType): ProgressPoint[] =>
  timeline(records.filter((r) => r.type === type));
