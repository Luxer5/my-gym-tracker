import { LiftRecord } from '../core/models';
import { demoData } from '../core/data/demo-data';
import {
  HyroxForm,
  OTHER_PRESET,
  defaultPreset,
  emptyExerciseForm,
  emptyHyroxForm,
  emptyRecordForm,
  exerciseToForm,
  formToExercise,
  formToExercisePatch,
  formToHyrox,
  formToRecord,
  formToRunTest,
  emptyRunTestForm,
  RunTestForm,
  PaceForm,
  defaultPaceForm,
  editPaceForm,
  formToFavoritePace,
  hyroxToForm,
  paceToForm,
  readPace,
  readPercent,
  recordToForm,
  repeatHyroxForm,
  runTestToForm,
  sameFields,
} from './forms';

const NOW = new Date(2026, 9, 7, 10, 0);
const demo = demoData();
/** Lo guardado sin su id, como sale de un formulario */
const bare = <T extends { id: string }>({ id: _, ...data }: T) => data;

describe('forms', () => {
  describe('formToExercise', () => {
    it('trims the name and stamps createdAt', () => {
      const res = formToExercise({ name: '  Sentadilla ', category: 'Piernas', unit: 'lb' }, NOW);
      expect(res).toEqual({
        ok: true,
        data: { name: 'Sentadilla', category: 'Piernas', unit: 'lb', createdAt: NOW.toISOString() },
      });
    });

    it('requires a name of at most 100 characters', () => {
      expect(formToExercise({ ...emptyExerciseForm(), name: '  ' })).toEqual({
        ok: false,
        error: 'Escribe el nombre del ejercicio.',
      });
      expect(formToExercise({ ...emptyExerciseForm(), name: 'x'.repeat(101) }).ok).toBe(false);
    });

    it('unknown units fall back to kg', () => {
      const res = formToExercise({ name: 'Remo', category: 'Jalón', unit: 'stone' });
      expect(res.ok && res.data.unit).toBe('kg');
    });
  });

  describe('formToExercisePatch (editing)', () => {
    it('keeps only the name and the category, with the same checks as creating', () => {
      expect(
        formToExercisePatch({ name: ' Sentadilla trasera ', category: 'Piernas', unit: 'lb' }),
      ).toEqual({ ok: true, data: { name: 'Sentadilla trasera', category: 'Piernas' } });
      expect(formToExercisePatch({ ...emptyExerciseForm(), name: ' ' })).toEqual({
        ok: false,
        error: 'Escribe el nombre del ejercicio.',
      });
      expect(formToExercisePatch({ ...emptyExerciseForm(), name: 'x'.repeat(101) }).ok).toBe(false);
    });

    it('exerciseToForm fills the form with the exercise', () => {
      const ex = { id: 'e1', name: 'Remo', category: 'Jalón', unit: 'lb' as const, createdAt: '' };
      expect(exerciseToForm(ex)).toEqual({ name: 'Remo', category: 'Jalón', unit: 'lb' });
    });
  });

  describe('formToRecord', () => {
    it('parses the weight and defaults the date to today', () => {
      const res = formToRecord({ type: '3RM', value: '82,5', date: '', note: ' sin faja ' }, NOW);
      expect(res).toEqual({
        ok: true,
        data: { type: '3RM', value: 82.5, date: '2026-10-07', note: 'sin faja' },
      });
    });

    it('rejects missing, zero, negative and absurd weights', () => {
      const base = emptyRecordForm(NOW);
      for (const value of ['', '0', '-5', 'abc'])
        expect(formToRecord({ ...base, value })).toEqual({
          ok: false,
          error: 'Introduce el peso.',
        });
      expect(formToRecord({ ...base, value: '2500' }).ok).toBe(false);
    });

    it('emptyRecordForm starts as a PR dated today', () => {
      expect(emptyRecordForm(NOW)).toEqual({ type: 'PR', value: '', date: '2026-10-07', note: '' });
    });
  });

  describe('readPercent', () => {
    it('accepts decimals with a comma and the % sign', () => {
      expect(readPercent('80')).toEqual({ ok: true, data: 80 });
      expect(readPercent('82,5')).toEqual({ ok: true, data: 82.5 });
      expect(readPercent(' 65 % ')).toEqual({ ok: true, data: 65 });
      expect(readPercent('105')).toEqual({ ok: true, data: 105 });
    });

    it('an empty field is not an error', () => {
      expect(readPercent('')).toEqual({ ok: true, data: null });
      expect(readPercent('  ')).toEqual({ ok: true, data: null });
    });

    it('rejects junk and values out of range', () => {
      expect(readPercent('abc')).toEqual({ ok: false, error: 'El porcentaje no es válido.' });
      for (const bad of ['0', '-10', '201', '800'])
        expect(readPercent(bad)).toEqual({ ok: false, error: 'El porcentaje va de 1 a 200.' });
    });
  });

  describe('repeatHyroxForm', () => {
    const repeat = (station: string, param: number | null) => {
      const f = repeatHyroxForm({ station, param }, NOW);
      expect([f.min, f.sec, f.note, f.date]).toEqual(['', '', '', '2026-10-07']);
      const { customName, preset, custom } = f;
      return { station: f.station, preset, custom, customName };
    };

    it('keeps the station and its distance or weight, listed or not', () => {
      const none = { custom: '', customName: '' };
      expect(repeat('RowErg', 2000)).toEqual({ ...none, station: 'RowErg', preset: '2000' });
      expect(repeat('Sled Pull', 90)).toEqual({
        ...none,
        station: 'Sled Pull',
        preset: OTHER_PRESET,
        custom: '90',
      });
      expect(repeat('Burpee Broad Jump', null)).toEqual({
        ...none,
        station: 'Burpee Broad Jump',
        preset: '',
      });
    });

    it('a custom station goes back to «Otro» with its name, and gives the same group', () => {
      expect(repeat('Circuito A', null)).toEqual({
        station: 'Otro',
        preset: '',
        custom: '',
        customName: 'Circuito A',
      });
      const f = { ...repeatHyroxForm({ station: 'Circuito A', param: null }, NOW), min: '1' };
      expect(formToHyrox(f, NOW)).toMatchObject({ ok: true, data: { station: 'Circuito A' } });
    });
  });

  describe('formToHyrox', () => {
    const form = (patch: Partial<HyroxForm>): HyroxForm => ({ ...emptyHyroxForm(NOW), ...patch });

    it('distance station with a preset', () => {
      expect(
        formToHyrox(form({ station: 'SkiErg', preset: '1000', min: '3', sec: '45' }), NOW),
      ).toEqual({
        ok: true,
        data: { station: 'SkiErg', param: 1000, totalSec: 225, date: '2026-10-07', note: '' },
      });
    });

    it('custom distance and custom weight', () => {
      const d = formToHyrox(
        form({ station: 'Running', preset: OTHER_PRESET, custom: '800', sec: '30' }),
      );
      expect(d.ok && d.data.param).toBe(800);
      const w = formToHyrox(
        form({ station: 'Sled Push', preset: OTHER_PRESET, custom: '0', min: '1' }),
      );
      expect(w.ok && w.data.param).toBe(0);
    });

    it('missing distance or weight', () => {
      expect(
        formToHyrox(form({ station: 'RowErg', preset: OTHER_PRESET, custom: '', min: '1' })),
      ).toEqual({
        ok: false,
        error: 'Introduce la distancia.',
      });
      expect(
        formToHyrox(form({ station: 'Wall Balls', preset: OTHER_PRESET, custom: '', min: '1' })),
      ).toEqual({
        ok: false,
        error: 'Introduce el peso.',
      });
    });

    it('stations without parameter store null; «Otro» uses the custom name', () => {
      const b = formToHyrox(form({ station: 'Burpee Broad Jump', preset: '', min: '4' }));
      expect(b.ok && b.data).toMatchObject({
        station: 'Burpee Broad Jump',
        param: null,
        totalSec: 240,
      });
      const o = formToHyrox(
        form({ station: 'Otro', preset: '', customName: ' Circuito A ', sec: '50' }),
      );
      expect(o.ok && o.data.station).toBe('Circuito A');
      const unnamed = formToHyrox(form({ station: 'Otro', preset: '', sec: '50' }));
      expect(unnamed.ok && unnamed.data.station).toBe('Otro');
    });

    it('validates the time', () => {
      expect(formToHyrox(form({ preset: '500' }))).toEqual({
        ok: false,
        error: 'Introduce el tiempo.',
      });
      expect(formToHyrox(form({ preset: '500', sec: '75' }))).toEqual({
        ok: false,
        error: 'Los segundos van de 0 a 59.',
      });
      expect(formToHyrox(form({ preset: '500', min: '1.5' })).ok).toBe(false);
      expect(formToHyrox(form({ preset: '500', min: '-1', sec: '10' })).ok).toBe(false);
    });

    it('defaultPreset', () => {
      expect(defaultPreset('SkiErg')).toBe('500');
      expect(defaultPreset('Sled Push')).toBe('60');
      expect(defaultPreset('Otro')).toBe('');
    });
  });

  describe('formToRunTest', () => {
    const vam = (p: Partial<RunTestForm>) => ({ ...emptyRunTestForm('vam', NOW), ...p });
    const vance = (p: Partial<RunTestForm>) => ({ ...emptyRunTestForm('vance30', NOW), ...p });

    it('VAM: metres in 6 minutes', () => {
      expect(formToRunTest(vam({ distance: '1400', note: ' pista ' }), NOW)).toEqual({
        ok: true,
        data: {
          kind: 'vam',
          distanceM: 1400,
          paceSec: null,
          lthr: null,
          powerW: null,
          date: '2026-10-07',
          note: 'pista',
        },
      });
    });

    it('VAM: asks for the distance and catches kilometres typed by mistake', () => {
      expect(formToRunTest(vam({}), NOW)).toEqual({
        ok: false,
        error: 'Introduce la distancia en metros.',
      });
      expect(formToRunTest(vam({ distance: '1,4' }), NOW)).toEqual({
        ok: false,
        error: 'La distancia va en metros (p. ej. 1400).',
      });
      expect(formToRunTest(vam({ distance: '3500' }), NOW).ok).toBe(false);
    });

    it('Jim Vance: pace per km; heart rate and power optional', () => {
      expect(formToRunTest(vance({ paceMin: '5', paceSec: '47', lthr: '181' }), NOW)).toEqual({
        ok: true,
        data: {
          kind: 'vance30',
          distanceM: null,
          paceSec: 347,
          lthr: 181,
          powerW: null,
          date: '2026-10-07',
          note: '',
        },
      });
      const withPower = formToRunTest(vance({ paceMin: '5', paceSec: '0', power: '260' }), NOW);
      expect(withPower.ok && withPower.data.powerW).toBe(260);
    });

    it('Jim Vance: validates pace, heart rate and power', () => {
      expect(formToRunTest(vance({}), NOW)).toEqual({
        ok: false,
        error: 'Introduce el ritmo medio por km.',
      });
      expect(formToRunTest(vance({ paceMin: '5', paceSec: '75' }), NOW)).toEqual({
        ok: false,
        error: 'Los segundos van de 0 a 59.',
      });
      expect(formToRunTest(vance({ paceSec: '47' }), NOW)).toEqual({
        ok: false,
        error: 'El ritmo va por kilómetro (p. ej. 5:47).',
      });
      expect(formToRunTest(vance({ paceMin: '5', lthr: '300' }), NOW)).toEqual({
        ok: false,
        error: 'La FC media va de 60 a 240 lpm.',
      });
      expect(formToRunTest(vance({ paceMin: '5', power: '0' }), NOW)).toEqual({
        ok: false,
        error: 'La potencia va de 1 a 1000 W.',
      });
    });
  });

  describe('pace calculator', () => {
    const kmh = (v: string): PaceForm => ({ ...defaultPaceForm(), unit: 'kmh', kmh: v });
    const pace = (min: string, sec: string): PaceForm => ({
      ...defaultPaceForm(),
      unit: 'minkm',
      min,
      sec,
    });

    it('starts at 5:00 /km = 12 km/h; a favourite fills both sides', () => {
      expect(defaultPaceForm()).toEqual({ unit: 'minkm', kmh: '12', min: '5', sec: '00' });
      expect(paceToForm('kmh', 288)).toEqual({ unit: 'kmh', kmh: '12,5', min: '4', sec: '48' });
    });

    it('readPace reads the source field: pace in s/km, null if empty', () => {
      expect(readPace(kmh('12,5'))).toEqual({ ok: true, data: 288 });
      expect(readPace(kmh('12.5'))).toEqual({ ok: true, data: 288 });
      expect(readPace(kmh(' '))).toEqual({ ok: true, data: null });
      expect(readPace(pace('4', ''))).toEqual({ ok: true, data: 240 });
      expect(readPace(pace('', '45'))).toEqual({ ok: true, data: 45 });
      expect(readPace(pace('', ''))).toEqual({ ok: true, data: null });
      // Sin límites de rango: la calculadora convierte cualquier valor
      expect(readPace(kmh('60'))).toEqual({ ok: true, data: 60 });
    });

    it('readPace rejects what cannot be converted', () => {
      const bad = (f: PaceForm) => {
        const res = readPace(f);
        return res.ok ? null : res.error;
      };
      expect(bad(kmh('abc'))).toBe('La velocidad no es válida.');
      expect(bad(kmh('0'))).toBe('La velocidad no es válida.');
      expect(bad(pace('4', '75'))).toBe('Los segundos van de 0 a 59.');
      expect(bad(pace('4.5', '00'))).toBe('El ritmo no es válido.');
      expect(bad(pace('-1', '00'))).toBe('El ritmo no es válido.');
      expect(bad(pace('0', '0'))).toBe('El ritmo no es válido.');
    });

    it('editPaceForm: the edited field becomes the source and the other one shows the conversion', () => {
      const start = defaultPaceForm();
      expect(editPaceForm(start, { kmh: '13' })).toEqual({
        unit: 'kmh',
        kmh: '13',
        min: '4',
        sec: '37',
      });
      // Lo escrito se respeta tal cual (coma a medio escribir incluida)
      expect(editPaceForm(start, { kmh: '12,' })).toEqual({
        unit: 'kmh',
        kmh: '12,',
        min: '5',
        sec: '00',
      });
      expect(editPaceForm(start, { min: '4' })).toEqual({
        unit: 'minkm',
        kmh: '15',
        min: '4',
        sec: '00',
      });
      expect(editPaceForm({ ...start, min: '4' }, { sec: '15' }).kmh).toBe('14,12');
      // Lo que no se puede convertir vacía el otro lado
      expect(editPaceForm(start, { kmh: 'abc' })).toMatchObject({ min: '', sec: '' });
      expect(editPaceForm(start, { sec: '75' }).kmh).toBe('');
    });

    it('formToFavoritePace keeps the source unit, trims the name and stamps createdAt', () => {
      expect(formToFavoritePace(kmh('12,5'), '  Cinta ', NOW)).toEqual({
        ok: true,
        data: { name: 'Cinta', unit: 'kmh', paceSec: 288, createdAt: NOW.toISOString() },
      });
      expect(formToFavoritePace(pace('5', '45'), '', NOW)).toEqual({
        ok: true,
        data: { name: '', unit: 'minkm', paceSec: 345, createdAt: NOW.toISOString() },
      });
    });

    it('formToFavoritePace: something written, between 2 and 40 km/h, name ≤ 100', () => {
      const err = (f: PaceForm, name = '') => {
        const res = formToFavoritePace(f, name, NOW);
        return res.ok ? null : res.error;
      };
      expect(err(kmh(''))).toBe('Escribe la velocidad.');
      expect(err(pace('', ''))).toBe('Escribe el ritmo.');
      expect(err(pace('4', '75'))).toBe('Los segundos van de 0 a 59.');
      expect(err(kmh('45'))).toBe('La velocidad va de 2 a 40 km/h.');
      expect(err(kmh('1,5'))).toBe('La velocidad va de 2 a 40 km/h.');
      expect(err(pace('0', '50'))).toBe('El ritmo va de 1:30 a 30:00 /km.');
      expect(err(pace('31', '00'))).toBe('El ritmo va de 1:30 a 30:00 /km.');
      expect(err(kmh('40'))).toBeNull();
      expect(err(kmh('2'))).toBeNull();
      expect(err(pace('1', '30'))).toBeNull();
      expect(err(pace('5', '00'), 'x'.repeat(100))).toBeNull();
      expect(err(pace('5', '00'), 'x'.repeat(101))).toBe(
        'El nombre no puede pasar de 100 caracteres.',
      );
    });
  });

  describe('correcting what is stored', () => {
    it('the form comes filled in: saved as it is, it says the same', () => {
      for (const r of Object.values(demo.records).flat())
        expect(formToRecord(recordToForm(r), NOW)).toEqual({ ok: true, data: bare(r) });
      for (const t of demo.hyrox)
        expect(formToHyrox(hyroxToForm(t), NOW)).toEqual({ ok: true, data: bare(t) });
      for (const t of demo.runTests)
        expect(formToRunTest(runTestToForm(t), NOW)).toEqual({ ok: true, data: bare(t) });
    });

    it('also a distance that is not in the list, a custom station and decimals', () => {
      const tests = [
        { ...demo.hyrox[0], param: 750 },
        { ...demo.hyrox[0], station: 'Assault Bike', param: null, totalSec: 3725 },
      ];
      for (const t of tests)
        expect(formToHyrox(hyroxToForm(t), NOW)).toEqual({ ok: true, data: bare(t) });
      const r = { ...demo.records['e1'][0], value: 137.5 };
      expect(formToRecord(recordToForm(r), NOW)).toEqual({ ok: true, data: bare(r) });
    });

    it('sameFields: an empty text and a missing field are the same', () => {
      const { note: _, ...noNote } = demo.records['e1'][1];
      const data = bare(demo.records['e1'][1]);
      expect(sameFields<LiftRecord>(noNote, data)).toBe(true);
      expect(sameFields<LiftRecord>(noNote, { ...data, note: 'x' })).toBe(false);
      expect(sameFields({ a: [1, 2] }, { a: [1, 3] })).toBe(false);
    });
  });
});
