import { Injectable, inject } from '@angular/core';
import { Undo } from '../data/training-repository';
import { NotifyService } from './notify.service';
import { SyncService } from './sync.service';

/** Lo que se añade al aviso si el cambio aún no ha llegado al servidor */
export const UNSENT = 'Se subirá cuando haya conexión.';

/**
 * Escrituras con sus avisos: «Guardando…», el resultado (con «Deshacer» si se ha borrado algo) o el
 * error. Lo usan los servicios `*Actions` de cada pantalla.
 */
@Injectable({ providedIn: 'root' })
export class SaveService {
  private readonly notify = inject(NotifyService);
  private readonly sync = inject(SyncService);

  /** true si se guardó */
  async run(ok: string, write: () => Promise<unknown>): Promise<boolean> {
    return (await this.attempt(write, () => this.notify.status(this.message(ok), true))) !== null;
  }

  /** Borra y ofrece deshacerlo; true si se borró */
  async remove(ok: string, write: () => Promise<Undo>): Promise<boolean> {
    const undo = await this.attempt(write, (restore) =>
      this.notify.status(this.message(ok), true, {
        label: 'Deshacer',
        run: () => void this.run('Recuperado ✓', restore),
      }),
    );
    return undo !== null;
  }

  private message(ok: string): string {
    return this.sync.pending() ? `${ok}${/[.✓]$/.test(ok) ? '' : '.'} ${UNSENT}` : ok;
  }

  /** Lo que devuelve la escritura, o null si falla */
  private async attempt<T>(
    write: () => Promise<T>,
    done: (result: T) => void,
  ): Promise<{ result: T } | null> {
    this.notify.status('Guardando…');
    try {
      const result = await write();
      done(result);
      return { result };
    } catch (e) {
      this.notify.status('');
      this.notify.alert('Error: ' + (e as Error).message);
      return null;
    }
  }
}
