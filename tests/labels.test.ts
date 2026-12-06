import { describe, expect, it } from "vitest";

import { ApiError } from "@/lib/api";
import { markerRadius } from "@/components/ApiaryMarkers";
import { formatFixed, formatNumber, formatPercent } from "@/lib/format";
import {
  describeHeat,
  describeMap,
  errorMessage,
  formatFitness,
  LAYER_LABELS,
  liveAnnouncement,
  PARAMETER_LABELS,
  PARAMETER_ORDER,
  SEED_ERROR_MESSAGES,
  SEED_LABEL,
  stopReasonLabel,
  tabLabel,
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

describe("run texts (C4.2)", () => {
  it("explains why the GA stopped with the limits from /api/parameters", () => {
    const internal = { patience: 50, max_generations: 200 };
    expect(stopReasonLabel("patience", internal)).toBe("Sin mejora durante 50 generaciones");
    expect(stopReasonLabel("max_generations", internal)).toBe("Límite de 200 generaciones");
    expect(stopReasonLabel("timeout", internal)).toBe("Tiempo límite del servidor");
  });

  it("shows fitness with exactly 4 decimals (D23)", () => {
    expect(formatFitness(0.9271)).toBe("0.9271");
    expect(formatFitness(0.5)).toBe("0.5000");
    expect(formatFitness(1.12345)).toBe("1.1235");
    expect(formatFixed(5.4412, 1)).toBe("5.4");
  });

  it("explains a client-side timeout", () => {
    expect(errorMessage(new ApiError("timeout", "Request timed out"))).toMatch(/tardó demasiado/);
  });

  it("sizes apiary markers by hives, within 150–300 m (D44)", () => {
    expect(markerRadius(60, 60)).toBe(300);
    expect(markerRadius(15, 60)).toBe(150);
    expect(markerRadius(1, 60)).toBe(150);
    expect(markerRadius(90, 60)).toBe(300);
    expect(markerRadius(30, 60)).toBeCloseTo(300 * Math.sqrt(0.5), 6);
  });
});

describe("results texts (C4.3)", () => {
  it("names tabs and layers (D50, D51)", () => {
    expect(tabLabel("generation", 126)).toBe("Gen. 126");
    expect(tabLabel(0, 126)).toBe("Mejor 1");
    expect(tabLabel(2, 0)).toBe("Mejor 3");
    expect(LAYER_LABELS).toEqual({ zones: "Zonas", heat: "Calor de pecoreo" });
  });

  it("describes the heat layer", () => {
    expect(describeHeat(4821, 1, 0.2465)).toBe(
      "Calor de pecoreo de la Mejor 1 en el mapa de la semilla 4821. 24.7% de las celdas con demanda mayor que la floración.",
    );
  });
});

describe("liveAnnouncement (§10.5)", () => {
  const base = { mapSeed: 4821, run: null, playing: false, generation: 0, solutionRank: null };
  const run = { summary: { generations_run: 200 } };

  it("announces the map, playback, pause and the selected solution", () => {
    expect(liveAnnouncement({ ...base, mapSeed: null })).toBe("");
    expect(liveAnnouncement(base)).toBe("Mapa de la semilla 4821 listo.");
    expect(liveAnnouncement({ ...base, run, playing: true })).toBe("Reproduciendo la evolución.");
    expect(liveAnnouncement({ ...base, run, generation: 86 })).toBe("Pausa en la generación 86.");
    expect(liveAnnouncement({ ...base, run, solutionRank: 1 })).toBe("Mostrando la Mejor 1.");
  });
});
