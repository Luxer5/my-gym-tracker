import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ExerciseWithRecords, LiftRecord, RecordType } from '../../core/models';
import { progression } from '../../domain/progression';
import { byDateDesc, lastRecordDate, mainRecord, recordMarks } from '../../domain/records';
import { FORMAT_PIPES } from '../../shared/format.pipes';
import { IconComponent } from '../../shared/icon.component';
import { MarkerDirective } from '../../shared/marker.directive';
import { ProgressLineComponent } from '../../shared/progress-line.component';
import { GymActions } from './gym-actions.service';
import { PercentCalcComponent } from './percent-calc.component';

/**
 * Ficha de un ejercicio: sus marcas (PR, 3RM, 5RM), los porcentajes de la elegida con la barra
 * montada, su evolución y el historial. En escritorio va al lado de la lista; en el móvil ocupa la
 * pantalla.
 */
@Component({
  selector: 'app-exercise-detail',
  imports: [
    IconComponent,
    MarkerDirective,
    PercentCalcComponent,
    ProgressLineComponent,
    ...FORMAT_PIPES,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './exercise-detail.component.html',
})
export class ExerciseDetailComponent {
  private readonly actions = inject(GymActions);
  readonly exercise = input.required<ExerciseWithRecords>();
  /** Ocupa la pantalla (móvil): lleva el botón de volver a la lista */
  readonly fullScreen = input(false);
  /** Pide abrir el formulario de nuevo registro */
  readonly addRecord = output<void>();
  /** Pide abrir el formulario para corregir un registro */
  readonly editRecord = output<LiftRecord>();
  /** Pide abrir el formulario para cambiar el nombre o la categoría */
  readonly edit = output<void>();
  readonly back = output<void>();

  protected readonly marks = computed(() => recordMarks(this.exercise().records));
  /** Marca elegida: se mantiene mientras exista; al cambiar de ejercicio, la principal */
  protected readonly type = linkedSignal<ExerciseWithRecords, RecordType | null>({
    source: () => this.exercise(),
    computation: (ex, prev) => {
      const keep =
        prev?.source.id === ex.id && ex.records.some((r) => r.type === prev.value)
          ? prev.value
          : null;
      return keep ?? mainRecord(ex.records)?.type ?? null;
    },
  });
  protected readonly record = computed(
    () => this.marks().find((m) => m.type === this.type())?.best ?? null,
  );
  protected readonly points = computed(() => {
    const type = this.type();
    return type ? progression(this.exercise().records, type) : [];
  });
  protected readonly history = computed(() => byDateDesc(this.exercise().records));
  protected readonly lastDate = computed(() => lastRecordDate(this.exercise().records));
  /** El historial abierto se mantiene aunque lleguen datos nuevos */
  protected readonly historyOpen = signal(false);

  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');

  constructor() {
    // En el móvil la ficha sustituye a la lista: el foco pasa a su título
    afterNextRender(() => {
      if (this.fullScreen()) this.heading().nativeElement.focus({ preventScroll: true });
    });
  }

  protected remove(): void {
    void this.actions.deleteExercise(this.exercise().id);
  }

  protected removeRecord(recordId: string): void {
    void this.actions.deleteRecord(this.exercise().id, recordId);
  }
}
