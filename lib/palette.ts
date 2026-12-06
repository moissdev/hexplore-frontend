/**
 * Colors drawn in canvas and SVG (02-tecnico.md §10.3; D30).
 * Interface colors live as Tailwind tokens in app/globals.css.
 */

/** Zone codes of GET /api/map (02-tecnico.md §4 and §6.3). */
export type ZoneCode = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export const ZONE_COLORS: Readonly<Record<ZoneCode, string>> = {
  0: "#2F6B3A", // selva
  1: "#7E9B4E", // matorral
  2: "#C9D88A", // cultivo_bajo
  3: "#E0913A", // intensiva
  4: "#E9DFB8", // pastizal
  5: "#9A968C", // urbana
  6: "#5B9BD5", // agua
  7: "#4A4740", // camino
};

/** Apiary marker: fill over an outline. */
export const APIARY_MARKER = {
  fill: "#F2B544",
  stroke: "#1F1D18",
} as const;
