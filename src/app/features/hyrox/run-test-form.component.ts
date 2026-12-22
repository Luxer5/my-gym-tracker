import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { NewRunTest, RunTest, RunTestKind } from '../../core/models';
import { TrainingStore } from '../../core/state/training-store';
import { RunTestForm, emptyRunTestForm, formToRunTest, runTestToForm } from '../../domain/forms';
import { RUN_TEST_INFO, beatenRunTest } from '../../domain/run-tests';
import { AutofocusDirective } from '../../shared/autofocus.directive';
import { ModalComponent } from '../../shared/modal.component';
import { HyroxActions } from './hyrox-actions.service';

/** Un test nuevo guardado y el mejor hasta ahora, si lo supera */
export interface SavedRunTest {
  test: NewRunTest;
  previous: RunTest | null;
}

/**
 * Ventana de un test de carrera, nuevo o, si recibe uno, para corregirlo: metros en 6' (VAM) o ritmo,
 * FC y potencia (Jim Vance)
 */
@Component({
  selector: 'app-run-test-form',
  imports: [AutofocusDirective, ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './run-test-form.component.html',
})
export class RunTestFormComponent implements OnInit {
  private readonly actions = inject(HyroxActions);
  private readonly store = inject(TrainingStore);
  readonly kind = input.required<RunTestKind>();
  /** Test que se corrige; sin él, se guarda uno nuevo */
  readonly test = input<RunTest | null>(null);
  /** Solo al guardar uno nuevo */
  readonly saved = output<SavedRunTest>();
  readonly closed = output<void>();

  protected readonly info = computed(() => RUN_TEST_INFO[this.kind()]);
  protected readonly form = signal<RunTestForm>(emptyRunTestForm('vam'));
  protected readonly saving = signal(false);

  ngOnInit(): void {
    const test = this.test();
    this.form.set(test ? runTestToForm(test) : emptyRunTestForm(this.kind()));
  }

  protected val(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }

  protected patch(p: Partial<RunTestForm>): void {
    this.form.update((f) => ({ ...f, ...p }));
  }

  protected async save(e: Event): Promise<void> {
    e.preventDefault();
    if (this.saving()) return;
    this.saving.set(true);
    const editing = this.test();
    if (editing) {
      const ok = await this.actions.updateRunTest(editing.id, this.form());
      this.saving.set(false);
      if (ok) this.closed.emit();
      return;
    }
    const res = formToRunTest(this.form());
    const previous = res.ok ? beatenRunTest(this.store.runTests(), res.data) : null;
    const ok = await this.actions.addRunTest(this.form());
    this.saving.set(false);
    if (!ok) return;
    if (res.ok) this.saved.emit({ test: res.data, previous });
    this.closed.emit();
  }
}
