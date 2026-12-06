import { describe, expect, it } from "vitest";

import { decodeGrid } from "@/lib/decode";
import { ZONE_COLORS } from "@/lib/palette";
import { hexToRgb, zonesToRgba } from "@/lib/raster";
import type { MapResponse } from "@/lib/types";

import mapJson from "./fixtures/map-4821.json";

describe("hexToRgb", () => {
  it("parses six-digit hex colors", () => {
    expect(hexToRgb("#2F6B3A")).toEqual([47, 107, 58]);
    expect(hexToRgb("#ffffff")).toEqual([255, 255, 255]);
  });

  it("rejects other formats", () => {
    expect(() => hexToRgb("#fff")).toThrow();
    expect(() => hexToRgb("red")).toThrow();
  });
});

describe("zonesToRgba", () => {
  it("paints each code with its §10.3 color, fully opaque", () => {
    const codes = Uint8Array.from([0, 1, 2, 3, 4, 5, 6, 7]);
    const pixels = zonesToRgba(codes);
    expect(pixels).toHaveLength(32);
    for (let code = 0; code < 8; code += 1) {
      const [r, g, b] = hexToRgb(ZONE_COLORS[code as keyof typeof ZONE_COLORS]);
      expect(Array.from(pixels.slice(code * 4, code * 4 + 4))).toEqual([r, g, b, 255]);
    }
  });

  it("leaves unknown codes transparent", () => {
    const pixels = zonesToRgba(Uint8Array.from([8, 255]));
    expect(Array.from(pixels)).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
  });

  it("renders the 200 × 200 fixture with no transparent pixel", () => {
    const codes = decodeGrid((mapJson as MapResponse).grid);
    const pixels = zonesToRgba(codes);
    expect(pixels).toHaveLength(200 * 200 * 4);
    for (let i = 3; i < pixels.length; i += 4) {
      if (pixels[i] !== 255) throw new Error(`Transparent pixel at index ${(i - 3) / 4}`);
    }
  });
});
