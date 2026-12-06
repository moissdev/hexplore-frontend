import { describe, expect, it } from "vitest";

import { fitnessTicks, linearScale, linePath, niceTicks } from "@/lib/chart";
import type { RunResponse } from "@/lib/types";

import runJson from "./fixtures/run-4821.json";

describe("niceTicks", () => {
  it("rounds outwards to readable steps", () => {
    expect(niceTicks(0.1635, 0.9271)).toMatchObject({
      min: 0,
      max: 1,
      step: 0.2,
      values: [0, 0.2, 0.4, 0.6, 0.8, 1],
    });
    expect(niceTicks(0, 1)).toMatchObject({ step: 0.25, values: [0, 0.25, 0.5, 0.75, 1] });
    expect(niceTicks(3, 47).values).toEqual([0, 20, 40, 60]);
    expect(niceTicks(3, 47, 8).values).toEqual([0, 10, 20, 30, 40, 50]);
  });

  it("covers values above 1 (fitness is not capped, D22)", () => {
    const ticks = niceTicks(0.2, 1.13);
    expect(ticks.max).toBeGreaterThanOrEqual(1.13);
    expect(ticks.min).toBeLessThanOrEqual(0.2);
  });

  it("pads a flat domain and rejects non-finite values", () => {
    const flat = niceTicks(0.5, 0.5);
    expect(flat.min).toBeLessThan(0.5);
    expect(flat.max).toBeGreaterThan(0.5);
    expect(niceTicks(0, 0).values.length).toBeGreaterThan(1);
    expect(() => niceTicks(0, Number.NaN)).toThrow();
  });
});

describe("fitnessTicks (D45)", () => {
  it("spans from the lowest worst to the highest best", () => {
    const { history } = runJson as RunResponse;
    const ticks = fitnessTicks(history);
    expect(ticks.min).toBeLessThanOrEqual(Math.min(...history.worst));
    expect(ticks.max).toBeGreaterThanOrEqual(Math.max(...history.best));
  });

  it("follows the data instead of [0, 1]", () => {
    const ticks = fitnessTicks({ best: [0.6, 1.2], worst: [0.5, 0.55] });
    expect(ticks.max).toBeGreaterThanOrEqual(1.2);
    expect(ticks.min).toBeGreaterThan(0);
  });
});

describe("linearScale and linePath", () => {
  it("maps domains onto ranges, inverted for SVG y", () => {
    const y = linearScale([0, 1], [100, 0]);
    expect(y(0)).toBe(100);
    expect(y(1)).toBe(0);
    expect(y(0.25)).toBe(75);
    expect(linearScale([2, 2], [0, 10])(2)).toBe(5);
  });

  it("draws only the first points when asked (progressive curves)", () => {
    const x = linearScale([0, 3], [0, 30]);
    const y = linearScale([0, 1], [10, 0]);
    expect(linePath([0, 0.5, 1, 0.2], x, y)).toBe("M0.0,10.0L10.0,5.0L20.0,0.0L30.0,8.0");
    expect(linePath([0, 0.5, 1, 0.2], x, y, 2)).toBe("M0.0,10.0L10.0,5.0");
    expect(linePath([0, 0.5], x, y, 0)).toBe("");
    expect(linePath([0, 0.5], x, y, 9)).toBe("M0.0,10.0L10.0,5.0");
  });

  it("keeps a curve that drops once (D20)", () => {
    const x = linearScale([0, 2], [0, 2]);
    const y = linearScale([0, 1], [1, 0]);
    expect(linePath([0.6, 0.4, 0.7], x, y)).toBe("M0.0,0.4L1.0,0.6L2.0,0.3");
  });
});
