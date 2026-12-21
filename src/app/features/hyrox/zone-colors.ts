/**
 * Colores de las zonas de entrenamiento: rampa ordinal de un solo tono (azul, pasos 550 → 150 de la
 * paleta de referencia de la guía de visualización), de la zona más suave (oscura, se funde con el
 * fondo) a la más intensa (clara). Validada con `validate_palette.js --ordinal --mode dark
 * --surface #181b1e`: luminosidad monótona, saltos ≥ 0,06 y la más oscura a 2,5:1 del fondo.
 * Con 7 zonas (Jim Vance) no caben 7 pasos distinguibles de la paleta: Z5a, Z5b y Z5c comparten el
 * de la zona 5 (lo son) y se distinguen por su nombre, que siempre va escrito.
 */
export const ZONE_COLORS = ['#1c5cab', '#2a78d6', '#5598e7', '#86b6ef', '#b7d3f6'] as const;

/** Color de la zona i (0 = Z1); las subzonas de la 5 comparten el último */
export const zoneColor = (i: number): string => ZONE_COLORS[Math.min(i, ZONE_COLORS.length - 1)];
