import { describe, expect, it } from "vitest";
import { cuscoOperators, searchCuscoOperators } from "../src/data/cusco-operators";

describe("catálogo investigado de Cusco", () => {
  it("encuentra colectivos por nombre sin tildes, código y parada", () => {
    expect(searchCuscoOperators(" satelite ").map((line) => line.code)).toEqual(["RTU-02"]);
    expect(searchCuscoOperators("rtu-23")[0].name).toBe("Batman");
    expect(searchCuscoOperators("aeropuerto").map((line) => line.code)).toEqual(["RTU-18", "RTU-04", "RTU-09"]);
    expect(searchCuscoOperators("inexistente")).toEqual([]);
  });
  it("conserva sentidos independientes y la incertidumbre del horario de Batman", () => {
    expect(cuscoOperators.find((line) => line.code === "RTU-23")!.hours).toContain("pendiente");
    for (const line of cuscoOperators) {
      expect(line.directions.length).toBeGreaterThan(0);
      expect(new Set(line.directions.map((d) => d.url)).size).toBe(line.directions.length);
      for (const direction of line.directions) expect(direction.count).toBeGreaterThanOrEqual(direction.stops.length);
    }
  });
  it("incluye al menos diez líneas únicas y permite buscar las siete añadidas", () => {
    expect(cuscoOperators.length).toBeGreaterThanOrEqual(10);
    expect(new Set(cuscoOperators.map((line) => line.code)).size).toBe(cuscoOperators.length);
    for (const code of ["RTU-01", "RTU-04", "RTU-05", "RTU-09", "RTU-10", "RTU-15", "RTU-17"]) {
      expect(searchCuscoOperators(code).map((line) => line.code)).toEqual([code]);
    }
  });
});
