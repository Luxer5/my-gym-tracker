import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  booleanAttribute,
  computed,
  effect,
  input,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { HyroxRace } from '../../core/models';
import { fmtClock, fmtDelta, fmtMinSec } from '../../domain/format';
import {
  RACE_STATIONS,
  compareRaces,
  raceSegments,
  roxzoneOf,
  shortEvent,
} from '../../domain/race';
import {
  RACE_LEGS,
  leadAt,
  placeAt,
  placeName,
  raceTrack,
  timeAtPlace,
} from '../../domain/race-replay';
import { FORMAT_PIPES } from '../../shared/format.pipes';
import { IconComponent } from '../../shared/icon.component';
import { prefersReducedMotion } from '../../shared/motion';

/** Lo que dura la repetición de una carrera entera */
const PLAY_MS = 11_000;

interface ReplayBar {
  /** Posición del tramo en la carrera (0-15) */
  leg: number;
  sec: number;
  /** El mismo tramo en la otra carrera (0 sin comparación) */
  rival: number;
  text: string;
  delta: number | null;
  deltaText: string;
}

/**
 * Repetición de una carrera: los 8 kilómetros crecen hacia arriba y las 8 estaciones hacia abajo, a
 * la velocidad a la que pasaron. Con otra carrera se ve su silueta, por dónde iba y la ventaja en
 * cada momento. La línea del centro se arrastra para ir a cualquier punto. Se reproduce al abrir la
 * ficha; con «reducir movimiento» se ve directamente el final.
 */
@Component({
  selector: 'app-race-replay',
  imports: [IconComponent, ...FORMAT_PIPES],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './race-replay.component.html',
})
export class RaceReplayComponent implements OnDestroy {
  readonly race = input.required<HyroxRace>();
  readonly other = input<HyroxRace | null>(null);
  /** Espera para arrancar (mientras se celebra la marca, por ejemplo) */
  readonly hold = input(false, { transform: booleanAttribute });

  protected readonly legs = RACE_LEGS;
  protected readonly short = shortEvent;

  private readonly track = computed(() => raceTrack(this.race()));
  private readonly rival = computed(() => {
    const o = this.other();
    return o ? raceTrack(o) : null;
  });
  private readonly raceId = computed(() => this.race().id);

  /** Tiempo final; aparte del trazado, que se rehace cada vez que llegan datos de Firestore */
  private readonly total = computed(() => this.track().total);
  /** Segundos de carrera que se están viendo: por defecto, el final */
  private readonly t = linkedSignal(() => this.total());
  protected readonly playing = signal(false);
  private frame = 0;

  protected readonly atEnd = computed(() => this.t() >= this.track().total);
  protected readonly clock = computed(() => fmtClock(this.t()));
  /** La cifra engorda y se ensancha según avanza la carrera (en pasos, no en cada fotograma) */
  protected readonly k = computed(() => Math.round((this.t() / this.track().total) * 40) / 40);
  protected readonly place = computed(() => placeAt(this.track(), this.t()));
  protected readonly rivalPlace = computed(() => {
    const r = this.rival();
    return r ? placeAt(r, this.t()) : 0;
  });
  protected readonly where = computed(() => placeName(this.place()));
  protected readonly rivalWhere = computed(() => placeName(this.rivalPlace()));
  protected readonly lead = computed(() => {
    const r = this.rival();
    return r ? Math.round(leadAt(this.track(), r, this.t())) : 0;
  });
  protected readonly leadText = computed(() => fmtClock(Math.abs(this.lead())));
  protected readonly leadWord = computed(() =>
    this.lead() > 0 ? 'de ventaja' : this.lead() < 0 ? 'por detrás' : 'de diferencia',
  );
  /** Lo que oye un lector de pantalla al mover la línea del tiempo */
  protected readonly spoken = computed(() => {
    const o = this.other();
    const rival = o ? `, ${this.leadText()} ${this.leadWord()} sobre ${shortEvent(o.event)}` : '';
    return `${this.clock()}, ${this.where()}${rival}`;
  });

  // ── Barras y tabla ──

  private readonly bars = computed((): ReplayBar[] => {
    const other = this.other();
    const theirs = other ? raceSegments(other) : [];
    return raceSegments(this.race()).map((s, leg) => {
      const delta = other ? s.sec - theirs[leg].sec : null;
      return {
        leg,
        sec: s.sec,
        rival: theirs[leg]?.sec ?? 0,
        text: fmtMinSec(s.sec),
        delta,
        deltaText: delta === null ? '' : fmtDelta(delta),
      };
    });
  });
  protected readonly runs = computed(() => this.bars().filter((b) => b.leg % 2 === 0));
  protected readonly stations = computed(() => this.bars().filter((b) => b.leg % 2));
  protected readonly names = RACE_STATIONS;
  /** Tiempos más largos: dan la escala, la misma hacia arriba y hacia abajo */
  protected readonly scale = computed(() => {
    const top = (list: ReplayBar[]) => Math.max(1, ...list.flatMap((b) => [b.sec, b.rival]));
    const [run, station] = [top(this.runs()), top(this.stations())];
    return { run, station, top: Math.max(run, station) };
  });

  protected readonly rows = computed(() => {
    const race = this.race();
    const other = this.other();
    if (other) return compareRaces(race, other);
    const alone = { otherSec: 0, delta: 0 };
    return [
      ...raceSegments(race).map((s) => ({ label: s.label, kind: s.kind, sec: s.sec, ...alone })),
      { label: 'Roxzone', kind: 'roxzone' as const, sec: roxzoneOf(race), ...alone },
      { label: 'Total', kind: 'total' as const, sec: race.totalSec, ...alone },
    ];
  });

  constructor() {
    effect(() => {
      this.raceId();
      if (!this.hold()) untracked(() => this.play(0));
    });
  }

  protected toggle(): void {
    if (this.playing()) this.pause();
    else this.play(this.atEnd() ? 0 : this.t());
  }

  protected scrub(e: Event): void {
    this.pause();
    this.t.set(timeAtPlace(this.track(), +(e.target as HTMLInputElement).value));
  }

  private play(from: number): void {
    this.pause();
    const { total } = this.track();
    if (prefersReducedMotion()) {
      this.t.set(total);
      return;
    }
    let t = from;
    let last = 0;
    this.t.set(t);
    this.playing.set(true);
    const step = (now: number) => {
      // Tras un parón (otra pestaña, un equipo lento) sigue donde iba, sin dar un salto
      const ms = last ? Math.min(250, Math.max(0, now - last)) : 0;
      last = now;
      t = Math.min(total, t + (ms * total) / PLAY_MS);
      this.t.set(t);
      if (t < total) this.frame = requestAnimationFrame(step);
      else this.pause();
    };
    this.frame = requestAnimationFrame(step);
  }

  private pause(): void {
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.playing.set(false);
  }

  ngOnDestroy(): void {
    if (this.frame) cancelAnimationFrame(this.frame);
  }
}
