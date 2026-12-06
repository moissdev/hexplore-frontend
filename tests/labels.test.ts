import { describe, expect, it } from "vitest";

import { ApiError } from "@/lib/api";
import { formatNumber, formatPercent } from "@/lib/format";
import {
  describeMap,
  errorMessage,
  PARAMETER_LABELS,
  PARAMETER_ORDER,
  SEED_ERROR_MESSAGES,
  SEED_LABEL,
  ZONE_LABELS,
  ZONE_ORDER,
} from "@/lib/labels";
import type { MapResponse, ParametersResponse } from "@/lib/types";

import mapJson from "./fixtures/map-4821.json";
import parametersJson from "./fixtures/parameters.json";

describe("labels (§10.4)", () => {
  it("uses the seed label and help of §10.4", () => {
    expect(SEED_LABEL).toEqual({
      label: "Semilla del mapa",
      help: "Mismo número, mismo mapa y mismo resultado",
    });
  });

  it("labels exactly the visible parameters of the API, in §10.4 order", () => {
    const visible = (parametersJson as ParametersResponse).visible;
    expect([...PARAMETER_ORDER].sort()).toEqual(Object.keys(visible).sort());
    expect(PARAMETER_ORDER.map((key) => PARAMETER_LABELS[key].label)).toEqual([
      "Precio de la miel (MXN/kg)",
      "Costo por colmena (MXN/temporada)",
      "Costo por apiario (MXN/temporada)",
      "Producción máxima por colmena (kg)",
      "Miel disponible por hectárea (kg)",
      "Distancia típica de pecoreo (km)",
      "Distancia máxima de pecoreo (km)",
    ]);
    expect(PARAMETER_LABELS.r_km.help).toBe("Más allá, no se cuenta aporte");
  });

  it("names the zones in code order, as in §10.4", () => {
    const map = mapJson as MapResponse;
    expect(map.zones.map((zone) => zone.key)).toEqual([...ZONE_ORDER]);
    expect(ZONE_ORDER.map((key) => ZONE_LABELS[key])).toEqual([
      "Vegetación nativa",
      "Matorral",
      "Cultivo de bajo insumo",
      "Agricultura intensiva",
      "Pastizal",
      "Zona urbana",
      "Agua",
      "Camino",
    ]);
  });
});

describe("format (es-MX)", () => {
  it("formats numbers and percentages", () => {
    expect(formatNumber(5000)).toBe("5,000");
    expect(formatNumber(0.15)).toBe("0.15");
    expect(formatNumber(50)).toBe("50");
    expect(formatPercent(0.414175)).toBe("41.4%");
    expect(formatPercent(0.00585)).toBe("0.6%");
  });
});

describe("messages", () => {
  it("explains each invalid seed", () => {
    expect(SEED_ERROR_MESSAGES.out_of_range).toBe(
      "La semilla debe estar entre 0 y 2,147,483,647.",
    );
    expect(SEED_ERROR_MESSAGES.empty).toBe("Escribe una semilla.");
  });

  it("maps request errors to Spanish messages", () => {
    expect(errorMessage(new ApiError("network", "fetch failed"))).toMatch(/conectar/);
    expect(
      errorMessage(new ApiError("server", "x", 500, "MAP_GENERATION_FAILED")),
    ).toMatch(/mapa válido/);
    expect(errorMessage(new ApiError("server", "x", 500, "INTERNAL_ERROR"))).toMatch(
      /servidor respondió/,
    );
    expect(errorMessage(new ApiError("validation", "x", 422))).toMatch(/rechazó la semilla/);
    expect(errorMessage(new Error("bad base64"))).toMatch(/No se pudo leer/);
  });

  it("describes the map for assistive technology", () => {
    const text = describeMap(mapJson as MapResponse);
    expect(text).toMatch(/^Mapa de 20 × 20 km de la semilla 4821\./);
    expect(text).toContain("Vegetación nativa 41.4%");
    expect(text).toContain("Camino 0.6%");
  });
});
