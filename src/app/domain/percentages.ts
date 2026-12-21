/**
 * Porcentajes de una marca (PR, 3RM o 5RM): los kilos con los que toca entrenar cuando la
 * sesión pide «al 80 % del 5RM». Se calculan sobre el peso de esa marca, sin estimar otro RM.
 */

/** La regla va del 50 al 100 % y salta de 5 en 5; cualquier otro porcentaje se escribe */
export const RULER_MIN = 50;
export const RULER_MAX = 100;
export const RULER_STEP = 5;

/** Porcentajes que se eligen con un toque: los de la regla (50, 55… 100) */
export const PERCENT_PRESETS: readonly number[] = Array.from(
  { length: (RULER_MAX - RULER_MIN) / RULER_STEP + 1 },
  (_, i) => RULER_MIN + i * RULER_STEP,
);

/** Porcentaje con el que se abre la calculadora */
export const DEFAULT_PERCENT = 80;

/** Lo que se puede escribir (por encima de 100 hay trabajo supramáximo: excéntricas, parciales…) */
export const PERCENT_MIN = 1;
export const PERCENT_MAX = 200;

/** Peso que corresponde a un porcentaje, con dos decimales como mucho (65 % de 115 → 74,75) */
export const percentOf = (weight: number, percent: number): number =>
  Math.round(weight * percent) / 100;

/** Sitio de un porcentaje en la regla, de 0 (50 %) a 1 (100 %); fuera de ella, el extremo */
export const rulerRatio = (percent: number): number =>
  Math.min(1, Math.max(0, (percent - RULER_MIN) / (RULER_MAX - RULER_MIN)));

/** Un punto más (+1) o menos (−1): desde 82,5 lleva a 83 u 82, sin salirse de lo permitido */
export const stepPercent = (percent: number, dir: 1 | -1): number =>
  Math.min(
    PERCENT_MAX,
    Math.max(PERCENT_MIN, dir > 0 ? Math.floor(percent) + 1 : Math.ceil(percent) - 1),
  );

export interface RulerTick {
  /** Altura (0–1): las decenas son más altas y todas crecen al acercarse el cursor */
  height: number;
  /** Queda a la izquierda del cursor (o debajo) */
  on: boolean;
}

/** Una marca por cada punto de la regla, con la ola que levanta el cursor */
export function rulerTicks(percent: number): RulerTick[] {
  const at = rulerRatio(percent) * (RULER_MAX - RULER_MIN);
  return Array.from({ length: RULER_MAX - RULER_MIN + 1 }, (_, i) => {
    const base = i % 10 === 0 ? 0.5 : i % 5 === 0 ? 0.38 : 0.2;
    const wave = 0.5 * Math.exp(-((i - at) ** 2) / 10);
    return { height: Math.round(Math.min(1, base + wave) * 1000) / 1000, on: i <= at };
  });
}
