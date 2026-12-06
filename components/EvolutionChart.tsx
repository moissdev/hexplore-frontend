"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { fitnessTicks, linearScale, linePath, niceTicks } from "@/lib/chart";
import { formatNumber, formatPercent } from "@/lib/format";
import { formatFitness, SERIES_LABELS } from "@/lib/labels";
import type { RunHistory } from "@/lib/types";

interface EvolutionChartProps {
  history: RunHistory;
  /** Current history index; curves are drawn up to it (D45). */
  index: number;
}

/** Width used before the first measurement (server render). */
const DEFAULT_WIDTH = 360;
const MIN_WIDTH = 240;
const MARGIN = { top: 8, right: 10, bottom: 22, left: 38 };
const FITNESS_HEIGHT = 190;
const FEASIBLE_HEIGHT = 90;

const AXIS_TEXT = "fill-ink-muted text-[10px] tabular-nums";

function Legend() {
  const items = [
    { label: SERIES_LABELS.best, className: "bg-accent h-0.5" },
    { label: SERIES_LABELS.mean, className: "bg-ink h-px" },
    { label: SERIES_LABELS.worst, className: "border-t border-dashed border-ink-muted" },
  ];
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={`inline-block w-5 ${item.className}`} />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

/** Fitness (best, mean, worst) and feasible share per generation, on fixed axes. */
export function EvolutionChart({ history, index }: EvolutionChartProps) {
  // The viewBox follows the rendered width, so axis text keeps its size at any width.
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.max(MIN_WIDTH, Math.round(entry.contentRect.width)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const last = history.generation.length - 1;
  const plotRight = width - MARGIN.right;

  const axes = useMemo(() => {
    const x = linearScale([0, Math.max(last, 1)], [MARGIN.left, plotRight]);
    const fitness = fitnessTicks(history);
    const yFitness = linearScale(
      [fitness.min, fitness.max],
      [FITNESS_HEIGHT - MARGIN.bottom, MARGIN.top],
    );
    const yFeasible = linearScale([0, 1], [FEASIBLE_HEIGHT - MARGIN.bottom, MARGIN.top]);
    const generations = niceTicks(0, Math.max(last, 1), 4).values.filter((g) => g <= last);
    return { x, fitness, yFitness, yFeasible, generations };
  }, [history, last, plotRight]);

  const { x, fitness, yFitness, yFeasible, generations } = axes;
  const count = index + 1;
  const markerX = x(index);
  const generation = history.generation[index];

  const xAxis = (height: number) => (
    <g>
      {generations.map((value) => (
        <text
          key={value}
          x={x(value)}
          y={height - 6}
          textAnchor="middle"
          className={AXIS_TEXT}
        >
          {formatNumber(history.generation[value] ?? value)}
        </text>
      ))}
    </g>
  );

  return (
    <div ref={containerRef} className="flex flex-col gap-3">
      <figure className="flex flex-col gap-1.5">
        <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-sm font-medium">Aptitud por generación</span>
          <Legend />
        </figcaption>
        <svg
          viewBox={`0 0 ${width} ${FITNESS_HEIGHT}`}
          role="img"
          aria-label={`Aptitud en la generación ${generation}: ${SERIES_LABELS.best.toLowerCase()} ${formatFitness(
            history.best[index],
          )}, ${SERIES_LABELS.mean.toLowerCase()} ${formatFitness(
            history.mean[index],
          )}, ${SERIES_LABELS.worst.toLowerCase()} ${formatFitness(history.worst[index])}.`}
          className="w-full overflow-visible"
        >
          {fitness.values.map((value) => (
            <g key={value}>
              <line
                x1={MARGIN.left}
                x2={plotRight}
                y1={yFitness(value)}
                y2={yFitness(value)}
                className="stroke-border"
              />
              <text
                x={MARGIN.left - 6}
                y={yFitness(value) + 3}
                textAnchor="end"
                className={AXIS_TEXT}
              >
                {formatNumber(value, 2)}
              </text>
            </g>
          ))}
          {xAxis(FITNESS_HEIGHT)}
          <path
            d={linePath(history.worst, x, yFitness, count)}
            fill="none"
            strokeDasharray="4 3"
            className="stroke-ink-muted"
            strokeWidth={1.25}
          />
          <path
            d={linePath(history.mean, x, yFitness, count)}
            fill="none"
            className="stroke-ink"
            strokeWidth={1.25}
          />
          <path
            d={linePath(history.best, x, yFitness, count)}
            fill="none"
            className="stroke-accent"
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <line
            x1={markerX}
            x2={markerX}
            y1={MARGIN.top}
            y2={FITNESS_HEIGHT - MARGIN.bottom}
            className="stroke-ink"
            strokeOpacity={0.35}
          />
          <circle
            cx={markerX}
            cy={yFitness(history.best[index])}
            r={3}
            className="fill-accent stroke-panel"
            strokeWidth={1}
          />
        </svg>
      </figure>

      <figure className="flex flex-col gap-1.5">
        <figcaption className="text-sm font-medium">{SERIES_LABELS.feasible}</figcaption>
        <svg
          viewBox={`0 0 ${width} ${FEASIBLE_HEIGHT}`}
          role="img"
          aria-label={`${SERIES_LABELS.feasible} en la generación ${generation}: ${formatPercent(
            history.feasible_ratio[index],
            0,
          )}.`}
          className="w-full overflow-visible"
        >
          {[0, 0.5, 1].map((value) => (
            <g key={value}>
              <line
                x1={MARGIN.left}
                x2={plotRight}
                y1={yFeasible(value)}
                y2={yFeasible(value)}
                className="stroke-border"
              />
              <text
                x={MARGIN.left - 6}
                y={yFeasible(value) + 3}
                textAnchor="end"
                className={AXIS_TEXT}
              >
                {formatPercent(value, 0)}
              </text>
            </g>
          ))}
          {xAxis(FEASIBLE_HEIGHT)}
          <path
            d={linePath(history.feasible_ratio, x, yFeasible, count)}
            fill="none"
            className="stroke-ink-muted"
            strokeWidth={1.5}
          />
          <line
            x1={markerX}
            x2={markerX}
            y1={MARGIN.top}
            y2={FEASIBLE_HEIGHT - MARGIN.bottom}
            className="stroke-ink"
            strokeOpacity={0.35}
          />
        </svg>
      </figure>
    </div>
  );
}
