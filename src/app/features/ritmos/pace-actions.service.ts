import { Injectable, inject } from '@angular/core';
import { TrainingRepository } from '../../core/data/training-repository';
import { ConfirmService } from '../../core/services/confirm.service';
import { NotifyService } from '../../core/services/notify.service';
import { TrainingStore } from '../../core/state/training-store';
import { PaceForm, formToFavoritePace } from '../../domain/forms';
import { findFavorite, paceValues } from '../../domain/paces';

/** Casos de uso de los ritmos favoritos. Los métodos que guardan devuelven true si se guardó. */
@Injectable({ providedIn: 'root' })
export class PaceActions {
  private readonly repo = inject(TrainingRepository);
  private readonly store = inject(TrainingStore);
  private readonly notify = inject(NotifyService);
  private readonly confirm = inject(ConfirmService);

  /** Ejecuta una escritura con los avisos «Guardando…» / resultado / error */
  private async run(ok: string, fn: () => Promise<unknown>): Promise<boolean> {
    this.notify.status('Guardando…');
    try {
      await fn();
      this.notify.status(ok, true);
      return true;
    } catch (e) {
      this.notify.status('');
      this.notify.alert('Error: ' + (e as Error).message);
      return false;
    }
  }

  /** Guarda lo que hay en la calculadora (si ese ritmo no está ya en favoritos) */
  async addFavorite(f: PaceForm, name: string): Promise<boolean> {
    const res = formToFavoritePace(f, name);
    if (!res.ok) {
      this.notify.alert(res.error);
      return false;
    }
    const p = res.data;
    const same = findFavorite(this.store.paces(), p.paceSec);
    if (same) {
      this.notify.alert(`Ese ritmo ya está en favoritos${same.name ? ` («${same.name}»)` : ''}.`);
      return false;
    }
    const v = paceValues(p);
    return this.run(`${v.main} = ${v.sub} guardado en favoritos ✓`, () => this.repo.addPace(p));
  }

  async deleteFavorite(id: string): Promise<boolean> {
    const f = this.store.paces().find((x) => x.id === id);
    if (!f) return false;
    const v = paceValues(f);
    const ok = await this.confirm.confirm({
      title: 'Eliminar favorito',
      message: `¿Eliminar ${f.name ? `«${f.name}» (${v.main})` : v.main} de tus favoritos?`,
      confirmText: 'Eliminar',
      danger: true,
    });
    if (!ok) return false;
    return this.run('Favorito eliminado', () => this.repo.deletePace(id));
  }
}
