import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { HyroxTest, RUN_TEST_KINDS, RunTest, RunTestKind } from '../../core/models';
import { TrainingStore } from '../../core/state/training-store';
import { fmtDay, fmtDelta, fmtMinSec, plural } from '../../domain/format';
import {
  HyroxGroup,
  groupKey,
  hyroxGroups,
  hyroxSummary,
  hyroxTimeline,
  lastTestDate,
} from '../../domain/hyrox';
import { RUN_TEST_INFO, runTestFigure, runTestTimeline, runTestsOf } from '../../domain/run-tests';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { IconComponent } from '../../shared/icon.component';
import { listDetail } from '../../shared/list-detail';
import { MarkerDirective } from '../../shared/marker.directive';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { HyroxFormComponent, SavedHyrox } from './hyrox-form.component';
import { NewMark, NewMarkComponent, runMark, stationMark } from './new-mark.component';
import { RunTestDetailComponent } from './run-test-detail.component';
import { RunTestFormComponent, SavedRunTest } from './run-test-form.component';
import { StationDetailComponent } from './station-detail.component';
import { TestRowComponent } from './test-row.component';

/** Clave de un test de carrera en la dirección: «run:vam» (las estaciones usan la de su grupo) */
const runKey = (kind: RunTestKind): string => `run:${kind}`;

/**
 * Pantalla Hyrox: la lista de tests, por estación y de carrera (VAM, Jim Vance 30'), y la ficha del
 * elegido (`/hyrox?test=<clave>`). Con sitio van una al lado de la otra; en el móvil, de una en una.
 */
@Component({
  selector: 'app-hyrox',
  imports: [
    EmptyStateComponent,
    HyroxFormComponent,
    IconComponent,
    MarkerDirective,
    NewMarkComponent,
    RunTestDetailComponent,
    RunTestFormComponent,
    SkeletonComponent,
    StationDetailComponent,
    TestRowComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './hyrox.component.html',
})
export class HyroxComponent {
  protected readonly store = inject(TrainingStore);

  /** Clave del test abierto (parámetro de la dirección) */
  readonly test = input<string>();

  private readonly groups = computed(() => hyroxGroups(this.store.hyrox()));
  /** Tests de cada tipo de carrera, del más reciente al más antiguo */
  private readonly runs = computed(() =>
    RUN_TEST_KINDS.map((kind) => ({
      kind,
      key: runKey(kind),
      tests: runTestsOf(this.store.runTests(), kind),
    })),
  );

  protected readonly stationRows = computed(() =>
    this.groups().map((g) => ({
      key: g.key,
      name: g.station,
      sub: [g.paramLabel, fmtDay(lastTestDate(g))].filter(Boolean).join(' · '),
      value: fmtMinSec(g.best.totalSec),
      tag: g.improvement > 0 ? fmtDelta(-g.improvement) : plural(g.entries.length, 'test'),
      better: g.improvement > 0,
      points: hyroxTimeline(g.entries),
    })),
  );
  protected readonly runRows = computed(() =>
    this.runs().map(({ kind, key, tests }) => {
      const latest = tests[0];
      const info = RUN_TEST_INFO[kind];
      const figure = latest ? runTestFigure(latest) : 0;
      return {
        key,
        name: info.name,
        sub: [`${info.minutes} min`, fmtDay(latest?.date)].filter(Boolean).join(' · '),
        value: latest ? (kind === 'vam' ? String(figure) : fmtMinSec(figure)) : '',
        tag: !latest ? 'Sin hacer' : kind === 'vam' ? 'm' : '/km',
        points: runTestTimeline(tests),
      };
    }),
  );
  /** Todas las filas, para recolocar la marca cuando cambian */
  protected readonly rows = computed(() => [...this.stationRows(), ...this.runRows()]);

  /** El de la dirección, si existe */
  private readonly openedKey = computed(() => {
    const key = this.test();
    return key && this.rows().some((r) => r.key === key) ? key : null;
  });
  protected readonly nav = listDetail('/hyrox', 'test', this.openedKey);
  /** El que se ve en la ficha: el abierto o, con sitio al lado de la lista, el primero */
  protected readonly shownKey = computed(
    () =>
      this.openedKey() ??
      (this.nav.wide() && this.store.hyroxLoaded() && this.store.runTestsLoaded()
        ? this.rows()[0].key
        : null),
  );
  protected readonly shownGroup = computed(
    (): HyroxGroup | null => this.groups().find((g) => g.key === this.shownKey()) ?? null,
  );
  protected readonly shownRun = computed(
    () => this.runs().find((r) => r.key === this.shownKey()) ?? null,
  );

  protected readonly summary = computed(() => {
    const s = hyroxSummary(this.store.hyrox());
    return `${plural(s.tests, 'test')} · ${s.stations} ${s.stations === 1 ? 'estación' : 'estaciones'}`;
  });

  /** Ventanas abiertas: test de estación (nuevo, repetido o que se corrige), de carrera y récord */
  protected readonly stationForm = signal<{
    repeat?: HyroxTest | null;
    test?: HyroxTest;
  } | null>(null);
  protected readonly runForm = signal<{ kind: RunTestKind; test?: RunTest } | null>(null);
  protected readonly newMark = signal<NewMark | null>(null);

  protected onSaved(saved: SavedHyrox): void {
    this.newMark.set(stationMark(this.store.hyrox(), saved));
    // La ficha pasa a la del test guardado: con la lista al lado o si al corregirlo cambia de grupo
    const key = groupKey(saved.test);
    if (this.nav.wide() || (saved.edited && key !== this.shownKey())) this.nav.open(key);
  }

  protected onRunSaved(saved: SavedRunTest): void {
    this.newMark.set(runMark(this.store.runTests(), saved));
  }
}
