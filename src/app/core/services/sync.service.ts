import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { NotifyService } from './notify.service';

/** Con poca cobertura no se espera más al servidor: el cambio ya está guardado en el dispositivo */
export const SLOW_MS = 4000;

/**
 * Conexión y cambios por subir. Firestore guarda primero en el dispositivo y sube después, pero su
 * promesa no termina hasta que responde el servidor: aquí se decide hasta cuándo se espera.
 */
@Injectable({ providedIn: 'root' })
export class SyncService {
  private readonly notify = inject(NotifyService);
  private readonly window = inject(DOCUMENT).defaultView!;

  readonly online = signal(this.window.navigator.onLine !== false);
  private readonly unsent = signal(0);
  /** Hay cambios guardados en este dispositivo que el servidor aún no ha confirmado */
  readonly pending = computed(() => this.unsent() > 0);

  constructor() {
    const update = () => this.online.set(this.window.navigator.onLine !== false);
    this.window.addEventListener('online', update);
    this.window.addEventListener('offline', update);
    inject(DestroyRef).onDestroy(() => {
      this.window.removeEventListener('online', update);
      this.window.removeEventListener('offline', update);
    });
  }

  /** Cuenta un cambio como pendiente hasta que termine */
  track(write: Promise<unknown>): void {
    this.unsent.update((n) => n + 1);
    const done = () => this.unsent.update((n) => n - 1);
    write.then(done, done);
  }

  /**
   * Espera a que el servidor confirme una escritura; sin conexión (o si tarda) sigue adelante, que
   * se subirá sola. Si el servidor la rechaza después, se avisa.
   */
  async settle(write: Promise<unknown>): Promise<void> {
    this.track(write);
    let left = false;
    write.catch((e: unknown) => {
      if (left) this.notify.alert('Un cambio no se pudo subir: ' + (e as Error).message);
    });
    const giveUp = this.offlineOrSlow();
    try {
      await Promise.race([write, giveUp.promise.then(() => (left = true))]);
    } finally {
      giveUp.cancel();
    }
  }

  /** Termina al volver la conexión (o ya, si la hay) */
  whenOnline(): Promise<void> {
    if (this.online()) return Promise.resolve();
    return new Promise((resolve) =>
      this.window.addEventListener('online', () => resolve(), { once: true }),
    );
  }

  private offlineOrSlow(): { promise: Promise<void>; cancel: () => void } {
    if (!this.online()) return { promise: Promise.resolve(), cancel: () => undefined };
    let stop = () => undefined as void;
    const promise = new Promise<void>((resolve) => {
      const go = () => resolve();
      const timer = setTimeout(go, SLOW_MS);
      this.window.addEventListener('offline', go, { once: true });
      stop = () => {
        clearTimeout(timer);
        this.window.removeEventListener('offline', go);
      };
    });
    return { promise, cancel: () => stop() };
  }
}
