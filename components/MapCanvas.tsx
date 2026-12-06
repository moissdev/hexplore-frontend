"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { composeHeat } from "@/lib/heat";
import { describeMap } from "@/lib/labels";
import { zonesToRgba } from "@/lib/raster";
import type { MapResponse } from "@/lib/types";

export interface DecodedMap {
  map: MapResponse;
  /** Zone code per fine cell, row-major, row 0 = north. */
  codes: Uint8Array;
}

/** Decoded heat map of a solution (evaluation grid, row 0 = north). */
export interface HeatLayer {
  values: Uint8Array;
  width: number;
  /** Text alternative for the canvas while the heat layer is shown. */
  description: string;
}

interface MapCanvasProps {
  decoded: DecodedMap | null;
  /** When set, the canvas shows the heat layer instead of the zones (D51). */
  heat?: HeatLayer | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  /** SVG content in map meters (viewBox 0 0 20000 20000): apiaries from C4.2. */
  children?: ReactNode;
}

/**
 * Zone map: a canvas with one pixel per fine cell, scaled without smoothing,
 * and an SVG layer on top in contract coordinates (D35).
 */
export function MapCanvas({
  decoded,
  heat = null,
  loading,
  error,
  onRetry,
  children,
}: MapCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || !decoded) return;
    const { width, height } = decoded.map.grid;
    canvas.width = width;
    canvas.height = height;
    const pixels = heat
      ? composeHeat(decoded.codes, width, heat.values, heat.width)
      : zonesToRgba(decoded.codes);
    context.putImageData(new ImageData(pixels, width, height), 0, 0);
  }, [decoded, heat]);

  const sizeM = decoded ? decoded.map.grid.width * decoded.map.grid.cell_m : 20000;

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-md border border-border bg-border/40">
      <canvas
        ref={canvasRef}
        width={200}
        height={200}
        role="img"
        aria-label={
          heat
            ? heat.description
            : decoded
              ? describeMap(decoded.map)
              : "Mapa del territorio, aún sin generar"
        }
        className={`absolute inset-0 h-full w-full [image-rendering:pixelated] ${
          decoded ? "" : "invisible"
        }`}
      />
      <svg
        viewBox={`0 0 ${sizeM} ${sizeM}`}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        {children}
      </svg>

      {loading && (
        <div
          role="status"
          className="absolute inset-0 flex items-center justify-center bg-bg/60 text-sm font-medium"
        >
          <span className="rounded-md bg-panel px-3 py-2 shadow-sm">Generando mapa…</span>
        </div>
      )}

      {!loading && error && (
        <div className="absolute inset-0 flex items-center justify-center bg-bg/80 p-6">
          <div
            role="alert"
            className="flex max-w-sm flex-col items-center gap-3 rounded-md border border-border bg-panel p-4 text-center text-sm"
          >
            <p>{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="min-h-11 rounded-md border border-border px-4 font-medium hover:border-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Reintentar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
