import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TrainingStore } from '../../core/state/training-store';
import { fmtClock, fmtDay, plural } from '../../domain/format';
import { raceCards, racesOverview, shortEvent } from '../../domain/race';
import { CountUpDirective } from '../../shared/count-up.directive';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { FORMAT_PIPES } from '../../shared/format.pipes';
import { IconComponent } from '../../shared/icon.component';
import { ProgressLineComponent } from '../../shared/progress-line.component';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { RaceShapeComponent, ShapeScale } from './race-shape.component';

/**
 * Pantalla Carreras: la mejor marca con su evolución y de dónde viene la mejora (running, estaciones
 * y Roxzone), y una fila por carrera con su silueta
 */
@Component({
  selector: 'app-carreras',
  imports: [
    CountUpDirective,
    EmptyStateComponent,
    IconComponent,
    ProgressLineComponent,
    RaceShapeComponent,
    RouterLink,
    SkeletonComponent,
    ...FORMAT_PIPES,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './carreras.component.html',
})
export class CarrerasComponent {
  protected readonly store = inject(TrainingStore);
  protected readonly clock = fmtClock;
  protected readonly short = shortEvent;

  protected readonly overview = computed(() => racesOverview(this.store.races()));
  protected readonly summary = computed(() => {
    const { count } = this.overview();
    return count
      ? `${plural(count, 'carrera')} con tu resultado oficial de HYROX`
      : 'Tus resultados oficiales de HYROX';
  });

  protected readonly rows = computed(() => {
    const best = this.overview().best?.totalSec ?? 0;
    return raceCards(this.store.races()).map((c) => {
      const r = c.race;
      return {
        ...c,
        sub: [fmtDay(r.date), r.division].filter(Boolean).join(' · '),
        ranks: [
          r.rankOverall && `Puesto ${r.rankOverall}`,
          r.rankAgeGroup && `${r.rankAgeGroup} en ${r.ageGroup || 'tu grupo de edad'}`,
        ]
          .filter(Boolean)
          .join(' · '),
        // La cifra se ensancha cuanto más cerca queda de la mejor (nada a partir de un 20 % más)
        k: Math.max(0, 1 - ((r.totalSec - best) / (best || 1)) * 5),
      };
    });
  });

  /** Una misma escala para todas las siluetas */
  protected readonly scale = computed((): ShapeScale => {
    const races = this.store.races();
    return {
      run: Math.max(1, ...races.flatMap((r) => r.runs)),
      station: Math.max(1, ...races.flatMap((r) => r.stations)),
    };
  });
}
