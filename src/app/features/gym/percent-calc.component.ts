import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { ExerciseWithRecords, LiftRecord } from '../../core/models';
import { RigPreferenceService } from '../../core/services/rig-preference.service';
import { fmtDecimal } from '../../domain/format';
import { readPercent } from '../../domain/forms';
import {
  DEFAULT_PERCENT,
  PERCENT_PRESETS,
  RULER_MAX,
  RULER_MIN,
  RULER_STEP,
  percentOf,
  rulerRatio,
  rulerTicks,
  stepPercent,
} from '../../domain/percentages';
import { RIGS, Rig, describeLoad, planLoad, rigLabel } from '../../domain/plates';
import { CountUpDirective } from '../../shared/count-up.directive';
import { IconComponent } from '../../shared/icon.component';
import { BarbellComponent } from '../../shared/plates.component';

/**
 * Porcentajes de una marca (PR / 3RM / 5RM): se elige en la regla, con los botones o escribiéndolo,
 * y se ven los kilos y la barra montada. Solo calcula: no guarda ningún registro.
 */
@Component({
  selector: 'app-percent-calc',
  imports: [BarbellComponent, CountUpDirective, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './percent-calc.component.html',
})
export class PercentCalcComponent {
  private readonly rigs = inject(RigPreferenceService);
  readonly exercise = input.required<ExerciseWithRecords>();
  /** Marca sobre la que se calculan los porcentajes */
  readonly record = input.required<LiftRecord>();

  protected readonly fmt = fmtDecimal;
  protected readonly min = RULER_MIN;
  protected readonly max = RULER_MAX;
  protected readonly step = RULER_STEP;

  /** Porcentaje tal como está escrito en el campo; se conserva al cambiar de marca o ejercicio */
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

  protected readonly target = computed(() => percentOf(this.record().value, this.percent() ?? 0));
  protected readonly ratio = computed(() => rulerRatio(this.percent() ?? RULER_MIN));
  protected readonly ticks = computed(() => rulerTicks(this.percent() ?? RULER_MIN));
  /** El deslizador va de 5 en 5: con 82,5 escrito se queda en el más cercano */
  protected readonly rangeValue = computed(
    () =>
      RULER_MIN + Math.round((this.ratio() * (RULER_MAX - RULER_MIN)) / RULER_STEP) * RULER_STEP,
  );
  protected readonly presets = computed(() =>
    PERCENT_PRESETS.map((percent) => ({
      percent,
      weight: fmtDecimal(percentOf(this.record().value, percent)),
    })),
  );

  protected readonly rig = computed(() => this.rigs.rigOf(this.exercise()));
  protected readonly rigOptions = computed(() =>
    RIGS.map((rig) => ({ rig, label: rigLabel(rig, this.exercise().unit) })),
  );
  protected readonly plates = computed(
    () => planLoad(this.target(), this.rig(), this.exercise().unit).plates,
  );
  protected readonly load = computed(() =>
    describeLoad(this.target(), this.rig(), this.exercise().unit),
  );

  protected val(e: Event): string {
    return (e.target as HTMLInputElement | HTMLSelectElement).value;
  }

  protected choose(percent: number): void {
    this.text.set(fmtDecimal(percent));
  }

  protected nudge(dir: 1 | -1): void {
    this.choose(stepPercent(this.percent() ?? DEFAULT_PERCENT, dir));
  }

  protected setRig(rig: string): void {
    this.rigs.choose(this.exercise().id, rig as Rig);
  }
}
