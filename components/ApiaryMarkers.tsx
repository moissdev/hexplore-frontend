import { APIARY_MARKER } from "@/lib/palette";
import type { ApiaryPlacement } from "@/lib/types";

/** Label size and halo in map meters (≈ 12–14 px on a 600–700 px map). */
const LABEL_SIZE_M = 560;
const LABEL_HALO_M = 170;

/** Marker radius in map meters: area proportional to hives, between these limits (D44). */
const MIN_RADIUS_M = 150;
const MAX_RADIUS_M = 300;

interface ApiaryMarkersProps {
  apiaries: readonly ApiaryPlacement[];
  /** Foraging radius drawn around each apiary, from /api/parameters (lambda_km). */
  radiusM: number;
  /** Hives that give the largest marker (c_max from /api/parameters). */
  maxHives: number;
  /** IDs drawn next to each marker (A1, A2…; D55). */
  labels?: readonly string[];
}

export function markerRadius(hives: number, maxHives: number): number {
  const share = maxHives > 0 ? Math.min(Math.max(hives / maxHives, 0), 1) : 0;
  return Math.max(MIN_RADIUS_M, MAX_RADIUS_M * Math.sqrt(share));
}

/** SVG layer in map meters (viewBox 0 0 20000 20000) for MapCanvas. */
export function ApiaryMarkers({ apiaries, radiusM, maxHives, labels }: ApiaryMarkersProps) {
  return (
    <g>
      {apiaries.map((apiary, index) => (
        <circle
          key={`range-${index}`}
          cx={apiary.x_m}
          cy={apiary.y_m}
          r={radiusM}
          fill={APIARY_MARKER.fill}
          fillOpacity={0.12}
          stroke={APIARY_MARKER.stroke}
          strokeOpacity={0.55}
          strokeWidth={1.25}
          strokeDasharray="4 3"
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {apiaries.map((apiary, index) => (
        <circle
          key={`apiary-${index}`}
          cx={apiary.x_m}
          cy={apiary.y_m}
          r={markerRadius(apiary.hives, maxHives)}
          fill={APIARY_MARKER.fill}
          stroke={APIARY_MARKER.stroke}
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {labels &&
        apiaries.map((apiary, index) =>
          labels[index] ? (
            <text
              key={`label-${index}`}
              x={apiary.x_m + markerRadius(apiary.hives, maxHives) + 90}
              y={apiary.y_m}
              dominantBaseline="central"
              fontSize={LABEL_SIZE_M}
              fontWeight={700}
              paintOrder="stroke"
              stroke="#FFFFFF"
              strokeOpacity={0.9}
              strokeWidth={LABEL_HALO_M}
              strokeLinejoin="round"
              className="fill-ink font-display"
            >
              {labels[index]}
            </text>
          ) : null,
        )}
    </g>
  );
}
