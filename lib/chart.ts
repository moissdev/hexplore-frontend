/** Scales, ticks and SVG paths for the evolution charts (D45). */

export interface Domain {
  min: number;
  max: number;
}

export interface Ticks extends Domain {
  step: number;
  values: number[];
}

/** 1, 2, 2.5 or 5 times a power of ten, the smallest that is ≥ `rough`. */
function niceStep(rough: number): number {
  const power = 10 ** Math.floor(Math.log10(rough));
  const fraction = rough / power;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return nice * power;
}

/** Rounds a domain outwards to readable ticks (about `count` intervals). */
export function niceTicks(min: number, max: number, count = 4): Ticks {
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    throw new Error(`Invalid domain: ${min} – ${max}`);
  }
  let low = Math.min(min, max);
  let high = Math.max(min, max);
  if (low === high) {
    const pad = low === 0 ? 1 : Math.abs(low) * 0.1;
    low -= pad;
    high += pad;
  }
  const step = niceStep((high - low) / count);
  const start = Math.floor(low / step + 1e-9) * step;
  const end = Math.ceil(high / step - 1e-9) * step;
  const values: number[] = [];
  for (let value = start; value <= end + step * 1e-6; value += step) {
    values.push(Number(value.toFixed(10)));
  }
  return { min: values[0], max: values[values.length - 1], step, values };
}

function extent(values: readonly number[]): Domain {
  let min = Infinity;
  let max = -Infinity;
  for (const value of values) {
    if (value < min) min = value;
    if (value > max) max = value;
  }
  return { min, max };
}

/**
 * Fitness axis from the lowest `worst` to the highest `best` of the whole run.
 * Fitness is not capped at 1 (D22), so the axis follows the data.
 */
export function fitnessTicks(history: {
  best: readonly number[];
  worst: readonly number[];
}): Ticks {
  const low = extent(history.worst).min;
  const high = extent(history.best).max;
  return niceTicks(Math.min(low, high), high, 4);
}

export type Scale = (value: number) => number;

/** Maps [d0, d1] onto [r0, r1]; a zero-width domain maps to the middle. */
export function linearScale(domain: [number, number], range: [number, number]): Scale {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  if (d1 === d0) return () => (r0 + r1) / 2;
  const ratio = (r1 - r0) / (d1 - d0);
  return (value) => r0 + (value - d0) * ratio;
}

/** SVG path through the first `count` points (all when omitted), one decimal place. */
export function linePath(
  values: readonly number[],
  x: Scale,
  y: Scale,
  count: number = values.length,
): string {
  const length = Math.min(Math.max(count, 0), values.length);
  let path = "";
  for (let i = 0; i < length; i += 1) {
    path += `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(values[i]).toFixed(1)}`;
  }
  return path;
}
