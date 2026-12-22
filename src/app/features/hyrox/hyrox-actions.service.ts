import { Injectable, inject } from '@angular/core';
import { TrainingRepository } from '../../core/data/training-repository';
import { ConfirmService } from '../../core/services/confirm.service';
import { NotifyService } from '../../core/services/notify.service';
import { SaveService } from '../../core/services/save.service';
import { TrainingStore } from '../../core/state/training-store';
import { fmtDmy, fmtMinSec } from '../../domain/format';
import { HyroxForm, RunTestForm, formToHyrox, formToRunTest, sameFields } from '../../domain/forms';
import { RUN_TEST_INFO, runTestValue } from '../../domain/run-tests';

/** Casos de uso de Hyrox. Los métodos que guardan devuelven true si se guardó. */
@Injectable({ providedIn: 'root' })
export class HyroxActions {
  private readonly repo = inject(TrainingRepository);
  private readonly store = inject(TrainingStore);
  private readonly notify = inject(NotifyService);
  private readonly confirm = inject(ConfirmService);
  private readonly saver = inject(SaveService);

  async addTest(f: HyroxForm): Promise<boolean> {
    const res = formToHyrox(f);
    if (!res.ok) {
      this.notify.alert(res.error);
      return false;
    }
    const t = res.data;
    return this.saver.run(`${t.station} · ${fmtMinSec(t.totalSec)} guardado ✓`, () =>
      this.repo.addHyrox(t),
    );
  }

  /** Corrige un test; sin cambios no escribe nada */
  async updateTest(id: string, f: HyroxForm): Promise<boolean> {
    const old = this.store.hyrox().find((x) => x.id === id);
    if (!old) return false;
    const res = formToHyrox(f);
    if (!res.ok) {
      this.notify.alert(res.error);
      return false;
    }
    if (sameFields(old, res.data)) return true;
    return this.saver.run('Test corregido ✓', () => this.repo.updateHyrox(id, res.data));
  }

  async deleteTest(id: string): Promise<boolean> {
    const t = this.store.hyrox().find((x) => x.id === id);
    if (!t) return false;
    const ok = await this.confirm.confirm({
      title: 'Eliminar test',
      message: `¿Eliminar el test de ${t.station} (${fmtMinSec(t.totalSec)})?`,
      confirmText: 'Eliminar',
      danger: true,
    });
    if (!ok) return false;
    return this.saver.remove('Test eliminado', () => this.repo.deleteHyrox(id));
  }

  // ── Tests de carrera (VAM, Jim Vance 30') ──

  async addRunTest(f: RunTestForm): Promise<boolean> {
    const res = formToRunTest(f);
    if (!res.ok) {
      this.notify.alert(res.error);
      return false;
    }
    const t = res.data;
    return this.saver.run(`${RUN_TEST_INFO[t.kind].name} · ${runTestValue(t)} guardado ✓`, () =>
      this.repo.addRunTest(t),
    );
  }

  /** Corrige un test de carrera; sin cambios no escribe nada */
  async updateRunTest(id: string, f: RunTestForm): Promise<boolean> {
    const old = this.store.runTests().find((x) => x.id === id);
    if (!old) return false;
    const res = formToRunTest(f);
    if (!res.ok) {
      this.notify.alert(res.error);
      return false;
    }
    if (sameFields(old, res.data)) return true;
    return this.saver.run('Test corregido ✓', () => this.repo.updateRunTest(id, res.data));
  }

  async deleteRunTest(id: string): Promise<boolean> {
    const t = this.store.runTests().find((x) => x.id === id);
    if (!t) return false;
    const ok = await this.confirm.confirm({
      title: 'Eliminar test',
      message: `¿Eliminar el ${RUN_TEST_INFO[t.kind].name} del ${fmtDmy(t.date)} (${runTestValue(t)})?`,
      confirmText: 'Eliminar',
      danger: true,
    });
    if (!ok) return false;
    return this.saver.remove('Test eliminado', () => this.repo.deleteRunTest(id));
  }
}
