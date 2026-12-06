import { heatGradientCss } from "@/lib/heat";
import { LAYER_LABELS, RESULTS_TEXTS } from "@/lib/labels";

/** Ramp of the heat layer: 0, 1 (demand = bloom, value 128) and ≥ 2 (D51). */
export function HeatLegend() {
  const ticks = [
    { label: "0", position: "0%", align: "translate-x-0" },
    { label: "1 · demanda = floración", position: `${(128 / 255) * 100}%`, align: "-translate-x-1/2" },
    { label: "≥ 2", position: "100%", align: "-translate-x-full" },
  ];
  return (
    <section aria-labelledby="heat-legend-title" className="flex flex-col gap-2">
      <h3 id="heat-legend-title" className="font-display text-base font-semibold">
        {LAYER_LABELS.heat}
      </h3>
      <div
        aria-hidden="true"
        className="h-3 w-full rounded-sm border border-ink/15"
        style={{ backgroundImage: heatGradientCss() }}
      />
      <div aria-hidden="true" className="relative h-4 text-xs tabular-nums text-ink-muted">
        {ticks.map((tick) => (
          <span
            key={tick.label}
            className={`absolute top-0 whitespace-nowrap ${tick.align}`}
            style={{ left: tick.position }}
          >
            {tick.label}
          </span>
        ))}
      </div>
      <p className="text-sm text-ink-muted">
        <span className="sr-only">
          Escala de 0 a 2 o más; 1 significa que la demanda iguala a la floración.{" "}
        </span>
        {RESULTS_TEXTS.heatCaption}
      </p>
    </section>
  );
}
