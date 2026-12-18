import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FavoritePace } from '../../core/models';
import { TrainingStore } from '../../core/state/training-store';
import { fmtKmh } from '../../domain/format';
import { PaceForm, defaultPaceForm, editPaceForm, paceToForm, readPace } from '../../domain/forms';
import { findFavorite, paceSplits, paceToKmh, paceValues, sortFavorites } from '../../domain/paces';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { FORMAT_PIPES } from '../../shared/format.pipes';
import { IconComponent } from '../../shared/icon.component';
import { prefersReducedMotion } from '../../shared/motion';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { PaceActions } from './pace-actions.service';

/**
 * Pantalla Ritmos: calculadora de velocidad (km/h) ↔ ritmo (min/km) con dos campos enlazados (se
 * escribe en cualquiera y el otro muestra la conversión), tiempos a ese ritmo en las distancias
 * habituales y ritmos favoritos, que se guardan y se vuelven a cargar con un toque
 */
@Component({
  selector: 'app-ritmos',
  imports: [IconComponent, EmptyStateComponent, SkeletonComponent, ...FORMAT_PIPES],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ritmos.component.html',
})
export class RitmosComponent {
  protected readonly store = inject(TrainingStore);
  private readonly actions = inject(PaceActions);
  private readonly calc = viewChild<ElementRef<HTMLElement>>('calc');

  protected readonly form = signal<PaceForm>(defaultPaceForm());
  /** Nombre del favorito que se va a guardar */
  protected readonly name = signal('');
  protected readonly saving = signal(false);

  private readonly reading = computed(() => readPace(this.form()));
  /** Ritmo de la calculadora en s/km; null si no hay ninguno válido */
  protected readonly pace = computed(() => {
    const r = this.reading();
    return r.ok ? r.data : null;
  });
  protected readonly error = computed(() => {
    const r = this.reading();
    return r.ok ? '' : r.error;
  });
  protected readonly splits = computed(() => {
    const p = this.pace();
    return p ? paceSplits(p) : [];
  });

  protected readonly favorites = computed(() => sortFavorites(this.store.paces()));
  /** Favorito con el ritmo de la calculadora (si ya está guardado) */
  protected readonly current = computed(() => {
    const p = this.pace();
    return p ? findFavorite(this.store.paces(), p) : undefined;
  });

  protected readonly values = paceValues;
  protected readonly kmh = (paceSec: number): string => fmtKmh(paceToKmh(paceSec));

  protected val(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }

  protected edit(patch: Partial<Pick<PaceForm, 'kmh' | 'min' | 'sec'>>): void {
    this.form.update((f) => editPaceForm(f, patch));
  }

  /** Pasa un favorito a la calculadora y la deja a la vista (en el móvil queda por encima) */
  protected load(f: FavoritePace): void {
    this.form.set(paceToForm(f.unit, f.paceSec));
    this.calc()?.nativeElement.scrollIntoView?.({
      block: 'nearest',
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  }

  protected async save(e: Event): Promise<void> {
    e.preventDefault();
    if (this.saving()) return;
    this.saving.set(true);
    const ok = await this.actions.addFavorite(this.form(), this.name());
    this.saving.set(false);
    if (ok) this.name.set('');
  }

  protected remove(f: FavoritePace): void {
    void this.actions.deleteFavorite(f.id);
  }
}
