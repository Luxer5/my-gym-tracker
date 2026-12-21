import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  contentChild,
  input,
  output,
  signal,
} from '@angular/core';
import { ProgressPoint } from '../domain/progression';
import { AutofocusDirective } from './autofocus.directive';
import { CountUpDirective } from './count-up.directive';
import { IconComponent } from './icon.component';
import { ProgressLineComponent } from './progress-line.component';

/**
 * Celebración de una marca superada, a pantalla completa: el lima lo llena todo desde el centro y la
 * cifra pasa de la marca anterior a la nueva mientras se ensancha. Cada sección pone su escena (la
 * barra con los discos, los tests corriendo) en un `<ng-template>`. Se cierra con Esc.
 */
@Component({
  selector: 'app-celebration',
  imports: [
    AutofocusDirective,
    CountUpDirective,
    IconComponent,
    NgTemplateOutlet,
    ProgressLineComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'closed.emit()' },
  template: `<div class="party" role="dialog" aria-modal="true" aria-labelledby="party-title">
    @for (round of [round()]; track round) {
      <div class="party-wipe" aria-hidden="true"></div>
      <div class="party-scene">
        <h2 class="party-title" id="party-title">{{ title() }}</h2>
        <p
          class="party-num"
          [class.is-long]="format()(value()).length > 3"
          [class.is-hours]="format()(value()).length > 5"
        >
          <span
            aria-hidden="true"
            [appCountUp]="value()"
            [countFrom]="from()"
            [countDuration]="1300"
            [countFormat]="format()"
          ></span>
          <span class="visually-hidden">{{ format()(value()) }} {{ unit() }}</span>
        </p>
        <p class="party-gain">
          <strong>{{ gain() }}</strong>
          <span>{{ against()[0] }}&ngsp;<br />{{ against()[1] }}</span>
        </p>
        <div class="party-bar">
          <span class="party-ring" aria-hidden="true"></span>
          <ng-container [ngTemplateOutlet]="scene()" />
        </div>
        @if (points().length) {
          <app-progress-line
            [points]="points()"
            [format]="format()"
            [unit]="unit()"
            [label]="chartLabel()"
          />
        }
      </div>
    }
    <div class="party-top">
      <p class="party-name">{{ name() }}</p>
      <button type="button" class="btn-icon" aria-label="Cerrar" (click)="closed.emit()">
        <svg appIcon="x"></svg>
      </button>
    </div>
    <div class="party-actions">
      <button
        type="button"
        class="party-repeat"
        aria-label="Repetir la animación"
        (click)="round.set(round() + 1)"
      >
        <svg appIcon="repeat"></svg>
      </button>
      <button appAutofocus type="button" class="party-close" (click)="closed.emit()">
        {{ action() || 'Volver a ' + name() }}
      </button>
    </div>
  </div>`,
})
export class CelebrationComponent {
  /** «Nuevo PR» */
  readonly title = input.required<string>();
  /** Ejercicio o test: arriba y en el botón de volver */
  readonly name = input.required<string>();
  readonly value = input.required<number>();
  /** La marca anterior: de ella parte la cifra */
  readonly from = input.required<number>();
  readonly format = input.required<(n: number) => string>();
  readonly unit = input('');
  /** Lo ganado: «+10 kg», «−0:18» */
  readonly gain = input.required<string>();
  /** Respecto a qué, en dos líneas: «sobre los 140 kg» y «del 20 sep 2026» */
  readonly against = input.required<readonly [string, string]>();
  readonly points = input<readonly ProgressPoint[]>([]);
  readonly chartLabel = input('');
  /** Botón de cerrar, si no es «Volver a …» */
  readonly action = input('');
  readonly closed = output<void>();

  protected readonly scene = contentChild.required(TemplateRef);
  /** Al repetir, la escena se crea de nuevo: así todo empieza de cero */
  protected readonly round = signal(0);
}
