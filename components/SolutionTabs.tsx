"use client";

import { useRef, type KeyboardEvent } from "react";

import { tabLabel } from "@/lib/labels";
import type { SolutionView } from "@/lib/playback";

interface SolutionTabsProps {
  /** Generation number shown in the first tab. */
  generation: number;
  /** Number of best solutions returned (1–3). */
  solutions: number;
  selected: SolutionView;
  onSelect: (view: SolutionView) => void;
}

/** «Gen. g» + Mejor 1/2/3 (D50), with arrow-key navigation (WAI-ARIA tabs). */
export function SolutionTabs({ generation, solutions, selected, onSelect }: SolutionTabsProps) {
  const views: SolutionView[] = ["generation", ...Array.from({ length: solutions }, (_, i) => i)];
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const current = views.indexOf(selected);
    const last = views.length - 1;
    const next =
      event.key === "ArrowRight"
        ? (current + 1) % views.length
        : event.key === "ArrowLeft"
          ? (current - 1 + views.length) % views.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;
    if (next === null) return;
    event.preventDefault();
    onSelect(views[next]);
    refs.current[next]?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label="Solución mostrada"
      onKeyDown={handleKeyDown}
      className="flex flex-wrap gap-1 rounded-md bg-bg p-1"
    >
      {views.map((view, index) => {
        const active = view === selected;
        return (
          <button
            key={String(view)}
            ref={(element) => {
              refs.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`solution-tab-${view}`}
            aria-selected={active}
            aria-controls="solution-panel"
            tabIndex={active ? 0 : -1}
            onClick={() => onSelect(view)}
            className={`min-h-11 rounded px-3 text-sm font-medium tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              active ? "bg-panel shadow-sm" : "text-ink-muted hover:text-ink"
            }`}
          >
            {tabLabel(view, generation)}
          </button>
        );
      })}
    </div>
  );
}
