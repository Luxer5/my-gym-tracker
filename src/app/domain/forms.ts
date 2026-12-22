import {
  EXERCISE_CATEGORIES,
  Exercise,
  ExercisePatch,
  HyroxTest,
  LiftRecord,
  NewExercise,
  NewFavoritePace,
  NewHyroxTest,
  NewLiftRecord,
  NewRunTest,
  PaceUnit,
  RECORD_TYPES,
  RecordType,
  RunTest,
  RunTestKind,
  WEIGHT_UNITS,
  WeightUnit,
} from '../core/models';
import { num, todayIso } from './format';
import { CUSTOM_STATION, HYROX_STATIONS, stationConfig } from './hyrox';
import {
  KMH_MAX,
  KMH_MIN,
  PACE_MAX_SEC,
  PACE_MIN_SEC,
  kmhText,
  kmhToPace,
  paceParts,
  paceToKmh,
} from './paces';
import { PERCENT_MAX, PERCENT_MIN } from './percentages';

/** Resultado de validar un formulario: los datos listos para guardar o el mensaje de error */
export type FormResult<T> = { ok: true; data: T } | { ok: false; error: string };

const fail = <T>(error: string): FormResult<T> => ({ ok: false, error });

/**
 * Lo que hay guardado ya dice lo mismo que `data`: no hace falta escribir. Un texto vacío, null y un
 * campo que falta son lo mismo.
 */
export const sameFields = <T extends object>(saved: T, data: Partial<T>): boolean =>
  (Object.keys(data) as (keyof T)[]).every(
    (k) => JSON.stringify(saved[k] ?? '') === JSON.stringify(data[k] ?? ''),
  );

/** Número guardado → texto del campo (vacío si no hay) */
const numText = (n: number | null): string => (n == null ? '' : String(n));

/** Valor «Otro…» del desplegable de distancia/peso: se escribe a mano */
export const OTHER_PRESET = 'otro';

// ── Ejercicio ──

export interface ExerciseForm {
  name: string;
  category: string;
  unit: string;
}

export const emptyExerciseForm = (): ExerciseForm => ({
  name: '',
  category: EXERCISE_CATEGORIES[0],
  unit: WEIGHT_UNITS[0],
});

/** Formulario relleno con un ejercicio que ya existe (para editarlo) */
export const exerciseToForm = (ex: Exercise): ExerciseForm => ({
  name: ex.name,
  category: ex.category,
  unit: ex.unit,
});

/** Nombre y categoría validados: comunes al alta y a la edición */
function exerciseFields(f: ExerciseForm): FormResult<ExercisePatch> {
  const name = f.name.trim();
  if (!name) return fail('Escribe el nombre del ejercicio.');
  if (name.length > 100) return fail('El nombre no puede pasar de 100 caracteres.');
  const category = f.category || EXERCISE_CATEGORIES[EXERCISE_CATEGORIES.length - 1];
  return { ok: true, data: { name, category } };
}

export function formToExercise(f: ExerciseForm, now: Date = new Date()): FormResult<NewExercise> {
  const res = exerciseFields(f);
  if (!res.ok) return res;
  const unit = (WEIGHT_UNITS as readonly string[]).includes(f.unit)
    ? (f.unit as WeightUnit)
    : WEIGHT_UNITS[0];
  return { ok: true, data: { ...res.data, unit, createdAt: now.toISOString() } };
}

/** Cambios de un ejercicio ya creado: nombre y categoría (la unidad no se toca) */
export const formToExercisePatch = (f: ExerciseForm): FormResult<ExercisePatch> =>
  exerciseFields(f);

// ── Registro de un ejercicio ──

export interface RecordForm {
  type: RecordType;
  value: string;
  date: string;
  note: string;
}

export const emptyRecordForm = (now: Date = new Date()): RecordForm => ({
  type: 'PR',
  value: '',
  date: todayIso(now),
  note: '',
});

