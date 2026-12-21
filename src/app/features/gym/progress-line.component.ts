import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { WeightUnit } from '../../core/models';
import { fmtDay, fmtDecimal } from '../../domain/format';
import { ProgressPoint } from '../../domain/progression';

const r2 = (n: number): number => Math.round(n * 100) / 100;

/**
 * Evolución de una marca: una línea por el tiempo con la cifra y la fecha en los puntos que
 * caben. Sin ejes: cada punto dice su valor. Usa el color del texto (`currentColor`) o el lima.
 */
@Component({
  selector: 'app-progress-line',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="progress" role="img" [attr.aria-label]="summary()">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <polyline [attr.points]="line()" vector-effect="non-scaling-stroke" />
    </svg>
    @for (p of dots(); track p.date; let last = $last) {
      <span
        class="progress-pt"
        [class]="'progress-pt--' + p.label"
        [class.is-last]="last"
        [style.left.%]="p.left"
        [style.top.%]="p.top"
        aria-hidden="true"
      >
        <span class="progress-dot"></span>
        <span class="progress-val">{{ p.text }}</span>
        <span class="progress-day">{{ p.day }}</span>
      </span>
    }
  </div>`,
})
export class ProgressLineComponent {
  readonly points = input.required<readonly ProgressPoint[]>();
  readonly unit = input.required<WeightUnit>();
  /** De qué es la evolución: «PR de Sentadilla» */
  readonly label = input('');

  /** Hueco arriba para la cifra y abajo para la fecha; a los lados, para media etiqueta */
  protected readonly dots = computed(() => {
    const pts = this.points();
    const years = new Set(pts.map((p) => p.date.slice(0, 4))).size > 1;
    return pts.map((p) => ({
      ...p,
      left: r2(8 + p.x * 84),
      top: r2(72 - p.y * 38),
      text: fmtDecimal(p.value),
      day: years ? `${fmtDay(p.date, false)} ${p.date.slice(2, 4)}` : fmtDay(p.date, false),
    }));
  });
  protected readonly line = computed(() =>
    this.dots()
      .map((p) => `${p.left},${p.top}`)
      .join(' '),
  );
  protected readonly summary = computed(
    () =>
      `Evolución del ${this.label()}: ` +
      this.points()
        .map((p) => `${fmtDecimal(p.value)} ${this.unit()} el ${fmtDay(p.date)}`)
        .join(', '),
  );
}
