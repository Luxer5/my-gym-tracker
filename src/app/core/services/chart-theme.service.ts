import { Injectable } from '@angular/core';
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Filler,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js';
import { prefersReducedMotion } from '../../shared/motion';

// Solo las piezas de Chart.js que usan las gráficas de la app (el resto no viaja en el bundle)
Chart.register(
  BarController,
  BarElement,
  LineController,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Filler,
);

/**
 * Aspecto común de las gráficas (tema oscuro de la app). Se aplica con la primera gráfica: Chart.js
 * se carga solo en las pantallas que lo usan.
 */
@Injectable({ providedIn: 'root' })
export class ChartThemeService {
  private ready = false;

  init(): void {
    if (this.ready) return;
    this.ready = true;
    // Entrada: las barras crecen y las líneas se dibujan con desaceleración; con «reducir
    // movimiento» se pintan directamente en su sitio
    const anim = Chart.defaults.animation as { duration: number; easing: string };
    anim.duration = prefersReducedMotion() ? 0 : 750;
    anim.easing = 'easeOutQuart';
    Chart.defaults.color = '#b4bbc1';
    Chart.defaults.borderColor = 'rgba(241, 243, 244, 0.08)';
    Chart.defaults.font.family = "'Archivo Variable', system-ui, sans-serif";
    Chart.defaults.font.size = 12;
    const tip = Chart.defaults.plugins.tooltip;
    tip.backgroundColor = 'rgba(35, 40, 44, 0.97)';
    tip.borderColor = '#454d54';
    tip.borderWidth = 1;
    tip.titleColor = '#ffffff';
    tip.bodyColor = '#f1f3f4';
    tip.padding = 10;
    tip.cornerRadius = 8;
    tip.boxPadding = 4;
    tip.titleFont = { weight: 700, size: 14 };
    tip.bodyFont = { size: 13 };
    tip.usePointStyle = true;
    tip.caretSize = 6;
    const leg = Chart.defaults.plugins.legend.labels;
    leg.usePointStyle = true;
    leg.boxWidth = 8;
    leg.boxHeight = 8;
    leg.color = '#f1f3f4';
  }
}
