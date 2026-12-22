import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { TrainingStore } from '../../core/state/training-store';
import { plural } from '../../domain/format';
import { ALL, categoryFilters, filterByCategory, gymSummary, heaviest } from '../../domain/records';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { IconComponent } from '../../shared/icon.component';
import { listDetail } from '../../shared/list-detail';
import { MarkerDirective } from '../../shared/marker.directive';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ExerciseDetailComponent } from './exercise-detail.component';
import { ExerciseFormComponent } from './exercise-form.component';
import { ExerciseRowComponent } from './exercise-row.component';
import { NewBest, NewBestComponent } from './new-best.component';
import { RecordFormComponent } from './record-form.component';

/**
 * Pantalla Gym: la lista de ejercicios y la ficha del elegido (`/gym?ejercicio=<id>`). Con sitio van
 * una al lado de la otra; en el móvil se ve la lista o la ficha, y atrás vuelve a la lista.
 */
@Component({
  selector: 'app-gym',
  imports: [
    EmptyStateComponent,
    IconComponent,
    MarkerDirective,
    SkeletonComponent,
    ExerciseDetailComponent,
    ExerciseFormComponent,
    ExerciseRowComponent,
    NewBestComponent,
    RecordFormComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './gym.component.html',
})
export class GymComponent {
  protected readonly store = inject(TrainingStore);
  protected readonly ALL = ALL;

  /** Id del ejercicio abierto (parámetro de la dirección) */
  readonly ejercicio = input<string>();

  private readonly chosenFilter = signal(ALL);
  protected readonly filters = computed(() => categoryFilters(this.store.exercises()));
  /** Si la categoría elegida desaparece (se borró su último ejercicio) se vuelve a «Todos» */
  protected readonly filter = computed(() =>
    this.filters().includes(this.chosenFilter()) ? this.chosenFilter() : ALL,
  );
  protected readonly list = computed(() => filterByCategory(this.store.exercises(), this.filter()));
  protected readonly top = computed(() => heaviest(this.store.exercises()));

  /** El de la dirección, si existe */
  protected readonly opened = computed(() => {
    const id = this.ejercicio();
    return id ? (this.store.exercise(id) ?? null) : null;
  });
  protected readonly nav = listDetail(
    '/gym',
    'ejercicio',
    computed(() => this.opened()?.id ?? null),
  );
  /** El que se ve en la ficha: el abierto o, con sitio al lado de la lista, el primero */
  protected readonly shown = computed(
    () => this.opened() ?? (this.nav.wide() ? (this.list()[0] ?? null) : null),
  );

  protected readonly summary = computed(() => {
    const s = gymSummary(this.store.exercises());
    return `${plural(s.exercises, 'ejercicio')} · ${s.prs} PR · ${s.rms} RM`;
  });

  /** Ventanas abiertas: alta y edición de ejercicio, registro y marca superada */
  protected readonly addingExercise = signal(false);
  protected readonly editingId = signal<string | null>(null);
  /** Si el ejercicio se borra (en otro dispositivo) mientras se edita, la ventana se cierra */
  protected readonly editing = computed(() => {
    const id = this.editingId();
    return id ? (this.store.exercise(id) ?? null) : null;
  });
  /** Ventana de registro: de qué ejercicio y, si se corrige uno, cuál */
  protected readonly recordForm = signal<{ exerciseId: string; recordId: string | null } | null>(
    null,
  );
  protected readonly recordFor = computed(() => {
    const open = this.recordForm();
    const exercise = open && this.store.exercise(open.exerciseId);
    if (!exercise) return null;
    if (!open.recordId) return { exercise, record: null };
    const record = exercise.records.find((r) => r.id === open.recordId);
    return record ? { exercise, record } : null;
  });
  protected readonly newBest = signal<NewBest | null>(null);

  protected setFilter(cat: string): void {
    this.nav.intro.set(false);
    this.chosenFilter.set(cat);
  }
}
