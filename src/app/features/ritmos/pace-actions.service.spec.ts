import { TestBed } from '@angular/core/testing';
import {
  AppCtx,
  NOW,
  answerConfirm,
  setupApp,
  teardownApp,
  UNDO,
  waitForData,
} from '../../../testing/feature-harness';
import { defaultPaceForm, editPaceForm, paceToForm } from '../../domain/forms';
import { PaceActions } from './pace-actions.service';

describe('PaceActions', () => {
  let ctx: AppCtx;
  let svc: PaceActions;
  beforeEach(async () => {
    ctx = setupApp();
    await waitForData(ctx.store);
    svc = TestBed.inject(PaceActions);
  });
  afterEach(teardownApp);

  it('validates before writing', async () => {
    const add = vi.spyOn(ctx.repo, 'addPace');
    expect(await svc.addFavorite(editPaceForm(defaultPaceForm(), { kmh: '45' }), '')).toBe(false);
    expect(ctx.alert).toHaveBeenCalledWith('La velocidad va de 2 a 40 km/h.');
    expect(add).not.toHaveBeenCalled();
  });

  it('saves the pace in the unit it was written in', async () => {
    const add = vi.spyOn(ctx.repo, 'addPace');
    const form = editPaceForm(defaultPaceForm(), { kmh: '13' });
    expect(await svc.addFavorite(form, ' Tempo ')).toBe(true);
    expect(add).toHaveBeenCalledWith({
      name: 'Tempo',
      unit: 'kmh',
      paceSec: 3600 / 13,
      createdAt: NOW.toISOString(),
    });
    expect(ctx.status).toHaveBeenLastCalledWith(
      '13,0 km/h = 4:37 /km guardado en favoritos ✓',
      true,
    );
  });

  it('does not save the same pace twice, whatever the unit', async () => {
    const add = vi.spyOn(ctx.repo, 'addPace');
    // 4:48 /km es lo mismo que «Cinta» (12,5 km/h)
    expect(await svc.addFavorite(paceToForm('minkm', 288), '')).toBe(false);
    expect(ctx.alert).toHaveBeenCalledWith('Ese ritmo ya está en favoritos («Cinta»).');
    expect(add).not.toHaveBeenCalled();
  });

  it('deletes after confirming; cancelling keeps it; unknown ids are ignored', async () => {
    const del = vi.spyOn(ctx.repo, 'deletePace');
    let p = svc.deleteFavorite('p2');
    await answerConfirm(ctx.confirm, false);
    expect(await p).toBe(false);
    expect(del).not.toHaveBeenCalled();

    p = svc.deleteFavorite('p2');
    const req = await answerConfirm(ctx.confirm, true);
    expect(await p).toBe(true);
    expect(req.message).toBe('¿Eliminar «Cinta» (12,5 km/h) de tus favoritos?');
    expect(del).toHaveBeenCalledWith('p2');
    expect(ctx.status).toHaveBeenLastCalledWith('Favorito eliminado', true, UNDO);
    expect(await svc.deleteFavorite('nope')).toBe(false);
  });
});
