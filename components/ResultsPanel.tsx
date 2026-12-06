import { APIARY_COLUMNS, apiaryRows, solutionIndicators } from "@/lib/results";
import type { Solution } from "@/lib/types";

interface ResultsPanelProps {
  /** Selected solution; null shows `hint` instead. */
  solution: Solution | null;
  sMax: number;
  hint: string;
  className?: string;
}

/** Indicators and apiary table of the selected solution (§10.2; D52–D54). */
export function ResultsPanel({ solution, sMax, hint, className = "" }: ResultsPanelProps) {
  return (
    <section
      aria-labelledby="results-title"
      className={`flex min-w-0 flex-col gap-4 rounded-lg border border-border bg-panel p-5 ${className}`}
    >
      <h2 id="results-title" className="font-display text-lg font-semibold">
        {solution ? `Resultados · Mejor ${solution.rank}` : "Resultados"}
      </h2>

      {!solution && <p className="text-sm text-ink-muted">{hint}</p>}

      {solution && (
        <>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-[repeat(auto-fill,minmax(10rem,1fr))]">
            {solutionIndicators(solution, { s_max: sMax }).map((item) => (
              <div key={item.key} className="flex flex-col">
                <dt className="text-xs text-ink-muted">{item.label}</dt>
                <dd
                  className={`font-display text-lg font-semibold tabular-nums ${
                    item.warning ? "text-accent-dark" : ""
                  }`}
                >
                  {item.value}
                </dd>
                {item.help && <dd className="text-xs text-ink-muted">{item.help}</dd>}
              </div>
            ))}
          </dl>

          <ApiaryTable solution={solution} />
        </>
      )}
    </section>
  );
}

/** The position goes under the ID so the table fits the central column without scrolling. */
const TABLE_COLUMNS = APIARY_COLUMNS.filter((column) => column.key !== "position");

function ApiaryTable({ solution }: { solution: Solution }) {
  const rows = apiaryRows(solution.apiaries);
  return (
    <div
      role="region"
      aria-labelledby="apiary-table-caption"
      tabIndex={0}
      className="overflow-x-auto rounded-md border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <table className="w-full min-w-[27rem] border-collapse text-sm">
        <caption id="apiary-table-caption" className="px-3 pt-3 pb-2 text-left font-medium">
          Apiarios de la Mejor {solution.rank}
          <span className="block text-xs font-normal text-ink-muted">
            Miel compartida: proviene de celdas con 2 o más apiarios
          </span>
        </caption>
        <thead>
          <tr className="border-y border-border bg-bg text-xs text-ink-muted">
            {TABLE_COLUMNS.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={`px-2.5 py-2 align-bottom font-medium ${
                  column.key === "id" ? "text-left" : "text-right"
                }`}
              >
                {column.key === "id" ? "Apiario · posición (km)" : column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-border last:border-b-0">
              {TABLE_COLUMNS.map((column) =>
                column.key === "id" ? (
                  <th key={column.key} scope="row" className="px-2.5 py-2 text-left font-normal">
                    <span className="block font-display font-semibold">{row.id}</span>
                    <span className="block whitespace-nowrap text-xs tabular-nums text-ink-muted">
                      <span className="sr-only">Posición: </span>
                      {row.position}
                    </span>
                  </th>
                ) : (
                  <td key={column.key} className="px-2.5 py-2 text-right tabular-nums">
                    {row[column.key]}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
