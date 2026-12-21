import {
  ExerciseWithRecords,
  LiftRecord,
  RECORD_TYPES,
  RecordType,
  WeightUnit,
} from '../core/models';

/** Etiquetas de cada tipo de registro */
export const RECORD_META: Record<RecordType, { label: string; formSub: string }> = {
  PR: { label: 'PR', formSub: 'Peso máximo · 1 rep' },
  '3RM': { label: '3RM', formSub: '3 repeticiones' },
  '5RM': { label: '5RM', formSub: '5 repeticiones' },
};

/** Mejor registro (mayor peso) de un tipo; null si no hay ninguno */
export function bestOfType(records: readonly LiftRecord[], type: RecordType): LiftRecord | null {
  let best: LiftRecord | null = null;
  for (const r of records) if (r.type === type && (!best || r.value > best.value)) best = r;
  return best;
}

export interface RecordMark {
  type: RecordType;
  label: string;
  best: LiftRecord | null;
}

/** Las tres marcas de un ejercicio: el mejor registro de cada tipo (null si no hay) */
export const recordMarks = (records: readonly LiftRecord[]): RecordMark[] =>
  RECORD_TYPES.map((type) => ({
    type,
    label: RECORD_META[type].label,
    best: bestOfType(records, type),
  }));

/** La marca que representa al ejercicio: el PR o, si no tiene, el mejor 3RM o 5RM */
export const mainRecord = (records: readonly LiftRecord[]): LiftRecord | null =>
  recordMarks(records).find((m) => m.best)?.best ?? null;

/** Peso en kilos, para comparar ejercicios con unidades distintas */
export const inKilos = (value: number, unit: WeightUnit): number =>
  unit === 'lb' ? value * 0.45359237 : value;

/** La marca más pesada de la lista, en kilos (0 si no hay ninguna) */
export const heaviest = (list: readonly ExerciseWithRecords[]): number =>
  Math.max(0, ...list.map((e) => inKilos(mainRecord(e.records)?.value ?? 0, e.unit)));

/** Marca que se supera con un registro nuevo del mismo tipo; null si no mejora ninguna */
export function beatenBy(
  records: readonly LiftRecord[],
  next: Pick<LiftRecord, 'type' | 'value'>,
): LiftRecord | null {
  const best = bestOfType(records, next.type);
  return best && next.value > best.value ? best : null;
}

/** Registros o tests del más reciente al más antiguo (a igual fecha se mantiene el orden de entrada) */
export const byDateDesc = <T extends { date: string }>(records: readonly T[]): T[] =>
  [...records].sort((a, b) => b.date.localeCompare(a.date));

/** Fecha del último registro (null si no hay) */
export const lastRecordDate = (records: readonly LiftRecord[]): string | null =>
  records.reduce<string | null>((m, r) => (!m || r.date > m ? r.date : m), null);

export interface GymSummary {
  exercises: number;
  prs: number;
  rms: number;
}

/** Cifras de la cabecera: ejercicios, registros PR y registros RM */
export function gymSummary(list: readonly ExerciseWithRecords[]): GymSummary {
  const all = list.flatMap((e) => e.records);
  const prs = all.filter((r) => r.type === 'PR').length;
  return { exercises: list.length, prs, rms: all.length - prs };
}

/** Filtro «todos» de la lista de ejercicios */
export const ALL = 'all';

/** Categorías presentes, en orden de aparición, precedidas de «todos» */
export const categoryFilters = (list: readonly ExerciseWithRecords[]): string[] => [
  ALL,
  ...new Set(list.map((e) => e.category)),
];

export const filterByCategory = (
  list: readonly ExerciseWithRecords[],
  category: string,
): ExerciseWithRecords[] =>
  category === ALL ? [...list] : list.filter((e) => e.category === category);
