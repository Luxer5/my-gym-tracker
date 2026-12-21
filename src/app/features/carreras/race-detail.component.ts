import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TrainingStore } from '../../core/state/training-store';
import { fmtDay, fmtMinSec, fmtPace } from '../../domain/format';
import {
  avgRun,
  blockGains,
  compareRaces,
  previousRace,
  raceInsights,
  runExtremes,
  shortEvent,
  sortRaces,
  trainingComparison,
} from '../../domain/race';
import { raceGap } from '../../domain/race-replay';
import { ChartDirective } from '../../shared/chart.directive';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { FORMAT_PIPES } from '../../shared/format.pipes';
import { IconComponent } from '../../shared/icon.component';
import { SegmentedBarComponent } from '../../shared/segmented-bar.component';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { RaceActions } from './race-actions.service';
import { breakdownParts, deltaChart, gapChart, lapsChart } from './race-charts';
import { RaceRecordComponent } from './race-record.component';
import { RaceReplayComponent } from './race-replay.component';

/**
 * Ficha de una carrera: la repetición tramo a tramo, el reparto del tiempo, gráficas y conclusiones.
 * La carrera con la que se compara (por defecto, la anterior de la misma división) se elige en la
 * repetición y afecta a toda la ficha. En todas partes, esta carrera va en el lima y la otra, en gris
 * y hueca.
 */
@Component({
  selector: 'app-race-detail',
  imports: [
    IconComponent,
    RouterLink,
    ChartDirective,
    EmptyStateComponent,
    RaceRecordComponent,
    RaceReplayComponent,
    SegmentedBarComponent,
    SkeletonComponent,
    ...FORMAT_PIPES,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './race-detail.component.html',
})
export class RaceDetailComponent implements OnDestroy {
  protected readonly store = inject(TrainingStore);
  protected readonly actions = inject(RaceActions);
  private readonly router = inject(Router);

  /** Id de la ruta /carreras/:id */
  readonly id = input.required<string>();

  protected readonly race = computed(() => this.store.race(this.id()) ?? null);
  protected readonly short = shortEvent;
  protected readonly subtitle = computed(() => {
    const r = this.race();
    return r ? [fmtDay(r.date), r.division, r.ageGroup, r.athlete].filter(Boolean).join(' · ') : '';
  });
  /** Recién guardada y con mejor marca: la que supera, para celebrarlo */
  protected readonly beaten = computed(() => {
    const record = this.actions.record();
    return record?.id === this.id() ? record.previous : null;
  });

  protected readonly stats = computed(() => {
    const r = this.race();
    if (!r) return null;
    return { pace: avgRun(r), ...runExtremes(r) };
  });

  protected readonly parts = computed(() => {
    const r = this.race();
    return r ? breakdownParts(r) : [];
  });
  /** Bajo la barra: cada parte con su cifra, su ritmo o su porcentaje y lo que cambia */
  protected readonly blocks = computed(() => {
    const r = this.race();
    if (!r) return [];
    const o = this.other();
    const gains = o ? blockGains(o, r) : [];
    const parts = this.parts();
    const whole = parts.reduce((sum, p) => sum + p.value, 0) || 1;
    return parts.map((p, i) => {
      const share = `${Math.round((p.value / whole) * 100)} % del total`;
      return {
        ...p,
        sub: i === 0 ? `${fmtPace(avgRun(r))} · ${share}` : share,
        delta: gains[i]?.delta ?? null,
      };
    });
  });
  protected readonly insights = computed(() => {
    const r = this.race();
    return r ? raceInsights(r) : [];
  });
  protected readonly training = computed(() => {
    const r = this.race();
    return r ? trainingComparison(r, this.store.hyrox()) : [];
  });

  // ── Comparación con otra carrera ──

  protected readonly others = computed(() => {
    const r = this.race();
    return r ? sortRaces(this.store.races()).filter((o) => o.id !== r.id) : [];
  });
  /** La anterior de la misma división o, si no hay, la más reciente de las demás */
  private readonly usualRival = computed(() => {
    const r = this.race();
    if (!r) return null;
    return previousRace(r, this.store.races())?.id ?? this.others()[0]?.id ?? null;
  });
  /** Carrera con la que se compara; la elegida se mantiene aunque lleguen datos nuevos */
  protected readonly compareId = linkedSignal(() => {
    this.id();
    return this.usualRival();
  });
  protected readonly other = computed(() => {
    const id = this.compareId();
    return id ? (this.store.race(id) ?? null) : null;
  });
  protected readonly comparison = computed(() => {
    const r = this.race();
    const o = this.other();
    return r && o ? compareRaces(r, o) : [];
  });
  protected readonly totalDelta = computed(() => this.comparison().at(-1)?.delta ?? null);

  // ── Gráficas ──

  protected readonly lapsConfig = computed(() => {
    const r = this.race();
    return r ? lapsChart(r, this.other()) : null;
  });
  protected readonly lapsLabel = computed(() => {
    const s = this.stats();
    if (!s) return '';
    const lap = (l: { index: number; sec: number }) =>
      `${fmtMinSec(l.sec)} en el kilómetro ${l.index + 1}`;
    return `Tiempo de cada kilómetro: el mejor, ${lap(s.best)}; el peor, ${lap(s.worst)}`;
  });
  protected readonly gapConfig = computed(() => {
    const r = this.race();
    const o = this.other();
    return r && o ? gapChart(raceGap(r, o), o.event) : null;
  });
  protected readonly deltaConfig = computed(() => {
    const o = this.other();
    const rows = this.comparison();
    return o && rows.length ? deltaChart(rows, o.event) : null;
  });

  protected selectOther(e: Event): void {
    this.compareId.set((e.target as HTMLSelectElement).value || null);
  }

  protected async remove(): Promise<void> {
    if (await this.actions.remove(this.id())) await this.router.navigate(['/carreras']);
  }

  ngOnDestroy(): void {
    this.actions.celebrated();
  }
}
