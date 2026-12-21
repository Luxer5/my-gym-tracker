import { Location } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { TrainingStore } from '../../core/state/training-store';
import { plural } from '../../domain/format';
import { ALL, categoryFilters, filterByCategory, gymSummary, heaviest } from '../../domain/records';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { IconComponent } from '../../shared/icon.component';
import { MarkerDirective } from '../../shared/marker.directive';
import { WIDE, mediaSignal } from '../../shared/media';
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
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly ALL = ALL;

  /** Id del ejercicio abierto (parámetro de la dirección) */
  readonly ejercicio = input<string>();
  /** Lista y ficha a la vez */
  protected readonly wide = mediaSignal(WIDE);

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
  /** El que se ve en la ficha: el abierto o, con sitio al lado de la lista, el primero */
  protected readonly shown = computed(
    () => this.opened() ?? (this.wide() ? (this.list()[0] ?? null) : null),
  );
  protected readonly showList = computed(() => this.wide() || !this.opened());
  /** La lista entra en cascada solo la primera vez, no al volver de una ficha */
  protected readonly intro = signal(true);
  /** Se llegó a la ficha desde la lista: volver es ir atrás en el historial */
  private cameFromList = false;

  protected readonly summary = computed(() => {
    const s = gymSummary(this.store.exercises());
    return `${plural(s.exercises, 'ejercicio')} · ${s.prs} PR · ${s.rms} RM`;
  });

  /** Ventanas abiertas: alta y edición de ejercicio, nuevo registro (id del ejercicio) y marca superada */
  protected readonly addingExercise = signal(false);
  protected readonly editingId = signal<string | null>(null);
  /** Si el ejercicio se borra (en otro dispositivo) mientras se edita, la ventana se cierra */
  protected readonly editing = computed(() => {
    const id = this.editingId();
    return id ? (this.store.exercise(id) ?? null) : null;
  });
  protected readonly recordForId = signal<string | null>(null);
  protected readonly recordFor = computed(() => {
    const id = this.recordForId();
    return id ? (this.store.exercise(id) ?? null) : null;
  });
  protected readonly newBest = signal<NewBest | null>(null);

  /** Último ejercicio abierto, para devolver el foco a su fila */
  private lastOpened: string | null = null;

  constructor() {
    // En el móvil la ficha tapa la lista: al volver, el foco regresa a la fila de la que se salió
    afterRenderEffect(() => {
      const id = this.opened()?.id ?? null;
      const back = !id && this.showList() ? this.lastOpened : null;
      this.lastOpened = id;
      if (!back) return;
      [...this.host.querySelectorAll<HTMLElement>('[data-marker]')]
        .find((el) => el.dataset['marker'] === back)
        ?.querySelector<HTMLElement>('.ex-row')
        ?.focus({ preventScroll: true });
    });
  }

  protected setFilter(cat: string): void {
    this.intro.set(false);
    this.chosenFilter.set(cat);
  }

  protected open(id: string): void {
    const wide = this.wide();
    this.intro.set(false);
    this.cameFromList = !wide;
    void this.router.navigate(['/gym'], {
      queryParams: { ejercicio: id },
      // Con la lista al lado no se pierde el sitio ni se llena el historial de ejercicios
      replaceUrl: wide,
      scroll: wide ? 'manual' : 'after-transition',
    });
  }

  protected toList(): void {
    if (this.cameFromList) this.location.back();
    else void this.router.navigate(['/gym'], { replaceUrl: true });
    this.cameFromList = false;
  }
}
