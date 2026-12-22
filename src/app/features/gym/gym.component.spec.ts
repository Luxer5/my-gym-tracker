import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import {
  AppCtx,
  TODAY,
  answerConfirm,
  clickButton,
  openRoute,
  rowText,
  settle,
  setupApp,
  teardownApp,
  textOf,
  type,
} from '../../../testing/feature-harness';
import { WIDE } from '../../shared/media';

describe('GymComponent', () => {
  let ctx: AppCtx;
  let el: HTMLElement;
  beforeEach(() => {
    localStorage.clear();
    ctx = setupApp();
  });
  afterEach(teardownApp);

  const start = async (url = '/gym') => {
    ({ el } = await openRoute(ctx, url));
  };
  const rows = () => [...el.querySelectorAll<HTMLElement>('.item-row')];
  const row = (name: string) => rows().find((r) => textOf(r.querySelector('.item-name')) === name)!;
  const names = () => rows().map((r) => textOf(r.querySelector('.item-name')));
  const detail = () => el.querySelector<HTMLElement>('app-exercise-detail')!;
  const button = (label: string) =>
    el.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
  const open = async (name: string) => {
    row(name).click();
    await settle();
  };
  /** Marca elegida en la ficha: «PR 140» */
  const marks = () => [...detail().querySelectorAll('.segment')].map((b) => rowText(b));
  const chosenMark = () => rowText(detail().querySelector('.segment[aria-pressed="true"]'));
  const result = () => textOf(detail().querySelector('#pct-result'));
  const load = () => textOf(detail().querySelector('#pct-load'));
  const submit = async (form: string) => {
    el.ownerDocument.querySelector<HTMLFormElement>(form)!.requestSubmit();
    await settle();
  };

  describe('list', () => {
    beforeEach(() => start());

    it('shows the summary and one row per exercise with its main record', () => {
      expect(textOf(el.querySelector('#gym-summary'))).toBe('3 ejercicios · 3 PR · 2 RM');
      expect(
        rows().map((r) => [
          rowText(r.querySelector('.item-text')),
          rowText(r.querySelector('.item-mark')),
        ]),
      ).toEqual([
        ['Sentadilla Piernas · 20 sep 2026', '140 kg · PR'],
        ['Press banca Empuje · 28 ago 2026', '95 kg · PR'],
        ['Dominadas lastradas Jalón', '— Sin marcas'],
      ]);
      // En el móvil (sin sitio para las dos cosas) la ficha no se ve hasta elegir un ejercicio
      expect(detail()).toBeNull();
    });

    it('draws the plates of the record and widens the figure with the weight', () => {
      const plates = (name: string) =>
        [...row(name).querySelectorAll('.plate')].map((p) => p.className.split('plate--')[1]);
      expect(plates('Sentadilla')).toEqual(['red', 'red', 'green']);
      expect(plates('Press banca')).toEqual(['red', 'green', 'steel']);
      expect(plates('Dominadas lastradas')).toEqual([]);
      const k = (name: string) =>
        Number(row(name).querySelector<HTMLElement>('.item-val')!.style.getPropertyValue('--k'));
      expect(k('Sentadilla')).toBe(1);
      expect(k('Press banca')).toBeCloseTo(95 / 140);
    });

    it('filters by category', () => {
      const filters = el.querySelector<HTMLElement>('#gym-filters')!;
      const pressed = () => textOf(filters.querySelector('[aria-pressed="true"]'));
      expect([...filters.querySelectorAll('button')].map((c) => textOf(c))).toEqual([
        'Todos',
        'Piernas',
        'Empuje',
        'Jalón',
      ]);
      expect(pressed()).toBe('Todos');
      clickButton(filters, 'Empuje');
      expect(names()).toEqual(['Press banca']);
      expect(pressed()).toBe('Empuje');
      clickButton(filters, 'Todos');
      expect(names()).toHaveLength(3);
    });

    it('adds an exercise from the form', async () => {
      button('Nuevo ejercicio').click();
      TestBed.tick();
      const doc = el.ownerDocument;
      expect(doc.querySelector('#exercise-form')).not.toBeNull();
      type(doc.body, '#ex-name', 'Peso muerto');
      type(doc.body, '#ex-category', 'Piernas');
      await submit('#exercise-form');
      expect(doc.querySelector('#exercise-form')).toBeNull();
      expect(textOf(row('Peso muerto').querySelector('.ex-category'))).toBe('Piernas');
    });

    it('user text is shown as text, never as HTML', async () => {
      await ctx.repo.addExercise({
        name: '<img src=x onerror="window.hacked=1">',
        category: 'Otro',
        unit: 'kg',
        createdAt: '2026-10-07T00:00:00.000Z',
      });
      await settle();
      expect(el.querySelector('.item-row img')).toBeNull();
      expect(names().at(-1)).toContain('<img');
    });
  });

  describe('exercise', () => {
    it('opens from its row, in the address, and goes back to the list', async () => {
      await start();
      const back = vi.spyOn(TestBed.inject(Location), 'back').mockImplementation(() => undefined);
      await open('Press banca');
      expect(TestBed.inject(Router).url).toBe('/gym?ejercicio=e2');
      expect(rows()).toHaveLength(0);
      expect(textOf(detail().querySelector('.detail-name'))).toBe('Press banca');
      expect(textOf(detail().querySelector('.detail-sub'))).toBe(
        'Empuje · Último registro: 28 ago 2026',
      );
      expect(el.ownerDocument.activeElement).toBe(detail().querySelector('.detail-name'));
      // Se llegó desde la lista: volver es ir atrás en el historial del navegador
      button('Volver a Ejercicios').click();
      expect(back).toHaveBeenCalledOnce();
    });

    it('from a link, going back leads to the list with the focus on its row', async () => {
      await start('/gym?ejercicio=e2');
      expect(textOf(detail().querySelector('.detail-name'))).toBe('Press banca');
      button('Volver a Ejercicios').click();
      await settle();
      expect(TestBed.inject(Router).url).toBe('/gym');
      expect(names()).toHaveLength(3);
      expect(el.ownerDocument.activeElement).toBe(row('Press banca'));
    });

    it('an unknown exercise in the address shows the list', async () => {
      await start('/gym?ejercicio=nada');
      expect(detail()).toBeNull();
      expect(names()).toHaveLength(3);
    });

    it('shows the best record of each type and its progress', async () => {
      await start('/gym?ejercicio=e1');
      expect(marks()).toEqual(['PR 140', '3RM —', '5RM 115']);
      expect(
        [...detail().querySelectorAll<HTMLButtonElement>('.segment')].map((b) => b.disabled),
      ).toEqual([false, true, false]);
      const chart = detail().querySelector('app-progress-line [role="img"]')!;
      expect(chart.getAttribute('aria-label')).toBe(
        'Evolución del PR de Sentadilla: 130 kg el 15 jun 2026, 140 kg el 20 sep 2026',
      );
      // Con un solo 5RM no hay línea que dibujar
      clickButton(detail(), '5RM');
      expect(detail().querySelector('app-progress-line')).toBeNull();
      expect(textOf(detail().querySelector('.detail-note'))).toBe(
        '115 kg el 2 sep 2026. Con otro registro de 5RM se dibuja la línea.',
      );
    });

    it('without records it asks for the first one', async () => {
      await start('/gym?ejercicio=e3');
      expect(textOf(detail().querySelector('.detail-empty'))).toContain(
        'Aún no hay marcas de Dominadas lastradas',
      );
      expect(detail().querySelector('app-percent-calc')).toBeNull();
    });

    it('the history stays open when a new record arrives', async () => {
      await start('/gym?ejercicio=e1');
      clickButton(detail(), 'Historial (3)');
      expect(detail().querySelectorAll('.history-entry')).toHaveLength(3);
      await ctx.repo.addRecord('e1', { type: '3RM', value: 125, date: TODAY, note: '' });
      await settle();
      expect(detail().querySelectorAll('.history-entry')).toHaveLength(4);
      expect(textOf(detail().querySelector('.history-entry'))).toContain('3RM 125 kg');
      expect(chosenMark()).toBe('PR 140');
    });

    it('a record is corrected from the history, without celebration', async () => {
      await start('/gym?ejercicio=e1');
      clickButton(detail(), 'Historial (3)');
      button('Editar registro PR del 15/06/2026').click();
      await settle();
      const doc = el.ownerDocument;
      const value = (id: string) => doc.querySelector<HTMLInputElement>(id)!.value;
      expect(textOf(doc.querySelector('.modal-title'))).toBe('Editar registro');
      expect([value('#rec-value'), value('#rec-date')]).toEqual(['130', '2026-06-15']);
      type(doc.body, '#rec-value', '150');
      await submit('#record-form');
      expect(doc.querySelector('#record-form')).toBeNull();
      expect(doc.querySelector('app-new-best')).toBeNull();
      expect(marks()).toEqual(['PR 150', '3RM —', '5RM 115']);
      expect(detail().querySelectorAll('.history-entry')).toHaveLength(3);
    });

    it('renames it and keeps its records', async () => {
      await start('/gym?ejercicio=e1');
      button('Editar Sentadilla').click();
      await settle();
      const doc = el.ownerDocument;
      expect(textOf(doc.querySelector('.modal-title'))).toBe('Editar ejercicio');
      expect(doc.querySelector<HTMLInputElement>('#ex-name')!.value).toBe('Sentadilla');
      expect(doc.querySelector<HTMLSelectElement>('#ex-category')!.value).toBe('Piernas');
      // La unidad no se cambia: los registros ya guardados están en ella
      expect(doc.querySelector<HTMLSelectElement>('#ex-unit')!.disabled).toBe(true);
      expect(textOf(doc.querySelector('#ex-unit-help'))).toBe('Sus registros están en kg');
      type(doc.body, '#ex-name', 'Sentadilla trasera');
      await submit('#exercise-form');
      expect(doc.querySelector('#exercise-form')).toBeNull();
      expect(textOf(detail().querySelector('.detail-name'))).toBe('Sentadilla trasera');
      expect(marks()).toEqual(['PR 140', '3RM —', '5RM 115']);
    });

    it('deleting it closes it and returns to the list', async () => {
      await start('/gym?ejercicio=e1');
      button('Eliminar Sentadilla').click();
      const asked = await answerConfirm(ctx.confirm, true);
      expect(asked.message).toBe('¿Eliminar «Sentadilla» y sus 3 registros?');
      expect(detail()).toBeNull();
      expect(names()).toEqual(['Press banca', 'Dominadas lastradas']);
    });
  });

  describe('new record', () => {
    const save = async (kind: string, value: string) => {
      clickButton(detail(), 'Registrar marca');
      const doc = el.ownerDocument;
      clickButton(doc.querySelector('.rec-type-grid')!, kind);
      type(doc.body, '#rec-value', value);
      await submit('#record-form');
      expect(doc.querySelector('#record-form')).toBeNull();
      return doc.querySelector<HTMLElement>('app-new-best')!;
    };

    it('the first one of its type is saved without a celebration', async () => {
      await start('/gym?ejercicio=e3');
      expect(await save('5RM', '20')).toBeNull();
      expect(marks()).toEqual(['PR —', '3RM —', '5RM 20']);
      expect(chosenMark()).toBe('5RM 20');
    });

    it('beating the best one is celebrated with the improvement', async () => {
      await start('/gym?ejercicio=e2');
      const party = await save('PR', '102.5');
      expect(textOf(party.querySelector('.party-title'))).toBe('Nuevo PR');
      expect(textOf(party.querySelector('.party-num [aria-hidden]'))).toBe('102,5');
      expect(rowText(party.querySelector('.party-gain'))).toBe(
        '+7,5 kg sobre los 95 kg del 10 jul 2026',
      );
      expect(party.querySelector('app-progress-line [role="img"]')!.ariaLabel).toBe(
        'Evolución del PR de Press banca: 95 kg el 10 jul 2026, 102,5 kg el 7 oct 2026',
      );
      clickButton(party, 'Volver a Press banca');
      expect(el.querySelector('app-new-best')).toBeNull();
      expect(marks()).toEqual(['PR 102,5', '3RM 85', '5RM —']);
    });

    it('Escape closes the celebration; a lower record has none', async () => {
      await start('/gym?ejercicio=e2');
      expect(await save('3RM', '87.5')).not.toBeNull();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      TestBed.tick();
      expect(el.querySelector('app-new-best')).toBeNull();
      expect(await save('PR', '90')).toBeNull();
    });
  });

  describe('percentages of a record', () => {
    beforeEach(() => start('/gym?ejercicio=e1'));
    const preset = () => rowText(detail().querySelector('.preset[aria-pressed="true"]'));

    it('starts at 80 % of the PR with the weight and the plates', () => {
      expect(chosenMark()).toBe('PR 140');
      expect(result()).toBe('112 kg: 80 % de 140 kg');
      expect(load()).toBe('Monta 112,5 kg: 25 + 20 + 1,25 por lado');
      // La misma barra a los dos lados
      expect(detail().querySelectorAll('.barbell .plate--red')).toHaveLength(2);
      expect(detail().querySelectorAll('.barbell .plate')).toHaveLength(6);
    });

    it('each mark has its own percentages, from 50 to 100 %', () => {
      clickButton(detail(), '5RM');
      expect([...detail().querySelectorAll('.preset')].map((b) => rowText(b))).toEqual([
        '50 % 57,5 kg',
        '55 % 63,25 kg',
        '60 % 69 kg',
        '65 % 74,75 kg',
        '70 % 80,5 kg',
        '75 % 86,25 kg',
        '80 % 92 kg',
        '85 % 97,75 kg',
        '90 % 103,5 kg',
        '95 % 109,25 kg',
        '100 % 115 kg',
      ]);
      expect(result()).toBe('92 kg: 80 % de 115 kg');
      expect(load()).toBe('Monta 92,5 kg: 25 + 10 + 1,25 por lado');
    });

    it('is chosen with the usual ones, the buttons, the slider or typing it', () => {
      const field = detail().querySelector<HTMLInputElement>('#pct-value')!;
      clickButton(detail(), '65');
      expect(result()).toBe('91 kg: 65 % de 140 kg');
      expect(field.value).toBe('65');
      expect(preset()).toBe('65 % 91 kg');

      button('Subir un 1 %').click();
      TestBed.tick();
      expect(result()).toBe('92,4 kg: 66 % de 140 kg');
      expect(preset()).toBe('');

      type(detail(), '.ruler-range', '90');
      expect(result()).toBe('126 kg: 90 % de 140 kg');

      type(detail(), '#pct-value', '82,5');
      expect(result()).toBe('115,5 kg: 82,5 % de 140 kg');
      button('Bajar un 1 %').click();
      TestBed.tick();
      expect(field.value).toBe('82');
    });

    it('explains a percentage that is not valid', () => {
      const error = () => textOf(detail().querySelector('#pct-error'));
      type(detail(), '#pct-value', '300');
      expect(result()).toBe('');
      expect(error()).toBe('El porcentaje va de 1 a 200.');
      expect(detail().querySelector('#pct-value')!.getAttribute('aria-invalid')).toBe('true');
      type(detail(), '#pct-value', '');
      expect(result()).toBe('');
      expect(error()).toBe('');
      expect(textOf(detail().querySelector('.station-caption'))).toBe('Escribe un porcentaje');
    });

    it('what it is loaded with can be changed and is remembered on this device', async () => {
      type(detail(), '#pct-rig', 'light');
      expect(load()).toBe('Monta 112,5 kg: 25 + 20 + 2,5 + 1,25 por lado');
      type(detail(), '#pct-rig', 'free');
      expect(load()).toBe('Busca 112 kg o el peso más cercano que tengas');
      expect(detail().querySelector('.barbell--free')).not.toBeNull();
      expect(JSON.parse(localStorage.getItem('gymlog.rigs')!)).toEqual({ e1: 'free' });
    });
  });

  describe('with room for both (wide screen)', () => {
    beforeEach(() => {
      window.matchMedia = ((query: string) => ({
        matches: query === WIDE,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      })) as unknown as typeof window.matchMedia;
    });
    afterEach(() => {
      delete (window as { matchMedia?: unknown }).matchMedia;
    });

    it('shows the first exercise next to the list and marks the open one', async () => {
      await start();
      const current = () => textOf(el.querySelector('.item-row[aria-current="true"] .item-name'));
      expect(textOf(detail().querySelector('.detail-name'))).toBe('Sentadilla');
      expect(current()).toBe('Sentadilla');
      expect(button('Volver a Ejercicios')).toBeNull();

      await open('Press banca');
      expect(names()).toHaveLength(3);
      expect(current()).toBe('Press banca');
      expect(marks()).toEqual(['PR 95', '3RM 85', '5RM —']);
    });
  });
});
