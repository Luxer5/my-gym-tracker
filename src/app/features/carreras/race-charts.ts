import {
  ChartConfiguration,
  ScriptableLineSegmentContext,
  ScriptableScaleContext,
  TooltipItem,
} from 'chart.js';
import { HyroxRace } from '../../core/models';
import { fmtClock, fmtDelta, fmtMinSec } from '../../domain/format';
import { SegmentDelta, avgRun, raceBreakdown, runExtremes, shortEvent } from '../../domain/race';
import { GapPoint } from '../../domain/race-replay';
import {
  PointNote,
  barValueLabels,
  hoverGuide,
  pointNotes,
  rgba,
  seriesWash as wash,
} from '../../shared/chart-plugins';
import { BarPart } from '../../shared/segmented-bar.component';

/**
 * Configuración de las gráficas de carreras. Colores validados para el fondo oscuro de las
 * tarjetas (#181b1e) con el validador de la guía de visualización: separación con
 * daltonismo, banda de luminosidad y contraste 3:1. Running, estaciones y Roxzone pasan también la
 * prueba «todos con todos», así que valen para líneas que se cruzan.
 */
export const RACE_COLORS = {
  run: '#c98500',
  station: '#3987e5',
  roxzone: '#d55181',
  /** Par divergente: más rápido / más lento */
  faster: '#199e70',
  slower: '#d95926',
  neutral: '#8a939b',
  /** La carrera que se está viendo, en toda su ficha: el lima */
  mine: '#d4ff3f',
  /** La otra carrera en las comparaciones: gris claro (de-énfasis) con punto hueco */
  other: '#98a1a9',
  surface: '#181b1e',
} as const;

const GRID = 'rgba(241, 243, 244, 0.08)';
/** Línea del cero en los ejes de diferencias: un poco más marcada que la rejilla */
const ZERO = 'rgba(241, 243, 244, 0.34)';
/** Línea de la ventaja acumulada: casi tinta, con el tramo coloreado por el signo */
const LEAD = '#e9ecee';

/** Pasos «redondos» de un eje de tiempos, en segundos */
const STEPS = [5, 10, 15, 20, 30, 60, 120, 300, 600, 900, 1800, 3600];

/** Paso redondo para que el rango quepa en como mucho `max` marcas (60 s → 01:00, 02:00…) */
export function niceStep(range: number, max = 5): number {
  return STEPS.find((s) => range / s <= max) ?? STEPS[STEPS.length - 1];
}

/** Eje de tiempos (m:ss) con marcas en valores redondos */
const timeAxis = (range: number) => ({
  grid: { color: GRID },
  border: { display: false },
  ticks: { callback: (v: number | string) => fmtMinSec(+v), stepSize: niceStep(range) },
});
/** Eje de diferencias (±m:ss) con el cero marcado */
const deltaAxis = (range: number) => ({
  grid: {
    color: (c: ScriptableScaleContext) => (c.tick?.value === 0 ? ZERO : GRID),
    lineWidth: (c: ScriptableScaleContext) => (c.tick?.value === 0 ? 1.5 : 1),
  },
  border: { display: false },
  ticks: { callback: (v: number | string) => fmtDelta(+v), stepSize: niceStep(range) },
});
const spread = (values: readonly number[]) => Math.max(...values) - Math.min(...values);
const categoryAxis = {
  grid: { display: false },
  border: { display: false },
  ticks: { maxRotation: 0, autoSkipPadding: 8 },
};
/** Punto con anillo del color de la superficie (se lee aunque cruce otra línea) */
const ringed = (color: string, radius = 4) => ({
  pointRadius: radius,
  pointHoverRadius: radius + 2,
  pointBackgroundColor: color,
  pointBorderColor: RACE_COLORS.surface,
  pointBorderWidth: 2,
  pointHitRadius: 12,
});
/** Punto hueco gris: la otra carrera en cualquier gráfica */
const hollow = {
  pointStyle: 'circle' as const,
  pointRadius: 4.5,
  pointHoverRadius: 6,
  pointBackgroundColor: RACE_COLORS.surface,
  pointBorderColor: RACE_COLORS.other,
  pointBorderWidth: 2,
  pointHitRadius: 12,
};
/** Reparto del tiempo para la barra segmentada */
export function breakdownParts(race: HyroxRace): BarPart[] {
  const color = {
    run: RACE_COLORS.run,
    stations: RACE_COLORS.station,
    roxzone: RACE_COLORS.roxzone,
  };
  return raceBreakdown(race).map((p) => ({
    label: p.label,
    value: p.sec,
    color: color[p.key],
    text: fmtClock(p.sec),
  }));
}

