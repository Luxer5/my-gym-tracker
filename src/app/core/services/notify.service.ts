import { Injectable, signal } from '@angular/core';

export type ToastType = 'info' | 'success' | 'error';
/** Botón dentro de un aviso: «Deshacer», «Actualizar» */
export interface ToastAction {
  label: string;
  run: () => void;
}

export interface Toast {
  id: number;
  msg: string;
  type: ToastType;
  in: boolean;
  action?: ToastAction;
}
export interface ToastHandle {
  kill(): void;
}

/** Avisos integrados en la interfaz (toasts); sustituyen a alert() */
@Injectable({ providedIn: 'root' })
export class NotifyService {
  readonly toasts = signal<Toast[]>([]);
  private seq = 0;
  private statusToast: ToastHandle | null = null;

  /** `ms` = 0: se queda hasta que se cierra a mano */
  toast(msg: string, type: ToastType = 'info', ms = 3500, action?: ToastAction): ToastHandle {
    const id = ++this.seq;
    this.toasts.update((l) => [...l, { id, msg, type, in: false, action }]);
    // Entrada animada en el siguiente frame
    requestAnimationFrame(() => this.patch(id, true));
    let killed = false;
    const kill = () => {
      if (killed) return;
      killed = true;
      this.dismiss(id);
    };
    if (ms) setTimeout(kill, ms);
    return { kill };
  }

  /** Cierra un aviso (también al pulsarlo) */
  dismiss(id: number): void {
    this.patch(id, false);
    setTimeout(() => this.toasts.update((l) => l.filter((t) => t.id !== id)), 250);
  }

  /** Pulsa el botón de un aviso, que se cierra */
  act(t: Toast): void {
    this.dismiss(t.id);
    t.action?.run();
  }

  /** Estado de una operación: «Guardando…» se sustituye por el resultado */
  status(msg: string, ok = false, action?: ToastAction): void {
    this.statusToast?.kill();
    this.statusToast = null;
    if (!msg) return;
    // Con un botón dentro, da tiempo a leerlo y pulsarlo
    if (ok) this.toast(msg, 'success', action ? 8000 : 3500, action);
    else this.statusToast = this.toast(msg, 'info', 8000);
  }

  /** Error o dato que falta en un formulario */
  alert(msg: string): void {
    this.toast(String(msg), 'error', 6000);
  }

  private patch(id: number, on: boolean): void {
    this.toasts.update((l) => l.map((t) => (t.id === id ? { ...t, in: on } : t)));
  }
}
