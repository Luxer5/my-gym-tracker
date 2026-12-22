import { ExerciseWithRecords, FavoritePace, HyroxRace, HyroxTest, RunTest } from '../core/models';
import { todayIso } from './format';
import { stationConfig } from './hyrox';
import { paceToKmh } from './paces';
import { RACE_STATIONS, roxzoneOf, runLabel } from './race';
import { RUN_TEST_INFO } from './run-tests';

/** Todo lo que guarda la app de un usuario */
export interface TrainingData {
  exercises: ExerciseWithRecords[];
  hyrox: HyroxTest[];
  runTests: RunTest[];
  races: HyroxRace[];
  paces: FavoritePace[];
}

export interface ExportFile {
  name: string;
  type: string;
  content: string;
}

/** Versión del formato de la copia, por si algún día cambia */
const BACKUP_VERSION = 1;

/** Copia completa, con los mismos campos que se guardan */
export const backupFile = (data: TrainingData, now: Date = new Date()): ExportFile => ({
  name: `gym-log-${todayIso(now)}.json`,
  type: 'application/json',
  content: JSON.stringify(
    { app: 'GYM LOG', version: BACKUP_VERSION, exportedAt: now.toISOString(), ...data },
    null,
    2,
  ),
});

// ── CSV ──

type Cell = string | number | null | undefined;
type Row = readonly Cell[];

/** Las hojas de cálculo tratan como fórmula un texto que empieza así: con un apóstrofo, no */
const FORMULA = /^[=+\-@\t\r]/;

const cell = (v: Cell): string => {
  if (v == null) return '';
  if (typeof v === 'number') return String(v).replace('.', ',');
  const text = FORMULA.test(v) ? `'${v}` : v;
  return /[";\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** Como lo abre Excel en español: punto y coma, coma decimal y la marca de UTF-8 para las tildes */
export const toCsv = (rows: readonly Row[]): string =>
  '\uFEFF' + rows.map((r) => r.map(cell).join(';') + '\r\n').join('');

const pad = (n: number): string => String(n).padStart(2, '0');

/** Siempre con las horas: «04:18» sería para una hoja de cálculo las cuatro y dieciocho */
const time = (sec: number | null): string => {
  if (sec == null) return '';
  const s = Math.round(sec);
  return `${Math.floor(s / 3600)}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
};

const gymRows = (list: readonly ExerciseWithRecords[]): Row[] => [
  ['Ejercicio', 'Categoría', 'Marca', 'Peso', 'Unidad', 'Fecha', 'Nota'],
  ...list.flatMap((e) =>
    e.records.map((r) => [e.name, e.category, r.type, r.value, e.unit, r.date, r.note]),
  ),
];

const hyroxRows = (list: readonly HyroxTest[]): Row[] => [
  ['Estación', 'Distancia o peso', 'Unidad', 'Tiempo', 'Segundos', 'Fecha', 'Nota'],
  ...list.map((t) => {
    const cfg = stationConfig(t.station);
    const unit = cfg.kind === 'none' || t.param == null ? '' : cfg.unit;
    return [t.station, t.param, unit, time(t.totalSec), t.totalSec, t.date, t.note];
  }),
];

const runTestRows = (list: readonly RunTest[]): Row[] => [
  [
    'Test',
    'Distancia (m)',
    'Ritmo por km',
    'Segundos por km',
    'FC umbral (ppm)',
    'Potencia (W)',
    'Fecha',
    'Nota',
  ],
  ...list.map((t) => [
    RUN_TEST_INFO[t.kind].name,
    t.distanceM,
    time(t.paceSec),
    t.paceSec,
    t.lthr,
    t.powerW,
    t.date,
    t.note,
  ]),
];

const raceRows = (list: readonly HyroxRace[]): Row[] => [
  [
    'Carrera',
    'Fecha',
    'División',
    'Grupo de edad',
    'Atleta',
    'Total',
    'Total en segundos',
    ...RACE_STATIONS.flatMap((s, i) => [runLabel(i), s.label]),
    'Roxzone',
    'Puesto',
    'Puesto en el grupo de edad',
    'Nota',
  ],
  ...list.map((r) => [
    r.event,
    r.date,
    r.division,
    r.ageGroup,
    r.athlete,
    time(r.totalSec),
    r.totalSec,
    ...RACE_STATIONS.flatMap((_, i) => [time(r.runs[i] ?? null), time(r.stations[i] ?? null)]),
    time(roxzoneOf(r)),
    r.rankOverall,
    r.rankAgeGroup,
    r.note,
  ]),
];

const paceRows = (list: readonly FavoritePace[]): Row[] => [
  ['Nombre', 'Ritmo (min/km)', 'Velocidad (km/h)'],
  ...list.map((p) => [p.name, time(p.paceSec), Math.round(paceToKmh(p.paceSec) * 100) / 100]),
];

/** Tablas que se pueden descargar, una por apartado */
export const CSV_TABLES = [
  { key: 'gym', label: 'Gym', rows: (d: TrainingData) => gymRows(d.exercises) },
  { key: 'hyrox', label: 'Hyrox', rows: (d: TrainingData) => hyroxRows(d.hyrox) },
  { key: 'tests', label: 'Tests de carrera', rows: (d: TrainingData) => runTestRows(d.runTests) },
  { key: 'carreras', label: 'Carreras', rows: (d: TrainingData) => raceRows(d.races) },
  { key: 'ritmos', label: 'Ritmos', rows: (d: TrainingData) => paceRows(d.paces) },
] as const;
export type CsvTable = (typeof CSV_TABLES)[number];

export const csvFile = (
  table: CsvTable,
  data: TrainingData,
  now: Date = new Date(),
): ExportFile => ({
  name: `gym-log-${table.key}-${todayIso(now)}.csv`,
  type: 'text/csv;charset=utf-8',
  content: toCsv(table.rows(data)),
});
