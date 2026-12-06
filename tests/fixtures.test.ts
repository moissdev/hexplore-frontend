/**
 * The fixtures are real backend responses (D40); these checks make sure they keep
 * the shape of docs/02-tecnico.md §6 and are internally consistent.
 */
import { describe, expect, it } from "vitest";

import { decodeGrid } from "@/lib/decode";
import type { MapResponse, ParametersResponse, ZoneKey } from "@/lib/types";

import mapJson from "./fixtures/map-4821.json";
import parametersJson from "./fixtures/parameters.json";

const map = mapJson as MapResponse;
const parameters = parametersJson as ParametersResponse;

const ZONE_KEYS: ZoneKey[] = [
  "selva",
  "matorral",
  "cultivo_bajo",
  "intensiva",
  "pastizal",
  "urbana",
  "agua",
  "camino",
];

describe("fixtures/parameters.json (§6.2)", () => {
  it("has the visible and internal keys of the contract", () => {
    expect(parameters.engine_version).toBe("1.0.0");
    expect(Object.keys(parameters.visible).sort()).toEqual(
      [
        "cost_apiary_mxn",
        "cost_hive_mxn",
        "k_max_kg_ha",
        "lambda_km",
        "price_mxn_kg",
        "q_kg",
        "r_km",
      ].sort(),
    );
    expect(parameters.internal.max_generations).toBe(200);
    expect(Object.keys(parameters.internal.weights).sort()).toEqual(
      ["access", "competition", "exposure", "profit"].sort(),
    );
  });
});

describe("fixtures/map-4821.json (§6.3)", () => {
  it("has the header fields of the contract", () => {
    expect(map.seed).toBe(4821);
    expect(map.engine_version).toBe("1.0.0");
    expect(map.grid).toMatchObject({
      width: 200,
      height: 200,
      cell_m: 100,
      encoding: "base64-uint8-rowmajor",
    });
    expect(map.zones).toEqual(ZONE_KEYS.map((key, code) => ({ code, key })));
    expect(map.stats.attempts).toBeGreaterThanOrEqual(1);
  });

  it("places the towns inside the 20 km map", () => {
    expect(map.towns).toHaveLength(3);
    for (const town of map.towns) {
      expect(town.x_m).toBeGreaterThanOrEqual(0);
      expect(town.x_m).toBeLessThan(20000);
      expect(town.y_m).toBeGreaterThanOrEqual(0);
      expect(town.y_m).toBeLessThan(20000);
    }
  });

  it("decodes to 200 × 200 zone codes whose shares match stats.proportions", () => {
    const grid = decodeGrid(map.grid);
    expect(grid).toHaveLength(40000);

    const counts = new Array<number>(8).fill(0);
    for (const code of grid) {
      expect(code).toBeLessThan(8);
      counts[code] += 1;
    }
    for (const [code, key] of ZONE_KEYS.entries()) {
      expect(counts[code] / grid.length).toBeCloseTo(map.stats.proportions[key], 6);
    }
  });
});
