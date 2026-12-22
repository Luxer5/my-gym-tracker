import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { SyncService } from '../../core/services/sync.service';
import { IconComponent } from '../../shared/icon.component';

/** Lo que tarda en salir «Subiendo…»: casi siempre se guarda antes y sería un parpadeo */
export const UPLOADING_MS = 1500;

/** Aviso de la cabecera: sin conexión o cambios que aún están subiendo. Si todo va bien, nada */
@Component({
  selector: 'app-sync-chip',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'status' },
  template: `@if (text(); as t) {
    <span class="sync-chip" [title]="hint()"
      ><svg [appIcon]="sync.online() ? 'upload' : 'offline'"></svg>{{ t }}</span
    >
  }`,
})
export class SyncChipComponent {
  protected readonly sync = inject(SyncService);
  private readonly uploading = signal(false);

  protected readonly text = computed(() =>
    !this.sync.online() ? 'Sin conexión' : this.uploading() ? 'Subiendo…' : '',
  );
  protected readonly hint = computed(() =>
    this.sync.online()
      ? 'Los últimos cambios se están subiendo'
      : 'Puedes seguir: lo que guardes se subirá al volver la conexión',
  );

  constructor() {
    effect((onCleanup) => {
      if (!this.sync.pending()) return this.uploading.set(false);
      const timer = setTimeout(() => this.uploading.set(true), UPLOADING_MS);
      onCleanup(() => clearTimeout(timer));
    });
  }
}
