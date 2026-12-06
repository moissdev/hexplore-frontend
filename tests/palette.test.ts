import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { APIARY_MARKER, ZONE_COLORS } from "@/lib/palette";

// Expected values copied from docs/02-tecnico.md §10.3.
const SPEC_ZONES = [
  "#2F6B3A",
  "#7E9B4E",
  "#C9D88A",
  "#E0913A",
  "#E9DFB8",
  "#9A968C",
  "#5B9BD5",
  "#4A4740",
];

const SPEC_THEME: Record<string, string> = {
  bg: "#F7F5EF",
  panel: "#FFFFFF",
  border: "#E4E0D6",
  ink: "#1F1D18",
  "ink-muted": "#5E5A50",
  accent: "#B45309",
  "accent-dark": "#8A3F06",
  marker: "#F2B544",
  "marker-ink": "#1F1D18",
};

describe("lib/palette", () => {
  it("defines the eight zone colors of §10.3, codes 0 to 7", () => {
    const codes = Object.keys(ZONE_COLORS).map(Number);
    expect(codes).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(codes.map((code) => ZONE_COLORS[code as keyof typeof ZONE_COLORS])).toEqual(
      SPEC_ZONES,
    );
  });

  it("uses the apiary marker colors of §10.3", () => {
    expect(APIARY_MARKER).toEqual({ fill: "#F2B544", stroke: "#1F1D18" });
  });
});

describe("app/globals.css theme tokens", () => {
  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

  it.each(Object.entries(SPEC_THEME))("--color-%s is %s", (name, hex) => {
    const match = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6});`));
    expect(match?.[1].toUpperCase()).toBe(hex);
  });
});
