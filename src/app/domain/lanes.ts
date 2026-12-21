/**
 * Tests «corriendo» uno contra otro: cada uno ocupa una calle y todas salen a la vez. Cuando llega el
 * mejor, cada calle se queda donde iría ese test a su ritmo medio.
 */
export interface Lane {
  id: string;
  date: string;
  /** Parte del recorrido hecha cuando llega el mejor (1 = ha llegado) */
  done: number;
  best: boolean;
  /** Resultado: «3:48», «1380 m» */
  text: string;
  /** Lo que le falta para igualar al mejor: «+0:13», «−60 m» (vacío en el mejor) */
  gap: string;
}

export interface LaneOptions<T> {
  /** Cuánto avanza cada test (metros de un VAM, inverso de un tiempo): importa la proporción */
  speed: (t: T) => number;
  text: (t: T) => string;
  gap: (t: T, best: T) => string;
  max?: number;
}

/** Velocidad a partir de un tiempo o un ritmo (0 si no hay dato) */
export const inverse = (n: number): number => (n > 0 ? 1 / n : 0);

/** Calles que se ven de un vistazo: la del mejor test y las de los más recientes */
export const MAX_LANES = 5;

/**
 * Calles de los tests, del más reciente al más antiguo. Vacío con menos de dos: no hay contra quién
 * correr.
 */
export function lanes<T extends { id: string; date: string }>(
  tests: readonly T[],
  { speed, text, gap, max = MAX_LANES }: LaneOptions<T>,
): Lane[] {
  if (tests.length < 2) return [];
  const byDate = [...tests].sort((a, b) => b.date.localeCompare(a.date));
  // A igualdad, la marca es de quien la hizo antes
  const best = byDate.reduce((m, t) => (speed(t) >= speed(m) ? t : m));
  const top = speed(best);
  if (!(top > 0)) return [];
  const recent = byDate.filter((t) => t !== best).slice(0, max - 1);
  return byDate
    .filter((t) => t === best || recent.includes(t))
    .map((t) => ({
      id: t.id,
      date: t.date,
      done: speed(t) / top,
      best: t === best,
      text: text(t),
      gap: t === best ? '' : gap(t, best),
    }));
}
