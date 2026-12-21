import {
  DestroyRef,
  Directive,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  inject,
  input,
} from '@angular/core';

/**
 * Marca que se desliza hasta el elemento elegido (pestañas, filas, botones agrupados). El
 * contenedor lleva `[appMarker]="clave"` y un hijo `.marker`; cada opción, `[attr.data-marker]`.
 * La directiva mide la opción elegida y deja su sitio en las variables `--m-x/--m-y/--m-w/--m-h`;
 * el movimiento es una transición de la hoja de estilos.
 */
@Directive({ selector: '[appMarker]' })
export class MarkerDirective {
  /** Clave de la opción elegida (la de su data-marker); null si no hay ninguna */
  readonly appMarker = input<string | null>(null);
  /** Lista de opciones: si cambia (filtros, datos nuevos), se vuelve a medir */
  readonly markerItems = input<unknown>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    afterRenderEffect(() => {
      this.markerItems();
      this.place(this.appMarker());
    });
    // Si cambia el tamaño (giro del móvil, fuente que termina de cargar) se recoloca
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const ro = new ResizeObserver(() => this.place(this.appMarker()));
      ro.observe(this.host);
      destroyRef.onDestroy(() => ro.disconnect());
    });
  }

  /** Coloca la marca; la primera vez, sin animación */
  private place(key: string | null): void {
    const { host } = this;
    const target =
      key === null
        ? undefined
        : [...host.querySelectorAll<HTMLElement>('[data-marker]')].find(
            (el) => el.dataset['marker'] === key,
          );
    if (!target) {
      host.classList.remove('has-marker', 'marker-ready');
      return;
    }
    host.style.setProperty('--m-x', `${target.offsetLeft}px`);
    host.style.setProperty('--m-y', `${target.offsetTop}px`);
    host.style.setProperty('--m-w', `${target.offsetWidth}px`);
    host.style.setProperty('--m-h', `${target.offsetHeight}px`);
    if (host.classList.contains('has-marker')) return;
    host.classList.add('has-marker');
    if (typeof requestAnimationFrame === 'function')
      requestAnimationFrame(() => host.classList.add('marker-ready'));
  }
}
