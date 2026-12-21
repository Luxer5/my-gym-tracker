import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { ExerciseWithRecords, LiftRecord } from '../../core/models';
import { fmtDecimal } from '../../domain/format';
import { readPercent } from '../../domain/forms';
import { DEFAULT_PERCENT, PERCENT_PRESETS, percentOf } from '../../domain/percentages';
import { RECORD_META } from '../../domain/records';
import { AutofocusDirective } from '../../shared/autofocus.directive';
import { ModalComponent } from '../../shared/modal.component';

/**
 * Ventana con los porcentajes de una marca (PR / 3RM / 5RM): los habituales, cada uno con su
 * peso, y un campo para escribir cualquier otro. Solo calcula: no guarda nada.
 */
@Component({
  selector: 'app-percent-calc',
  imports: [ModalComponent, AutofocusDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './percent-calc.component.html',
})
export class PercentCalcComponent {
  readonly exercise = input.required<ExerciseWithRecords>();
  /** Marca sobre la que se calculan los porcentajes */
  readonly record = input.required<LiftRecord>();
  readonly closed = output<void>();

  protected readonly meta = RECORD_META;
  protected readonly fmt = fmtDecimal;

  /** Porcentaje tal como está escrito en el campo */
  protected readonly text = signal(String(DEFAULT_PERCENT));
  private readonly reading = computed(() => readPercent(this.text()));
  /** Porcentaje elegido; null si el campo está vacío o no vale */
  protected readonly percent = computed(() => {
    const r = this.reading();
    return r.ok ? r.data : null;
  });
  protected readonly error = computed(() => {
    const r = this.reading();
    return r.ok ? '' : r.error;
  });

  protected readonly presets = computed(() =>
    PERCENT_PRESETS.map((percent) => ({ percent, weight: this.weight(percent) })),
  );

  /** Peso de un porcentaje de la marca, con la unidad del ejercicio: «74,75 kg» */
  protected weight(percent: number): string {
    return `${fmtDecimal(percentOf(this.record().value, percent))} ${this.exercise().unit}`;
  }

  protected val(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }

  protected choose(percent: number): void {
    this.text.set(String(percent));
  }
}
