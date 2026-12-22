import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnInit,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { HyroxTest, NewHyroxTest } from '../../core/models';
import { TrainingStore } from '../../core/state/training-store';
import {
  HyroxForm,
  OTHER_PRESET,
  defaultPreset,
  emptyHyroxForm,
  formToHyrox,
  hyroxToForm,
  repeatHyroxForm,
} from '../../domain/forms';
import { CUSTOM_STATION, HYROX_STATIONS, beatenHyrox, stationConfig } from '../../domain/hyrox';
import { ModalComponent } from '../../shared/modal.component';
import { HyroxActions } from './hyrox-actions.service';

/** Un test guardado y la mejor marca que supera, si supera alguna (al corregir uno, ninguna) */
export interface SavedHyrox {
  test: NewHyroxTest;
  previous: HyroxTest | null;
  edited: boolean;
}

/**
 * Ventana de un test Hyrox: uno nuevo (desde la ficha de una estación se abre con ella puesta) o, si
 * recibe uno, corregirlo. Según la estación se pide distancia, peso o nada (con valores habituales y
 * la opción de escribir otro); en «Otro» se escribe el nombre.
 */
@Component({
  selector: 'app-hyrox-form',
  imports: [ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './hyrox-form.component.html',
})
export class HyroxFormComponent implements OnInit {
  private readonly actions = inject(HyroxActions);
  private readonly store = inject(TrainingStore);
  /** Test que se repite: su estación y su distancia o peso vienen puestos */
  readonly repeat = input<Pick<HyroxTest, 'station' | 'param'> | null>(null);
  /** Test que se corrige; sin él, se guarda uno nuevo */
  readonly test = input<HyroxTest | null>(null);
  readonly saved = output<SavedHyrox>();
  readonly closed = output<void>();

  protected readonly stations = HYROX_STATIONS;
  protected readonly OTHER = OTHER_PRESET;
  protected readonly form = signal<HyroxForm>(emptyHyroxForm());
  protected readonly saving = signal(false);

  protected readonly cfg = computed(() => stationConfig(this.form().station));
  protected readonly isCustomStation = computed(() => this.form().station === CUSTOM_STATION);
  protected readonly isOther = computed(() => this.form().preset === OTHER_PRESET);

  private readonly stationField = viewChild.required<ElementRef<HTMLElement>>('stationField');
  private readonly minutesField = viewChild.required<ElementRef<HTMLElement>>('minutesField');

  constructor() {
    // Con la estación puesta, lo primero que falta es el tiempo
    afterNextRender(() =>
      (this.repeat() || this.test()
        ? this.minutesField()
        : this.stationField()
      ).nativeElement.focus(),
    );
  }

  ngOnInit(): void {
    const test = this.test();
    const repeat = this.repeat();
    if (test) this.form.set(hyroxToForm(test));
    else if (repeat) this.form.set(repeatHyroxForm(repeat));
  }

  protected val(e: Event): string {
    return (e.target as HTMLInputElement | HTMLSelectElement).value;
  }

  protected patch(p: Partial<HyroxForm>): void {
    this.form.update((f) => ({ ...f, ...p }));
  }

  /** Al cambiar de estación se vuelve a su primer valor habitual */
  protected setStation(station: string): void {
    this.patch({ station, preset: defaultPreset(station), custom: '' });
  }

  protected async save(e: Event): Promise<void> {
    e.preventDefault();
    if (this.saving()) return;
    this.saving.set(true);
    // La marca que supera se busca antes de guardar: después la lista ya trae el test nuevo
    const res = formToHyrox(this.form());
    const editing = this.test();
    const previous = res.ok && !editing ? beatenHyrox(this.store.hyrox(), res.data) : null;
    const ok = editing
      ? await this.actions.updateTest(editing.id, this.form())
      : await this.actions.addTest(this.form());
    this.saving.set(false);
    if (!ok) return;
    if (res.ok) this.saved.emit({ test: res.data, previous, edited: !!editing });
    this.closed.emit();
  }
}
