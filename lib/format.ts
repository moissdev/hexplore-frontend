/** Number formatting for the interface (es-MX, D37). */

const LOCALE = "es-MX";

const numberFormats = new Map<number, Intl.NumberFormat>();
const fixedFormats = new Map<number, Intl.NumberFormat>();
const percentFormats = new Map<number, Intl.NumberFormat>();

function cached(
  store: Map<number, Intl.NumberFormat>,
  digits: number,
  create: () => Intl.NumberFormat,
): Intl.NumberFormat {
  let format = store.get(digits);
  if (!format) {
    format = create();
    store.set(digits, format);
  }
  return format;
}

/** 5000 → "5,000"; 0.15 → "0.15". */
export function formatNumber(value: number, maxFractionDigits = 2): string {
  return cached(numberFormats, maxFractionDigits, () =>
    new Intl.NumberFormat(LOCALE, { maximumFractionDigits: maxFractionDigits }),
  ).format(value);
}

/** Exactly `digits` decimals: 0.5 → "0.5000" with 4 digits. */
export function formatFixed(value: number, digits: number): string {
  return cached(fixedFormats, digits, () =>
    new Intl.NumberFormat(LOCALE, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }),
  ).format(value);
}

/** 0.414175 → "41.4%". */
export function formatPercent(fraction: number, fractionDigits = 1): string {
  return cached(percentFormats, fractionDigits, () =>
    new Intl.NumberFormat(LOCALE, {
      style: "percent",
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }),
  ).format(fraction);
}