/**
 * Ritmo de las 8 vueltas de 1 km frente a la media (línea de puntos), con la mejor y la peor
 * señaladas. Con otra carrera, sus vueltas van en gris con punto hueco. Sin leyenda dentro: la ficha
 * usa las mismas dos marcas en todas partes y dentro de la gráfica se pisaría con las notas.
 */
export function lapsChart(
  race: HyroxRace,
  other: HyroxRace | null = null,
): ChartConfiguration<'line'> {
  const avg = Math.round(avgRun(race));
  const { best, worst } = runExtremes(race);
  const radius = race.runs.map((_, i) => (i === best.index || i === worst.index ? 5.5 : 4));
  const datasets: ChartConfiguration<'line'>['data']['datasets'] = [
    {
      label: shortEvent(race.event),
      data: race.runs,
      borderColor: RACE_COLORS.mine,
      backgroundColor: wash(RACE_COLORS.mine, 0.1),
      fill: 'origin',
      borderWidth: 2,
      tension: 0.3,
      ...ringed(RACE_COLORS.mine),
      pointRadius: radius,
    },
    {
      label: 'Media',
      data: race.runs.map(() => avg),
      borderColor: RACE_COLORS.neutral,
      borderWidth: 1.5,
      borderDash: [2, 4],
      pointRadius: 0,
      pointHoverRadius: 0,
      pointHitRadius: 0,
    },
  ];
  if (other)
    datasets.push({
      label: shortEvent(other.event),
      data: other.runs,
      borderColor: RACE_COLORS.other,
      borderWidth: 2,
      tension: 0.3,
      ...hollow,
    });
  const notes: PointNote[] = [
    { datasetIndex: 0, index: best.index, text: `Mejor ${fmtMinSec(best.sec)}`, place: 'below' },
    { datasetIndex: 0, index: worst.index, text: `Peor ${fmtMinSec(worst.sec)}`, place: 'above' },
  ].map((n) => ({ ...n, avoid: other ? [2] : [] }) as PointNote);
  const all = [...race.runs, ...(other?.runs ?? [])];
  return {
    type: 'line',
    data: { labels: race.runs.map((_, i) => `Km ${i + 1}`), datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      layout: { padding: { top: 6 } },
      plugins: {
        legend: { display: false },
        tooltip: {
          filter: (item: TooltipItem<'line'>) => item.datasetIndex !== 1 || !other,
          callbacks: {
            label: (c: TooltipItem<'line'>) => {
              const sec = c.raw as number;
              if (c.datasetIndex === 0)
                return `Vuelta: ${fmtMinSec(sec)} (${fmtDelta(sec - avg)} vs. media)`;
              if (c.datasetIndex === 1) return `Media: ${fmtMinSec(sec)}`;
              return `${shortEvent(other!.event)}: ${fmtMinSec(sec)} (${fmtDelta(race.runs[c.dataIndex] - sec)})`;
            },
          },
        },
      },
      scales: {
        x: categoryAxis,
        y: { ...timeAxis(Math.max(30, spread(all)) * 1.4), grace: '18%' },
      },
    },
    plugins: [hoverGuide<'line'>(), pointNotes<'line'>(notes)],
  };
}

/**
 * Diferencias con otra carrera, de lo que más se ganó a lo que más se perdió: barras horizontales
 * divergentes con su cifra (el signo ya dice si es más rápido o más lento)
 */
