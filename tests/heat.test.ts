import { describe, expect, it } from "vitest";

import { decodeGrid } from "@/lib/decode";
import { composeHeat, HEAT_STOPS, heatColor, heatGradientCss } from "@/lib/heat";
import { ZONE_COLORS } from "@/lib/palette";
import { hexToRgb } from "@/lib/raster";
import type { MapResponse, RunResponse } from "@/lib/types";

import mapJson from "./fixtures/map-4821.json";
import runJson from "./fixtures/run-4821.json";

describe("heatColor (D51)", () => {
  it("hits each stop exactly", () => {
    for (const [value, hex] of HEAT_STOPS) {
      expect(heatColor(value)).toEqual(hexToRgb(hex));
    }
  });

  it("interpolates linearly between stops", () => {
    const [a, b] = [hexToRgb("#F7F5EF"), hexToRgb("#F2B544")];
    expect(heatColor(64)).toEqual(a.map((c, i) => Math.round(c + (b[i] - c) * 0.5)));
  });

  it("clamps out-of-range values", () => {
    expect(heatColor(-5)).toEqual(heatColor(0));
    expect(heatColor(300)).toEqual(heatColor(255));
  });

  it("builds a CSS gradient with the stops in order", () => {
    expect(heatGradientCss()).toBe(
      "linear-gradient(to right, #F7F5EF 0.0%, #F2B544 50.2%, #B45309 75.3%, #5C2604 100.0%)",
    );
  });
});

describe("composeHeat", () => {
  // 4 × 4 fine grid over a 2 × 2 heat grid (factor 2).
  const zones = Uint8Array.from([
    0, 0, 1, 1,
    0, 6, 1, 1,
    2, 2, 7, 3,
    2, 2, 5, 3,
  ]);
  const heat = Uint8Array.from([0, 128, 255, 192]);

  function pixel(pixels: Uint8ClampedArray, index: number) {
    return Array.from(pixels.slice(index * 4, index * 4 + 4));
  }

  it("maps each fine cell to its evaluation cell, row 0 = north", () => {
    const pixels = composeHeat(zones, 4, heat, 2);
    expect(pixel(pixels, 0)).toEqual([...heatColor(0), 255]);
    expect(pixel(pixels, 3)).toEqual([...heatColor(128), 255]);
    expect(pixel(pixels, 8)).toEqual([...heatColor(255), 255]);
    expect(pixel(pixels, 15)).toEqual([...heatColor(192), 255]);
  });

  it("keeps urban, water and road cells in their zone color", () => {
    const pixels = composeHeat(zones, 4, heat, 2);
    expect(pixel(pixels, 5)).toEqual([...hexToRgb(ZONE_COLORS[6]), 255]);
    expect(pixel(pixels, 10)).toEqual([...hexToRgb(ZONE_COLORS[7]), 255]);
    expect(pixel(pixels, 14)).toEqual([...hexToRgb(ZONE_COLORS[5]), 255]);
  });

  it("rejects grids that do not tile", () => {
    expect(() => composeHeat(zones, 4, Uint8Array.from([1, 2, 3]), 3)).toThrow(/tile/);
    expect(() => composeHeat(zones, 4, new Uint8Array(4), 4)).toThrow(/tile/);
  });

  it("composes the real 200 × 200 map with a 100 × 100 heat map, fully opaque", () => {
    const map = mapJson as MapResponse;
    const run = runJson as RunResponse;
    const pixels = composeHeat(
      decodeGrid(map.grid),
      map.grid.width,
      decodeGrid(run.top[0].heatmap),
      run.top[0].heatmap.width,
    );
    expect(pixels).toHaveLength(200 * 200 * 4);
    for (let i = 3; i < pixels.length; i += 4) {
      if (pixels[i] !== 255) throw new Error(`Transparent pixel at ${(i - 3) / 4}`);
    }
  });
});
