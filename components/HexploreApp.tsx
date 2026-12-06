"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";

import { getMap, getParameters, isAbortError } from "@/lib/api";
import { decodeGrid } from "@/lib/decode";
import { formatNumber } from "@/lib/format";
import { errorMessage, SEED_ERROR_MESSAGES } from "@/lib/labels";
import { parseSeed, randomSeed } from "@/lib/seed";
import type { ParametersResponse } from "@/lib/types";

import { ConfigPanel, type ParametersView } from "./ConfigPanel";
import { MapCanvas, type DecodedMap } from "./MapCanvas";
import { MapLegend } from "./MapLegend";

interface State {
  seedInput: string;
  seedError: string | null;
  parameters: ParametersView;
  map: {
    decoded: DecodedMap | null;
    loading: boolean;
    error: string | null;
    /** Last seed requested, for "Reintentar". */
    seed: number | null;
  };
}

type Action =
  | { type: "seed/input"; value: string }
  | { type: "seed/invalid"; message: string }
  | { type: "parameters/loading" }
  | { type: "parameters/ready"; data: ParametersResponse }
  | { type: "parameters/error"; message: string }
  | { type: "map/loading"; seed: number }
  | { type: "map/ready"; decoded: DecodedMap }
  | { type: "map/error"; message: string };

const initialState: State = {
  seedInput: "",
  seedError: null,
  parameters: { status: "loading" },
  map: { decoded: null, loading: false, error: null, seed: null },
};

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "seed/input":
      return { ...state, seedInput: action.value, seedError: null };
    case "seed/invalid":
      return { ...state, seedError: action.message };
    case "parameters/loading":
      return { ...state, parameters: { status: "loading" } };
    case "parameters/ready":
      return { ...state, parameters: { status: "ready", data: action.data } };
    case "parameters/error":
      return { ...state, parameters: { status: "error", message: action.message } };
    case "map/loading":
      return {
        ...state,
        seedError: null,
        map: { ...state.map, loading: true, error: null, seed: action.seed },
      };
    case "map/ready":
      return { ...state, map: { ...state.map, decoded: action.decoded, loading: false } };
    case "map/error":
      return { ...state, map: { ...state.map, loading: false, error: action.message } };
  }
}

/** Page state and data flow (docs/02-tecnico.md §10.1; D33, D34). */
export function HexploreApp() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const mapRequest = useRef<AbortController | null>(null);
  const parametersRequest = useRef<AbortController | null>(null);

  const loadMap = useCallback(async (seed: number, engineVersion: string) => {
    mapRequest.current?.abort();
    const controller = new AbortController();
    mapRequest.current = controller;
    dispatch({ type: "map/loading", seed });
    try {
      const map = await getMap(seed, engineVersion, controller.signal);
      const codes = decodeGrid(map.grid);
      dispatch({ type: "map/ready", decoded: { map, codes } });
    } catch (error) {
      if (isAbortError(error)) return;
      dispatch({ type: "map/error", message: errorMessage(error) });
    }
  }, []);

  /** Loads the parameters (engine version for `v`) and then the map of `seed`. */
  const start = useCallback(
    async (seed: number) => {
      parametersRequest.current?.abort();
      const controller = new AbortController();
      parametersRequest.current = controller;
      dispatch({ type: "parameters/loading" });
      try {
        const parameters = await getParameters(controller.signal);
        dispatch({ type: "parameters/ready", data: parameters });
        await loadMap(seed, parameters.engine_version);
      } catch (error) {
        if (isAbortError(error)) return;
        dispatch({ type: "parameters/error", message: errorMessage(error) });
      }
    },
    [loadMap],
  );

  // First visit: random seed drawn on the client and its map generated right away (D33, D34).
  useEffect(() => {
    const seed = randomSeed();
    dispatch({ type: "seed/input", value: String(seed) });
    void start(seed);
    return () => {
      parametersRequest.current?.abort();
      mapRequest.current?.abort();
    };
  }, [start]);

  const engineVersion =
    state.parameters.status === "ready" ? state.parameters.data.engine_version : null;

  function handleGenerate() {
    const parsed = parseSeed(state.seedInput);
    if (!parsed.ok) {
      dispatch({ type: "seed/invalid", message: SEED_ERROR_MESSAGES[parsed.error] });
      return;
    }
    if (engineVersion) void loadMap(parsed.seed, engineVersion);
  }

  function handleRandom() {
    const seed = randomSeed();
    dispatch({ type: "seed/input", value: String(seed) });
    if (engineVersion) void loadMap(seed, engineVersion);
  }

  function handleRetryParameters() {
    const parsed = parseSeed(state.seedInput);
    void start(parsed.ok ? parsed.seed : randomSeed());
  }

  function handleRetryMap() {
    if (engineVersion && state.map.seed !== null) void loadMap(state.map.seed, engineVersion);
  }

  const decoded = state.map.decoded;
  const sizeKm = decoded
    ? formatNumber((decoded.map.grid.width * decoded.map.grid.cell_m) / 1000)
    : null;

  return (
    <main className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 py-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <ConfigPanel
        seedInput={state.seedInput}
        seedError={state.seedError}
        canGenerate={engineVersion !== null}
        generating={state.map.loading}
        parameters={state.parameters}
        onSeedInput={(value) => dispatch({ type: "seed/input", value })}
        onGenerate={handleGenerate}
        onRandom={handleRandom}
        onRetryParameters={handleRetryParameters}
      />

      <section
        aria-labelledby="map-title"
        className="flex min-w-0 flex-col gap-4 rounded-lg border border-border bg-panel p-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="map-title" className="font-display text-lg font-semibold">
            Mapa del territorio
          </h2>
          {decoded && (
            <p className="text-sm text-ink-muted">
              Semilla <span className="font-display tabular-nums">{decoded.map.seed}</span> ·{" "}
              {sizeKm} × {sizeKm} km · celdas de {formatNumber(decoded.map.grid.cell_m)} m
            </p>
          )}
        </div>

        <div className="mx-auto w-full max-w-[min(100%,calc(100svh_-_13rem),45rem)]">
          <MapCanvas
            decoded={decoded}
            loading={state.map.loading || state.parameters.status === "loading"}
            error={state.map.error}
            onRetry={handleRetryMap}
          />
        </div>

        <MapLegend proportions={decoded?.map.stats.proportions} />
      </section>
    </main>
  );
}
