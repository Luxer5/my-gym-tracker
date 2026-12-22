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

describe('HyroxComponent', () => {
  let ctx: AppCtx;
  let el: HTMLElement;
  beforeEach(() => {
    ctx = setupApp();
  });
  afterEach(teardownApp);

  const start = async (url = '/hyrox') => {
    ({ el } = await openRoute(ctx, url));
  };
  const SKI = '/hyrox?test=SkiErg%7C1000%20m';
  const rows = () => [...el.querySelectorAll<HTMLElement>('.item-row')];
  const row = (name: string) => rows().find((r) => textOf(r.querySelector('.item-name')) === name)!;
  const names = () => rows().map((r) => textOf(r.querySelector('.item-name')));
  const open = async (name: string) => {
    row(name).click();
    await settle();
  };
  const station = () => el.querySelector<HTMLElement>('app-station-detail')!;
  const run = () => el.querySelector<HTMLElement>('app-run-test-detail')!;
  const button = (label: string) =>
    el.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
  /** Cifra grande de la ficha, tal como la oye un lector de pantalla */
  const figure = (detail: HTMLElement) =>
    textOf(detail.querySelector('.station-num .visually-hidden'));
  const facts = (detail: HTMLElement) =>
    [...detail.querySelectorAll('.facts li')].map((f) => textOf(f));
  const lanes = (parent: ParentNode) =>
    [...parent.querySelectorAll('.lane')].map((l) => rowText(l));
  const history = (detail: HTMLElement) =>
    [...detail.querySelectorAll('.history-entry')].map((h) => rowText(h));
  const table = (t: Element | null | undefined) =>
    [...(t?.querySelectorAll('tbody tr') ?? [])].map((r) =>
      [...r.children].map((c) => textOf(c)).join(' | '),
    );
  const doc = () => el.ownerDocument;
  const submit = async (form: string) => {
    doc().querySelector<HTMLFormElement>(form)!.requestSubmit();
    await settle();
  };

  describe('list', () => {
    beforeEach(() => start());

    it('stations in race order and then the run tests', () => {
      expect(textOf(el.querySelector('#hyrox-summary'))).toBe('4 tests · 3 estaciones');
      expect(
        rows().map((r) => [
          rowText(r.querySelector('.item-text')),
          rowText(r.querySelector('.item-mark')),
        ]),
      ).toEqual([
        ['SkiErg 1000 m · 25 sep 2026', '3:48 −0:13'],
        ["Farmer's Carry 24 kg/mano · 18 sep 2026", '1:35 1 test'],
        ['Wall Balls 6 kg · 10 sep 2026', '5:12 1 test'],
        ['Test VAM 6 min · 15 sep 2026', '1380 m'],
        ["Test Jim Vance 30' 30 min · 28 ago 2026", '5:52 /km'],
      ]);
      // La miniatura, solo con dos tests o más
      expect(rows().map((r) => !!r.querySelector('.spark'))).toEqual([
        true,
        false,
        false,
        true,
        true,
      ]);
    });

    it('adds a test: the form adapts to the station', async () => {
      button('Nuevo test').click();
      await settle();
      expect(doc().activeElement?.id).toBe('hx-station');
      const label = () => textOf(doc().querySelector('label[for="hx-preset"]'));
      expect(label()).toBe('Distancia (m)');
      type(doc().body, '#hx-station', 'Sled Push');
      expect(label()).toBe('Peso (kg)');
      type(doc().body, '#hx-preset', 'otro');
      type(doc().body, '#hx-custom', '90');
      type(doc().body, '#hx-min', '1');
      type(doc().body, '#hx-sec', '10');
      await submit('#hyrox-form');
      expect(doc().querySelector('#hyrox-form')).toBeNull();
      expect(ctx.status).toHaveBeenLastCalledWith('Sled Push · 1:10 guardado ✓', true);
      // En una carrera, el trineo va justo después del SkiErg; el primer test no se celebra
      expect(names().slice(0, 2)).toEqual(['SkiErg', 'Sled Push']);
      expect(rowText(row('Sled Push').querySelector('.item-text'))).toBe(
        'Sled Push 90 kg · 7 oct 2026',
      );
      expect(doc().querySelector('.party')).toBeNull();
    });

    it('a station without parameter asks for nothing; «Otro» asks for a name', async () => {
      button('Nuevo test').click();
      await settle();
      type(doc().body, '#hx-station', 'Burpee Broad Jump');
      expect(doc().querySelector('#hx-preset')).toBeNull();
      expect(doc().querySelector('#hx-custom-name')).toBeNull();
      type(doc().body, '#hx-station', 'Otro');
      expect(doc().querySelector('#hx-custom-name')).not.toBeNull();
    });
  });

  describe('station', () => {
    it('opens from its row, in the address, and goes back to the list', async () => {
      await start();
      const back = vi.spyOn(TestBed.inject(Location), 'back').mockImplementation(() => undefined);
      await open('SkiErg');
      expect(TestBed.inject(Router).url).toBe('/hyrox?test=SkiErg%7C1000%20m');
      expect(rows()).toHaveLength(0);
      expect(doc().activeElement).toBe(station().querySelector('.detail-name'));
      button('Volver a Hyrox').click();
      expect(back).toHaveBeenCalledOnce();
    });

    it('from a link, going back leads to the list with the focus on its row', async () => {
      await start(SKI);
      button('Volver a Hyrox').click();
      await settle();
      expect(TestBed.inject(Router).url).toBe('/hyrox');
      expect(doc().activeElement).toBe(row('SkiErg'));
    });

    it('best time, pace, improvement and the tests racing each other', async () => {
      await start(SKI);
      expect(textOf(station().querySelector('.detail-name'))).toBe('SkiErg');
      expect(textOf(station().querySelector('.station-caption'))).toBe('Mejor marca · 25 sep 2026');
      expect(figure(station())).toBe('3:48');
      expect(facts(station())).toEqual(['1:54 /500 m', '−0:13 desde el primer test']);
      expect(lanes(station())).toEqual(['25 sep 2026 3:48 Mejor', '14 ago 2026 4:01 +0:13']);
      // 228 s frente a 241 s: cuando llega el mejor, el otro lleva el 94,6 %
      const bars = [...station().querySelectorAll<HTMLElement>('.lane-run')];
      expect(bars.map((b) => Math.round(parseFloat(b.style.width) * 10) / 10)).toEqual([100, 94.6]);
      expect(station().querySelector('.progress')!.getAttribute('aria-label')).toBe(
        'Evolución de SkiErg 1000 m: 4:01 el 14 ago 2026, 3:48 el 25 sep 2026',
      );
    });

    it('the race can be seen again', async () => {
      await start(SKI);
      const before = station().querySelector('.lane-run');
      clickButton(station(), 'Repetir la salida');
      await settle();
      expect(station().querySelector('.lane-run')).not.toBe(before);
      expect(lanes(station())).toHaveLength(2);
    });

    it('with a single test there is nobody to race; only the ergs have a pace', async () => {
      await start();
      await open('Wall Balls');
      expect(figure(station())).toBe('5:12');
      expect(facts(station())).toEqual([]);
      expect(lanes(station())).toEqual([]);
      expect(station().textContent).toContain('Con otro test verás aquí los dos corriendo');
    });

    it('history, newest first, and removing a test', async () => {
      await start(SKI);
      clickButton(station(), 'Historial');
      await settle();
      expect(history(station())).toEqual([
        '3:48 · 1:54 /500 m 25 sep 2026',
        '4:01 · 2:01 /500 m · cansado 14 ago 2026',
      ]);
      button('Eliminar test del 25/09/2026').click();
      const req = await answerConfirm(ctx.confirm, true);
      expect(req.message).toBe('¿Eliminar el test de SkiErg (3:48)?');
      await settle();
      expect(figure(station())).toBe('4:01');
      expect(lanes(station())).toEqual([]);
    });

    it('a test is corrected from the history; moving it to another station follows it', async () => {
      await start(SKI);
      clickButton(station(), 'Historial');
      await settle();
      button('Editar test del 14/08/2026').click();
      await settle();
      expect(textOf(doc().querySelector('.modal-title'))).toBe('Editar test Hyrox');
      expect(doc().querySelector<HTMLInputElement>('#hx-note')!.value).toBe('cansado');
      type(doc().body, '#hx-min', '3');
      type(doc().body, '#hx-sec', '30');
      await submit('#hyrox-form');
      // Aunque ahora sea el mejor tiempo, es una corrección: no se celebra
      expect(doc().querySelector('app-new-mark')).toBeNull();
      expect(figure(station())).toBe('3:30');

      button('Editar test del 14/08/2026').click();
      await settle();
      type(doc().body, '#hx-station', 'RowErg');
      await submit('#hyrox-form');
      expect(textOf(station().querySelector('.detail-name'))).toBe('RowErg');
      expect(ctx.store.hyrox().map((t) => t.station)).toEqual([
        'SkiErg',
        "Farmer's Carry",
        'Wall Balls',
        'RowErg',
      ]);
    });

    it("«Farmer's Carry» opens too (the apostrophe used to break it)", async () => {
      await start();
      await open("Farmer's Carry");
      expect(textOf(station().querySelector('.detail-name'))).toBe("Farmer's Carry");
      expect(figure(station())).toBe('1:35');
    });

    it('a faster test: the form comes with the station and the record is celebrated', async () => {
      await start(SKI);
      clickButton(station(), 'Registrar test');
      await settle();
      expect(doc().activeElement?.id).toBe('hx-min');
      expect(doc().querySelector<HTMLSelectElement>('#hx-station')!.value).toBe('SkiErg');
      expect(doc().querySelector<HTMLSelectElement>('#hx-preset')!.value).toBe('1000');
      type(doc().body, '#hx-min', '3');
      type(doc().body, '#hx-sec', '30');
      await submit('#hyrox-form');

      const party = doc().querySelector('.party')!;
      expect(textOf(party.querySelector('.party-title'))).toBe('Nuevo récord');
      expect(textOf(party.querySelector('.party-num .visually-hidden'))).toBe('3:30');
      expect(rowText(party.querySelector('.party-gain'))).toBe(
        '−0:18 sobre los 3:48 del 25 sep 2026',
      );
      expect(lanes(party)).toEqual(['7 oct 2026 3:30 Mejor', '25 sep 2026 3:48 +0:18']);
      clickButton(party, 'Volver a SkiErg 1000 m');
      await settle();
      expect(doc().querySelector('.party')).toBeNull();
      expect(figure(station())).toBe('3:30');
      expect(lanes(station())).toHaveLength(3);
    });

    it('a slower test is saved without celebration', async () => {
      await start(SKI);
      clickButton(station(), 'Registrar test');
      await settle();
      type(doc().body, '#hx-min', '4');
      await submit('#hyrox-form');
      expect(doc().querySelector('#hyrox-form')).toBeNull();
      expect(doc().querySelector('.party')).toBeNull();
      expect(figure(station())).toBe('3:48');
      expect(ctx.store.hyrox().some((t) => t.totalSec === 240 && t.date === TODAY)).toBe(true);
    });
  });

  describe('run tests', () => {
    it('VAM: result, progress and zones from the latest test', async () => {
      await start('/hyrox?test=run:vam');
      expect(textOf(run().querySelector('.station-caption'))).toBe('Último test · 15 sep 2026');
      expect(figure(run())).toBe('1380');
      expect(facts(run())).toEqual(['13,8 km/h · 4:21 /km', '+60 m vs. el anterior']);
      expect(table(run().querySelector('.zone-table'))).toEqual([
        'Zona 1 | 65 % | 6:41 /km 9,0 km/h',
        'Zona 2 | 70 % | 6:13 /km 9,7 km/h',
        'Zona 3 | 85 % | 5:07 /km 11,7 km/h',
        'Zona 4 | 90 % | 4:50 /km 12,4 km/h',
        'Zona 5 | 95 % | 4:35 /km 13,1 km/h',
      ]);
      expect(lanes(run())).toEqual(['15 sep 2026 1380 m Mejor', '20 jun 2026 1320 m −60 m']);
      expect(run().querySelector('.progress')!.getAttribute('aria-label')).toBe(
        'Evolución del Test VAM: 1320 m el 20 jun 2026, 1380 m el 15 sep 2026',
      );
    });

    it("Jim Vance 30': pace and heart-rate zones", async () => {
      await start();
      await open("Test Jim Vance 30'");
      const [pace, hr] = run().querySelectorAll('.zone-table');
      expect(table(pace)).toEqual([
        'Z1 Recuperación | > 7:34 /km',
        'Z2 Aeróbica | 6:41 – 7:34 /km',
        'Z3 Tempo | 6:10 – 6:41 /km',
        'Z4 Umbral / MLSS | 5:52 – 6:10 /km',
        'Z5a Supraumbral | 5:38 – 5:52 /km',
        'Z5b Capacidad aeróbica (VO₂máx) | 5:17 – 5:38 /km',
        'Z5c Capacidad anaeróbica / neuromuscular | < 5:17 /km',
      ]);
      expect(table(hr)).toEqual([
        'Z1 Recuperación | < 143 lpm',
        'Z2 Aeróbica | 143 – 157 lpm',
        'Z3 Tempo | 157 – 167 lpm',
        'Z4 Umbral / MLSS | 167 – 174 lpm',
        'Z5a Supraumbral | 174 – 180 lpm',
        'Z5b Capacidad aeróbica (VO₂máx) | 180 – 187 lpm',
        'Z5c Capacidad anaeróbica / neuromuscular | > 187 lpm',
      ]);
      expect(lanes(run())).toEqual(['28 ago 2026 5:52 /km Mejor', '23 may 2026 6:06 /km +0:14']);
    });

    it('a new Jim Vance test without heart rate replaces the zones and is a record', async () => {
      await start('/hyrox?test=run:vance30');
      clickButton(run(), 'Registrar test');
      await settle();
      expect(textOf(doc().querySelector('.modal-title'))).toBe("Test Jim Vance 30'");
      expect(doc().activeElement?.id).toBe('rt-pace-min');
      type(doc().body, '#rt-pace-min', '5');
      type(doc().body, '#rt-pace-sec', '30');
      await submit('#run-test-form');
      expect(doc().querySelector('#run-test-form')).toBeNull();

      const party = doc().querySelector('.party')!;
      expect(rowText(party.querySelector('.party-gain'))).toBe(
        '−0:22 /km sobre los 5:52 /km del 28 ago 2026',
      );
      clickButton(party, "Volver a Test Jim Vance 30'");
      await settle();

      expect(textOf(run().querySelector('.station-caption'))).toBe('Último test · 7 oct 2026');
      expect(figure(run())).toBe('5:30');
      expect(facts(run())).toEqual(['−0:22 /km vs. el anterior']);
      expect(run().querySelectorAll('.zone-table')).toHaveLength(1);
      expect(textOf(run().querySelector('.run-hint'))).toContain('FC media');
    });

    it('a run test is corrected from the history', async () => {
      await start('/hyrox?test=run:vam');
      clickButton(run(), 'Historial');
      await settle();
      button('Editar Test VAM del 15/09/2026').click();
      await settle();
      type(doc().body, '#rt-distance', '1400');
      await submit('#run-test-form');
      expect(doc().querySelector('app-new-mark')).toBeNull();
      expect(history(run())[0]).toContain('1400 m · 14,0 km/h');
    });

    it('the protocol and the history open on demand; without tests, an invitation', async () => {
      await start('/hyrox?test=run:vam');
      expect(run().querySelector('.run-protocol')).toBeNull();
      clickButton(run(), 'Cómo se hace');
      clickButton(run(), 'Historial');
      await settle();
      expect(textOf(run().querySelector('.run-protocol'))).toContain('6 minutos');
      expect(history(run())).toEqual([
        '1380 m · 13,8 km/h · 4:21 /km · pista 15 sep 2026',
        '1320 m · 13,2 km/h · 4:33 /km 20 jun 2026',
      ]);
      for (const day of ['15/09/2026', '20/06/2026']) {
        button(`Eliminar Test VAM del ${day}`).click();
        await answerConfirm(ctx.confirm, true);
        await settle();
      }
      expect(textOf(run().querySelector('.detail-empty'))).toContain('Aún no has registrado');
      button('Volver a Hyrox').click();
      await settle();
      expect(rowText(row('Test VAM').querySelector('.item-mark'))).toBe('— Sin hacer');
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

    it('shows the first station and moves to the one just saved', async () => {
      await start();
      const current = () => textOf(el.querySelector('.item-row[aria-current="true"] .item-name'));
      expect(current()).toBe('SkiErg');
      expect(figure(station())).toBe('3:48');
      expect(button('Volver a Hyrox')).toBeNull();

      button('Nuevo test').click();
      await settle();
      type(doc().body, '#hx-station', 'Running');
      type(doc().body, '#hx-min', '4');
      await submit('#hyrox-form');
      expect(current()).toBe('Running');
      expect(textOf(station().querySelector('.detail-name'))).toBe('Running');
      expect(names()).toHaveLength(6);
    });

    it('an unknown test in the address falls back to the first one', async () => {
      await start('/hyrox?test=nada');
      expect(textOf(station().querySelector('.detail-name'))).toBe('SkiErg');
    });
  });
});
