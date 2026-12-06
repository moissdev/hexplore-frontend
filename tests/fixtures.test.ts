/**
 * The fixtures are real backend responses (D40); these checks make sure they keep
 * the shape of docs/02-tecnico.md §6 and are internally consistent.
 */
import { describe, expect, it } from "vitest";

import { decodeGrid } from "@/lib/decode";
import type { MapResponse, ParametersResponse, RunResponse, ZoneKey } from "@/lib/types";

import mapJson from "./fixtures/map-4821.json";
import parametersJson from "./fixtures/parameters.json";
import runJson from "./fixtures/run-4821.json";

const map = mapJson as MapResponse;
const parameters = parametersJson as ParametersResponse;
const run = runJson as RunResponse;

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

describe("fixtures/run-4821.json (§6.4)", () => {
  it("has the summary of the contract", () => {
    expect(run.seed).toBe(4821);
    expect(run.engine_version).toBe("1.0.0");
    expect(["patience", "max_generations", "timeout"]).toContain(run.summary.stop_reason);
    expect(run.summary.elapsed_ms).toBeGreaterThan(0);
    expect(run.summary.evaluations).toBeGreaterThan(0);
  });

  it("has parallel history series of at most 201 entries (D24)", () => {
    const { history, summary } = run;
    const length = history.generation.length;
    expect(length).toBeLessThanOrEqual(201);
    expect(length).toBe(summary.generations_run + 1);
    expect(history.generation).toEqual(Array.from({ length }, (_, i) => i));
    for (const series of [history.best, history.mean, history.worst, history.feasible_ratio]) {
      expect(series).toHaveLength(length);
    }
    for (let i = 0; i < length; i += 1) {
      expect(history.worst[i]).toBeLessThanOrEqual(history.mean[i] + 1e-9);
      expect(history.feasible_ratio[i]).toBeGreaterThanOrEqual(0);
      expect(history.feasible_ratio[i]).toBeLessThanOrEqual(1);
    }
  });

  it("lists best changes in order, starting at generation 0", () => {
    const changes = run.history.best_changes;
    expect(changes[0].generation).toBe(0);
    for (let i = 1; i < changes.length; i += 1) {
      expect(changes[i].generation).toBeGreaterThan(changes[i - 1].generation);
    }
    for (const change of changes) {
      for (const apiary of change.apiaries) {
        expect(apiary.x_m).toBeGreaterThanOrEqual(0);
        expect(apiary.x_m).toBeLessThan(20000);
        expect(apiary.y_m).toBeGreaterThanOrEqual(0);
        expect(apiary.y_m).toBeLessThan(20000);
        expect(apiary.hives).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it("returns up to three ranked solutions with ordered apiary IDs (D23)", () => {
    expect(run.top.length).toBeGreaterThanOrEqual(1);
    expect(run.top.length).toBeLessThanOrEqual(3);
    run.top.forEach((solution, index) => {
      expect(solution.rank).toBe(index + 1);
      expect(solution.heatmap).toMatchObject({ width: 100, height: 100, scale_max: 2 });
      expect(solution.apiaries.map((apiary) => apiary.id)).toEqual(
        solution.apiaries.map((_, i) => `A${i + 1}`),
      );
      const hives = solution.apiaries.map((apiary) => apiary.hives);
      expect(hives).toEqual([...hives].sort((a, b) => b - a));
      expect(solution.metrics.active_apiaries).toBe(solution.apiaries.length);
    });
  });
});
