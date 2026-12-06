/** Seed domain, validation and random draw (docs/02-tecnico.md §5.1, §10.1; D34). */

export const SEED_MIN = 0;
export const SEED_MAX = 2 ** 31 - 1;
/** Random seeds stay short so they are easy to read and dictate (D34). */
export const RANDOM_SEED_MAX = 999_999;

/** Demo seeds, preloaded before presenting (D57): 1001 stops by patience, the others at 200. */
export const DEMO_SEEDS: readonly number[] = [4821, 1001, 1007];

export type SeedError = "empty" | "not_integer" | "out_of_range";

export type SeedParseResult = { ok: true; seed: number } | { ok: false; error: SeedError };

/** Parses what the user typed. Accepts leading zeros and surrounding spaces. */
export function parseSeed(input: string): SeedParseResult {
  const text = input.trim();
  if (text === "") return { ok: false, error: "empty" };
  if (!/^-?\d+$/.test(text)) return { ok: false, error: "not_integer" };

  const seed = Number(text);
  if (!Number.isSafeInteger(seed) || seed < SEED_MIN || seed > SEED_MAX) {
    return { ok: false, error: "out_of_range" };
  }
  return { ok: true, seed };
}

type RandomSource = (array: Uint32Array) => Uint32Array;

const defaultSource: RandomSource = (array) => crypto.getRandomValues(array);

/**
 * Uniform integer in [0, RANDOM_SEED_MAX], drawn on the client (no hydration mismatch).
 * Rejection sampling avoids the modulo bias of a plain `% range`.
 */
export function randomSeed(source: RandomSource = defaultSource): number {
  const range = RANDOM_SEED_MAX + 1;
  const limit = Math.floor(2 ** 32 / range) * range;
  const buffer = new Uint32Array(1);
  for (;;) {
    const value = source(buffer)[0];
    if (value < limit) return value % range;
  }
}
