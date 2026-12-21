import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { Lane } from '../domain/lanes';
import { FORMAT_PIPES } from './format.pipes';
import { IconComponent } from './icon.component';

/**
 * Tests corriendo por calles: salen a la vez, cada uno a su ritmo, y se paran cuando llega el mejor
 * (en el lima). Lo que le falta a cada barra es la distancia que le sacaría. Al repetir, las calles
 * se crean de nuevo y vuelven a la salida.
 */
@Component({
  selector: 'app-lanes',
  imports: [IconComponent, ...FORMAT_PIPES],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@for (round of [round()]; track round) {
      <ol class="lanes" [attr.aria-label]="label()">
        @for (l of lanes(); track l.id) {
          <li class="lane" [class.lane--best]="l.best">
            <span class="lane-day">{{ l.date | fday }}</span>
            <span class="lane-track" aria-hidden="true"
              ><span class="lane-run" [style.width.%]="l.done * 100"></span
            ></span>
            <span class="lane-text">
              <span class="lane-val">{{ l.text }}</span>&ngsp;<span class="lane-gap">{{
                l.gap || 'Mejor'
              }}</span>
            </span>
          </li>
        }
      </ol>
    }
    @if (replay()) {
      <button type="button" class="link-btn lanes-again" (click)="round.set(round() + 1)">
        <svg appIcon="repeat"></svg> Repetir la salida
      </button>
    }`,
})
export class LanesComponent {
  readonly lanes = input.required<readonly Lane[]>();
  /** Qué se compara, para lectores de pantalla */
  readonly label = input('');
  /** Botón para volver a verlo */
  readonly replay = input(true);
  protected readonly round = signal(0);
}
