import { TestBed } from '@angular/core/testing';
import { NotifyService } from './notify.service';
import { SLOW_MS, SyncService } from './sync.service';

/** Una escritura que termina (o falla) cuando se le dice */
function deferred() {
  let resolve!: () => void;
  let reject!: (e: Error) => void;
  const promise = new Promise<void>((ok, ko) => ([resolve, reject] = [ok, ko]));
  return { promise, resolve, reject };
}

const connection = (on: boolean) => {
  vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(on);
  window.dispatchEvent(new Event(on ? 'online' : 'offline'));
};
const flush = () => vi.advanceTimersByTimeAsync(0);

/** Cómo va una espera, sin bloquear la prueba */
const watch = (p: Promise<void>) => {
  const state = { done: false, error: null as Error | null };
  p.then(
    () => (state.done = true),
    (e) => (state.error = e),
  );
  return state;
};

describe('SyncService', () => {
  let sync: SyncService;
  const alerts = () =>
    TestBed.inject(NotifyService)
      .toasts()
      .map((t) => t.msg);
  beforeEach(() => {
    vi.useFakeTimers();
    sync = TestBed.inject(SyncService);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('with a connection it waits for the server', async () => {
    const write = deferred();
    const state = watch(sync.settle(write.promise));
    await flush();
    expect(state.done).toBe(false);
    expect(sync.pending()).toBe(true);
    write.resolve();
    await flush();
    expect(state.done).toBe(true);
    expect(sync.pending()).toBe(false);
  });

  it('an error of the server reaches whoever is saving', async () => {
    const write = deferred();
    const state = watch(sync.settle(write.promise));
    write.reject(new Error('sin permiso'));
    await flush();
    expect(state.error?.message).toBe('sin permiso');
    expect(sync.pending()).toBe(false);
    expect(alerts()).toEqual([]);
  });

  it('offline it does not wait; the change stays pending until it is uploaded', async () => {
    connection(false);
    expect(sync.online()).toBe(false);
    const write = deferred();
    const state = watch(sync.settle(write.promise));
    await flush();
    expect(state.done).toBe(true);
    expect(sync.pending()).toBe(true);
    connection(true);
    write.resolve();
    await flush();
    expect(sync.pending()).toBe(false);
  });

  it('with a poor signal it gives up waiting; so does it if the connection drops', async () => {
    const slow = watch(sync.settle(deferred().promise));
    await vi.advanceTimersByTimeAsync(SLOW_MS - 1);
    expect(slow.done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(slow.done).toBe(true);

    const dropped = watch(sync.settle(deferred().promise));
    await flush();
    connection(false);
    await flush();
    expect(dropped.done).toBe(true);
  });

  it('warns if the server rejects a change nobody is waiting for any more', async () => {
    connection(false);
    const write = deferred();
    await sync.settle(write.promise);
    write.reject(new Error('sin permiso'));
    await flush();
    expect(alerts()).toEqual(['Un cambio no se pudo subir: sin permiso']);
    expect(sync.pending()).toBe(false);
  });

  it('whenOnline: at once with a connection, on its return without it', async () => {
    const now = watch(sync.whenOnline());
    await flush();
    expect(now.done).toBe(true);
    connection(false);
    const later = watch(sync.whenOnline());
    await flush();
    expect(later.done).toBe(false);
    connection(true);
    await flush();
    expect(later.done).toBe(true);
  });
});
