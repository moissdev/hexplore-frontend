import { describe, expect, it } from "vitest";

import { DEMO_SEEDS, parseSeed, RANDOM_SEED_MAX, randomSeed, SEED_MAX } from "@/lib/seed";

describe("parseSeed", () => {
  it("accepts integers in [0, 2^31 − 1], with spaces and leading zeros", () => {
    expect(parseSeed("4821")).toEqual({ ok: true, seed: 4821 });
    expect(parseSeed(" 0 ")).toEqual({ ok: true, seed: 0 });
    expect(parseSeed("007")).toEqual({ ok: true, seed: 7 });
    expect(parseSeed("2147483647")).toEqual({ ok: true, seed: SEED_MAX });
  });

  it("rejects empty input", () => {
    expect(parseSeed("")).toEqual({ ok: false, error: "empty" });
    expect(parseSeed("   ")).toEqual({ ok: false, error: "empty" });
  });

  it("rejects decimals, letters and signs other than a leading minus", () => {
    for (const text of ["4.5", "1e3", "abc", "12a", "+5", "0x10", "1 000"]) {
      expect(parseSeed(text)).toEqual({ ok: false, error: "not_integer" });
    }
  });

  it("rejects values outside the domain", () => {
    expect(parseSeed("-1")).toEqual({ ok: false, error: "out_of_range" });
    expect(parseSeed("2147483648")).toEqual({ ok: false, error: "out_of_range" });
    expect(parseSeed("99999999999999999999")).toEqual({ ok: false, error: "out_of_range" });
  });
});

describe("randomSeed (D34)", () => {
  function sequence(...values: number[]) {
    let index = 0;
    return (array: Uint32Array) => {
      array[0] = values[index++];
      return array;
    };
  }

  it("maps the source into [0, RANDOM_SEED_MAX]", () => {
    expect(randomSeed(sequence(0))).toBe(0);
    expect(randomSeed(sequence(RANDOM_SEED_MAX))).toBe(RANDOM_SEED_MAX);
    expect(randomSeed(sequence(RANDOM_SEED_MAX + 1))).toBe(0);
  });

  it("redraws values in the biased tail of the 32-bit range", () => {
    const range = RANDOM_SEED_MAX + 1;
    const limit = Math.floor(2 ** 32 / range) * range;
    expect(randomSeed(sequence(limit, 2 ** 32 - 1, 1234))).toBe(1234);
  });

  it("uses crypto by default and stays in range", () => {
    for (let i = 0; i < 1000; i += 1) {
      const seed = randomSeed();
      expect(Number.isInteger(seed)).toBe(true);
      expect(seed).toBeGreaterThanOrEqual(0);
      expect(seed).toBeLessThanOrEqual(RANDOM_SEED_MAX);
    }
  });
});

describe("DEMO_SEEDS (D57)", () => {
  it("lists the three demo seeds, all valid", () => {
    expect(DEMO_SEEDS).toEqual([4821, 1001, 1007]);
    for (const seed of DEMO_SEEDS) {
      expect(parseSeed(String(seed))).toEqual({ ok: true, seed });
    }
  });
});
