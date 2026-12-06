/**
 * Decodes the grids of the API contract (docs/02-tecnico.md §6):
 * base64 of `width * height` bytes, row-major, row 0 = north.
 */
import type { EncodedGrid } from "./types";

export const GRID_ENCODING = "base64-uint8-rowmajor";

export function decodeGrid(grid: EncodedGrid): Uint8Array {
  if (grid.encoding !== GRID_ENCODING) {
    throw new Error(`Unsupported grid encoding: ${String(grid.encoding)}`);
  }
  const { width, height } = grid;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
    throw new Error(`Invalid grid size: ${width} x ${height}`);
  }

  let binary: string;
  try {
    binary = atob(grid.data);
  } catch {
    throw new Error("Grid data is not valid base64");
  }

  const expected = width * height;
  if (binary.length !== expected) {
    throw new Error(`Grid has ${binary.length} bytes, expected ${expected}`);
  }

  const bytes = new Uint8Array(expected);
  for (let i = 0; i < expected; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}
