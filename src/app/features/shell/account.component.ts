import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { AuthGateway } from '../../core/auth/auth-gateway';
import { DownloadService } from '../../core/services/download.service';
import { SyncService } from '../../core/services/sync.service';
import { TrainingStore } from '../../core/state/training-store';
import { CSV_TABLES, CsvTable, TrainingData, backupFile, csvFile } from '../../domain/export';
import { AutofocusDirective } from '../../shared/autofocus.directive';
import { AvatarComponent } from '../../shared/avatar.component';
import { IconComponent } from '../../shared/icon.component';
import { ModalComponent } from '../../shared/modal.component';

/** Ventana «Tu cuenta»: quién eres, si está todo subido, copia de los datos y cerrar sesión */
@Component({
  selector: 'app-account',
  imports: [AutofocusDirective, AvatarComponent, IconComponent, ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './account.component.html',
})
export class AccountComponent {
  private readonly store = inject(TrainingStore);
  private readonly download = inject(DownloadService);
  protected readonly sync = inject(SyncService);
  protected readonly user = inject(AuthGateway).user;

  readonly closed = output<void>();
  readonly signOut = output<void>();

  protected readonly tables = CSV_TABLES;
  /** Hasta que no ha llegado todo, la copia saldría incompleta */
  protected readonly ready = this.store.allLoaded;
  protected readonly status = computed(() => {
    if (!this.sync.pending())
      return this.sync.online() ? 'Todo guardado en la nube' : 'Sin conexión';
    return this.sync.online()
      ? 'Subiendo los últimos cambios…'
      : 'Sin conexión: hay cambios por subir';
  });

  private data(): TrainingData {
    const s = this.store;
    return {
      exercises: s.exercises(),
      hyrox: s.hyrox(),
      runTests: s.runTests(),
      races: s.races(),
      paces: s.paces(),
    };
  }

  protected saveBackup(): void {
    this.download.save(backupFile(this.data()));
  }

  protected saveCsv(table: CsvTable): void {
    this.download.save(csvFile(table, this.data()));
  }
}
