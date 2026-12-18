import { FavoritePace } from '../core/models';
import { fmtKmh, fmtKmhExact, fmtPace } from './format';

/**
 * Calculadora de ritmos: velocidad (km/h) ↔ ritmo (min/km), tiempos a un ritmo y ritmos favoritos.
 * Los ritmos van en segundos por km, con decimales si salen de una velocidad (13 km/h = 276,92 s).
 */

/** Lo que se puede guardar: de 2 a 40 km/h, es decir, de 30:00 a 1:30 /km */
export const KMH_MIN = 2;
export const KMH_MAX = 40;
export const PACE_MIN_SEC = 3600 / KMH_MAX;
export const PACE_MAX_SEC = 3600 / KMH_MIN;

/** km/h → segundos por km (12 km/h → 300 s = 5:00 /km); 0 si la velocidad no es positiva */
export const kmhToPace = (kmh: number): number => (kmh > 0 ? 3600 / kmh : 0);

/** Segundos por km → km/h (300 s → 12 km/h); 0 si el ritmo no es positivo */
export const paceToKmh = (paceSec: number): number => (paceSec > 0 ? 3600 / paceSec : 0);

/** Velocidad para el campo de la calculadora: dos decimales como mucho y coma (14,1176 → «14,12») */
export const kmhText = (kmh: number): string =>
  String(Math.round(kmh * 100) / 100).replace('.', ',');

/** Ritmo → minutos y segundos para los campos, al segundo (287,7 s → «4» y «48») */
export function paceParts(paceSec: number): { min: string; sec: string } {
  const s = Math.max(0, Math.round(paceSec));
  return { min: String(Math.floor(s / 60)), sec: String(s % 60).padStart(2, '0') };
}

// ── Tiempos a un ritmo ──

export interface PaceDistance {
  label: string;
  /** Aclaración junto a la distancia: «Running HYROX» */
  detail?: string;
  km: number;
}

/** Distancias de la tabla de tiempos */
export const PACE_DISTANCES: readonly PaceDistance[] = [
  { label: '400 m', detail: 'Una vuelta de pista', km: 0.4 },
  { label: '1 km', km: 1 },
  { label: '5 km', km: 5 },
  { label: '8 km', detail: 'Running HYROX', km: 8 },
  { label: '10 km', km: 10 },
  { label: 'Media maratón', detail: '21,1 km', km: 21.0975 },
  { label: 'Maratón', detail: '42,2 km', km: 42.195 },
];

export interface PaceSplit extends PaceDistance {
  /** Tiempo de la distancia a ese ritmo, en segundos */
  sec: number;
}

/** Tiempo de cada distancia a un ritmo (s/km), redondeado al segundo */
export const paceSplits = (paceSec: number): PaceSplit[] =>
  PACE_DISTANCES.map((d) => ({ ...d, sec: Math.round(paceSec * d.km) }));

// ── Favoritos ──

/** Del más lento al más rápido, como las zonas; a igual ritmo, por fecha de alta */
export const sortFavorites = (list: readonly FavoritePace[]): FavoritePace[] =>
  [...list].sort((a, b) => b.paceSec - a.paceSec || a.createdAt.localeCompare(b.createdAt));

/** Dos ritmos son el mismo si no se separan ni una décima de segundo por km */
const SAME_PACE_SEC = 0.05;

/** Favorito con ese ritmo, se guardara en la unidad que fuera (12 km/h es el mismo que 5:00 /km) */
export const findFavorite = (
  list: readonly FavoritePace[],
  paceSec: number,
): FavoritePace | undefined => list.find((f) => Math.abs(f.paceSec - paceSec) < SAME_PACE_SEC);

export interface PaceValues {
  /** Cifra de partida, en la unidad en que se escribió */
  main: string;
  /** Su conversión a la otra unidad */
  sub: string;
}

/** «12,5 km/h» → «4:48 /km», o «5:45 /km» → «10,4 km/h» */
export const paceValues = (f: Pick<FavoritePace, 'unit' | 'paceSec'>): PaceValues =>
  f.unit === 'kmh'
    ? { main: fmtKmhExact(paceToKmh(f.paceSec)), sub: fmtPace(f.paceSec) }
    : { main: fmtPace(f.paceSec), sub: fmtKmh(paceToKmh(f.paceSec)) };
