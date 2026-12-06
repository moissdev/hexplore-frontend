"use client";

import { useEffect, useState } from "react";

import { formatFixed, formatNumber, formatPercent } from "@/lib/format";
import { formatFitness, RUN_TEXTS, SERIES_LABELS, stopReasonLabel } from "@/lib/labels";
import type { PlaybackState, Speed } from "@/lib/playback";
import type { InternalParameters, RunResponse } from "@/lib/types";

import { EvolutionChart } from "./EvolutionChart";
import { PlaybackControls } from "./PlaybackControls";

export type RunView =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: RunResponse };

interface EvolutionPanelProps {
  run: RunView;
  internal: InternalParameters | null;
  playback: PlaybackState;
  onCancel: () => void;
  onRetry: () => void;
  onToggle: () => void;
  onStep: (delta: number) => void;
  onSeek: (index: number) => void;
  onSpeed: (speed: Speed) => void;
  className?: string;
}

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Seconds since mount, for the /api/run wait (D42). */
function ElapsedSeconds() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return <span className="font-display tabular-nums">{seconds} s</span>;
}

function Waiting({ onCancel }: { onCancel: () => void }) {
  return (
    <div role="status" className="flex flex-col items-start gap-3 text-sm">
      <p className="font-medium">
        Ejecutando el algoritmo genético… <ElapsedSeconds />
      </p>
      <p className="text-ink-muted">{RUN_TEXTS.waiting}</p>
      <button
        type="button"
        onClick={onCancel}
        className={`min-h-11 rounded-md border border-border px-4 font-medium hover:border-ink-muted ${focusRing}`}
      >
        Cancelar
      </button>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="font-display text-base font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

/** Run state, evolution charts, playback controls and run summary (§10.2; D42, D45). */
export function EvolutionPanel({
  run,
  internal,
  playback,
  onCancel,
  onRetry,
  onToggle,
  onStep,
  onSeek,
  onSpeed,
  className = "",
}: EvolutionPanelProps) {
  return (
    <section
      aria-labelledby="evolution-title"
      className={`flex min-w-0 flex-col gap-4 rounded-lg border border-border bg-panel p-5 ${className}`}
    >
      <h2 id="evolution-title" className="font-display text-lg font-semibold">
        Evolución
      </h2>

      {run.status === "idle" && <p className="text-sm text-ink-muted">{RUN_TEXTS.idle}</p>}

      {run.status === "loading" && <Waiting onCancel={onCancel} />}

      {run.status === "error" && (
        <div role="alert" className="flex flex-col items-start gap-2 text-sm">
          <p>{run.message}</p>
          <button
            type="button"
            onClick={onRetry}
            className={`min-h-11 rounded-md border border-border px-4 font-medium hover:border-ink-muted ${focusRing}`}
          >
            Reintentar
          </button>
        </div>
      )}

      {run.status === "ready" && (
        <ReadyRun
          data={run.data}
          internal={internal}
          playback={playback}
          onToggle={onToggle}
          onStep={onStep}
          onSeek={onSeek}
          onSpeed={onSpeed}
        />
      )}
    </section>
  );
}

function ReadyRun({
  data,
  internal,
  playback,
  onToggle,
  onStep,
  onSeek,
  onSpeed,
}: {
  data: RunResponse;
  internal: InternalParameters | null;
  playback: PlaybackState;
  onToggle: () => void;
  onStep: (delta: number) => void;
  onSeek: (index: number) => void;
  onSpeed: (speed: Speed) => void;
}) {
  const { history, summary } = data;
  const index = Math.min(playback.index, history.generation.length - 1);

  return (
    <>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 min-[420px]:grid-cols-4 xl:grid-cols-2">
        <Stat label={SERIES_LABELS.best} value={formatFitness(history.best[index])} />
        <Stat label={SERIES_LABELS.mean} value={formatFitness(history.mean[index])} />
        <Stat label={SERIES_LABELS.worst} value={formatFitness(history.worst[index])} />
        <Stat label="Factibles" value={formatPercent(history.feasible_ratio[index], 0)} />
      </dl>

      <EvolutionChart history={history} index={index} />

      <PlaybackControls
        state={playback}
        generations={history.generation}
        onToggle={onToggle}
        onStep={onStep}
        onSeek={onSeek}
        onSpeed={onSpeed}
      />

      <p className="text-xs text-ink-muted">{RUN_TEXTS.bestMayDrop}</p>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border pt-3 text-sm">
        <div className="col-span-2 flex flex-col">
          <dt className="text-xs text-ink-muted">Motivo de paro</dt>
          <dd>{internal ? stopReasonLabel(summary.stop_reason, internal) : summary.stop_reason}</dd>
        </div>
        <div className="flex flex-col">
          <dt className="text-xs text-ink-muted">Generaciones</dt>
          <dd className="tabular-nums">{formatNumber(summary.generations_run)}</dd>
        </div>
        <div className="flex flex-col">
          <dt className="text-xs text-ink-muted">Evaluaciones</dt>
          <dd className="tabular-nums">{formatNumber(summary.evaluations)}</dd>
        </div>
        <div className="col-span-2 flex flex-col">
          <dt className="text-xs text-ink-muted">Tiempo del motor (mapa, capas y AG)</dt>
          <dd className="tabular-nums">{formatFixed(summary.elapsed_ms / 1000, 1)} s</dd>
        </div>
      </dl>
    </>
  );
}
