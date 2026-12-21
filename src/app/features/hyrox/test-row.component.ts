import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { ProgressPoint } from '../../domain/progression';
import { SparklineComponent } from '../../shared/sparkline.component';

/** Fila de un test (estación o carrera): nombre, tendencia en miniatura y la cifra */
@Component({
  selector: 'app-test-row',
  imports: [SparklineComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<button
    type="button"
    class="item-row"
    [attr.aria-current]="current() ? 'true' : null"
    (click)="chosen.emit()"
  >
    <span class="item-text">
      <span class="item-name">{{ name() }}</span>
      <span class="item-sub">{{ sub() }}</span>
    </span>
    @if (heights().length > 1) {
      <app-sparkline [values]="heights()" [width]="72" />
    }
    <span class="item-mark">
      <span class="item-val" [class.item-val--empty]="!value()" style="--k: 0.5">{{
        value() || '—'
      }}</span>
      <span class="item-tag" [class.item-tag--good]="better()">{{ tag() }}</span>
    </span>
  </button>`,
})
export class TestRowComponent {
  readonly name = input.required<string>();
  readonly sub = input('');
  /** Cifra ya escrita («3:48»); vacía si aún no hay tests */
  readonly value = input('');
  /** Bajo la cifra: lo que se ha mejorado o la unidad */
  readonly tag = input('');
  /** Lo que dice la etiqueta es una mejora */
  readonly better = input(false);
  /** Evolución: en la miniatura, subir es mejorar */
  readonly points = input<readonly ProgressPoint[]>([]);
  /** Es el test que se está viendo al lado */
  readonly current = input(false);
  readonly chosen = output<void>();

  protected readonly heights = computed(() => this.points().map((p) => p.y));
}
