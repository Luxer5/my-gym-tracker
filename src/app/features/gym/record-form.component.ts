import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { ExerciseWithRecords, RECORD_TYPES, RecordType } from '../../core/models';
import { RecordForm, emptyRecordForm, formToRecord } from '../../domain/forms';
import { RECORD_META, beatenBy } from '../../domain/records';
import { AutofocusDirective } from '../../shared/autofocus.directive';
import { ModalComponent } from '../../shared/modal.component';
import { GymActions } from './gym-actions.service';
import { NewBest } from './new-best.component';

/** Ventana de nuevo registro (PR / 3RM / 5RM) de un ejercicio */
@Component({
  selector: 'app-record-form',
  imports: [ModalComponent, AutofocusDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './record-form.component.html',
})
export class RecordFormComponent {
  private readonly actions = inject(GymActions);
  readonly exercise = input.required<ExerciseWithRecords>();
  /** El registro guardado supera la mejor marca de su tipo */
  readonly improved = output<NewBest>();
  readonly closed = output<void>();

  protected readonly types = RECORD_TYPES;
  protected readonly meta = RECORD_META;
  protected readonly form = signal<RecordForm>(emptyRecordForm());
  protected readonly saving = signal(false);

  protected val(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }

  protected patch(p: Partial<RecordForm>): void {
    this.form.update((f) => ({ ...f, ...p }));
  }

  protected setType(type: RecordType): void {
    this.patch({ type });
  }

  protected async save(e: Event): Promise<void> {
    e.preventDefault();
    if (this.saving()) return;
    this.saving.set(true);
    // La marca que supera se busca antes de guardar: después el ejercicio ya trae el registro nuevo
    const exercise = this.exercise();
    const res = formToRecord(this.form());
    const previous = res.ok ? beatenBy(exercise.records, res.data) : null;
    const ok = await this.actions.addRecord(exercise.id, this.form());
    this.saving.set(false);
    if (!ok) return;
    if (res.ok && previous) this.improved.emit({ exercise, record: res.data, previous });
    this.closed.emit();
  }
}
