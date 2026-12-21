/** Regla de valores (porcentajes de una marca, velocidad): marcas que se levantan junto al cursor */

export interface RulerTick {
  /** Altura (0–1): las principales son más altas y todas crecen al acercarse el cursor */
  height: number;
  /** Queda a la izquierda del cursor (o debajo) */
  on: boolean;
}

/** Sitio de un valor en la regla, de 0 (`min`) a 1 (`max`); fuera de ella, el extremo */
export const ratioIn = (value: number, min: number, max: number): number =>
  Math.min(1, Math.max(0, (value - min) / (max - min)));

/**
 * Las marcas de una regla de `steps` divisiones con el cursor en `ratio`: cada `major` hay una alta y
 * cada `mid`, una mediana. La ola que levanta el cursor alcanza a las tres o cuatro de al lado.
 */
export function rulerMarks(steps: number, ratio: number, major: number, mid: number): RulerTick[] {
  const at = ratio * steps;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const base = i % major === 0 ? 0.5 : i % mid === 0 ? 0.38 : 0.2;
    const wave = 0.5 * Math.exp(-((i - at) ** 2) / 10);
    return { height: Math.round(Math.min(1, base + wave) * 1000) / 1000, on: i <= at };
  });
}
