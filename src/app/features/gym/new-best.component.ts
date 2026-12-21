import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { ExerciseWithRecords, LiftRecord, NewLiftRecord } from '../../core/models';
import { RigPreferenceService } from '../../core/services/rig-preference.service';
import { fmtDay, fmtDecimal } from '../../domain/format';
import { planLoad } from '../../domain/plates';
import { progression } from '../../domain/progression';
import { CelebrationComponent } from '../../shared/celebration.component';
import { BarbellComponent } from '../../shared/plates.component';

/** Un registro que supera la mejor marca de su tipo */
export interface NewBest {
  /** El ejercicio tal como estaba antes de guardar el registro */
  exercise: ExerciseWithRecords;
  record: NewLiftRecord;
  previous: LiftRecord;
}

/** Celebración de una marca superada en el gimnasio: entran los discos del peso nuevo */
@Component({
  selector: 'app-new-best',
  imports: [BarbellComponent, CelebrationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@let b = best();
    <app-celebration
      [title]="'Nuevo ' + b.record.type"
      [name]="b.exercise.name"
      [value]="b.record.value"
      [from]="b.previous.value"
      [format]="fmt"
      [unit]="b.exercise.unit"
      [gain]="gain()"
      [against]="against()"
      [points]="points()"
      [chartLabel]="'Evolución del ' + b.record.type + ' de ' + b.exercise.name"
      (closed)="closed.emit()"
    >
      <ng-template><app-barbell [plates]="plates()" [rig]="rig()" scene="party" /></ng-template>
    </app-celebration>`,
})
export class NewBestComponent {
  private readonly rigs = inject(RigPreferenceService);
  readonly best = input.required<NewBest>();
  readonly closed = output<void>();

  protected readonly fmt = fmtDecimal;
  protected readonly gain = computed(() => {
    const { exercise, record, previous } = this.best();
    return `+${fmtDecimal(record.value - previous.value)} ${exercise.unit}`;
  });
  protected readonly against = computed((): [string, string] => {
    const { exercise, previous } = this.best();
    return [
      `sobre los ${fmtDecimal(previous.value)} ${exercise.unit}`,
      `del ${fmtDay(previous.date)}`,
    ];
  });
  protected readonly rig = computed(() => this.rigs.rigOf(this.best().exercise));
  protected readonly plates = computed(
    () => planLoad(this.best().record.value, this.rig(), this.best().exercise.unit).plates,
  );
  protected readonly points = computed(() => {
    const { exercise, record } = this.best();
    return progression([...exercise.records, { ...record, id: '' }], record.type);
  });
}
