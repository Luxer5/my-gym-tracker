import { Injectable, inject } from '@angular/core';
import { TrainingRepository } from '../../core/data/training-repository';
import { ConfirmService } from '../../core/services/confirm.service';
import { NotifyService } from '../../core/services/notify.service';
import { SaveService } from '../../core/services/save.service';
import { TrainingStore } from '../../core/state/training-store';
import {
  ExerciseForm,
  RecordForm,
  formToExercise,
  formToExercisePatch,
  formToRecord,
  sameFields,
} from '../../domain/forms';

/** Casos de uso de Gym. Los métodos que guardan devuelven true si se guardó. */
@Injectable({ providedIn: 'root' })
export class GymActions {
  private readonly repo = inject(TrainingRepository);
  private readonly store = inject(TrainingStore);
  private readonly notify = inject(NotifyService);
  private readonly confirm = inject(ConfirmService);
  private readonly saver = inject(SaveService);

  async addExercise(f: ExerciseForm): Promise<boolean> {
    const res = formToExercise(f);
    if (!res.ok) {
      this.notify.alert(res.error);
      return false;
    }
    return this.saver.run(`«${res.data.name}» añadido ✓`, () => this.repo.addExercise(res.data));
  }

  /** Cambia el nombre o la categoría de un ejercicio; sin cambios no escribe nada */
  async updateExercise(id: string, f: ExerciseForm): Promise<boolean> {
    const ex = this.store.exercise(id);
    if (!ex) return false;
    const res = formToExercisePatch(f);
    if (!res.ok) {
      this.notify.alert(res.error);
      return false;
    }
    if (sameFields(ex, res.data)) return true;
    return this.saver.run(`«${res.data.name}» guardado ✓`, () =>
      this.repo.updateExercise(id, res.data),
    );
  }

  /** Borra el ejercicio y todos sus registros, tras confirmarlo */
  async deleteExercise(id: string): Promise<boolean> {
    const ex = this.store.exercise(id);
    if (!ex) return false;
    const n = ex.records.length;
    const ok = await this.confirm.confirm({
      title: 'Eliminar ejercicio',
      message: n
        ? `¿Eliminar «${ex.name}» y sus ${n} registro${n === 1 ? '' : 's'}?`
        : `¿Eliminar «${ex.name}»?`,
      confirmText: 'Eliminar',
      danger: true,
    });
    if (!ok) return false;
    return this.saver.remove(`«${ex.name}» eliminado`, () => this.repo.deleteExercise(id));
  }

  async addRecord(exerciseId: string, f: RecordForm): Promise<boolean> {
    const res = formToRecord(f);
    if (!res.ok) {
      this.notify.alert(res.error);
      return false;
    }
    return this.saver.run(`${res.data.type} registrado ✓`, () =>
      this.repo.addRecord(exerciseId, res.data),
    );
  }

  /** Corrige un registro; sin cambios no escribe nada */
  async updateRecord(exerciseId: string, recordId: string, f: RecordForm): Promise<boolean> {
    const old = this.store.exercise(exerciseId)?.records.find((r) => r.id === recordId);
    if (!old) return false;
    const res = formToRecord(f);
    if (!res.ok) {
      this.notify.alert(res.error);
      return false;
    }
    if (sameFields(old, res.data)) return true;
    return this.saver.run('Registro corregido ✓', () =>
      this.repo.updateRecord(exerciseId, recordId, res.data),
    );
  }

  async deleteRecord(exerciseId: string, recordId: string): Promise<boolean> {
    const ok = await this.confirm.confirm({
      title: 'Eliminar registro',
      message: 'Se borrará este registro del historial del ejercicio.',
      confirmText: 'Eliminar',
      danger: true,
    });
    if (!ok) return false;
    return this.saver.remove('Registro eliminado', () =>
      this.repo.deleteRecord(exerciseId, recordId),
    );
  }
}
