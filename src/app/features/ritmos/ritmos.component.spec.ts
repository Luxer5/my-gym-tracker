import { TestBed } from '@angular/core/testing';
import {
  AppCtx,
  answerConfirm,
  openRoute,
  settle,
  setupApp,
  teardownApp,
  textOf,
  type,
} from '../../../testing/feature-harness';

describe('RitmosComponent', () => {
  let ctx: AppCtx;
  let el: HTMLElement;
  beforeEach(async () => {
    ctx = setupApp();
    ({ el } = await openRoute(ctx, '/ritmos'));
  });
  afterEach(teardownApp);

  const value = (sel: string) => el.querySelector<HTMLInputElement>(sel)!.value;
  /** Velocidad, minutos y segundos tal como se ven en los campos */
  const fields = () => [value('#pace-kmh'), value('#pace-min'), value('#pace-sec')];
  const note = () => textOf(el.querySelector('#pace-splits .chart-note'));
  const splitRows = () =>
    [...el.querySelectorAll('#pace-splits tbody tr')].map((r) =>
      [...r.children].map((c) => textOf(c)).join(' | '),
    );
  const favs = () => [...el.querySelectorAll('.fav-item')];
  const favNames = () => favs().map((f) => textOf(f.querySelector('.fav-name')));
  const fav = (name: string) => favs().find((f) => textOf(f.querySelector('.fav-name')) === name)!;
  const load = (name: string) => {
    fav(name).querySelector<HTMLButtonElement>('.fav-load')!.click();
    TestBed.tick();
  };

  it('starts at 5:00 /km = 12 km/h with the time for each distance', () => {
    expect(fields()).toEqual(['12', '5', '00']);
    expect(note()).toBe('5:00 /km · 12,0 km/h');
    expect(splitRows()).toEqual([
      '400 m Una vuelta de pista | 02:00',
      '1 km | 05:00',
      '5 km | 25:00',
      '8 km Running HYROX | 40:00',
      '10 km | 50:00',
      'Media maratón 21,1 km | 1:45:29',
      'Maratón 42,2 km | 3:30:59',
    ]);
  });

  it('converts km/h → min/km and min/km → km/h', () => {
    type(el, '#pace-kmh', '13');
    expect(fields()).toEqual(['13', '4', '37']);
    expect(splitRows()[1]).toBe('1 km | 04:37');

    type(el, '#pace-min', '4');
    type(el, '#pace-sec', '15');
    expect(fields()).toEqual(['14,12', '4', '15']);
    expect(note()).toBe('4:15 /km · 14,1 km/h');
  });

  it('what cannot be converted says why and empties the other side', () => {
    type(el, '#pace-sec', '75');
    expect(textOf(el.querySelector('#pace-error'))).toBe('Los segundos van de 0 a 59.');
    expect(value('#pace-kmh')).toBe('');
    expect(el.querySelector('#pace-splits table')).toBeNull();
    expect(textOf(el.querySelector('#pace-splits .run-hint'))).toContain('Escribe una velocidad');

    type(el, '#pace-sec', '30');
    expect(textOf(el.querySelector('#pace-error'))).toBe('');
    expect(value('#pace-kmh')).toBe('10,91');
  });

  it('lists the favourites from the slowest to the fastest, as written and converted', () => {
    expect(favNames()).toEqual(['Rodaje Z2', 'Cinta', 'Objetivo 10K']);
    const cinta = fav('Cinta');
    expect(textOf(cinta.querySelector('.fav-main'))).toBe('12,5 km/h');
    expect(textOf(cinta.querySelector('.fav-sub'))).toBe('4:48 /km');
    expect(cinta.querySelector('.fav-load')?.getAttribute('aria-label')).toBe(
      'Usar Cinta: 12,5 km/h = 4:48 /km',
    );
    expect(textOf(fav('Rodaje Z2').querySelector('.fav-sub'))).toBe('10,4 km/h');
  });

  it('a favourite goes to the calculator and is marked as the current one', () => {
    load('Cinta');
    expect(fields()).toEqual(['12,5', '4', '48']);
    expect(fav('Cinta').classList.contains('is-current')).toBe(true);
    expect(fav('Cinta').querySelector('.fav-load')?.getAttribute('aria-current')).toBe('true');
    expect(textOf(el.querySelector('#pace-saved'))).toBe('Guardado en favoritos como «Cinta»');
    expect(el.querySelector('#pace-save')).toBeNull();

    // Al cambiar el ritmo deja de ser ese favorito y se puede guardar otro
    type(el, '#pace-sec', '50');
    expect(fav('Cinta').classList.contains('is-current')).toBe(false);
    expect(el.querySelector('#pace-save')).not.toBeNull();
  });

  it('saves the pace of the calculator as a favourite with its name', async () => {
    type(el, '#pace-kmh', '13');
    type(el, '#pace-name', '  Tempo ');
    el.querySelector<HTMLFormElement>('#pace-save')!.requestSubmit();
    await settle();

    expect(favNames()).toEqual(['Rodaje Z2', 'Cinta', 'Tempo', 'Objetivo 10K']);
    const tempo = fav('Tempo');
    expect(textOf(tempo.querySelector('.fav-main'))).toBe('13,0 km/h');
    expect(textOf(tempo.querySelector('.fav-sub'))).toBe('4:37 /km');
    expect(tempo.classList.contains('is-current')).toBe(true);
    expect(textOf(el.querySelector('#pace-saved'))).toBe('Guardado en favoritos como «Tempo»');
  });

  it('deletes a favourite after confirming; with none left, an empty state', async () => {
    const del = fav('Cinta').querySelector<HTMLButtonElement>('.btn-danger')!;
    expect(del.getAttribute('aria-label')).toBe('Eliminar favorito Cinta');
    del.click();
    await answerConfirm(ctx.confirm, true);
    await settle();
    expect(favNames()).toEqual(['Rodaje Z2', 'Objetivo 10K']);

    await ctx.repo.deletePace('p1');
    await ctx.repo.deletePace('p3');
    await settle();
    expect(favs()).toHaveLength(0);
    expect(textOf(el.querySelector('#pace-favs .empty-state'))).toContain('Guarda los ritmos');
  });
});
