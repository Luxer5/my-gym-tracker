import { TestBed } from '@angular/core/testing';
import { SwUpdate } from '@angular/service-worker';
import { Subject } from 'rxjs';
import { AppUpdateService } from './app-update.service';
import { NotifyService } from './notify.service';

describe('AppUpdateService', () => {
  const setup = (isEnabled: boolean) => {
    const sw = {
      isEnabled,
      versionUpdates: new Subject<{ type: string }>(),
      unrecoverable: new Subject<{ reason: string }>(),
      checkForUpdate: vi.fn(async () => false),
    };
    TestBed.configureTestingModule({ providers: [{ provide: SwUpdate, useValue: sw }] });
    TestBed.inject(AppUpdateService).start();
    return { sw, toasts: TestBed.inject(NotifyService).toasts };
  };
  const comeBack = () => document.dispatchEvent(new Event('visibilitychange'));

  it('offers the new version only when it is already downloaded', () => {
    const { sw, toasts } = setup(true);
    sw.versionUpdates.next({ type: 'VERSION_DETECTED' });
    expect(toasts()).toEqual([]);
    sw.versionUpdates.next({ type: 'VERSION_READY' });
    expect(toasts()).toMatchObject([
      { msg: 'Hay una versión nueva de GYM LOG', action: { label: 'Actualizar' } },
    ]);
  });

  it('asks to load again when the stored copy is broken', () => {
    const { sw, toasts } = setup(true);
    sw.unrecoverable.next({ reason: 'hash' });
    expect(toasts()).toMatchObject([{ msg: 'Hay que volver a cargar GYM LOG' }]);
  });

  it('looks for a new version when coming back to the app; offline it does not matter', () => {
    const { sw } = setup(true);
    sw.checkForUpdate.mockRejectedValueOnce(new Error('sin red'));
    comeBack();
    comeBack();
    expect(sw.checkForUpdate).toHaveBeenCalledTimes(2);
  });

  it('does nothing without a service worker (development)', () => {
    const { sw } = setup(false);
    comeBack();
    expect(sw.checkForUpdate).not.toHaveBeenCalled();
    expect(sw.versionUpdates.observed).toBe(false);
  });
});
