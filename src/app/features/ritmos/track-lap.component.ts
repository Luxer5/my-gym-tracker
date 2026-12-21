import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FORMAT_PIPES } from '../../shared/format.pipes';

/** La vuelta se ve 20 veces más rápida que en la pista: a 5:00 /km (2 minutos) tarda 6 segundos */
const SPEED_UP = 20;

/**
 * Una vuelta a la pista de 400 m al ritmo de la calculadora: cada vez que cambia, sale de la meta y
 * da una vuelta, más deprisa cuanto más rápido es. Con «reducir movimiento» se ve la vuelta hecha.
 */
@Component({
  selector: 'app-track-lap',
  imports: [...FORMAT_PIPES],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<figure class="track" [style.--lap.s]="seconds()">
    <!-- El óvalo sale de la meta (abajo a la derecha) en el sentido de la carrera -->
    <svg viewBox="0 0 320 168" aria-hidden="true">
      <path class="track-lane" [attr.d]="path" />
      @for (s of [sec()]; track s) {
        <path class="track-trail" [attr.d]="path" pathLength="100" />
      }
      <path class="track-line" d="M236 142v20" />
      @for (s of [sec()]; track s) {
        <path class="track-dot" [attr.d]="path" pathLength="100" />
      }
    </svg>
    <figcaption>
      <strong>{{ sec() | clock }}</strong>
      <span>la vuelta de 400 m</span>
    </figcaption>
  </figure>`,
})
export class TrackLapComponent {
  /** Lo que se tarda en dar una vuelta, en segundos */
  readonly sec = input.required<number>();

  protected readonly path = 'M236 152A68 68 0 0 0 236 16H84A68 68 0 0 0 84 152Z';
  protected readonly seconds = computed(() => Math.min(20, Math.max(2, this.sec() / SPEED_UP)));
}
