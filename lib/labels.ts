/** Interface texts in Spanish (docs/02-tecnico.md §10.4). */
import { ApiError } from "./api";
import { formatNumber, formatPercent } from "./format";
import { SEED_MAX, SEED_MIN, type SeedError } from "./seed";
import type { MapResponse, VisibleParameterKey, ZoneKey } from "./types";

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
