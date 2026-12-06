/** Interface texts in Spanish (docs/02-tecnico.md §10.4). */
import { ApiError } from "./api";
import { formatFixed, formatNumber, formatPercent } from "./format";
import type { MapLayer, SolutionView } from "./playback";
import { SEED_MAX, SEED_MIN, type SeedError } from "./seed";
import type {
  InternalParameters,
  MapResponse,
  StopReason,
  VisibleParameterKey,
  ZoneKey,
} from "./types";

export interface FieldLabel {
  label: string;
  help: string;
}

export const SEED_LABEL: FieldLabel = {
  label: "Semilla del mapa",
  help: "Mismo número, mismo mapa y mismo resultado",
};

/** Display order of the read-only parameters (§10.4). */
export const PARAMETER_ORDER: readonly VisibleParameterKey[] = [
  "price_mxn_kg",
  "cost_hive_mxn",
  "cost_apiary_mxn",
  "q_kg",
  "k_max_kg_ha",
  "lambda_km",
  "r_km",
];

export const PARAMETER_LABELS: Readonly<Record<VisibleParameterKey, FieldLabel>> = {
  price_mxn_kg: { label: "Precio de la miel (MXN/kg)", help: "Precio de venta a granel" },
  cost_hive_mxn: {
    label: "Costo por colmena (MXN/temporada)",
    help: "Manejo, alimentación y medicamentos",
  },
  cost_apiary_mxn: {
    label: "Costo por apiario (MXN/temporada)",
    help: "Terreno, instalación y traslados",
  },
  q_kg: { label: "Producción máxima por colmena (kg)", help: "Si la floración no la limita" },
  k_max_kg_ha: {
    label: "Miel disponible por hectárea (kg)",
    help: "En vegetación de máximo potencial",
  },
  lambda_km: {
    label: "Distancia típica de pecoreo (km)",
    help: "Donde ocurre la mayoría de los vuelos",
  },
  r_km: { label: "Distancia máxima de pecoreo (km)", help: "Más allá, no se cuenta aporte" },
};

/** Zone keys in code order (0–7). */
export const ZONE_ORDER: readonly ZoneKey[] = [
  "selva",
  "matorral",
  "cultivo_bajo",
  "intensiva",
  "pastizal",
  "urbana",
  "agua",
  "camino",
];

export const ZONE_LABELS: Readonly<Record<ZoneKey, string>> = {
  selva: "Vegetación nativa",
  matorral: "Matorral",
  cultivo_bajo: "Cultivo de bajo insumo",
  intensiva: "Agricultura intensiva",
  pastizal: "Pastizal",
  urbana: "Zona urbana",
  agua: "Agua",
  camino: "Camino",
};

const SEED_RANGE_TEXT = `entre ${formatNumber(SEED_MIN)} y ${formatNumber(SEED_MAX)}`;

export const SEED_ERROR_MESSAGES: Readonly<Record<SeedError, string>> = {
  empty: "Escribe una semilla.",
  not_integer: "La semilla debe ser un número entero, sin decimales ni letras.",
  out_of_range: `La semilla debe estar ${SEED_RANGE_TEXT}.`,
};

/** User-facing message for a failed request or an unreadable response. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.kind) {
      case "validation":
        return `El servidor rechazó la semilla. Usa un número entero ${SEED_RANGE_TEXT}.`;
      case "network":
        return "No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.";
      case "invalid_response":
        return "La respuesta del servidor no es válida. Intenta de nuevo.";
      case "timeout":
        return "El servidor tardó demasiado en responder. Intenta de nuevo; si se repite, prueba con otra semilla.";
      case "server":
        return error.code === "MAP_GENERATION_FAILED"
          ? "No se pudo generar un mapa válido para esta semilla. Prueba con otra."
          : "El servidor respondió con un error. Intenta de nuevo.";
    }
  }
  return "No se pudo leer la respuesta del servidor. Intenta de nuevo.";
}

/** Text alternative for the map canvas (§10.5). */
export function describeMap(map: MapResponse): string {
  const sizeKm = formatNumber((map.grid.width * map.grid.cell_m) / 1000);
  const shares = ZONE_ORDER.map(
    (key) => `${ZONE_LABELS[key]} ${formatPercent(map.stats.proportions[key])}`,
  ).join(", ");
  return `Mapa de ${sizeKm} × ${sizeKm} km de la semilla ${map.seed}. Zonas: ${shares}.`;
}

/** Names of the evolution series (D45). */
export const SERIES_LABELS = {
  best: "Mejor",
  mean: "Promedio",
  worst: "Peor",
  feasible: "Proporción de factibles",
} as const;

export const RUN_TEXTS = {
  idle: "Pulsa «Ejecutar algoritmo» para ver cómo evoluciona la población sobre este mapa.",
  waiting: "La primera ejecución de cada semilla tarda de 5 a 15 s; después queda en caché.",
  bestMayDrop:
    "La curva del mejor puede bajar una vez: cuando el mejor pasa de infactible a factible, " +
    "se prefiere aunque su aptitud sea menor.",
} as const;

/** Why the genetic algorithm stopped, with the limits from /api/parameters. */
export function stopReasonLabel(
  reason: StopReason,
  internal: Pick<InternalParameters, "patience" | "max_generations">,
): string {
  switch (reason) {
    case "patience":
      return `Sin mejora durante ${formatNumber(internal.patience)} generaciones`;
    case "max_generations":
      return `Límite de ${formatNumber(internal.max_generations)} generaciones`;
    case "timeout":
      return "Tiempo límite del servidor";
  }
}

/** Fitness and fractions use 4 decimals (D23). */
export function formatFitness(value: number): string {
  return formatFixed(value, 4);
}

export const LAYER_LABELS: Readonly<Record<MapLayer, string>> = {
  zones: "Zonas",
  heat: "Calor de pecoreo",
};

/** Tab names (D50): the generation being played and the three best solutions. */
export function tabLabel(view: SolutionView, generation: number): string {
  return view === "generation" ? `Gen. ${formatNumber(generation)}` : `Mejor ${view + 1}`;
}

export const RESULTS_TEXTS = {
  duringPlayback:
    "Pausa o espera al final de la reproducción para ver las tres mejores soluciones.",
  generationView:
    "Elige Mejor 1, 2 o 3 para ver sus indicadores, la ficha de cada apiario y el calor de pecoreo.",
  heatCaption:
    "Demanda de las colmenas entre la miel disponible en cada celda de 200 m. " +
    "La zona urbana, el agua y los caminos se muestran en su color.",
} as const;

/** Text alternative for the heat layer (§10.5). */
export function describeHeat(seed: number, rank: number, saturatedShare: number): string {
  return (
    `Calor de pecoreo de la Mejor ${rank} en el mapa de la semilla ${seed}. ` +
    `${formatPercent(saturatedShare)} de las celdas con demanda mayor que la floración.`
  );
}

/**
 * Short status read by screen readers (aria-live, §10.5). Loading states are already
 * announced by their own role="status" messages, so they are left out here.
 */
export function liveAnnouncement(state: {
  mapSeed: number | null;
  run: { summary: { generations_run: number } } | null;
  playing: boolean;
  generation: number;
  solutionRank: number | null;
}): string {
  if (state.run) {
    if (state.playing) return "Reproduciendo la evolución.";
    if (state.solutionRank !== null) return `Mostrando la Mejor ${state.solutionRank}.`;
    return `Pausa en la generación ${formatNumber(state.generation)}.`;
  }
  if (state.mapSeed !== null) return `Mapa de la semilla ${state.mapSeed} listo.`;
  return "";
}
