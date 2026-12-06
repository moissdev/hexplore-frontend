/**
 * API contract types. They mirror docs/02-tecnico.md §6 exactly; any change goes
 * through a decision in docs/DECISIONS.md and a cross-repo issue in the backend.
 */

/** Grid encoding shared by the map grid and the heat map (§6). Row 0 = north. */
export interface EncodedGrid {
  width: number;
  height: number;
  encoding: "base64-uint8-rowmajor";
  /** Base64 of `width * height` bytes; index = row * width + col. */
  data: string;
}

export type ZoneKey =
  | "selva"
  | "matorral"
  | "cultivo_bajo"
  | "intensiva"
  | "pastizal"
  | "urbana"
  | "agua"
  | "camino";

/** Position in meters: origin top-left, x to the east, y to the south, [0, 20000). */
export interface PointM {
  x_m: number;
  y_m: number;
}

// §6.1 GET /api/health
export interface HealthResponse {
  status: "ok";
  engine_version: string;
}

// §6.2 GET /api/parameters
export interface VisibleParameters {
  price_mxn_kg: number;
  cost_hive_mxn: number;
  cost_apiary_mxn: number;
  q_kg: number;
  k_max_kg_ha: number;
  lambda_km: number;
  r_km: number;
}

export type VisibleParameterKey = keyof VisibleParameters;

export interface InternalParameters {
  map_size_m: number;
  fine_cell_m: number;
  eval_cell_m: number;
  s_max: number;
  urban_safety_m: number;
  risk_buffer_m: number;
  weights: {
    profit: number;
    exposure: number;
    access: number;
    competition: number;
  };
  n_max: number;
  c_max: number;
  pop_size: number;
  max_generations: number;
  patience: number;
}

export interface ParametersResponse {
  engine_version: string;
  visible: VisibleParameters;
  internal: InternalParameters;
}

// §6.3 GET /api/map
export interface MapResponse {
  seed: number;
  engine_version: string;
  grid: EncodedGrid & { cell_m: number };
  zones: { code: number; key: ZoneKey }[];
  towns: PointM[];
  stats: {
    /** Fraction of the map per zone. */
    proportions: Record<ZoneKey, number>;
    attempts: number;
  };
}

// §6.4 GET /api/run
export type StopReason = "patience" | "max_generations" | "timeout";

export interface RunSummary {
  generations_run: number;
  stop_reason: StopReason;
  /** Total engine time: map, layers, B_alc and GA (D23). */
  elapsed_ms: number;
  evaluations: number;
}

export interface ApiaryPlacement extends PointM {
  hives: number;
}

export interface BestChange {
  generation: number;
  apiaries: ApiaryPlacement[];
}

/**
 * Per-generation series, at most 201 entries (generations 0–200, D24).
 * Fitness is not capped at 1 (D22) and `best` may drop once when the best
 * individual becomes feasible (D20); `mean` and `worst` include infeasible ones.
 */
export interface RunHistory {
  generation: number[];
  best: number[];
  mean: number[];
  worst: number[];
  feasible_ratio: number[];
  best_changes: BestChange[];
}

export interface SolutionMetrics {
  net_profit_mxn: number;
  honey_kg: number;
  active_apiaries: number;
  total_hives: number;
  exposure: number;
  access_distance_m: number;
  competition: number;
  overload: number;
}

export interface Apiary extends PointM {
  /** "A1", "A2"… by hives desc, then honey desc, then position (D23). */
  id: string;
  eval_cell: { row: number; col: number };
  hives: number;
  honey_kg: number;
  exposure: number;
  road_distance_m: number;
  shared_ratio: number;
}

/** Intensity T/K quantized to 0–255 over [0, scale_max]; scale_max is fixed at 2.0 (D23). */
export interface Heatmap extends EncodedGrid {
  scale_max: number;
}

export interface Solution {
  rank: number;
  feasible: boolean;
  /** Not capped at 1 (D22). */
  fitness: number;
  violation: number;
  metrics: SolutionMetrics;
  apiaries: Apiary[];
  heatmap: Heatmap;
}

export interface RunResponse {
  seed: number;
  engine_version: string;
  summary: RunSummary;
  history: RunHistory;
  top: Solution[];
}

// §6.5 Errors
export interface ServerErrorBody {
  error: {
    code: "MAP_GENERATION_FAILED" | "INTERNAL_ERROR";
    message: string;
  };
}

/** Standard FastAPI validation error (422). */
export interface ValidationErrorBody {
  detail: { msg: string; loc: (string | number)[]; type: string }[];
}