/** Formulario relleno con un registro guardado (para corregirlo) */
export const recordToForm = (r: LiftRecord): RecordForm => ({
  type: r.type,
  value: String(r.value),
  date: r.date,
  note: r.note ?? '',
});

export function formToRecord(f: RecordForm, now: Date = new Date()): FormResult<NewLiftRecord> {
  if (!RECORD_TYPES.includes(f.type)) return fail('Elige el tipo de registro.');
  const value = num(f.value);
  if (value === undefined || value <= 0) return fail('Introduce el peso.');
  if (value > 2000) return fail('El peso no parece válido.');
  return {
    ok: true,
    data: { type: f.type, value, date: f.date || todayIso(now), note: f.note.trim() },
  };
}

// ── Porcentaje de una marca ──

/** Porcentaje escrito (admite coma decimal y el signo %); null si el campo está vacío */
export function readPercent(text: string): FormResult<number | null> {
  const t = text.replace('%', '').trim();
  if (!t) return { ok: true, data: null };
  const percent = num(t);
  if (percent === undefined) return fail('El porcentaje no es válido.');
  if (percent < PERCENT_MIN || percent > PERCENT_MAX)
    return fail(`El porcentaje va de ${PERCENT_MIN} a ${PERCENT_MAX}.`);
  return { ok: true, data: percent };
}

// ── Test Hyrox ──

export interface HyroxForm {
  station: string;
  /** Valor del desplegable de distancia/peso (un preset u OTHER_PRESET) */
  preset: string;
  /** Distancia/peso escrito a mano (preset = OTHER_PRESET) */
  custom: string;
  /** Nombre de la estación cuando es «Otro» */
  customName: string;
  min: string;
  sec: string;
  date: string;
  note: string;
}

/** Preset inicial de una estación: el primero de su lista (vacío si no tiene parámetro) */
export const defaultPreset = (station: string): string => {
  const cfg = stationConfig(station);
  return cfg.kind === 'none' ? '' : String(cfg.presets[0]);
};

export const emptyHyroxForm = (now: Date = new Date()): HyroxForm => ({
  station: HYROX_STATIONS[0],
  preset: defaultPreset(HYROX_STATIONS[0]),
  custom: '',
  customName: '',
  min: '',
  sec: '',
  date: todayIso(now),
  note: '',
});

/** Formulario para repetir un test: la misma estación con su distancia o peso, sin tiempo */
export function repeatHyroxForm(
  t: { station: string; param: number | null },
  now: Date = new Date(),
): HyroxForm {
  const listed = (HYROX_STATIONS as readonly string[]).includes(t.station);
  const cfg = stationConfig(t.station);
  const preset = cfg.kind !== 'none' && t.param != null && cfg.presets.includes(t.param);
  return {
    ...emptyHyroxForm(now),
    station: listed ? t.station : CUSTOM_STATION,
    customName: listed ? '' : t.station,
    preset: cfg.kind === 'none' ? '' : preset ? String(t.param) : OTHER_PRESET,
    custom: cfg.kind === 'none' || preset || t.param == null ? '' : String(t.param),
  };
}

/** Formulario relleno con un test guardado (para corregirlo) */
export const hyroxToForm = (t: HyroxTest): HyroxForm => ({
  ...repeatHyroxForm(t),
  min: String(Math.floor(t.totalSec / 60)),
  sec: String(t.totalSec % 60),
  date: t.date,
  note: t.note ?? '',
});

