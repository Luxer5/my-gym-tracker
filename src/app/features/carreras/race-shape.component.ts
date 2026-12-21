import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { HyroxRace } from '../../core/models';

export interface ShapeScale {
  /** Kilómetro y estación más lentos de todas las carreras que se ven juntas, en segundos */
  run: number;
  station: number;
}

const COLS = 8;
const STEP = 16;
const BAR = 10;
const HEIGHT = 56;

/**
 * Silueta de una carrera, como en la repetición: los kilómetros hacia arriba y las estaciones hacia
 * abajo. Todas las de la lista van a la misma escala, así que se comparan de un vistazo. Decorativa:
 * al lado van la carrera y su tiempo.
 */
@Component({
  selector: 'app-race-shape',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg
    class="shape"
    [class.shape--best]="best()"
    [attr.viewBox]="'0 0 ' + width + ' ' + height"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    @for (b of bars(); track $index) {
      <rect
        [class.shape-run]="b.run"
        [attr.x]="b.x"
        [attr.y]="b.y"
        [attr.width]="bar"
        [attr.height]="b.h"
        rx="2"
      />
    }
  </svg>`,
})
export class RaceShapeComponent {
  readonly race = input.required<HyroxRace>();
  readonly scale = input.required<ShapeScale>();
  /** La mejor marca va en el lima */
  readonly best = input(false);

  protected readonly bar = BAR;
  protected readonly height = HEIGHT;
  protected readonly width = COLS * STEP - (STEP - BAR);

  protected readonly bars = computed(() => {
    const { run, station } = this.scale();
    // Un hueco de 2 entre las dos mitades: la línea del tiempo
    const unit = (HEIGHT - 2) / (run + station || 1);
    const mid = run * unit;
    const { runs, stations } = this.race();
    return Array.from({ length: COLS }, (_, i) => {
      const up = (runs[i] ?? 0) * unit;
      return [
        { run: true, x: i * STEP, y: mid - up, h: up },
        { run: false, x: i * STEP, y: mid + 2, h: (stations[i] ?? 0) * unit },
      ];
    }).flat();
  });
}
