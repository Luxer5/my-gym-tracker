import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { HyroxTest } from '../../core/models';
import { fmtMinSec } from '../../domain/format';
import { HyroxGroup, hyroxLanes, hyroxTimeline, lastTestDate, split500 } from '../../domain/hyrox';
import { byDateDesc } from '../../domain/records';
import { CountUpDirective } from '../../shared/count-up.directive';
import { FORMAT_PIPES } from '../../shared/format.pipes';
import { IconComponent } from '../../shared/icon.component';
import { LanesComponent } from '../../shared/lanes.component';
import { ProgressLineComponent } from '../../shared/progress-line.component';
import { HyroxActions } from './hyrox-actions.service';

/**
 * Ficha de una estación con su distancia o peso: la mejor marca, sus tests corriendo uno contra otro,
 * la evolución y el historial. En escritorio va al lado de la lista; en el móvil ocupa la pantalla.
 */
@Component({
  selector: 'app-station-detail',
  imports: [
    CountUpDirective,
    IconComponent,
    LanesComponent,
    ProgressLineComponent,
    ...FORMAT_PIPES,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './station-detail.component.html',
})
export class StationDetailComponent {
  private readonly actions = inject(HyroxActions);
  readonly group = input.required<HyroxGroup>();
  /** Ocupa la pantalla (móvil): lleva el botón de volver a la lista */
  readonly fullScreen = input(false);
  /** Pide abrir el formulario con esta estación */
  readonly add = output<void>();
  /** Pide abrir el formulario para corregir un test */
  readonly edit = output<HyroxTest>();
  readonly back = output<void>();

  /** «SkiErg 1000 m» */
  protected readonly name = computed(() =>
    [this.group().station, this.group().paramLabel].filter(Boolean).join(' '),
  );
  protected readonly lastDate = computed(() => lastTestDate(this.group()));
  protected readonly lanes = computed(() => hyroxLanes(this.group().entries));
  protected readonly points = computed(() => hyroxTimeline(this.group().entries));
  protected readonly history = computed(() => byDateDesc(this.group().entries));
  protected readonly historyOpen = signal(false);

  protected readonly time = fmtMinSec;
  protected readonly split = split500;

  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');

  constructor() {
    // En el móvil la ficha sustituye a la lista: el foco pasa a su título
    afterNextRender(() => {
      if (this.fullScreen()) this.heading().nativeElement.focus({ preventScroll: true });
    });
  }

  protected remove(id: string): void {
    void this.actions.deleteTest(id);
  }
}