export function deltaChart(
  rows: readonly SegmentDelta[],
  otherName: string,
): ChartConfiguration<'bar'> {
  const parts = rows.filter((r) => r.kind !== 'total').sort((a, b) => a.delta - b.delta);
  const bar = {
    borderRadius: 4,
    grouped: false,
    barPercentage: 0.8,
    categoryPercentage: 0.9,
    maxBarThickness: 16,
  };
  return {
    type: 'bar',
    data: {
      labels: parts.map((r) => r.label),
      datasets: [
        {
          label: 'Más rápido',
          data: parts.map((r) => (r.delta < 0 ? r.delta : null)),
          backgroundColor: RACE_COLORS.faster,
          ...bar,
        },
        {
          label: 'Más lento',
          data: parts.map((r) => (r.delta > 0 ? r.delta : null)),
          backgroundColor: RACE_COLORS.slower,
          ...bar,
        },
      ],
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false, axis: 'y' },
      plugins: {
        legend: { display: false },
        tooltip: {
          filter: (item: TooltipItem<'bar'>) => item.raw != null,
          callbacks: {
            label: (c: TooltipItem<'bar'>) => {
              const r = parts[c.dataIndex];
              return `${fmtDelta(r.delta)} (${fmtMinSec(r.sec)} frente a ${fmtMinSec(r.otherSec)} en ${otherName})`;
            },
          },
        },
      },
      scales: {
        x: {
          ...deltaAxis(Math.max(10, spread([0, ...parts.map((r) => r.delta)]))),
          // Sitio para la cifra de la barra más larga, a uno y otro lado del cero
          suggestedMin: Math.min(0, ...parts.map((r) => r.delta)) * 1.35,
          suggestedMax: Math.max(0, ...parts.map((r) => r.delta)) * 1.35,
        },
        y: { ...categoryAxis, ticks: { autoSkip: false, font: { size: 11 } } },
      },
    },
    plugins: [hoverGuide<'bar'>(), barValueLabels<'bar'>((v) => fmtDelta(v))],
  };
}

/**
 * Ventaja acumulada sobre otra carrera tramo a tramo: por encima del cero vas por delante (verde),
 * por debajo, por detrás (naranja). La nota final es la diferencia oficial en meta.
 */
export function gapChart(
  points: readonly GapPoint[],
  otherName: string,
): ChartConfiguration<'line'> {
  const words = (gap: number) =>
    gap > 0
      ? `${fmtDelta(gap).slice(1)} por delante`
      : gap < 0
        ? `${fmtDelta(-gap).slice(1)} por detrás`
        : 'Empatados';
  const last = points.length - 1;
  const final = points[last].gap;
  const sign = (v: number | null | undefined) =>
    (v ?? 0) >= 0 ? RACE_COLORS.faster : RACE_COLORS.slower;
  return {
    type: 'line',
    data: {
      labels: points.map((p) => p.short),
      datasets: [
        {
          label: `Ventaja sobre ${otherName}`,
          data: points.map((p) => p.gap),
          borderColor: LEAD,
          borderWidth: 2,
          tension: 0.25,
          fill: {
            target: 'origin',
            above: rgba(RACE_COLORS.faster, 0.18),
            below: rgba(RACE_COLORS.slower, 0.18),
          },
          segment: { borderColor: (c: ScriptableLineSegmentContext) => sign(c.p1.parsed.y) },
          ...ringed(LEAD, 3),
          pointBackgroundColor: points.map((p) => sign(p.gap)),
          pointRadius: points.map((_, i) => (i === last ? 5.5 : 3)),
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      layout: { padding: { top: 8, bottom: 4 } },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (items: TooltipItem<'line'>[]) => points[items[0].dataIndex].label,
            label: (c: TooltipItem<'line'>) => words(c.raw as number),
          },
        },
      },
      scales: {
        x: categoryAxis,
        y: {
          ...deltaAxis(Math.max(20, spread([0, ...points.map((p) => p.gap)]))),
          suggestedMin: Math.min(0, ...points.map((p) => p.gap)) * 1.2,
          suggestedMax: Math.max(0, ...points.map((p) => p.gap)) * 1.2,
        },
      },
    },
    plugins: [
      hoverGuide<'line'>(),
      pointNotes<'line'>([
        {
          datasetIndex: 0,
          index: last,
          text: `Meta: ${words(final)}`,
          place: final >= 0 ? 'above' : 'below',
        },
      ]),
    ],
  };
}
