import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { ExerciseWithRecords, LiftRecord, NewLiftRecord } from '../../core/models';
import { RigPreferenceService } from '../../core/services/rig-preference.service';
import { fmtDecimal } from '../../domain/format';
import { planLoad } from '../../domain/plates';
import { progression } from '../../domain/progression';
import { AutofocusDirective } from '../../shared/autofocus.directive';
import { CountUpDirective } from '../../shared/count-up.directive';
import { FORMAT_PIPES } from '../../shared/format.pipes';
import { IconComponent } from '../../shared/icon.component';
import { prefersReducedMotion } from '../../shared/motion';
import { BarbellComponent } from '../../shared/plates.component';
import { ProgressLineComponent } from './progress-line.component';

/** Un registro que supera la mejor marca de su tipo */
export interface NewBest {
  /** El ejercicio tal como estaba antes de guardar el registro */
  exercise: ExerciseWithRecords;
  record: NewLiftRecord;
  previous: LiftRecord;
}

/**
 * Celebración de una marca superada: el lima llena la pantalla desde la barra, entran los discos y
 * la cifra pasa de la marca anterior a la nueva mientras se ensancha. Se cierra con Esc.
 */
@Component({
  selector: 'app-new-best',
  imports: [
    AutofocusDirective,
    BarbellComponent,
    CountUpDirective,
    IconComponent,
    ProgressLineComponent,
    ...FORMAT_PIPES,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'closed.emit()' },
  template: `@let b = best();
    <div class="party" role="dialog" aria-modal="true" aria-labelledby="party-title">
      @if (playing()) {
        <div class="party-wipe" aria-hidden="true"></div>
        <div class="party-scene">
          <h2 class="party-title" id="party-title">Nuevo {{ b.record.type }}</h2>
          <p class="party-num" [class.is-long]="fmt(b.record.value).length > 3">
            <span
              aria-hidden="true"
              [appCountUp]="b.record.value"
              [countFrom]="b.previous.value"
              [countDuration]="1300"
              [countFormat]="fmt"
            ></span>
            <span class="visually-hidden">{{ b.record.value | dec }} {{ b.exercise.unit }}</span>
          </p>
          <p class="party-gain">
            <strong>+{{ gain() | dec }} {{ b.exercise.unit }}</strong>
            <span
              >sobre los {{ b.previous.value | dec }} {{ b.exercise.unit }}<br />del
              {{ b.previous.date | fday }}</span
            >
          </p>
          <div class="party-bar">
            <span class="party-ring" aria-hidden="true"></span>
            <app-barbell [plates]="plates()" [rig]="rig()" scene="party" />
          </div>
          @if (points().length) {
            <app-progress-line
              [points]="points()"
              [unit]="b.exercise.unit"
              [label]="b.record.type + ' de ' + b.exercise.name"
            />
          }
        </div>
      }
      <div class="party-top">
        <p class="party-name">{{ b.exercise.name }}</p>
        <button type="button" class="btn-icon" aria-label="Cerrar" (click)="closed.emit()">
          <svg appIcon="x"></svg>
        </button>
      </div>
      <div class="party-actions">
        <button
          type="button"
          class="party-repeat"
          aria-label="Repetir la animación"
          (click)="replay()"
        >
          <svg appIcon="repeat"></svg>
        </button>
        <button appAutofocus type="button" class="party-close" (click)="closed.emit()">
          Volver a {{ b.exercise.name }}
        </button>
      </div>
    </div>`,
})
export class NewBestComponent implements OnDestroy {
  private readonly rigs = inject(RigPreferenceService);
  readonly best = input.required<NewBest>();
  readonly closed = output<void>();

  protected readonly fmt = fmtDecimal;
  /** Al repetir, la escena se quita un momento: al volver, todo empieza de cero */
  protected readonly playing = signal(true);
  private frame = 0;

  protected readonly gain = computed(() => this.best().record.value - this.best().previous.value);
  protected readonly rig = computed(() => this.rigs.rigOf(this.best().exercise));
  protected readonly plates = computed(
    () => planLoad(this.best().record.value, this.rig(), this.best().exercise.unit).plates,
  );
  protected readonly points = computed(() => {
    const { exercise, record } = this.best();
    return progression([...exercise.records, { ...record, id: '' }], record.type);
  });

  protected replay(): void {
    if (prefersReducedMotion()) return;
    cancelAnimationFrame(this.frame);
    this.playing.set(false);
    this.frame = requestAnimationFrame(() => {
      this.frame = requestAnimationFrame(() => this.playing.set(true));
    });
  }

  ngOnDestroy(): void {
    if (this.frame) cancelAnimationFrame(this.frame);
  }
}
