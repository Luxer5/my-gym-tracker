import { Injectable, inject, signal } from '@angular/core';
import { HyroxRace } from '../../core/models';
import { TrainingRepository } from '../../core/data/training-repository';
import { ConfirmService } from '../../core/services/confirm.service';
import { NotifyService } from '../../core/services/notify.service';
import { SaveService } from '../../core/services/save.service';
import { TrainingStore } from '../../core/state/training-store';
import { fmtDuration } from '../../domain/format';
import { beatenRace } from '../../domain/race';
import { sameFields } from '../../domain/forms';
import { RaceForm, formToRace } from '../../domain/race-forms';

/** Casos de uso de Carreras */
@Injectable({ providedIn: 'root' })
export class RaceActions {
  private readonly repo = inject(TrainingRepository);
  private readonly store = inject(TrainingStore);
  private readonly notify = inject(NotifyService);
  private readonly confirm = inject(ConfirmService);
  private readonly saver = inject(SaveService);

  /** La carrera recién guardada mejora a otra de su división: lo celebra su ficha al abrirse */
  private readonly fresh = signal<{ id: string; previous: HyroxRace } | null>(null);
  readonly record = this.fresh.asReadonly();
  celebrated(): void {
    this.fresh.set(null);
  }

  /** Guarda la carrera revisada; devuelve su id o null si no se guardó */
  async save(f: RaceForm): Promise<string | null> {
    const res = formToRace(f);
    if (!res.ok) {
      this.notify.alert(res.error);
      return null;
    }
    const previous = beatenRace(this.store.races(), res.data);
    let id: string | null = null;
    await this.saver.run(
      `${res.data.event} · ${fmtDuration(res.data.totalSec)} guardada ✓`,
      async () => {
        id = await this.repo.addRace(res.data);
        this.fresh.set(previous && { id, previous });
      },
    );
    return id;
  }

  /** Corrige una carrera guardada; sin cambios no escribe nada. true si queda como se ha escrito */
  async update(id: string, f: RaceForm): Promise<boolean> {
    const old = this.store.race(id);
    if (!old) return false;
    const res = formToRace(f);
    if (!res.ok) {
      this.notify.alert(res.error);
      return false;
    }
    // Conserva el instante de alta
    const { createdAt: _, ...patch } = res.data;
    if (sameFields(old, patch)) return true;
    return this.saver.run(`${patch.event} corregida ✓`, () => this.repo.updateRace(id, patch));
  }

  /** Borra la carrera tras confirmarlo; true si se borró */
  async remove(id: string): Promise<boolean> {
    const race = this.store.race(id);
    if (!race) return false;
    const ok = await this.confirm.confirm({
      title: 'Eliminar carrera',
      message: `¿Eliminar ${race.event} (${fmtDuration(race.totalSec)}) y todos sus tramos?`,
      confirmText: 'Eliminar',
      danger: true,
    });
    if (!ok) return false;
    return this.saver.remove('Carrera eliminada', () => this.repo.deleteRace(id));
  }
}
