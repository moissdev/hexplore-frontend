import { describe, expect, it } from "vitest";

import { decodeGrid } from "@/lib/decode";
import type { EncodedGrid } from "@/lib/types";

function encode(bytes: number[], width: number, height: number): EncodedGrid {
  return {
    width,
    height,
    encoding: "base64-uint8-rowmajor",
    data: btoa(String.fromCharCode(...bytes)),
  };
}

describe("decodeGrid", () => {
  it("decodes row-major bytes, including values above 127", () => {
    const bytes = [0, 1, 2, 127, 128, 255];
    const grid = decodeGrid(encode(bytes, 3, 2));
    expect(grid).toBeInstanceOf(Uint8Array);
    expect(Array.from(grid)).toEqual(bytes);
    // Row 1, column 0 → index 1 * width + 0.
    expect(grid[1 * 3 + 0]).toBe(127);
  });

  it("rejects a length that does not match width × height", () => {
    expect(() => decodeGrid(encode([1, 2, 3], 2, 2))).toThrow(/expected 4/);
  });

  it("rejects an unknown encoding", () => {
    const grid = { ...encode([1], 1, 1), encoding: "png" } as unknown as EncodedGrid;
    expect(() => decodeGrid(grid)).toThrow(/encoding/);
  });

  it("rejects invalid sizes and invalid base64", () => {
    expect(() => decodeGrid(encode([], 0, 0))).toThrow(/size/);
    expect(() => decodeGrid({ ...encode([1], 1, 1), data: "%%%" })).toThrow(/base64/);
  });
});
