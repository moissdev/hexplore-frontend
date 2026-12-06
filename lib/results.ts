/**
 * Indicators and apiary rows of a solution, with the display precision of D53 and the
 * labels of D54 (docs/02-tecnico.md §10.4).
 */
import { formatFixed, formatNumber, formatPercent } from "./format";
import type { Apiary, Solution } from "./types";

export interface Indicator {
  key: string;
  label: string;
  value: string;
  help?: string;
  /** True when the value breaks a constraint (e.g. overload above s_max). */
  warning?: boolean;
}

/** 20185.2 → "20,185". */
export function formatMxn(value: number): string {
  return formatNumber(Math.round(value), 0);
}

/** 3710.6 m → "3.7 km". */
export function formatKm(meters: number): string {
  return `${formatFixed(meters / 1000, 1)} km`;
}

export function solutionIndicators(
  solution: Solution,
  limits: { s_max: number },
): Indicator[] {
  const { metrics } = solution;
  return [
    { key: "fitness", label: "Aptitud", value: formatFixed(solution.fitness, 4), help: "Sin tope en 1" },
    {
      key: "feasible",
      label: "Factible",
      value: solution.feasible ? "Sí" : `No (violación ${formatFixed(solution.violation, 4)})`,
      warning: !solution.feasible,
    },
    {
      key: "net_profit_mxn",
      label: "Beneficio neto (MXN/temporada)",
      value: formatMxn(metrics.net_profit_mxn),
      help: "Venta de miel menos costos de colmenas y apiarios",
    },
    {
      key: "honey_kg",
      label: "Miel total (kg)",
      value: formatFixed(metrics.honey_kg, 1),
      help: "Por temporada",
    },
    { key: "active_apiaries", label: "Apiarios activos", value: formatNumber(metrics.active_apiaries) },
    { key: "total_hives", label: "Colmenas", value: formatNumber(metrics.total_hives) },
    {
      key: "exposure",
      label: "Exposición",
      value: formatPercent(metrics.exposure, 1),
      help: "Miel de zonas con agroquímicos",
    },
    {
      key: "access_distance_m",
      label: "Distancia de acceso",
      value: formatKm(metrics.access_distance_m),
      help: "Promedio al camino más cercano",
    },
    {
      key: "competition",
      label: "Competencia",
      value: formatPercent(metrics.competition, 1),
      help: "Sobrecarga en celdas compartidas por 2 o más apiarios",
    },
    {
      key: "overload",
      label: "Sobrecarga",
      value: formatPercent(metrics.overload, 1),
      help: `Límite: ${formatPercent(limits.s_max, 0)}`,
      warning: metrics.overload > limits.s_max,
    },
  ];
}

export const APIARY_COLUMNS = [
  { key: "id", label: "Apiario" },
  { key: "position", label: "Posición (km)" },
  { key: "hives", label: "Colmenas" },
  { key: "honey", label: "Miel (kg)" },
  { key: "exposure", label: "Exposición" },
  { key: "road", label: "Distancia a camino" },
  { key: "shared", label: "Miel compartida" },
] as const;

export type ApiaryColumn = (typeof APIARY_COLUMNS)[number]["key"];
export type ApiaryRow = Record<ApiaryColumn, string>;

/** Rows in the order of the backend IDs (A1, A2…; D23). */
export function apiaryRows(apiaries: readonly Apiary[]): ApiaryRow[] {
  return apiaries.map((apiary) => ({
    id: apiary.id,
    position: `${formatFixed(apiary.x_m / 1000, 1)}, ${formatFixed(apiary.y_m / 1000, 1)}`,
    hives: formatNumber(apiary.hives),
    honey: formatFixed(apiary.honey_kg, 1),
    exposure: formatPercent(apiary.exposure, 1),
    road: formatKm(apiary.road_distance_m),
    shared: formatPercent(apiary.shared_ratio, 1),
  }));
}
