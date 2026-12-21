import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { ExerciseWithRecords } from '../../core/models';
import { RigPreferenceService } from '../../core/services/rig-preference.service';
import { planLoad } from '../../domain/plates';
import { inKilos, lastRecordDate, mainRecord } from '../../domain/records';
import { FORMAT_PIPES } from '../../shared/format.pipes';
import { PlateStackComponent } from '../../shared/plates.component';

/**
 * Fila de un ejercicio: nombre, los discos de su marca en miniatura y la cifra, más ancha y gruesa
 * cuanto más pesa respecto a las demás
 */
@Component({
  selector: 'app-exercise-row',
  imports: [PlateStackComponent, ...FORMAT_PIPES],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@let ex = exercise();
    <button
      type="button"
      class="item-row"
      [attr.aria-current]="current() ? 'true' : null"
      (click)="chosen.emit()"
    >
      <span class="item-text">
        <span class="item-name">{{ ex.name }}</span>
        <span class="item-sub"
          ><span class="ex-category">{{ ex.category }}</span>
          @if (lastDate(); as d) {
            <span class="ex-date"> · {{ d | fday }}</span>
          }
        </span>
      </span>
      <app-plate-stack [plates]="plates()" />
      <span class="item-mark">
        @if (best(); as r) {
          <span class="item-val" [style.--k]="ratio()">{{ r.value | dec }}</span>
          <span class="item-tag">{{ ex.unit }} · {{ r.type }}</span>
        } @else {
          <span class="item-val item-val--empty">—</span>
          <span class="item-tag">Sin marcas</span>
        }
      </span>
    </button>`,
})
export class ExerciseRowComponent {
  private readonly rigs = inject(RigPreferenceService);
  readonly exercise = input.required<ExerciseWithRecords>();
  /** La marca más pesada de la lista, en kilos: a ella se compara el ancho de la cifra */
  readonly top = input(0);
  /** Es el ejercicio que se está viendo al lado */
  readonly current = input(false);
  readonly chosen = output<void>();

  protected readonly best = computed(() => mainRecord(this.exercise().records));
  protected readonly lastDate = computed(() => lastRecordDate(this.exercise().records));
  protected readonly plates = computed(() => {
    const ex = this.exercise();
    const best = this.best();
    return best ? planLoad(best.value, this.rigs.rigOf(ex), ex.unit).plates : [];
  });
  protected readonly ratio = computed(() => {
    const best = this.best();
    const top = this.top();
    return best && top ? Math.min(1, inKilos(best.value, this.exercise().unit) / top) : 0;
  });
}
