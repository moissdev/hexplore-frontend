"use client";

import type { FormEvent } from "react";

import { formatNumber } from "@/lib/format";
import { PARAMETER_LABELS, PARAMETER_ORDER, SEED_LABEL } from "@/lib/labels";
import type { ParametersResponse } from "@/lib/types";

export type ParametersView =
  | { status: "loading" }
  | { status: "ready"; data: ParametersResponse }
  | { status: "error"; message: string };

interface ConfigPanelProps {
  seedInput: string;
  seedError: string | null;
  canGenerate: boolean;
  generating: boolean;
  canRun: boolean;
  running: boolean;
  parameters: ParametersView;
  onSeedInput: (value: string) => void;
  onGenerate: () => void;
  onRandom: () => void;
  demoSeeds: readonly number[];
  onDemoSeed: (seed: number) => void;
  onRun: () => void;
  onRetryParameters: () => void;
  className?: string;
}

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function ConfigPanel({
  seedInput,
  seedError,
  canGenerate,
  generating,
  canRun,
  running,
  parameters,
  onSeedInput,
  onGenerate,
  onRandom,
  demoSeeds,
  onDemoSeed,
  onRun,
  onRetryParameters,
  className = "",
}: ConfigPanelProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onGenerate();
  }

  const describedBy = seedError ? "seed-help seed-error" : "seed-help";

  return (
    <aside
      aria-labelledby="config-title"
      className={`flex flex-col gap-6 rounded-lg border border-border bg-panel p-5 ${className}`}
    >
      <h2 id="config-title" className="font-display text-lg font-semibold">
        Configuración
      </h2>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
        <label htmlFor="seed" className="text-sm font-medium">
          {SEED_LABEL.label}
        </label>
        <input
          id="seed"
          name="seed"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          spellCheck={false}
          value={seedInput}
          onChange={(event) => onSeedInput(event.target.value)}
          aria-invalid={seedError ? true : undefined}
          aria-describedby={describedBy}
          className={`min-h-11 w-full rounded-md border bg-panel px-3 font-display text-lg tabular-nums ${
            seedError ? "border-accent" : "border-border"
          } ${focusRing}`}
        />
        <p id="seed-help" className="text-xs text-ink-muted">
          {SEED_LABEL.help}
        </p>
        {seedError && (
          <p id="seed-error" role="alert" className="text-sm font-medium text-accent-dark">
            {seedError}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={!canGenerate}
            aria-busy={generating || undefined}
            className={`min-h-11 flex-1 whitespace-nowrap rounded-md border border-border bg-panel px-3 font-medium transition-colors hover:border-ink-muted disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`}
          >
            Generar mapa
          </button>
          <button
            type="button"
            onClick={onRandom}
            disabled={!canGenerate}
            className={`min-h-11 whitespace-nowrap rounded-md border border-border bg-panel px-3 font-medium transition-colors hover:border-ink-muted disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`}
          >
            Aleatoria
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span id="demo-seeds-label" className="text-xs text-ink-muted">
            Semillas de ejemplo
          </span>
          <div role="group" aria-labelledby="demo-seeds-label" className="flex gap-1.5">
            {demoSeeds.map((seed) => (
              <button
                key={seed}
                type="button"
                onClick={() => onDemoSeed(seed)}
                disabled={!canGenerate}
                className={`min-h-11 min-w-11 rounded-md border border-border bg-panel px-2.5 font-display text-sm tabular-nums transition-colors hover:border-ink-muted disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`}
              >
                {seed}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onRun}
          disabled={!canRun}
          aria-busy={running || undefined}
          className={`min-h-11 w-full rounded-md bg-accent px-4 font-medium text-white transition-colors hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`}
        >
          {running ? "Ejecutando…" : "Ejecutar algoritmo"}
        </button>
      </form>

      <section aria-labelledby="parameters-title" className="flex flex-col gap-3">
        <div>
          <h3 id="parameters-title" className="font-display text-base font-semibold">
            Parámetros del modelo
          </h3>
          <p className="text-xs text-ink-muted">Valores fijos, solo de lectura</p>
        </div>

        {parameters.status === "loading" && (
          <p role="status" className="text-sm text-ink-muted">
            Cargando parámetros…
          </p>
        )}

        {parameters.status === "error" && (
          <div role="alert" className="flex flex-col gap-2 text-sm">
            <p>{parameters.message}</p>
            <button
              type="button"
              onClick={onRetryParameters}
              className={`min-h-11 self-start rounded-md border border-border px-4 font-medium hover:border-ink-muted ${focusRing}`}
            >
              Reintentar
            </button>
          </div>
        )}

        {parameters.status === "ready" && (
          <dl className="flex flex-col divide-y divide-border">
            {PARAMETER_ORDER.map((key) => (
              <div
                key={key}
                className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-0.5 py-2 first:pt-0 last:pb-0"
              >
                <dt className="text-sm">{PARAMETER_LABELS[key].label}</dt>
                <dd className="font-display text-base font-semibold tabular-nums">
                  {formatNumber(parameters.data.visible[key])}
                </dd>
                <dd className="col-span-2 text-xs text-ink-muted">{PARAMETER_LABELS[key].help}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>
    </aside>
  );
}
