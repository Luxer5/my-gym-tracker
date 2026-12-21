import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthGateway } from '../../core/auth/auth-gateway';
import { NotifyService } from '../../core/services/notify.service';
import { IconComponent } from '../../shared/icon.component';
import { MarkerDirective } from '../../shared/marker.directive';
import { SECTIONS } from '../sections';

/** «/carreras/c2?x» → «carreras» */
const sectionOf = (url: string): string => url.split(/[/?#]/)[1] ?? '';

/**
 * Estructura de la aplicación con sesión: cabecera con las secciones y pantalla activa. En el móvil
 * las secciones bajan a una barra fija al alcance del pulgar (styles.css). La marca de la sección
 * activa se desliza hasta la nueva.
 */
@Component({
  selector: 'app-shell',
  imports: [IconComponent, MarkerDirective, RouterOutlet, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shell.component.html',
})
export class ShellComponent {
  private readonly auth = inject(AuthGateway);
  private readonly notify = inject(NotifyService);
  private readonly router = inject(Router);
  protected readonly user = this.auth.user;
  protected readonly sections = SECTIONS;

  /** Sección de la ruta activa */
  protected readonly section = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => sectionOf(e.urlAfterRedirects)),
    ),
    { initialValue: sectionOf(this.router.url) },
  );

  protected async signOut(): Promise<void> {
    try {
      await this.auth.signOut();
    } catch (e) {
      this.notify.alert('Error al cerrar sesión: ' + (e as Error).message);
    }
  }
}
