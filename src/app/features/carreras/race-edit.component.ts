import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { HyroxRace } from '../../core/models';
import { TrainingStore } from '../../core/state/training-store';
import { RaceForm, raceToForm } from '../../domain/race-forms';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { IconComponent } from '../../shared/icon.component';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { RaceActions } from './race-actions.service';
import { RaceFormComponent } from './race-form.component';

/** Corregir una carrera guardada (`/carreras/:id/editar`) */
@Component({
  selector: 'app-race-edit',
  imports: [EmptyStateComponent, IconComponent, RaceFormComponent, RouterLink, SkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<section id="race-edit">
    <a class="back-link" [routerLink]="back()"
      ><svg appIcon="back"></svg>{{ race()?.event ?? 'Carreras' }}</a
    >
    <div class="section-head">
      <h1 class="section-title">Editar carrera</h1>
    </div>
    @if (form(); as f) {
      <div class="race-edit-card">
        <app-race-form
          [initial]="f"
          [saving]="saving()"
          submitLabel="Guardar cambios"
          [cancelLink]="back()"
          (submitted)="save($event)"
        />
      </div>
    } @else if (store.racesLoaded()) {
      <app-empty-state icon="flag">Esta carrera ya no existe.</app-empty-state>
    } @else {
      <app-skeleton variant="detail" />
    }
  </section>`,
})
export class RaceEditComponent {
  protected readonly store = inject(TrainingStore);
  private readonly actions = inject(RaceActions);
  private readonly router = inject(Router);

  /** Id de la ruta */
  readonly id = input.required<string>();

  protected readonly race = computed(() => this.store.race(this.id()) ?? null);
  protected readonly back = computed(() => (this.race() ? `/carreras/${this.id()}` : '/carreras'));
  /** Se rellena al abrir; lo que se escribe no se pierde si llegan datos nuevos */
  protected readonly form = linkedSignal<HyroxRace | null, RaceForm | null>({
    source: () => this.race(),
    computation: (race, prev) =>
      race && prev?.source?.id === race.id ? prev.value : race && raceToForm(race),
  });
  protected readonly saving = signal(false);

  protected async save(f: RaceForm): Promise<void> {
    this.saving.set(true);
    const ok = await this.actions.update(this.id(), f);
    this.saving.set(false);
    if (ok) await this.router.navigateByUrl(this.back());
  }
}
