import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { HyroxTest, RunTest } from '../../core/models';
import { fmtDay, fmtDecimal, fmtDelta, fmtMinSec } from '../../domain/format';
import { groupKey, hyroxLanes, hyroxTimeline, paramLabel } from '../../domain/hyrox';
import { Lane } from '../../domain/lanes';
import { ProgressPoint } from '../../domain/progression';
import {
  RUN_TEST_INFO,
  runTestDiff,
  runTestFigure,
  runTestLanes,
  runTestTimeline,
  runTestValue,
} from '../../domain/run-tests';
import { CelebrationComponent } from '../../shared/celebration.component';
import { LanesComponent } from '../../shared/lanes.component';
import { SavedHyrox } from './hyrox-form.component';
import { SavedRunTest } from './run-test-form.component';

/** Lo que enseña la celebración de un test que supera la mejor marca */
export interface NewMark {
  name: string;
  value: number;
  from: number;
  format: (n: number) => string;
  unit: string;
  gain: string;
  against: [string, string];
  /** El test nuevo contra la marca que supera */
  lanes: Lane[];
  points: ProgressPoint[];
}

/**
 * Récord en una estación; null si no supera ninguna marca. Da igual que `tests` traiga ya el test
 * nuevo: la evolución junta los del mismo día.
 */
export function stationMark(tests: readonly HyroxTest[], saved: SavedHyrox): NewMark | null {
  const { previous } = saved;
  if (!previous) return null;
  const test: HyroxTest = { ...saved.test, id: '' };
  const all = tests.filter((t) => groupKey(t) === groupKey(test));
  return {
    name: [test.station, paramLabel(test)].filter(Boolean).join(' '),
    value: test.totalSec,
    from: previous.totalSec,
    format: fmtMinSec,
    unit: '',
    gain: fmtDelta(test.totalSec - previous.totalSec),
    against: [`sobre los ${fmtMinSec(previous.totalSec)}`, `del ${fmtDay(previous.date)}`],
    lanes: hyroxLanes([test, previous]),
    points: hyroxTimeline([...all, test]),
  };
}

/** Récord en un test de carrera; null si no supera ninguna marca */
export function runMark(tests: readonly RunTest[], saved: SavedRunTest): NewMark | null {
  const { previous } = saved;
  if (!previous) return null;
  const test: RunTest = { ...saved.test, id: '' };
  const vam = test.kind === 'vam';
  return {
    name: RUN_TEST_INFO[test.kind].name,
    value: runTestFigure(test),
    from: runTestFigure(previous),
    format: vam ? fmtDecimal : fmtMinSec,
    unit: vam ? 'm' : '/km',
    gain: runTestDiff(test, previous),
    against: [`sobre los ${runTestValue(previous)}`, `del ${fmtDay(previous.date)}`],
    lanes: runTestLanes([test, previous]),
    points: runTestTimeline([...tests.filter((t) => t.kind === test.kind), test]),
  };
}

/** Celebración de un test que supera la mejor marca: corre contra ella y le gana */
@Component({
  selector: 'app-new-mark',
  imports: [CelebrationComponent, LanesComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@let m = mark();
    <app-celebration
      title="Nuevo récord"
      [name]="m.name"
      [value]="m.value"
      [from]="m.from"
      [format]="m.format"
      [unit]="m.unit"
      [gain]="m.gain"
      [against]="m.against"
      [points]="points()"
      [chartLabel]="'Evolución de ' + m.name"
      (closed)="closed.emit()"
    >
      <ng-template>
        <app-lanes [lanes]="m.lanes" [label]="'Tests de ' + m.name" [replay]="false" />
      </ng-template>
    </app-celebration>`,
})
export class NewMarkComponent {
  readonly mark = input.required<NewMark>();
  readonly closed = output<void>();
  /** Con dos tests, las calles ya lo dicen todo */
  protected readonly points = computed(() =>
    this.mark().points.length > 2 ? this.mark().points : [],
  );
}
