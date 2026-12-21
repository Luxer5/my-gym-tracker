import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  input,
  linkedSignal,
  untracked,
  viewChild,
} from '@angular/core';
import { Plate, Rig } from '../domain/plates';
import { prefersReducedMotion } from './motion';

/** Retardo entre un disco y el siguiente al montarlos, en ms */
const STAGGER_MS = 90;

interface Slot extends Plate {
  key: string;
  delay: number;
}

/**
 * Barra (o discos sueltos, o una mancuerna) con el peso montado. Al cambiar los discos solo entran
 * los nuevos: los que ya estaban se quedan en su sitio, como al recargar una barra de verdad.
 * Es decorativa: quien la usa dice con texto qué hay que montar.
 */
@Component({
  selector: 'app-barbell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `<div class="barbell" [class]="'barbell--' + rig()" #scene>
    @switch (rig()) {
      @case ('free') {
        <span class="db-head"></span><span class="db-head db-head--in"></span>
        <span class="db-grip"></span>
        <span class="db-head db-head--in"></span><span class="db-head"></span>
      }
      @case ('loose') {
        @for (p of slots(); track p.key) {
          <span
            class="plate"
            [class]="'plate--' + p.color"
            [style.--h]="p.size"
            [style.--w]="p.thick"
            [style.--d.ms]="p.delay"
          ></span>
        }
      }
      @default {
        @for (side of ['left', 'right']; track side) {
          @if (side === 'right') {
            <span class="shaft"><span class="collar"></span><span class="collar"></span></span>
          }
          <span class="sleeve" [class]="'sleeve--' + side">
            @for (p of slots(); track p.key) {
              <span
                class="plate"
                [class]="'plate--' + p.color"
                [style.--h]="p.size"
                [style.--w]="p.thick"
                [style.--d.ms]="p.delay"
              ></span>
            }
          </span>
        }
      }
    }
  </div>`,
})
export class BarbellComponent {
  readonly plates = input.required<readonly Plate[]>();
  readonly rig = input<Rig>('bar');
  /** Lo que se está cargando (el ejercicio): si cambia, todos los discos entran de nuevo */
  readonly scene = input('');

  private readonly sceneEl = viewChild.required<ElementRef<HTMLElement>>('scene');

  protected readonly slots = linkedSignal<{ plates: readonly Plate[]; scene: string }, Slot[]>({
    source: () => ({ plates: this.plates(), scene: this.scene() }),
    computation: ({ plates, scene }, prev) => {
      const kept = prev && prev.source.scene === scene ? prev.value : [];
      let same = 0;
      while (same < plates.length && kept[same]?.weight === plates[same].weight) same++;
      // Nada que cambiar: se devuelve la misma lista y la barra no se mueve
      if (prev && prev.source.scene === scene && same === plates.length && same === kept.length)
        return kept;
      return plates.map((p, i) =>
        i < same
          ? kept[i]
          : { ...p, key: `${scene}-${i}-${p.weight}`, delay: (i - same) * STAGGER_MS },
      );
    },
  });

  constructor() {
    // La barra acusa el peso: baja unos píxeles cuando llegan los discos nuevos
    afterRenderEffect(() => {
      this.slots();
      untracked(() => {
        const el = this.sceneEl().nativeElement;
        if (prefersReducedMotion() || typeof el.animate !== 'function') return;
        el.animate(
          [
            { transform: 'none' },
            { transform: 'translateY(6px)', offset: 0.45 },
            { transform: 'translateY(-2px)', offset: 0.75 },
            { transform: 'none' },
          ],
          { duration: 500, delay: 200, easing: 'ease-out' },
        );
      });
    });
  }
}

/** Los mismos discos en miniatura, para reconocer el peso de un vistazo en una lista */
@Component({
  selector: 'app-plate-stack',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', class: 'plate-stack' },
  template: `@for (p of plates(); track $index) {
    <span
      class="plate"
      [class]="'plate--' + p.color"
      [style.--h]="p.size"
      [style.--w]="p.thick"
    ></span>
  }`,
})
export class PlateStackComponent {
  readonly plates = input.required<readonly Plate[]>();
}
