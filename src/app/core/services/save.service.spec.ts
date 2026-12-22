import { TestBed } from '@angular/core/testing';
import { NotifyService, ToastAction } from './notify.service';
import { SaveService, UNSENT } from './save.service';
import { SyncService } from './sync.service';

describe('SaveService', () => {
  let saver: SaveService;
  let notify: NotifyService;
  beforeEach(() => {
    saver = TestBed.inject(SaveService);
    notify = TestBed.inject(NotifyService);
    vi.spyOn(notify, 'status');
    vi.spyOn(notify, 'alert');
  });
  afterEach(() => vi.restoreAllMocks());

  const status = () => vi.mocked(notify.status).mock;
  const lastAction = () => status().lastCall![2] as ToastAction;
  const never = new Promise<void>(() => undefined);

  it('tells how it went', async () => {
    expect(await saver.run('Guardado ✓', async () => undefined)).toBe(true);
    expect(status().calls).toEqual([['Guardando…'], ['Guardado ✓', true]]);

    const failed = await saver.run('Guardado ✓', () => Promise.reject(new Error('sin permiso')));
    expect(failed).toBe(false);
    expect(notify.alert).toHaveBeenCalledWith('Error: sin permiso');
    expect(notify.status).toHaveBeenLastCalledWith('');
  });

  it('says so when the change is still on this device only', async () => {
    TestBed.inject(SyncService).track(never);
    await saver.run('Guardado ✓', async () => undefined);
    expect(notify.status).toHaveBeenLastCalledWith(`Guardado ✓ ${UNSENT}`, true);
    await saver.remove('Test eliminado', async () => async () => undefined);
    expect(status().lastCall![0]).toBe(`Test eliminado. ${UNSENT}`);
  });

  it('a removal can be undone from its message', async () => {
    const restore = vi.fn(async () => undefined);
    expect(await saver.remove('Test eliminado', async () => restore)).toBe(true);
    expect(status().lastCall!.slice(0, 2)).toEqual(['Test eliminado', true]);
    expect(lastAction().label).toBe('Deshacer');
    expect(restore).not.toHaveBeenCalled();

    lastAction().run();
    await vi.waitFor(() => expect(notify.status).toHaveBeenLastCalledWith('Recuperado ✓', true));
    expect(restore).toHaveBeenCalledOnce();
  });

  it('a removal that fails offers nothing to undo', async () => {
    const failed = await saver.remove('Test eliminado', () => Promise.reject(new Error('no')));
    expect(failed).toBe(false);
    expect(notify.status).toHaveBeenLastCalledWith('');
  });
});
