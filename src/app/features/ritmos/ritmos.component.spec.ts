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
  const note = () => textOf(el.querySelector('#pace-both'));
  const splitRows = () =>
    [...el.querySelectorAll('#pace-splits tbody tr')].map((r) =>
      [...r.children].map((c) => textOf(c)).join(' | '),
    );
  const favs = () => [...el.querySelectorAll('.fav-item')];
  const favNames = () => favs().map((f) => textOf(f.querySelector('.item-name')));
  const fav = (name: string) => favs().find((f) => textOf(f.querySelector('.item-name')) === name)!;
  /** Cifra tal como se escribió, con su unidad, y la conversión */
  const favValues = (name: string) =>
    ['.item-val', '.item-tag', '.item-sub'].map((s) => textOf(fav(name).querySelector(s)));
  const load = (name: string) => {
    fav(name).querySelector<HTMLButtonElement>('.fav-load')!.click();
    TestBed.tick();
  };
  const preset = (kmh: number) =>
    [...el.querySelectorAll<HTMLButtonElement>('.preset')].find((b) =>
      textOf(b).startsWith(`${kmh} km/h`),
    )!;
  const range = () => el.querySelector<HTMLInputElement>('.ruler-range')!;

  it('starts at 5:00 /km = 12 km/h with the time for each distance', () => {
    expect(fields()).toEqual(['12', '5', '00']);
    expect(note()).toBe('5:00 /km · 12,0 km/h');
    expect(splitRows()).toEqual([
      '400 m Una vuelta de pista | 2:00',
      '1 km | 5:00',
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
    expect(splitRows()[1]).toBe('1 km | 4:37');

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
    expect(textOf(el.querySelector('#pace-hint'))).toContain('Escribe una velocidad');

    type(el, '#pace-sec', '30');
    expect(textOf(el.querySelector('#pace-error'))).toBe('');
    expect(value('#pace-kmh')).toBe('10,91');
  });

  it('the ruler writes the speed: a usual one with a tap, or every half km/h', () => {
    expect([...preset(12).children].map((c) => textOf(c))).toEqual(['12 km/h', '5:00 /km']);
    expect(preset(12).getAttribute('aria-pressed')).toBe('true');
    expect(range().value).toBe('12');

    preset(15).click();
    TestBed.tick();
    expect(fields()).toEqual(['15', '4', '00']);
    expect(preset(15).getAttribute('aria-pressed')).toBe('true');
    expect(preset(12).getAttribute('aria-pressed')).toBe('false');

    type(el, '.ruler-range', '12.5');
    expect(fields()).toEqual(['12,5', '4', '48']);
    expect(range().getAttribute('aria-valuetext')).toBe('12,5 km/h, 4:48 /km');
  });

  it('the ruler follows what is written, up to its ends, and rests without a pace', () => {
    type(el, '#pace-kmh', '13,2');
    expect(range().value).toBe('13');
    type(el, '#pace-kmh', '24');
    expect(range().value).toBe('20');
    expect(fields()).toEqual(['24', '2', '30']);

    type(el, '#pace-kmh', '');
    expect(el.querySelector('.ruler')?.classList.contains('is-empty')).toBe(true);
    expect(el.querySelectorAll('.ruler-ticks .on')).toHaveLength(0);
    expect(range().getAttribute('aria-valuetext')).toBe('Sin velocidad');
  });

  it('runs a lap of the track at that pace, 20 times faster than the real one', () => {
    const track = () => el.querySelector<HTMLElement>('.track')!;
    expect(textOf(track().querySelector('strong'))).toBe('2:00');
    expect(track().style.getPropertyValue('--lap')).toBe('6s');

    // Con otro ritmo sale otra vez de la meta: el rastro es un trazado nuevo
    const trail = el.querySelector('.track-trail');
    type(el, '#pace-kmh', '15');
    expect(textOf(track().querySelector('strong'))).toBe('1:36');
    expect(track().style.getPropertyValue('--lap')).toBe('4.8s');
    expect(el.querySelector('.track-trail')).not.toBe(trail);
  });

  it('lists the favourites from the slowest to the fastest, as written and converted', () => {
    expect(favNames()).toEqual(['Rodaje Z2', 'Cinta', 'Objetivo 10K']);
    expect(favValues('Cinta')).toEqual(['12,5', 'km/h', '4:48 /km']);
    expect(fav('Cinta').querySelector('.fav-load')?.getAttribute('aria-label')).toBe(
      'Usar Cinta: 12,5 km/h = 4:48 /km',
    );
    expect(favValues('Rodaje Z2')).toEqual(['5:45', '/km', '10,4 km/h']);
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
    expect(favValues('Tempo')).toEqual(['13,0', 'km/h', '4:37 /km']);
    expect(fav('Tempo').classList.contains('is-current')).toBe(true);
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
