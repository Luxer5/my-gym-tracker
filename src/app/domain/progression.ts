import { LiftRecord, RecordType } from '../core/models';

/**
 * Evolución de una marca: sus registros en el tiempo, con el hueco entre puntos proporcional a los
 * días que pasaron, y qué puntos llevan etiqueta para que las cifras no se pisen.
 */
export interface ProgressPoint {
  date: string;
  value: number;
  /** Posición en el eje del tiempo (0 = primer registro, 1 = último) */
  x: number;
  /** Altura (0 = la marca más baja, 1 = la más alta) */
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
 * Puntos de un tipo de marca, del más antiguo al más reciente. Dos registros del mismo día cuentan
 * como uno, el mejor. Vacío con menos de dos días: aún no hay evolución que dibujar.
 */
export function progression(records: readonly LiftRecord[], type: RecordType): ProgressPoint[] {
  const byDay = new Map<string, number>();
  for (const r of records)
    if (r.type === type && r.date && !Number.isNaN(dayOf(r.date)))
      byDay.set(r.date, Math.max(r.value, byDay.get(r.date) ?? 0));
  const days = [...byDay].sort(([a], [b]) => a.localeCompare(b));
  if (days.length < 2) return [];

  const from = dayOf(days[0][0]);
  const span = dayOf(days[days.length - 1][0]) - from;
  const values = days.map(([, v]) => v);
  const min = Math.min(...values);
  const range = Math.max(...values) - min;
  const xs = days.map(([date]) => (dayOf(date) - from) / span);
  const narrow = labelled(xs, GAP_NARROW);
  const wide = labelled(xs, GAP_WIDE);
  return days.map(([date, value], i) => ({
    date,
    value,
    x: xs[i],
    y: range ? (value - min) / range : 0.5,
    label: narrow.has(i) ? 'auto' : wide.has(i) ? 'wide' : 'none',
  }));
}
