import { HyroxRace } from '../core/models';
import { RACE_STATIONS, raceSegments } from './race';

/** Tramos de una carrera: 8 kilómetros y 8 estaciones, alternos */
export const RACE_LEGS = RACE_STATIONS.length * 2;

/**
 * Una carrera puesta en el reloj: cuándo empieza y acaba cada tramo. De la Roxzone solo se conoce el
 * total, así que se reparte por igual entre los 15 pasos de un tramo a otro.
 */
export interface RaceTrack {
  /** Tiempo oficial, en segundos */
  total: number;
  legs: readonly { start: number; end: number }[];
}

export function raceTrack(race: HyroxRace): RaceTrack {
  const secs = raceSegments(race).map((s) => Math.max(0, s.sec));
  const sum = secs.reduce((a, b) => a + b, 0);
  const total = race.totalSec > 0 ? race.totalSec : sum;
  // Si los tramos suman más que el tiempo oficial (redondeos), se encogen hasta él
  const scale = sum > total ? total / sum : 1;
  const gap = Math.max(0, total - sum) / (RACE_LEGS - 1);
  let at = 0;
  const legs = secs.map((sec, i) => {
    const start = at;
    const end = i === RACE_LEGS - 1 ? total : start + sec * scale;
    at = end + gap;
    return { start, end };
  });
  return { total, legs };
}

const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));

/** Tramo en curso en un instante (o el que viene, si se está en la Roxzone); −1 en meta */
const legAt = (track: RaceTrack, t: number): number =>
  t >= track.total ? -1 : track.legs.findIndex((l) => t < l.end);

/** Dónde se va en un instante: tramos completados más la parte hecha del actual (0-16) */
export function placeAt(track: RaceTrack, t: number): number {
  const i = legAt(track, t);
  if (i < 0) return RACE_LEGS;
  const { start, end } = track.legs[i];
  return i + clamp01((t - start) / (end - start));
}

/** Instante en el que se llega a un punto del recorrido (0-16) */
export function timeAtPlace(track: RaceTrack, place: number): number {
  if (place >= RACE_LEGS) return track.total;
  const i = Math.max(0, Math.floor(place));
  const { start, end } = track.legs[i];
  return start + (end - start) * clamp01(place - i);
}

/**
 * Ventaja sobre otra carrera en un instante: lo que tardaría la otra en llegar a donde va esta.
 * Positiva = por delante. En meta es la diferencia de tiempo oficial.
 */
export function leadAt(track: RaceTrack, other: RaceTrack, t: number): number {
  const i = legAt(track, t);
  if (i < 0) return other.total - track.total;
  const mine = track.legs[i];
  const theirs = other.legs[i];
  // En la Roxzone se compara con la misma parte del paso de un tramo a otro
  const [a, b] =
    t < mine.start
      ? [
          { from: track.legs[i - 1].end, to: mine.start },
          { from: other.legs[i - 1].end, to: theirs.start },
        ]
      : [
          { from: mine.start, to: mine.end },
          { from: theirs.start, to: theirs.end },
        ];
  const done = clamp01((t - a.from) / (a.to - a.from));
  return b.from + (b.to - b.from) * done - t;
}

/** «kilómetro 3», «Sled Push», «meta»: por dónde se va, en palabras */
export function placeName(place: number): string {
  if (place >= RACE_LEGS) return 'meta';
  const i = Math.max(0, Math.floor(place));
  const lap = Math.floor(i / 2);
  return i % 2 ? RACE_STATIONS[lap].label : `kilómetro ${lap + 1}`;
}

export interface GapPoint {
  /** «Salida», «Tras SkiErg»… */
  label: string;
  /** Etiqueta corta del eje */
  short: string;
  /** Ventaja acumulada en segundos: positivo = por delante de la otra carrera */
  gap: number;
}

/**
 * Ventaja acumulada al acabar cada tramo, como en un gráfico de diferencias de una carrera de
 * coches: empieza en 0 y termina en la diferencia de tiempo oficial. Son las mismas cuentas que las
 * de la repetición.
 */
export function raceGap(race: HyroxRace, other: HyroxRace): GapPoint[] {
  const mine = raceTrack(race);
  const theirs = raceTrack(other);
  return [
    { label: 'Salida', short: 'Salida', gap: 0 },
    ...raceSegments(race).map((s, i) => {
      const last = i === RACE_LEGS - 1;
      return {
        label: last ? 'Meta' : `Tras ${s.label}`,
        short: last ? 'Meta' : s.short,
        gap: Math.round(theirs.legs[i].end - mine.legs[i].end),
      };
    }),
  ];
}
