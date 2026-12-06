"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";

import { getMap, getParameters, getRun, isAbortError } from "@/lib/api";
import { decodeGrid } from "@/lib/decode";
import { formatNumber } from "@/lib/format";
import { errorMessage, SEED_ERROR_MESSAGES } from "@/lib/labels";
import { bestAtGeneration, initialPlayback, playbackReducer } from "@/lib/playback";
import { parseSeed, randomSeed } from "@/lib/seed";
import type { ParametersResponse, RunResponse } from "@/lib/types";

import { ApiaryMarkers } from "./ApiaryMarkers";
import { ConfigPanel, type ParametersView } from "./ConfigPanel";
import { EvolutionPanel, type RunView } from "./EvolutionPanel";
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
  run: RunView;
}

type Action =
  | { type: "seed/input"; value: string }
  | { type: "seed/invalid"; message: string }
  | { type: "parameters/loading" }
  | { type: "parameters/ready"; data: ParametersResponse }
  | { type: "parameters/error"; message: string }
  | { type: "map/loading"; seed: number }
  | { type: "map/ready"; decoded: DecodedMap }
  | { type: "map/error"; message: string }
  | { type: "run/loading" }
  | { type: "run/ready"; data: RunResponse }
  | { type: "run/error"; message: string }
  | { type: "run/reset" };

const initialState: State = {
  seedInput: "",
  seedError: null,
  parameters: { status: "loading" },
  map: { decoded: null, loading: false, error: null, seed: null },
  run: { status: "idle" },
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
      // A new map discards the previous run (D41).
      return {
        ...state,
        seedError: null,
        map: { ...state.map, loading: true, error: null, seed: action.seed },
        run: { status: "idle" },
      };
    case "map/ready":
      return { ...state, map: { ...state.map, decoded: action.decoded, loading: false } };
    case "map/error":
      return { ...state, map: { ...state.map, loading: false, error: action.message } };
    case "run/loading":
      return { ...state, run: { status: "loading" } };
    case "run/ready":
      return { ...state, run: { status: "ready", data: action.data } };
    case "run/error":
      return { ...state, run: { status: "error", message: action.message } };
    case "run/reset":
      return { ...state, run: { status: "idle" } };
  }
}

/** Page state and data flow (docs/02-tecnico.md §10.1; D33, D34, D41–D46). */
export function HexploreApp() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [playback, dispatchPlayback] = useReducer(playbackReducer, initialPlayback);
  const mapRequest = useRef<AbortController | null>(null);
  const parametersRequest = useRef<AbortController | null>(null);
  const runRequest = useRef<AbortController | null>(null);

  const loadMap = useCallback(async (seed: number, engineVersion: string) => {
    runRequest.current?.abort();
    mapRequest.current?.abort();
    const controller = new AbortController();
    mapRequest.current = controller;
    dispatch({ type: "map/loading", seed });
    dispatchPlayback({ type: "load", entries: 1, autoplay: false });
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

  const runAlgorithm = useCallback(async (seed: number, engineVersion: string) => {
    runRequest.current?.abort();
    const controller = new AbortController();
    runRequest.current = controller;
    dispatch({ type: "run/loading" });
    try {
      const run = await getRun(seed, engineVersion, controller.signal);
      dispatch({ type: "run/ready", data: run });
      dispatchPlayback({ type: "load", entries: run.history.generation.length });
    } catch (error) {
      if (isAbortError(error)) return;
      dispatch({ type: "run/error", message: errorMessage(error) });
    }
  }, []);

  // First visit: random seed drawn on the client and its map generated right away (D33, D34).
  useEffect(() => {
    const seed = randomSeed();
    dispatch({ type: "seed/input", value: String(seed) });
    void start(seed);
    return () => {
      parametersRequest.current?.abort();
      mapRequest.current?.abort();
      runRequest.current?.abort();
    };
  }, [start]);

  // Animation loop: only while playing; markers and charts redraw from the playback index.
  useEffect(() => {
    if (!playback.playing) return;
    let frame = 0;
    let previous = performance.now();
    const step = (now: number) => {
      dispatchPlayback({ type: "tick", elapsedMs: now - previous });
      previous = now;
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playback.playing]);

  const parameters = state.parameters.status === "ready" ? state.parameters.data : null;
  const engineVersion = parameters?.engine_version ?? null;
  const decoded = state.map.decoded;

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

  // The run always uses the seed of the visible map (D41).
  function handleRun() {
    if (engineVersion && decoded) void runAlgorithm(decoded.map.seed, engineVersion);
  }

  function handleCancelRun() {
    runRequest.current?.abort();
    dispatch({ type: "run/reset" });
  }

  function handleRetryParameters() {
    const parsed = parseSeed(state.seedInput);
    void start(parsed.ok ? parsed.seed : randomSeed());
  }

  function handleRetryMap() {
    if (engineVersion && state.map.seed !== null) void loadMap(state.map.seed, engineVersion);
  }

  const sizeKm = decoded
    ? formatNumber((decoded.map.grid.width * decoded.map.grid.cell_m) / 1000)
    : null;

  const run = state.run.status === "ready" ? state.run.data : null;
  const index = run ? Math.min(playback.index, run.history.generation.length - 1) : 0;
  const apiaries = run
    ? bestAtGeneration(run.history.best_changes, run.history.generation[index])
    : [];

  return (
    <main className="mx-auto grid w-full max-w-7xl flex-1 items-start gap-6 px-4 py-6 lg:grid-cols-[20rem_minmax(0,1fr)] xl:grid-cols-[18rem_minmax(0,1fr)_24rem]">
      <ConfigPanel
        seedInput={state.seedInput}
        seedError={state.seedError}
        canGenerate={engineVersion !== null}
        generating={state.map.loading}
        canRun={
          engineVersion !== null &&
          decoded !== null &&
          !state.map.loading &&
          state.run.status !== "loading"
        }
        running={state.run.status === "loading"}
        parameters={state.parameters}
        onSeedInput={(value) => dispatch({ type: "seed/input", value })}
        onGenerate={handleGenerate}
        onRandom={handleRandom}
        onRun={handleRun}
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
          >
            {run && parameters && (
              <ApiaryMarkers
                apiaries={apiaries}
                radiusM={parameters.visible.lambda_km * 1000}
                maxHives={parameters.internal.c_max}
              />
            )}
          </MapCanvas>
        </div>

        {run && (
          <p className="text-sm text-ink-muted">
            Mejor configuración en la generación{" "}
            <span className="tabular-nums">{run.history.generation[index]}</span>:{" "}
            {apiaries.length} {apiaries.length === 1 ? "apiario" : "apiarios"},{" "}
            {apiaries.reduce((total, apiary) => total + apiary.hives, 0)} colmenas. Círculo
            punteado: distancia típica de pecoreo.
          </p>
        )}

        <MapLegend proportions={decoded?.map.stats.proportions} />
      </section>

      <EvolutionPanel
        className="lg:col-start-2 xl:col-start-auto"
        run={state.run}
        internal={parameters?.internal ?? null}
        playback={playback}
        onCancel={handleCancelRun}
        onRetry={handleRun}
        onToggle={() => dispatchPlayback({ type: "toggle" })}
        onStep={(delta) => dispatchPlayback({ type: "step", delta })}
        onSeek={(target) => dispatchPlayback({ type: "seek", index: target })}
        onSpeed={(speed) => dispatchPlayback({ type: "speed", speed })}
      />
    </main>
  );
}
