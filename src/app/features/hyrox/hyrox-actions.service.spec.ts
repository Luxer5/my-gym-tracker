import { TestBed } from '@angular/core/testing';
import {
  AppCtx,
  TODAY,
  UNDO,
  answerConfirm,
  setupApp,
  teardownApp,
  waitForData,
} from '../../../testing/feature-harness';
import { emptyHyroxForm, emptyRunTestForm, hyroxToForm, runTestToForm } from '../../domain/forms';
import { HyroxActions } from './hyrox-actions.service';

describe('HyroxActions', () => {
  let ctx: AppCtx;
  let svc: HyroxActions;
  beforeEach(async () => {
    ctx = setupApp();
    await waitForData(ctx.store);
    svc = TestBed.inject(HyroxActions);
  });
  afterEach(teardownApp);

  it('validates before writing', async () => {
    const add = vi.spyOn(ctx.repo, 'addHyrox');
    expect(await svc.addTest({ ...emptyHyroxForm(), sec: '75' })).toBe(false);
    expect(ctx.alert).toHaveBeenCalledWith('Los segundos van de 0 a 59.');
    expect(add).not.toHaveBeenCalled();
  });

  it('saves a test', async () => {
    const add = vi.spyOn(ctx.repo, 'addHyrox');
    const ok = await svc.addTest({
      ...emptyHyroxForm(),
      station: 'RowErg',
      preset: '2000',
      min: '7',
      sec: '5',
    });
    expect(ok).toBe(true);
    expect(add).toHaveBeenCalledWith({
      station: 'RowErg',
      param: 2000,
      totalSec: 425,
      date: TODAY,
      note: '',
    });
    expect(ctx.status).toHaveBeenLastCalledWith('RowErg · 7:05 guardado ✓', true);
  });

  it('deletes after confirming', async () => {
    const del = vi.spyOn(ctx.repo, 'deleteHyrox');
    const p = svc.deleteTest('h1');
    const req = await answerConfirm(ctx.confirm, true);
    expect(await p).toBe(true);
    expect(req.message).toBe('¿Eliminar el test de SkiErg (3:48)?');
    expect(del).toHaveBeenCalledWith('h1');
    expect(ctx.status).toHaveBeenLastCalledWith('Test eliminado', true, UNDO);
  });

  it('corrects a test; without changes it writes nothing', async () => {
    const upd = vi.spyOn(ctx.repo, 'updateHyrox');
    const form = hyroxToForm(ctx.store.hyrox().find((t) => t.id === 'h1')!);
    expect(await svc.updateTest('h1', form)).toBe(true);
    expect(await svc.updateTest('h1', { ...form, sec: '75' })).toBe(false);
    expect(await svc.updateTest('nope', form)).toBe(false);
    expect(upd).not.toHaveBeenCalled();

    expect(await svc.updateTest('h1', { ...form, sec: '50', date: '2026-09-24' })).toBe(true);
    expect(upd).toHaveBeenCalledWith('h1', {
      station: 'SkiErg',
      param: 1000,
      totalSec: 230,
      date: '2026-09-24',
      note: '',
    });
    expect(ctx.status).toHaveBeenLastCalledWith('Test corregido ✓', true);
  });

  it('corrects a run test', async () => {
    const upd = vi.spyOn(ctx.repo, 'updateRunTest');
    const form = runTestToForm(ctx.store.runTests().find((t) => t.id === 't3')!);
    expect(await svc.updateRunTest('t3', form)).toBe(true);
    expect(upd).not.toHaveBeenCalled();
    expect(await svc.updateRunTest('t3', { ...form, power: '280' })).toBe(true);
    expect(upd.mock.lastCall).toEqual([
      't3',
      expect.objectContaining({ kind: 'vance30', paceSec: 352, lthr: 176, powerW: 280 }),
    ]);
  });

  it('saves a VAM test and validates a Jim Vance one before writing', async () => {
    const add = vi.spyOn(ctx.repo, 'addRunTest');
    expect(await svc.addRunTest({ ...emptyRunTestForm('vam'), distance: '1450' })).toBe(true);
    expect(add).toHaveBeenCalledWith({
      kind: 'vam',
      distanceM: 1450,
      paceSec: null,
      lthr: null,
      powerW: null,
      date: TODAY,
      note: '',
    });
    expect(ctx.status).toHaveBeenLastCalledWith('Test VAM · 1450 m guardado ✓', true);

    add.mockClear();
    expect(await svc.addRunTest(emptyRunTestForm('vance30'))).toBe(false);
    expect(ctx.alert).toHaveBeenCalledWith('Introduce el ritmo medio por km.');
    expect(add).not.toHaveBeenCalled();
  });

  it('deletes a run test after confirming', async () => {
    const del = vi.spyOn(ctx.repo, 'deleteRunTest');
    const p = svc.deleteRunTest('t3');
    const req = await answerConfirm(ctx.confirm, true);
    expect(await p).toBe(true);
    expect(req.message).toBe("¿Eliminar el Test Jim Vance 30' del 28/08/2026 (5:52 /km)?");
    expect(del).toHaveBeenCalledWith('t3');
    expect(await svc.deleteRunTest('nope')).toBe(false);
  });

  it('cancelling keeps it; unknown ids are ignored', async () => {
    const del = vi.spyOn(ctx.repo, 'deleteHyrox');
    const p = svc.deleteTest('h1');
    await answerConfirm(ctx.confirm, false);
    expect(await p).toBe(false);
    expect(await svc.deleteTest('nope')).toBe(false);
    expect(del).not.toHaveBeenCalled();
  });
});
