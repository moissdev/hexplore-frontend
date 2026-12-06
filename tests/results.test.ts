import { describe, expect, it } from "vitest";

import { APIARY_COLUMNS, apiaryRows, formatKm, formatMxn, solutionIndicators } from "@/lib/results";
import type { RunResponse, Solution } from "@/lib/types";

import runJson from "./fixtures/run-4821.json";

const run = runJson as RunResponse;
const best = run.top[0];

describe("solutionIndicators (D53, D54)", () => {
  it("formats the indicators of the best solution of seed 4821", () => {
    const values = Object.fromEntries(
      solutionIndicators(best, { s_max: 0.2 }).map((item) => [item.label, item.value]),
    );
    expect(values).toEqual({
      Aptitud: "0.9271",
      Factible: "Sí",
      "Beneficio neto (MXN/temporada)": "20,185",
      "Miel total (kg)": "2,603.7",
      "Apiarios activos": "5",
      Colmenas: "100",
      Exposición: "23.2%",
      "Distancia de acceso": "3.7 km",
      Competencia: "0.9%",
      Sobrecarga: "13.2%",
    });
  });

  it("states the overload limit from /api/parameters and flags it when exceeded", () => {
    const overload = solutionIndicators(best, { s_max: 0.2 }).find((i) => i.key === "overload");
    expect(overload).toMatchObject({ help: "Límite: 20%", warning: false });
    const tight = solutionIndicators(best, { s_max: 0.1 }).find((i) => i.key === "overload");
    expect(tight?.warning).toBe(true);
  });

  it("shows the violation of an infeasible solution", () => {
    const infeasible: Solution = { ...best, feasible: false, violation: 0.31 };
    const feasible = solutionIndicators(infeasible, { s_max: 0.2 }).find(
      (i) => i.key === "feasible",
    );
    expect(feasible).toMatchObject({ value: "No (violación 0.3100)", warning: true });
  });
});

describe("apiaryRows", () => {
  it("keeps the backend order and formats every column", () => {
    const rows = apiaryRows(best.apiaries);
    expect(rows.map((row) => row.id)).toEqual(["A1", "A2", "A3", "A4", "A5"]);
    expect(rows[0]).toEqual({
      id: "A1",
      position: "14.8, 15.0",
      hives: "25",
      honey: "643.2",
      exposure: "19.3%",
      road: "4.5 km",
      shared: "22.9%",
    });
  });

  it("defines one column per row field", () => {
    expect(APIARY_COLUMNS.map((column) => column.key).sort()).toEqual(
      Object.keys(apiaryRows(best.apiaries)[0]).sort(),
    );
  });

  it("formats MXN without decimals and distances in km", () => {
    expect(formatMxn(19651.9)).toBe("19,652");
    expect(formatKm(570.1)).toBe("0.6 km");
  });
});
