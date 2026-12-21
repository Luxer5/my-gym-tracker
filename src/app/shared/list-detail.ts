import { Location } from '@angular/common';
import {
  ElementRef,
  Signal,
  WritableSignal,
  afterRenderEffect,
  computed,
  inject,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { WIDE, mediaSignal } from './media';

export interface ListDetail {
  /** Lista y ficha a la vez */
  readonly wide: Signal<boolean>;
  /** En el móvil se ve la lista o la ficha */
  readonly showList: Signal<boolean>;
  /** La lista entra en cascada solo la primera vez, no al volver de una ficha */
  readonly intro: WritableSignal<boolean>;
  open(key: string): void;
  toList(): void;
}

/**
 * Pantallas de lista y ficha (`/gym?ejercicio=<id>`, `/hyrox?test=<clave>`): con sitio van una al lado
 * de la otra; en el móvil se ve una de las dos y atrás vuelve a la lista. `opened` es la clave de la
 * ficha abierta por la dirección (null si no hay); las filas llevan esa clave en `data-marker`.
 * Se llama desde el constructor o un campo del componente de la pantalla.
 */
export function listDetail(path: string, param: string, opened: Signal<string | null>): ListDetail {
  const router = inject(Router);
  const location = inject(Location);
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const wide = mediaSignal(WIDE);
  const showList = computed(() => wide() || !opened());
  const intro = signal(true);
  /** Se llegó a la ficha desde la lista: volver es ir atrás en el historial */
  let cameFromList = false;
  /** Última ficha abierta, para devolver el foco a su fila */
  let lastOpened: string | null = null;

  // En el móvil la ficha tapa la lista: al volver, el foco regresa a la fila de la que se salió
  afterRenderEffect(() => {
    const key = opened();
    const back = !key && showList() ? lastOpened : null;
    lastOpened = key;
    if (!back) return;
    [...host.querySelectorAll<HTMLElement>('[data-marker]')]
      .find((el) => el.dataset['marker'] === back)
      ?.querySelector<HTMLElement>('.item-row')
      ?.focus({ preventScroll: true });
  });

  return {
    wide,
    showList,
    intro,
    open(key: string): void {
      const side = wide();
      intro.set(false);
      cameFromList = !side;
      void router.navigate([path], {
        queryParams: { [param]: key },
        // Con la lista al lado no se pierde el sitio ni se llena el historial de fichas
        replaceUrl: side,
        scroll: side ? 'manual' : 'after-transition',
      });
    },
    toList(): void {
      if (cameFromList) location.back();
      else void router.navigate([path], { replaceUrl: true });
      cameFromList = false;
    },
  };
}
