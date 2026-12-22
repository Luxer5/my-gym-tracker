import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthGateway } from '../../core/auth/auth-gateway';
import { ConfirmService } from '../../core/services/confirm.service';
import { NotifyService } from '../../core/services/notify.service';
import { SyncService } from '../../core/services/sync.service';
import { AvatarComponent } from '../../shared/avatar.component';
import { IconComponent } from '../../shared/icon.component';
import { MarkerDirective } from '../../shared/marker.directive';
import { SECTIONS } from '../sections';
import { AccountComponent } from './account.component';
import { SyncChipComponent } from './sync-chip.component';

/** «/carreras/c2?x» → «carreras» */
const sectionOf = (url: string): string => url.split(/[/?#]/)[1] ?? '';

/**
 * Estructura de la aplicación con sesión: cabecera con las secciones y pantalla activa. En el móvil
 * las secciones bajan a una barra fija al alcance del pulgar (styles.css). La marca de la sección
 * activa se desliza hasta la nueva.
 */
@Component({
  selector: 'app-shell',
  imports: [
    AccountComponent,
    AvatarComponent,
    IconComponent,
    MarkerDirective,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    SyncChipComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shell.component.html',
})
export class ShellComponent {
  private readonly auth = inject(AuthGateway);
  private readonly confirm = inject(ConfirmService);
  private readonly notify = inject(NotifyService);
  private readonly sync = inject(SyncService);
  private readonly router = inject(Router);
  protected readonly user = this.auth.user;
  protected readonly sections = SECTIONS;
  protected readonly accountOpen = signal(false);
  private readonly accountBtn = viewChild<ElementRef<HTMLButtonElement>>('accountBtn');

  /** Sección de la ruta activa */
  protected readonly section = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => sectionOf(e.urlAfterRedirects)),
    ),
    { initialValue: sectionOf(this.router.url) },
  );

  protected closeAccount(): void {
    this.accountOpen.set(false);
    this.accountBtn()?.nativeElement.focus();
  }

  protected async signOut(): Promise<void> {
    this.accountOpen.set(false);
    // Al salir se borra la copia del dispositivo, que es el único sitio donde están
    if (this.sync.pending()) {
      const ok = await this.confirm.confirm({
        title: 'Hay cambios sin subir',
        message: 'Si cierras la sesión ahora, se pierden. Espera a tener conexión.',
        confirmText: 'Cerrar sesión',
        danger: true,
      });
      if (!ok) return;
    }
    try {
      await this.auth.signOut();
    } catch (e) {
      this.notify.alert('Error al cerrar sesión: ' + (e as Error).message);
    }
  }
}
