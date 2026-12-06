/**
 * Foraging heat layer (docs/02-tecnico.md §6.4, §10.3; D51).
 * The heat map holds T/K quantized to 0–255 over [0, scale_max = 2]: 128 ≈ demand equals bloom.
 */
import { ZONE_COLORS, type ZoneCode } from "./palette";
import { hexToRgb } from "./raster";

/** Honey-toned ramp, linear between stops (quantized value → color). */
export const HEAT_STOPS: readonly (readonly [number, string])[] = [
  [0, "#F7F5EF"],
  [128, "#F2B544"],
  [192, "#B45309"],
  [255, "#5C2604"],
];

/** Fine-grid zones drawn on top of the heat so the map keeps its landmarks. */
export const HEAT_OVERLAY_CODES: readonly ZoneCode[] = [5, 6, 7];

type Rgb = [number, number, number];

function buildRamp(): Rgb[] {
  const stops = HEAT_STOPS.map(([value, hex]) => [value, hexToRgb(hex)] as const);
  const ramp: Rgb[] = [];
  for (let value = 0; value <= 255; value += 1) {
    let upper = stops.findIndex(([stop]) => stop >= value);
    if (upper <= 0) upper = Math.max(upper, 1);
    const [v0, c0] = stops[upper - 1];
    const [v1, c1] = stops[upper];
    const t = v1 === v0 ? 0 : Math.min(Math.max((value - v0) / (v1 - v0), 0), 1);
    ramp.push([
      Math.round(c0[0] + (c1[0] - c0[0]) * t),
      Math.round(c0[1] + (c1[1] - c0[1]) * t),
      Math.round(c0[2] + (c1[2] - c0[2]) * t),
    ]);
  }
  return ramp;
}

const RAMP = buildRamp();

/** Color of a quantized heat value (0–255). */
export function heatColor(value: number): Rgb {
  const index = Math.min(255, Math.max(0, Math.round(value)));
  return RAMP[index];
}

/** CSS gradient of the ramp, for the legend. */
export function heatGradientCss(): string {
  return `linear-gradient(to right, ${HEAT_STOPS.map(
    ([value, hex]) => `${hex} ${((value / 255) * 100).toFixed(1)}%`,
  ).join(", ")})`;
}

/**
 * RGBA pixels on the fine grid: each fine cell takes the color of its evaluation cell
 * (`factor` × `factor` fine cells per evaluation cell, row 0 = north), except urban,
 * water and road cells, which keep their zone color.
 */
export function composeHeat(
  zones: Uint8Array,
  zonesWidth: number,
  heat: Uint8Array,
  heatWidth: number,
): Uint8ClampedArray<ArrayBuffer> {
  const zonesHeight = zones.length / zonesWidth;
  const heatHeight = heat.length / heatWidth;
  const factor = zonesWidth / heatWidth;
  if (
    !Number.isInteger(zonesHeight) ||
    !Number.isInteger(heatHeight) ||
    !Number.isInteger(factor) ||
    factor < 1 ||
    zonesHeight !== heatHeight * factor
  ) {
    throw new Error(
      `Heat grid ${heatWidth}×${heatHeight} does not tile zone grid ${zonesWidth}×${zonesHeight}`,
    );
  }

  const overlay = new Map<number, Rgb>(
    HEAT_OVERLAY_CODES.map((code) => [code, hexToRgb(ZONE_COLORS[code])]),
  );
  const pixels = new Uint8ClampedArray(zones.length * 4);
  for (let row = 0; row < zonesHeight; row += 1) {
    const heatRow = Math.floor(row / factor) * heatWidth;
    for (let col = 0; col < zonesWidth; col += 1) {
      const i = row * zonesWidth + col;
      const rgb = overlay.get(zones[i]) ?? RAMP[heat[heatRow + Math.floor(col / factor)]];
      const offset = i * 4;
      pixels[offset] = rgb[0];
      pixels[offset + 1] = rgb[1];
      pixels[offset + 2] = rgb[2];
      pixels[offset + 3] = 255;
    }
  }
  return pixels;
}