export function formToHyrox(f: HyroxForm, now: Date = new Date()): FormResult<NewHyroxTest> {
  const cfg = stationConfig(f.station);
  const station = f.station === CUSTOM_STATION ? f.customName.trim() || CUSTOM_STATION : f.station;
  if (station.length > 100) return fail('El nombre no puede pasar de 100 caracteres.');

  let param: number | null = null;
  if (cfg.kind !== 'none') {
    const v = num(f.preset === OTHER_PRESET ? f.custom : f.preset);
    if (cfg.kind === 'distance' && (v === undefined || v <= 0))
      return fail('Introduce la distancia.');
    if (cfg.kind === 'weight' && (v === undefined || v < 0)) return fail('Introduce el peso.');
    param = v!;
  }

  const min = num(f.min) ?? 0;
  const sec = num(f.sec) ?? 0;
  if (min < 0 || sec < 0 || !Number.isInteger(min) || !Number.isInteger(sec))
    return fail('El tiempo no es válido.');
  if (sec > 59) return fail('Los segundos van de 0 a 59.');
  if (!min && !sec) return fail('Introduce el tiempo.');

  return {
    ok: true,
    data: {
      station,
      param,
      totalSec: min * 60 + sec,
      date: f.date || todayIso(now),
      note: f.note.trim(),
    },
  };
}

// ── Test de carrera (VAM / Jim Vance 30') ──

export interface RunTestForm {
  kind: RunTestKind;
  /** VAM: metros recorridos en 6 minutos */
  distance: string;
  /** Jim Vance: ritmo medio por km (minutos y segundos) */
  paceMin: string;
  paceSec: string;
  /** Jim Vance: FC media de los últimos 20' (opcional) */
  lthr: string;
  /** Jim Vance: potencia media de los 30' (opcional) */
  power: string;
  date: string;
  note: string;
}

export const emptyRunTestForm = (kind: RunTestKind, now: Date = new Date()): RunTestForm => ({
  kind,
  distance: '',
  paceMin: '',
  paceSec: '',
  lthr: '',
  power: '',
  date: todayIso(now),
  note: '',
});

/** Formulario relleno con un test guardado (para corregirlo) */
export const runTestToForm = (t: RunTest): RunTestForm => ({
  kind: t.kind,
  distance: numText(t.distanceM),
  paceMin: t.paceSec == null ? '' : String(Math.floor(t.paceSec / 60)),
  paceSec: t.paceSec == null ? '' : String(t.paceSec % 60),
  lthr: numText(t.lthr),
  power: numText(t.powerW),
  date: t.date,
  note: t.note ?? '',
});

/** Distancias admitidas en 6 minutos: por debajo, seguramente se ha escrito en km */
const VAM_MIN_M = 200;
const VAM_MAX_M = 3000;

export function formToRunTest(f: RunTestForm, now: Date = new Date()): FormResult<NewRunTest> {
  const base = { date: f.date || todayIso(now), note: f.note.trim() };

  if (f.kind === 'vam') {
    const d = num(f.distance);
    if (d === undefined || d <= 0) return fail('Introduce la distancia en metros.');
    if (d < VAM_MIN_M) return fail('La distancia va en metros (p. ej. 1400).');
    if (d > VAM_MAX_M) return fail(`En 6 minutos no se pasa de ${VAM_MAX_M} m.`);
    return {
      ok: true,
      data: { kind: 'vam', distanceM: d, paceSec: null, lthr: null, powerW: null, ...base },
    };
  }

  const min = num(f.paceMin) ?? 0;
  const sec = num(f.paceSec) ?? 0;
  if (min < 0 || sec < 0 || !Number.isInteger(min) || !Number.isInteger(sec))
    return fail('El ritmo no es válido.');
  if (sec > 59) return fail('Los segundos van de 0 a 59.');
  if (!min && !sec) return fail('Introduce el ritmo medio por km.');
  const paceSec = min * 60 + sec;
  if (paceSec < 120) return fail('El ritmo va por kilómetro (p. ej. 5:47).');

  const lthr = num(f.lthr);
  if (lthr !== undefined && (!Number.isInteger(lthr) || lthr < 60 || lthr > 240))
    return fail('La FC media va de 60 a 240 lpm.');
  const power = num(f.power);
  if (power !== undefined && (power <= 0 || power > 1000))
    return fail('La potencia va de 1 a 1000 W.');

  return {
    ok: true,
    data: {
      kind: 'vance30',
      distanceM: null,
      paceSec,
      lthr: lthr ?? null,
      powerW: power ?? null,
      ...base,
    },
  };
}

// ── Calculadora de ritmos (y favoritos) ──

