/** Converts zone codes into RGBA pixels for the map canvas (D35). */
import { ZONE_COLORS, type ZoneCode } from "./palette";

/** "#2F6B3A" → [47, 107, 58]. */
export function hexToRgb(hex: string): [number, number, number] {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match) throw new Error(`Invalid hex color: ${hex}`);
  const value = Number.parseInt(match[1], 16);
  return [(value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff];
}

/**
 * One opaque pixel per cell, in the same row-major order as the grid.
 * Unknown codes are left transparent so they stand out against the frame.
 */
export function zonesToRgba(
  codes: Uint8Array,
  colors: Readonly<Record<ZoneCode, string>> = ZONE_COLORS,
): Uint8ClampedArray<ArrayBuffer> {
  const table = new Map<number, [number, number, number]>();
  for (const [code, hex] of Object.entries(colors)) {
    table.set(Number(code), hexToRgb(hex));
  }

  const pixels = new Uint8ClampedArray(codes.length * 4);
  for (let i = 0; i < codes.length; i += 1) {
    const rgb = table.get(codes[i]);
    if (!rgb) continue;
    const offset = i * 4;
    pixels[offset] = rgb[0];
    pixels[offset + 1] = rgb[1];
    pixels[offset + 2] = rgb[2];
    pixels[offset + 3] = 255;
  }
  return pixels;
}
