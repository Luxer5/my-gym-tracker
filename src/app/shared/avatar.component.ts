import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';
import { AppUser } from '../core/models';

/** Foto del usuario o, si no hay (o no carga, como sin conexión), su inicial */
@Component({
  selector: 'app-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `@if (photo(); as src) {
      <img
        class="user-avatar"
        [src]="src"
        alt=""
        referrerpolicy="no-referrer"
        (error)="photo.set(null)"
      />
    } @else {
      <span class="user-avatar">{{ initial() }}</span>
    }`,
})
export class AvatarComponent {
  readonly user = input.required<AppUser>();
  protected readonly photo = linkedSignal(() => this.user().photoURL);
  protected readonly initial = computed(() =>
    (this.user().displayName || this.user().email || '?').charAt(0).toUpperCase(),
  );
}
