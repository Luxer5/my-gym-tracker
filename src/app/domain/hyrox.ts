import { HyroxTest, NewHyroxTest } from '../core/models';
import { fmtDelta, fmtMinSec } from './format';
import { Lane, inverse, lanes } from './lanes';
import { ProgressPoint, timeline } from './progression';

export const HYROX_STATIONS = [
  'SkiErg',
  'RowErg',
  'Sled Push',
  'Sled Pull',
  "Farmer's Carry",
  'Sandbag Lunges',
  'Wall Balls',
  'Burpee Broad Jump',
  'Running',
  'Otro',
] as const;
export type HyroxStation = (typeof HYROX_STATIONS)[number];

/** Estación con nombre libre (el nombre escrito pasa a ser la estación) */
export const CUSTOM_STATION: HyroxStation = 'Otro';

/** Orden de las listas: el de una carrera HYROX y al final el running suelto */
const RACE_ORDER: readonly string[] = [
  'SkiErg',
  'Sled Push',
  'Sled Pull',
  'Burpee Broad Jump',
  'RowErg',
  "Farmer's Carry",
  'Sandbag Lunges',
  'Wall Balls',
  'Running',
];

/** Puesto de una estación en las listas; las de nombre libre van detrás de las demás */
const stationOrder = (station: string): number => {
  const i = RACE_ORDER.indexOf(station);
  return i < 0 ? RACE_ORDER.length : i;
};

/** Qué parámetro se registra en cada estación: distancia, peso o nada */
export type StationConfig =
  | { kind: 'distance'; presets: readonly number[]; unit: string }
  | { kind: 'weight'; presets: readonly number[]; unit: string }
  | { kind: 'none' };

export const STATION_CONFIG: Record<HyroxStation, StationConfig> = {
  SkiErg: { kind: 'distance', presets: [500, 1000, 2000], unit: 'm' },
  RowErg: { kind: 'distance', presets: [500, 1000, 2000], unit: 'm' },
  Running: { kind: 'distance', presets: [400, 1000, 5000], unit: 'm' },
  'Sled Push': { kind: 'weight', presets: [60, 80, 102, 125, 152], unit: 'kg' },
  'Sled Pull': { kind: 'weight', presets: [60, 80, 102, 125, 152], unit: 'kg' },
  "Farmer's Carry": { kind: 'weight', presets: [16, 20, 24, 32], unit: 'kg/mano' },
  'Sandbag Lunges': { kind: 'weight', presets: [10, 15, 20, 24, 30], unit: 'kg' },
  'Wall Balls': { kind: 'weight', presets: [4, 6, 9, 10], unit: 'kg' },
  'Burpee Broad Jump': { kind: 'none' },
  Otro: { kind: 'none' },
};

/** Configuración de una estación (las de nombre libre no tienen parámetro) */
export const stationConfig = (station: string): StationConfig =>
  STATION_CONFIG[station as HyroxStation] ?? { kind: 'none' };

/** Ergómetros cuyo ritmo se mide por 500 m */
const ERG_STATIONS = ['SkiErg', 'RowErg'];

/** Ritmo por 500 m de un test de SkiErg o RowErg (segundos); null en el resto */
export function split500(t: Pick<HyroxTest, 'station' | 'param' | 'totalSec'>): number | null {
  if (!ERG_STATIONS.includes(t.station) || !t.param || t.param <= 0) return null;
  return (t.totalSec * 500) / t.param;
}

/** Texto del parámetro de un test: «1000 m», «24 kg/mano» o vacío */
export function paramLabel(t: Pick<HyroxTest, 'station' | 'param'>): string {
  const cfg = stationConfig(t.station);
  return cfg.kind === 'none' || t.param == null ? '' : `${t.param} ${cfg.unit}`;
}

/** Los tests de la misma estación con el mismo parámetro se comparan entre sí */
export const groupKey = (t: Pick<HyroxTest, 'station' | 'param'>): string => {
  const label = paramLabel(t);
  return label ? `${t.station}|${label}` : t.station;
};

export interface HyroxGroup {
  key: string;
  station: string;
  kind: StationConfig['kind'];
  paramLabel: string;
  /** Del mejor tiempo al peor */
  entries: HyroxTest[];
  best: HyroxTest;
  /** Segundos ganados desde el primer test (por fecha) hasta el mejor; 0 si no hay mejora */
  improvement: number;
  /** Hay más de un test con el que compararse */
  hasPB: boolean;
  /** Ritmo por 500 m de la mejor marca (SkiErg y RowErg); null en el resto */
  bestSplit500: number | null;
}

/** Tests agrupados por estación y parámetro, en el orden de una carrera y luego por parámetro */
export function hyroxGroups(list: readonly HyroxTest[]): HyroxGroup[] {
  const map = new Map<string, HyroxTest[]>();
  for (const t of list) {
    const k = groupKey(t);
    map.set(k, [...(map.get(k) ?? []), t]);
  }
  return [...map.entries()]
    .map(([key, tests]): HyroxGroup => {
      const entries = [...tests].sort((a, b) => a.totalSec - b.totalSec);
      const best = entries[0];
      const first = tests.reduce((f, t) => (t.date < f.date ? t : f));
      return {
        key,
        station: best.station,
        kind: stationConfig(best.station).kind,
        paramLabel: paramLabel(best),
        entries,
        best,
        improvement: Math.max(0, first.totalSec - best.totalSec),
        hasPB: tests.length > 1,
        bestSplit500: split500(best),
      };
    })
    .sort(
      (a, b) =>
        stationOrder(a.station) - stationOrder(b.station) ||
        a.station.localeCompare(b.station) ||
        (a.best.param ?? 0) - (b.best.param ?? 0),
    );
}

/** Último día en el que se hizo un test del grupo */
export const lastTestDate = (g: HyroxGroup): string =>
  g.entries.reduce((d, t) => (t.date > d ? t.date : d), '');

/** Los tests de un grupo corriendo a la vez: gana el que tarda menos */
export const hyroxLanes = (tests: readonly HyroxTest[]): Lane[] =>
  lanes(tests, {
    speed: (t) => inverse(t.totalSec),
    text: (t) => fmtMinSec(t.totalSec),
    gap: (t, best) => fmtDelta(t.totalSec - best.totalSec),
  });

/** Evolución de los tiempos de un grupo: más rápido queda arriba */
export const hyroxTimeline = (tests: readonly HyroxTest[]): ProgressPoint[] =>
  timeline(
    tests.map((t) => ({ date: t.date, value: t.totalSec })),
    { lowerIsBetter: true },
  );

/**
 * La marca que mejora un test nuevo: la mejor hasta ahora de su estación y parámetro. null si no la
 * mejora o si es el primero (no hay nada que superar).
 */
export function beatenHyrox(list: readonly HyroxTest[], t: NewHyroxTest): HyroxTest | null {
  const best = hyroxGroups(list).find((g) => g.key === groupKey(t))?.best;
  return best && t.totalSec < best.totalSec ? best : null;
}

export interface HyroxSummary {
  tests: number;
  stations: number;
}

/** Cifras de la cabecera: tests y estaciones distintas */
export const hyroxSummary = (list: readonly HyroxTest[]): HyroxSummary => ({
  tests: list.length,
  stations: new Set(list.map((t) => t.station)).size,
});
