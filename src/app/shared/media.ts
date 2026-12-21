import { DestroyRef, Signal, inject, signal } from '@angular/core';

/** Ancho desde el que caben la lista y la ficha una al lado de la otra (igual que en styles.css) */
export const WIDE = '(min-width: 1000px)';

/** ¿Se cumple una media query? Se actualiza sola. Sin matchMedia (jsdom), no. */
export function mediaSignal(query: string): Signal<boolean> {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function')
    return signal(false).asReadonly();
  const mq = window.matchMedia(query);
  const matches = signal(mq.matches);
  const update = () => matches.set(mq.matches);
  mq.addEventListener('change', update);
  inject(DestroyRef).onDestroy(() => mq.removeEventListener('change', update));
  return matches.asReadonly();
}
