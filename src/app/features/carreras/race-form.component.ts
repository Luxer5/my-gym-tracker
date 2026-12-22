import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { parseDuration } from '../../domain/format';
import { RACE_DIVISIONS, RACE_STATIONS } from '../../domain/race';
import { RaceForm, formSplits } from '../../domain/race-forms';
import { FORMAT_PIPES } from '../../shared/format.pipes';

/** Formulario de una carrera: sus datos, los 16 tramos y el total. Lo usan importar y corregir. */
@Component({
  selector: 'app-race-form',
  imports: [RouterLink, ...FORMAT_PIPES],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './race-form.component.html',
})
export class RaceFormComponent {
  /** Con qué se rellena; si llega otro (se pega otro resultado), se empieza de nuevo */
  readonly initial = input.required<RaceForm>();
  readonly saving = input(false);
  readonly submitLabel = input('Guardar carrera');
  readonly cancelLink = input('/carreras');
  readonly submitted = output<RaceForm>();

  protected readonly stations = RACE_STATIONS;
  protected readonly divisions = RACE_DIVISIONS;
  protected readonly form = linkedSignal(() => this.initial());

  /** Suma de los tramos escritos y total resultante (ayuda bajo el campo «Total») */
  protected readonly splits = computed(() => formSplits(this.form()));
  protected readonly computedTotal = computed(() => {
    const s = this.splits();
    return s.complete ? s.sum + (parseDuration(this.form().roxzone) ?? 0) : null;
  });

  protected val(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }

  protected patch(p: Partial<RaceForm>): void {
    this.form.update((f) => ({ ...f, ...p }));
  }

  protected setRun(i: number, value: string): void {
    this.patch({ runs: this.form().runs.map((v, k) => (k === i ? value : v)) });
  }

  protected setStation(i: number, value: string): void {
    this.patch({ stations: this.form().stations.map((v, k) => (k === i ? value : v)) });
  }

  protected submit(e: Event): void {
    e.preventDefault();
    if (!this.saving()) this.submitted.emit(this.form());
  }
}
