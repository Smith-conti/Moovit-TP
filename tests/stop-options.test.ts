import { describe, expect, it } from "vitest";
import { stopOptions, stopCandidates } from "../src/domain/services/stop-options";
import { planAlternatives } from "../src/domain/routing/planner";
import { buildCuscoNetwork } from "../src/features/network/cusco-network";
import type { Network } from "../src/domain/entities/network";

describe("selección de paraderos", () => {
  it("muestra nombres únicos sin empresas, sentidos ni posiciones del recorrido", () => {
    const network = buildCuscoNetwork();
    const options = stopOptions(network);
    expect(options.length).toBeLessThan(network.stops.length);
    expect(options.some((option) => option.name === "Hospital Regional")).toBe(true);
    expect(options.every((option) => !/→| · parada |No Name/.test(option.name))).toBe(true);
    expect(new Set(options.map((option) => option.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase())).size).toBe(options.length);
    for (const option of options) for (const id of option.stopIds) expect(stopCandidates(options, id)).toContain(id);
  });
  it("busca las ocurrencias del nombre sin crear transbordos entre ellas", () => {
    const network: Network = {
      stops: [
        { id: "a", name: "Mercado · Bus A → Centro · parada 1", publicName: "Mercado", latitude: null, longitude: null },
        { id: "b", name: "Mercado · Bus B → Centro · parada 1", publicName: "Mercado", latitude: null, longitude: null },
        { id: "c", name: "Hospital", latitude: null, longitude: null },
      ],
      lines: [], routes: [{ id: "r", line_id: "l", name: "Bus B" }],
      routeStops: [{ route_id: "r", stop_id: "b", sequence: 0, elapsed_seconds: 0 }, { route_id: "r", stop_id: "c", sequence: 1, elapsed_seconds: 600 }],
      schedules: [{ id: "s", route_id: "r", departure_time: "08:00:00" }],
    };
    const options = stopOptions(network);
    expect(options.find((option) => option.name === "Mercado")!.stopIds).toEqual(["a", "b"]);
    expect(planAlternatives(network, "a", "c", 28800)).toEqual([]);
    const result = planAlternatives(network, stopCandidates(options, "a"), ["c"], 28800);
    expect(result[0].legs[0].from).toBe("b");
    expect(result[0].transfers).toBe(0);
  });
});
