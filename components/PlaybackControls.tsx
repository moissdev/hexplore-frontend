"use client";

import { formatNumber } from "@/lib/format";
import { SPEEDS, type PlaybackState, type Speed } from "@/lib/playback";

interface PlaybackControlsProps {
  state: PlaybackState;
  /** Generation number of each history index. */
  generations: readonly number[];
  onToggle: () => void;
  onStep: (delta: number) => void;
  onSeek: (index: number) => void;
  onSpeed: (speed: Speed) => void;
}

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const iconButton = `flex h-11 w-11 items-center justify-center rounded-md border border-border bg-panel hover:border-ink-muted disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`;

function Icon({ name }: { name: "play" | "pause" | "back" | "forward" }) {
  const paths = {
    play: "M7 4.5v15l12-7.5z",
    pause: "M6.5 4.5h4v15h-4zM13.5 4.5h4v15h-4z",
    back: "M6 5h2v14H6zM19 5v14L9.5 12z",
    forward: "M16 5h2v14h-2zM5 5v14l9.5-7z",
  };
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 fill-current">
      <path d={paths[name]} />
    </svg>
  );
}

/** Play/pause, one-generation steps, generation slider and speed (§10.2; D43). */
export function PlaybackControls({
  state,
  generations,
  onToggle,
  onStep,
  onSeek,
  onSpeed,
}: PlaybackControlsProps) {
  const generation = generations[state.index] ?? state.index;
  const lastGeneration = generations[state.last] ?? state.last;
  const position = `Generación ${formatNumber(generation)} de ${formatNumber(lastGeneration)}`;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onStep(-1)}
          disabled={state.index === 0}
          aria-label="Retroceder una generación"
          className={iconButton}
        >
          <Icon name="back" />
        </button>
        <button
          type="button"
          onClick={onToggle}
          disabled={state.last === 0}
          aria-label={state.playing ? "Pausar" : "Reproducir"}
          className={`flex h-11 w-11 items-center justify-center rounded-md bg-accent text-white hover:bg-accent-dark disabled:opacity-40 ${focusRing}`}
        >
          <Icon name={state.playing ? "pause" : "play"} />
        </button>
        <button
          type="button"
          onClick={() => onStep(1)}
          disabled={state.index === state.last}
          aria-label="Avanzar una generación"
          className={iconButton}
        >
          <Icon name="forward" />
        </button>
        <p aria-live="off" className="ml-1 text-sm tabular-nums">
          {position}
        </p>
      </div>

      <input
        type="range"
        min={0}
        max={state.last}
        step={1}
        value={state.index}
        onChange={(event) => onSeek(Number(event.target.value))}
        aria-label="Generación"
        aria-valuetext={position}
        className={`h-11 w-full cursor-pointer accent-accent ${focusRing}`}
      />

      <fieldset className="flex items-center gap-2">
        <legend className="sr-only">Velocidad</legend>
        <span aria-hidden="true" className="text-sm text-ink-muted">
          Velocidad
        </span>
        <div className="flex overflow-hidden rounded-md border border-border">
          {SPEEDS.map((speed) => (
            <label
              key={speed}
              className={`flex min-h-11 min-w-11 cursor-pointer items-center justify-center px-3 text-sm font-medium tabular-nums has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${
                state.speed === speed ? "bg-ink text-panel" : "bg-panel hover:bg-bg"
              }`}
            >
              <input
                type="radio"
                name="speed"
                value={speed}
                checked={state.speed === speed}
                onChange={() => onSpeed(speed)}
                className="sr-only"
              />
              {speed}×
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
