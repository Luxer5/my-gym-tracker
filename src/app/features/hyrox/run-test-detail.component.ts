import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { RunTest, RunTestKind } from '../../core/models';
import { fmtDecimal, fmtKmh, fmtMinSec } from '../../domain/format';
import {
  RUN_TEST_INFO,
  hrRangeLabel,
  paceRangeLabel,
  runTestDetail,
  runTestFigure,
  runTestLanes,
  runTestProgress,
  runTestTimeline,
  runTestValue,
  vamZones,
  vanceHrZones,
  vancePaceZones,
  zoneScale,
} from '../../domain/run-tests';
import { CountUpDirective } from '../../shared/count-up.directive';
import { FORMAT_PIPES } from '../../shared/format.pipes';
import { IconComponent } from '../../shared/icon.component';
import { LanesComponent } from '../../shared/lanes.component';
import { ProgressLineComponent } from '../../shared/progress-line.component';
import { HyroxActions } from './hyrox-actions.service';
import { zoneColor } from './zone-colors';

/**
 * Ficha de un test de carrera (VAM o Jim Vance 30'): último resultado, sus zonas de entrenamiento, los
 * tests corriendo uno contra otro, la evolución, cómo se hace e historial. Las zonas del VAM son barras proporcionales al
 * % de la VAM; las de Jim Vance, franjas sobre una escala común (de más suave a más intensa) con la
 * marca del umbral, para ver de un vistazo cuánto mide cada una y dónde cae el umbral.
 */
@Component({
  selector: 'app-run-test-detail',
  imports: [
    CountUpDirective,
    IconComponent,
    LanesComponent,
    ProgressLineComponent,
    ...FORMAT_PIPES,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './run-test-detail.component.html',
})
export class RunTestDetailComponent {
  private readonly actions = inject(HyroxActions);
  readonly kind = input.required<RunTestKind>();
  /** Tests de este tipo, del más reciente al más antiguo */
  readonly tests = input.required<readonly RunTest[]>();
  /** Ocupa la pantalla (móvil): lleva el botón de volver a la lista */
  readonly fullScreen = input(false);
  /** Pide abrir el formulario de este test */
  readonly add = output<void>();
  /** Pide abrir el formulario para corregir un test */
  readonly edit = output<RunTest>();
  readonly back = output<void>();

  protected readonly info = computed(() => RUN_TEST_INFO[this.kind()]);
  /** Las zonas salen siempre del último test */
  protected readonly latest = computed(() => this.tests()[0]);
  protected readonly progress = computed(() => {
    const t = this.latest();
    return t ? runTestProgress(t, this.tests()[1]) : null;
  });
  protected readonly lanes = computed(() => runTestLanes(this.tests()));
  protected readonly points = computed(() => runTestTimeline(this.tests()));
  /** En el VAM la cifra son metros; en el de Jim Vance, un ritmo */
  protected readonly unit = computed(() => (this.kind() === 'vam' ? 'm' : '/km'));
  protected readonly format = computed(() => (this.kind() === 'vam' ? fmtDecimal : fmtMinSec));
  protected readonly vamZones = computed(() => {
    const d = this.latest()?.distanceM;
    return this.kind() === 'vam' && d ? vamZones(d) : [];
  });
  protected readonly paceZones = computed(() => {
    const p = this.latest()?.paceSec;
    return this.kind() === 'vance30' && p ? vancePaceZones(p) : [];
  });
  protected readonly hrZones = computed(() => {
    const l = this.latest()?.lthr;
    return this.kind() === 'vance30' && l ? vanceHrZones(l) : [];
  });
  /** Posición de las zonas en la escala común y marca del umbral (ritmo FTPa / LTHR) */
  protected readonly paceScale = computed(() => {
    const p = this.latest()?.paceSec;
    return this.paceZones().length && p ? zoneScale(this.paceZones(), p) : null;
  });
  protected readonly hrScale = computed(() => {
    const l = this.latest()?.lthr;
    return this.hrZones().length && l ? zoneScale(this.hrZones(), l) : null;
  });

  protected readonly protocolOpen = signal(false);
  protected readonly historyOpen = signal(false);

  protected readonly value = runTestValue;
  protected readonly figure = runTestFigure;
  protected readonly detail = runTestDetail;
  protected readonly paceRange = paceRangeLabel;
  protected readonly hrRange = hrRangeLabel;
  protected readonly zoneColor = zoneColor;
  protected readonly kmh = fmtKmh;
  protected readonly pct = (p: number): string => `${Math.round(p * 100)} %`;

  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');

  constructor() {
    // En el móvil la ficha sustituye a la lista: el foco pasa a su título
    afterNextRender(() => {
      if (this.fullScreen()) this.heading().nativeElement.focus({ preventScroll: true });
    });
  }

  protected remove(id: string): void {
    void this.actions.deleteRunTest(id);
  }
}