export interface PaceForm {
  /** Campo de partida: el último que se escribió; el otro es su conversión */
  unit: PaceUnit;
  /** Velocidad en km/h (admite coma decimal) */
  kmh: string;
  /** Ritmo por km: minutos y segundos */
  min: string;
  sec: string;
}

/** Calculadora con un ritmo (s/km) escrito en una unidad y su conversión en la otra */
export const paceToForm = (unit: PaceUnit, paceSec: number): PaceForm => ({
  unit,
  kmh: kmhText(paceToKmh(paceSec)),
  ...paceParts(paceSec),
});

/** Al abrir la calculadora: 5:00 /km = 12 km/h */
export const defaultPaceForm = (): PaceForm => paceToForm('minkm', 300);

/** Minutos o segundos escritos: vacío cuenta como 0; undefined si no es un entero ≥ 0 */
const wholeOrZero = (text: string): number | undefined => {
  const v = text.trim() ? num(text) : 0;
  return v !== undefined && Number.isInteger(v) && v >= 0 ? v : undefined;
};

/**
 * Ritmo (s/km) del campo de partida; null si está vacío. Sin límites de rango: la calculadora
 * convierte cualquier valor y los límites se aplican al guardar.
 */
export function readPace(f: PaceForm): FormResult<number | null> {
  if (f.unit === 'kmh') {
    if (!f.kmh.trim()) return { ok: true, data: null };
    const kmh = num(f.kmh);
    if (kmh === undefined || kmh <= 0) return fail('La velocidad no es válida.');
    return { ok: true, data: kmhToPace(kmh) };
  }
  if (!f.min.trim() && !f.sec.trim()) return { ok: true, data: null };
  const min = wholeOrZero(f.min);
  const sec = wholeOrZero(f.sec);
  if (min === undefined || sec === undefined) return fail('El ritmo no es válido.');
  if (sec > 59) return fail('Los segundos van de 0 a 59.');
  if (!min && !sec) return fail('El ritmo no es válido.');
  return { ok: true, data: min * 60 + sec };
}

/**
 * Lo que se escribe en un campo de la calculadora: ese campo pasa a ser el de partida y el otro se
 * rellena con la conversión (o se vacía si lo escrito no se puede convertir)
 */
export function editPaceForm(
  f: PaceForm,
  patch: Partial<Pick<PaceForm, 'kmh' | 'min' | 'sec'>>,
): PaceForm {
  const unit: PaceUnit = 'kmh' in patch ? 'kmh' : 'minkm';
  const next: PaceForm = { ...f, ...patch, unit };
  const res = readPace(next);
  const paceSec = res.ok ? res.data : null;
  if (unit === 'kmh') return { ...next, ...(paceSec ? paceParts(paceSec) : { min: '', sec: '' }) };
  return { ...next, kmh: paceSec ? kmhText(paceToKmh(paceSec)) : '' };
}

/** Nombre de un favorito: el mismo límite que el resto de nombres (y que las reglas) */
const PACE_NAME_MAX = 100;

export function formToFavoritePace(
  f: PaceForm,
  name: string,
  now: Date = new Date(),
): FormResult<NewFavoritePace> {
  const res = readPace(f);
  if (!res.ok) return res;
  const paceSec = res.data;
  if (paceSec === null)
    return fail(f.unit === 'kmh' ? 'Escribe la velocidad.' : 'Escribe el ritmo.');
  if (paceSec < PACE_MIN_SEC || paceSec > PACE_MAX_SEC)
    return fail(
      f.unit === 'kmh'
        ? `La velocidad va de ${KMH_MIN} a ${KMH_MAX} km/h.`
        : 'El ritmo va de 1:30 a 30:00 /km.',
    );
  const n = name.trim();
  if (n.length > PACE_NAME_MAX)
    return fail(`El nombre no puede pasar de ${PACE_NAME_MAX} caracteres.`);
  return { ok: true, data: { name: n, unit: f.unit, paceSec, createdAt: now.toISOString() } };
}
