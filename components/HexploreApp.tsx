"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef } from "react";

import { getMap, getParameters, getRun, isAbortError } from "@/lib/api";
import { decodeGrid } from "@/lib/decode";
import { formatNumber } from "@/lib/format";
import {
  describeHeat,
  errorMessage,
  liveAnnouncement,
  LAYER_LABELS,
  RESULTS_TEXTS,
  SEED_ERROR_MESSAGES,
} from "@/lib/labels";
import { bestAtGeneration, initialPlayer, playerReducer, type MapLayer } from "@/lib/playback";
import { DEMO_SEEDS, parseSeed, randomSeed } from "@/lib/seed";
import type { ParametersResponse, RunResponse } from "@/lib/types";

import { ApiaryMarkers } from "./ApiaryMarkers";
import { ConfigPanel, type ParametersView } from "./ConfigPanel";
import { EvolutionPanel, type RunView } from "./EvolutionPanel";
import { HeatLegend } from "./HeatLegend";
import { MapCanvas, type DecodedMap, type HeatLayer } from "./MapCanvas";
import { MapLegend } from "./MapLegend";
import { ResultsPanel } from "./ResultsPanel";
import { SolutionTabs } from "./SolutionTabs";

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
  const [player, dispatchPlayback] = useReducer(playerReducer, initialPlayer);
  const { playback, view, layer } = player;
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
      dispatchPlayback({
        type: "load",
        entries: run.history.generation.length,
        reducedMotion: prefersReducedMotion(),
      });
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

  function handleDemoSeed(seed: number) {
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
  const generation = run ? run.history.generation[index] : 0;
  const showTabs = run !== null && !playback.playing;
  // A best solution is shown only while the tabs are visible (D50).
  const solution =
    run && showTabs && typeof view === "number" ? (run.top[view] ?? null) : null;
  const apiaries = solution
    ? solution.apiaries
    : run
      ? bestAtGeneration(run.history.best_changes, generation)
      : [];

  const heatValues = useMemo(
    () => (solution ? decodeGrid(solution.heatmap) : null),
    [solution],
  );
  const heat: HeatLayer | null =
    solution && heatValues && layer === "heat" && decoded
      ? {
          values: heatValues,
          width: solution.heatmap.width,
          description: describeHeat(
            decoded.map.seed,
            solution.rank,
            heatValues.reduce((count, value) => count + (value > 128 ? 1 : 0), 0) /
              heatValues.length,
          ),
        }
      : null;

  const announcement = liveAnnouncement({
    mapSeed: decoded && !state.map.loading ? decoded.map.seed : null,
    run,
    playing: playback.playing,
    generation,
    solutionRank: solution?.rank ?? null,
  });

  return (
    <main className="mx-auto grid w-full max-w-7xl flex-1 items-start gap-6 px-4 py-6 lg:grid-cols-[20rem_minmax(0,1fr)] xl:grid-cols-[18rem_minmax(0,1fr)_24rem]">
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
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
        demoSeeds={DEMO_SEEDS}
        onDemoSeed={handleDemoSeed}
        onRun={handleRun}
        onRetryParameters={handleRetryParameters}
        className="lg:row-span-3 xl:row-span-2"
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

        {showTabs && run && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SolutionTabs
              generation={generation}
              solutions={run.top.length}
              selected={solution ? view : "generation"}
              onSelect={(next) => dispatchPlayback({ type: "view", view: next })}
            />
            <LayerToggle
              layer={heat ? "heat" : "zones"}
              heatAvailable={solution !== null}
              onChange={(next) => dispatchPlayback({ type: "layer", layer: next })}
            />
          </div>
        )}

        <div
          id="solution-panel"
          role={showTabs ? "tabpanel" : undefined}
          aria-labelledby={showTabs ? `solution-tab-${solution ? view : "generation"}` : undefined}
          className="mx-auto w-full max-w-[min(100%,calc(100svh_-_13rem),45rem)]"
        >
          <MapCanvas
            decoded={decoded}
            heat={heat}
            loading={state.map.loading || state.parameters.status === "loading"}
            error={state.map.error}
            onRetry={handleRetryMap}
          >
            {run && parameters && (
              <ApiaryMarkers
                apiaries={apiaries}
                radiusM={parameters.visible.lambda_km * 1000}
                maxHives={parameters.internal.c_max}
                labels={solution ? solution.apiaries.map((apiary) => apiary.id) : undefined}
              />
            )}
          </MapCanvas>
        </div>

        {run && !solution && (
          <p className="text-sm text-ink-muted">
            Mejor configuración en la generación{" "}
            <span className="tabular-nums">{generation}</span>:{" "}
            {apiaries.length} {apiaries.length === 1 ? "apiario" : "apiarios"},{" "}
            {apiaries.reduce((total, apiary) => total + apiary.hives, 0)} colmenas. Círculo
            punteado: distancia típica de pecoreo.
          </p>
        )}

        {heat ? <HeatLegend /> : <MapLegend proportions={decoded?.map.stats.proportions} />}
      </section>

      <EvolutionPanel
        className="lg:col-start-2 xl:col-start-3 xl:row-span-2 xl:row-start-1"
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

      {run && parameters && (
        <ResultsPanel
          className="lg:col-start-2 xl:row-start-2"
          solution={solution}
          sMax={parameters.internal.s_max}
          hint={playback.playing ? RESULTS_TEXTS.duringPlayback : RESULTS_TEXTS.generationView}
        />
      )}
    </main>
  );
}

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** «Zonas / Calor de pecoreo» (D51); heat only for a best solution. */
function LayerToggle({
  layer,
  heatAvailable,
  onChange,
}: {
  layer: MapLayer;
  heatAvailable: boolean;
  onChange: (layer: MapLayer) => void;
}) {
  return (
    <fieldset className="flex overflow-hidden rounded-md border border-border">
      <legend className="sr-only">Capa del mapa</legend>
      {(["zones", "heat"] as const).map((option) => {
        const disabled = option === "heat" && !heatAvailable;
        return (
          <label
            key={option}
            className={`flex min-h-11 items-center px-3 text-sm font-medium has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${
              disabled
                ? "cursor-not-allowed text-ink-muted/60"
                : layer === option
                  ? "cursor-pointer bg-ink text-panel"
                  : "cursor-pointer bg-panel hover:bg-bg"
            } ${focusRing}`}
          >
            <input
              type="radio"
              name="map-layer"
              value={option}
              checked={layer === option}
              disabled={disabled}
              onChange={() => onChange(option)}
              className="sr-only"
            />
            {LAYER_LABELS[option]}
          </label>
        );
      })}
    </fieldset>
  );
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
