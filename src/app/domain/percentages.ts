/**
 * Porcentajes de una marca (PR, 3RM o 5RM): los kilos con los que toca entrenar cuando la
 * sesión pide «al 80 % del 5RM». Se calculan sobre el peso de esa marca, sin estimar otro RM.
 */

/** Porcentajes que se eligen con un toque; cualquier otro se escribe */
export const PERCENT_PRESETS = [60, 65, 70, 75, 80, 85, 90, 95] as const;

/** Porcentaje con el que se abre la calculadora */
export const DEFAULT_PERCENT = 80;

/** Lo que se puede escribir (por encima de 100 hay trabajo supramáximo: excéntricas, parciales…) */
export const PERCENT_MIN = 1;
export const PERCENT_MAX = 200;

/** Peso que corresponde a un porcentaje, con dos decimales como mucho (65 % de 115 → 74,75) */
export const percentOf = (weight: number, percent: number): number =>
  Math.round(weight * percent) / 100;
