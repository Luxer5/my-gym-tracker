import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import {
  AppCtx,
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
import { PASTE_DESKTOP } from '../../../testing/race-paste';
import { parsedToForm } from '../../domain/race-forms';
import { parseRaceText } from '../../domain/race-import';
import { RaceActions } from './race-actions.service';

describe('RaceDetailComponent', () => {
  let ctx: AppCtx;
  let el: HTMLElement;
  let harness: RouterTestingHarness;
  beforeEach(async () => {
    ctx = setupApp();
    ({ el, harness } = await openRoute(ctx, '/carreras/c2'));
  });
  afterEach(teardownApp);

  /** Datos de la carrera de Valencia, para guardar otra parecida (sin su id) */
  const valencia = () => {
    const { id: _, ...data } = ctx.store.race('c1')!;
    return data;
  };

  const texts = (selector: string) => [...el.querySelectorAll(selector)].map((e) => textOf(e));
  const total = () => rowText(el.querySelector('#race-splits-table .row-total'));

  it('header, official time, ranks and the change with the previous race', () => {
    expect(textOf(el.querySelector('h1'))).toBe('HYROX Madrid');
    expect(textOf(el.querySelector('#race-sub'))).toBe(
      '18 abr 2026 · HYROX Men · 30-34 · Atleta Demo',
    );
    expect(textOf(el.querySelector('#race-total'))).toBe('1:21:15');
    expect(textOf(el.querySelector('#race-delta'))).toBe('6:05 más rápido que Valencia');
    expect([...el.querySelectorAll('#race-facts > div')].slice(1).map((d) => rowText(d))).toEqual([
      'Puesto en la división 604',
      'En tu grupo de edad 101',
    ]);
    expect(el.querySelector('#race-delta')!.classList).toContain('delta-good');
    expect(el.ownerDocument.title).toBe('Carrera · GYM LOG');
  });

  it('where the time goes', () => {
    expect([...el.querySelectorAll('#race-breakdown .block')].map((b) => rowText(b))).toEqual([
      'Running 38:53 4:52 /km · 48 % del total −2:02',
      'Estaciones 35:44 44 % del total −3:09',
      'Roxzone 6:38 8 % del total −0:54',
    ]);
  });

  it('charts, each with its description', () => {
    const labels = [...el.querySelectorAll('canvas')].map((c) => c.ariaLabel);
    expect(labels).toEqual([
      'Tiempo de cada kilómetro: el mejor, 4:22 en el kilómetro 1; el peor, 5:12 en el kilómetro 7',
      'Ventaja acumulada tramo a tramo sobre HYROX Valencia',
      'Diferencia de tiempo con HYROX Valencia en cada tramo',
    ]);
  });

  it('insights', () => {
    const items = texts('#race-insights li');
    expect(items[0]).toBe('Corriste 38:53 (48 % del total) a una media de 4:52 /km.');
    expect(items).toHaveLength(5);
  });

  it('race versus training: the SkiErg 1000 m test of the Hyrox tab', () => {
    const row = rowText(el.querySelector('#race-training tbody tr'));
    expect(row).toBe('SkiErg 1000 m 4:22 3:48 25 sep 2026 +0:34');
  });

  it('choosing another race changes the whole page; «Sin comparar» leaves it alone', async () => {
    expect(total()).toBe('Total 1:21:15 1:27:20 −6:05');
    // Una tercera carrera para poder elegir
    await ctx.repo.addRace({
      ...valencia(),
      event: 'HYROX Bilbao',
      date: '2026-06-01',
      totalSec: 4700,
      createdAt: '2026-06-02T00:00:00.000Z',
    });
    await settle();
    const bilbao = ctx.store.races().find((r) => r.event === 'HYROX Bilbao')!;
    type(el, '#compare-with', bilbao.id);
    await settle();
    expect(total()).toBe('Total 1:21:15 1:18:20 +2:55');
    expect(textOf(el.querySelector('#race-delta'))).toBe('2:55 más lento que Bilbao');
    expect(el.querySelector('#race-delta')!.classList).toContain('delta-bad');

    type(el, '#compare-with', '');
    await settle();
    expect(total()).toBe('Total 1:21:15');
    for (const id of ['race-delta', 'race-gap', 'race-compare'])
      expect(el.querySelector(`#${id}`)).toBeNull();
    expect(el.querySelector('#race-laps canvas')).not.toBeNull();
  });

  it('the race chosen to compare with stays when another one is saved', async () => {
    type(el, '#compare-with', '');
    await settle();
    expect(total()).toBe('Total 1:21:15');
    await ctx.repo.addRace({ ...valencia(), event: 'HYROX Bilbao', date: '2025-01-12' });
    await settle();
    expect(ctx.store.races()).toHaveLength(3);
    expect(total()).toBe('Total 1:21:15');

    // En otra carrera se vuelve a comparar con la anterior
    await harness.navigateByUrl('/carreras/c1');
    await settle();
    el = harness.routeNativeElement as HTMLElement;
    expect(textOf(el.querySelector('#race-delta'))).toContain('Bilbao');
  });

  it('a race just saved with the best time is celebrated once', async () => {
    const actions = TestBed.inject(RaceActions);
    const id = await actions.save(parsedToForm(parseRaceText(PASTE_DESKTOP)));
    await harness.navigateByUrl(`/carreras/${id}`);
    await settle();
    el = harness.routeNativeElement as HTMLElement;
    const party = el.querySelector('.party')!;
    expect(textOf(party.querySelector('.party-title'))).toBe('Nueva marca');
    expect(textOf(party.querySelector('.party-num .visually-hidden'))).toBe('1:19:25');
    expect(rowText(party.querySelector('.party-gain'))).toBe(
      '−1:50 sobre los 1:21:15 de HYROX Madrid, 18 abr 2026',
    );
    clickButton(party, 'Ver la carrera');
    await settle();
    expect(el.querySelector('.party')).toBeNull();
    expect(actions.record()).toBeNull();
    expect(textOf(el.querySelector('h1'))).toBe('HYROX Barcelona');
  });

  it('deleting asks first and goes back to the list', async () => {
    el.querySelector<HTMLButtonElement>('[aria-label="Eliminar carrera"]')!.click();
    await answerConfirm(ctx.confirm, true);
    await settle();
    expect(ctx.store.race('c2')).toBeUndefined();
    expect(TestBed.inject(Router).url).toBe('/carreras');
  });

  describe('correcting it', () => {
    const page = () => harness.routeNativeElement as HTMLElement;
    const field = (id: string) => page().querySelector<HTMLInputElement>(id)!;
    const submit = async () => {
      page().querySelector<HTMLFormElement>('#race-form')!.requestSubmit();
      await settle();
    };
    beforeEach(async () => {
      expect(el.querySelector('[aria-label="Editar carrera"]')!.getAttribute('href')).toBe(
        '/carreras/c2/editar',
      );
      await harness.navigateByUrl('/carreras/c2/editar');
      await settle();
    });

    it('the form comes filled in and saving goes back to the race', async () => {
      expect(field('#race-event').value).toBe('HYROX Madrid');
      expect(field('#race-total').value).toBe('1:21:15');
      type(page(), '#race-event', 'HYROX Madrid II');
      type(page(), '#race-rank', '600');
      await submit();
      expect(TestBed.inject(Router).url).toBe('/carreras/c2');
      expect(textOf(page().querySelector('h1'))).toBe('HYROX Madrid II');
      expect(ctx.store.race('c2')!.rankOverall).toBe(600);
    });

    it('what is being written stays when the data arrives again', async () => {
      type(page(), '#race-event', 'HYROX Madrid II');
      await ctx.repo.addRace(valencia());
      await settle();
      expect(field('#race-event').value).toBe('HYROX Madrid II');
    });

    it('a mistake is explained and nothing is saved', async () => {
      type(page(), '#race-total', '0:30:00');
      await submit();
      expect(ctx.alert).toHaveBeenCalled();
      expect(TestBed.inject(Router).url).toBe('/carreras/c2/editar');
      expect(ctx.store.race('c2')!.totalSec).toBe(4875);
    });

    it('a race that is not there', async () => {
      await harness.navigateByUrl('/carreras/nope/editar');
      await settle();
      expect(textOf(page().querySelector('.empty-state'))).toContain('ya no existe');
    });
  });

  it('unknown race', async () => {
    await harness.navigateByUrl('/carreras/nope');
    await settle();
    const other = harness.routeNativeElement as HTMLElement;
    expect(textOf(other.querySelector('.empty-state'))).toContain('No encuentro esta carrera');
  });
});
