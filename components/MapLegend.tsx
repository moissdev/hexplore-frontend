import { formatPercent } from "@/lib/format";
import { ZONE_LABELS, ZONE_ORDER } from "@/lib/labels";
import { ZONE_COLORS, type ZoneCode } from "@/lib/palette";
import type { MapResponse } from "@/lib/types";

interface MapLegendProps {
  /** Share of each zone; without it only colors and labels are shown. */
  proportions?: MapResponse["stats"]["proportions"];
}

/** Zone legend with the share of the map per zone (D36). */
export function MapLegend({ proportions }: MapLegendProps) {
  return (
    <section aria-labelledby="legend-title" className="flex flex-col gap-2">
      <h3 id="legend-title" className="font-display text-base font-semibold">
        Zonas
      </h3>
      <ul className="grid grid-cols-1 gap-x-4 gap-y-1.5 text-sm min-[420px]:grid-cols-2 lg:grid-cols-4">
        {ZONE_ORDER.map((key, code) => (
          <li key={key} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-4 w-4 shrink-0 rounded-sm border border-ink/15"
              style={{ backgroundColor: ZONE_COLORS[code as ZoneCode] }}
            />
            <span className="min-w-0 flex-1">{ZONE_LABELS[key]}</span>
            {proportions && (
              <span className="tabular-nums text-ink-muted">
                {formatPercent(proportions[key])}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
