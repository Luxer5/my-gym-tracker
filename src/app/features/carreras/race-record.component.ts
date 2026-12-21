import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { HyroxRace } from '../../core/models';
import { fmtDay, fmtDelta, fmtDuration } from '../../domain/format';
import { raceLanes, raceTimeline } from '../../domain/race';
import { CelebrationComponent } from '../../shared/celebration.component';
import { LanesComponent } from '../../shared/lanes.component';

/** Celebración de una carrera que mejora la mejor marca de su división: corre contra ella y le gana */
@Component({
  selector: 'app-race-record',
  imports: [CelebrationComponent, LanesComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@let r = race();
    @let p = previous();
    <app-celebration
      title="Nueva marca"
      [name]="r.event"
      action="Ver la carrera"
      [value]="r.totalSec"
      [from]="p.totalSec"
      [format]="format"
      [gain]="gain()"
      [against]="against()"
      [points]="points()"
      chartLabel="Evolución del tiempo oficial"
      (closed)="closed.emit()"
    >
      <ng-template>
        <app-lanes [lanes]="lanes()" label="Las dos carreras" [replay]="false" />
      </ng-template>
    </app-celebration>`,
})
export class RaceRecordComponent {
  readonly race = input.required<HyroxRace>();
  /** La marca que mejora */
  readonly previous = input.required<HyroxRace>();
  /** Todas las carreras, para la evolución en su división */
  readonly races = input<readonly HyroxRace[]>([]);
  readonly closed = output<void>();

  protected readonly format = fmtDuration;
  protected readonly gain = computed(() =>
    fmtDelta(this.race().totalSec - this.previous().totalSec),
  );
  protected readonly against = computed((): [string, string] => {
    const p = this.previous();
    return [`sobre los ${fmtDuration(p.totalSec)}`, `de ${p.event}, ${fmtDay(p.date)}`];
  });
  protected readonly lanes = computed(() => raceLanes([this.race(), this.previous()]));
  /** Con dos carreras, las calles ya lo dicen todo */
  protected readonly points = computed(() => {
    const points = raceTimeline(this.races().filter((r) => r.division === this.race().division));
    return points.length > 2 ? points : [];
  });
}
