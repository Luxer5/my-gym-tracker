import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SwUpdate } from '@angular/service-worker';
import { filter } from 'rxjs';
import { NotifyService } from './notify.service';

/**
 * Versiones nuevas de la web. La app se abre siempre con la copia guardada en el dispositivo; si
 * hay otra publicada se descarga de fondo y se ofrece pasar a ella (si no, entra al abrirla de
 * nuevo).
 */
@Injectable({ providedIn: 'root' })
export class AppUpdateService {
  private readonly updates = inject(SwUpdate, { optional: true });
  private readonly notify = inject(NotifyService);
  private readonly doc = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  start(): void {
    const sw = this.updates;
    if (!sw?.isEnabled) return;
    sw.versionUpdates
      .pipe(
        filter((e) => e.type === 'VERSION_READY'),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.offer('Hay una versión nueva de GYM LOG', 'Actualizar'));
    // La copia guardada está incompleta (el navegador ha borrado parte): hay que bajarla otra vez
    sw.unrecoverable
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.offer('Hay que volver a cargar GYM LOG', 'Cargar'));

    // Instalada en el móvil puede pasar días abierta: se mira también al volver a ella
    const check = () => {
      if (this.doc.visibilityState === 'visible') sw.checkForUpdate().catch(() => undefined);
    };
    this.doc.addEventListener('visibilitychange', check);
    this.destroyRef.onDestroy(() => this.doc.removeEventListener('visibilitychange', check));
  }

  private offer(msg: string, label: string): void {
    this.notify.toast(msg, 'info', 0, { label, run: () => this.doc.location.reload() });
  }
}
