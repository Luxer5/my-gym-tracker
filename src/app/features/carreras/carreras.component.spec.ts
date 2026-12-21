import {
  AppCtx,
  openRoute,
  rowText,
  settle,
  setupApp,
  teardownApp,
  textOf,
} from '../../../testing/feature-harness';

describe('CarrerasComponent', () => {
  let ctx: AppCtx;
  let el: HTMLElement;
  beforeEach(async () => {
    ctx = setupApp();
    ({ el } = await openRoute(ctx, '/carreras'));
  });
  afterEach(teardownApp);

  const rows = () => [...el.querySelectorAll<HTMLAnchorElement>('.race-row')];
  const texts = (selector: string) => [...el.querySelectorAll(selector)].map((e) => textOf(e));

  it('the best time stands out, with its race and what it improves', () => {
    expect(textOf(el.querySelector('#races-summary'))).toBe(
      '2 carreras con tu resultado oficial de HYROX',
    );
    expect(textOf(el.querySelector('#races-best .station-caption'))).toBe(
      'Mejor marca · HYROX Madrid',
    );
    expect(textOf(el.querySelector('#races-best .station-num [aria-hidden]'))).toBe('1:21:15');
    expect(texts('#races-best .facts li')).toEqual([
      '18 abr 2026',
      'HYROX Men',
      '−6:05 desde la primera',
    ]);
    expect(el.querySelector('#races-evolution [role="img"]')!.ariaLabel).toContain(
      'Evolución del tiempo oficial en HYROX Men',
    );
  });

  it('says where the improvement comes from', () => {
    expect([...el.querySelectorAll('#races-gains .block')].map((b) => rowText(b))).toEqual([
      'Running −2:02 de 40:55 en Valencia a 38:53',
      'Estaciones −3:09 de 38:53 en Valencia a 35:44',
      'Roxzone −0:54 de 7:32 en Valencia a 6:38',
    ]);
  });

  it('one row per race, newest first: time, ranks, PB, silhouette and the change', () => {
    const [madrid, valencia] = rows();
    expect(rows()).toHaveLength(2);
    expect(textOf(madrid.querySelector('.item-name'))).toBe('HYROX Madrid PB');
    expect([...madrid.querySelectorAll('.item-sub')].map((s) => textOf(s))).toEqual([
      '18 abr 2026 · HYROX Men',
      'Puesto 604 · 101 en 30-34',
    ]);
    expect(rowText(madrid.querySelector('.item-mark'))).toBe('1:21:15 −6:05 vs. la anterior');
    expect(madrid.querySelectorAll('.shape rect')).toHaveLength(16);
    expect(madrid.querySelector('.shape--best')).not.toBeNull();
    expect(madrid.getAttribute('href')).toBe('/carreras/c2');

    expect(valencia.querySelector('.pb-badge')).toBeNull();
    expect(valencia.querySelector('.shape--best')).toBeNull();
    expect(rowText(valencia.querySelector('.item-mark'))).toBe('1:27:20 Primera carrera');
  });

  it('with a single race there is nothing to compare yet', async () => {
    await ctx.repo.deleteRace('c1');
    await settle();
    expect(textOf(el.querySelector('#races-summary'))).toBe(
      '1 carrera con tu resultado oficial de HYROX',
    );
    expect(textOf(el.querySelector('#races-evolution'))).toContain('Con otra carrera de HYROX Men');
    expect(el.querySelector('#races-gains')).toBeNull();
  });

  it('empty state when there are no races', async () => {
    await ctx.repo.deleteRace('c1');
    await ctx.repo.deleteRace('c2');
    await settle();
    expect(rows()).toHaveLength(0);
    expect(el.querySelector('#races-best')).toBeNull();
    expect(textOf(el.querySelector('.empty-state'))).toContain(
      'Aún no has importado ninguna carrera',
    );
    expect(el.querySelector('a[href="/carreras/importar"]')).not.toBeNull();
    expect(el.querySelector('a[href="/carreras/estimador"]')).toBeNull();
  });
});
