import { describe, it, expect } from "vitest";
import {
  initialGuide,
  boardGuide,
  advanceGuide,
  gpsAdvance,
  guideMessage,
  journeySteps,
} from "../src/domain/services/journey-guide";
import type { Network } from "../src/domain/entities/network";
import type { Journey } from "../src/domain/routing/planner";
import { tripAlert } from "../src/domain/services/trip-alerts";
const n: Network = {
  stops: [
    { id: "a", name: "Origen", latitude: -13.52, longitude: -71.98 },
    { id: "b", name: "Cambio", latitude: -13.53, longitude: -71.98 },
    { id: "c", name: "Destino", latitude: -13.54, longitude: -71.98 },
  ],
  routes: [
    { id: "r1", line_id: "l1", name: "Ida 1" },
    { id: "r2", line_id: "l2", name: "Ida 2" },
  ],
  lines: [],
  schedules: [],
  routeStops: [],
};
const j: Journey = {
  arrival: 31200,
  durationSeconds: 2400,
  transfers: 1,
  legs: [
    {
      routeId: "r1",
      scheduleId: "s1",
      from: "a",
      to: "b",
      departure: 28800,
      arrival: 29400,
      stopIds: ["a", "b"],
    },
    {
      routeId: "r2",
      scheduleId: "s2",
      from: "b",
      to: "c",
      departure: 30600,
      arrival: 31200,
      stopIds: ["b", "c"],
    },
  ],
};
describe("acompañamiento de viaje", () => {
  it("genera avisos de descenso, cambio de bus y llegada sin avisar antes de abordar", () => {
    expect(tripAlert(n, j, initialGuide)).toBeNull();
    expect(tripAlert(n, j, boardGuide(initialGuide))).toMatchObject({ key: "prepare:0:1", title: "Prepárate para transbordar" });
    const transfer = advanceGuide(j, boardGuide(initialGuide));
    expect(tripAlert(n, j, transfer)?.message).toContain("Ida 2");
    expect(tripAlert(n, j, boardGuide(transfer))?.title).toBe("Prepárate para bajar");
    expect(tripAlert(n, j, advanceGuide(j, boardGuide(transfer)))?.title).toBe("Llegaste a tu destino");
  });
  it("respeta la anticipación configurada por número de paradas", () => {
    const longer: Journey = { ...j, legs: [{ ...j.legs[0], stopIds: ["a", "x", "y", "b"] }, j.legs[1]] };
    const riding = boardGuide(initialGuide);
    expect(tripAlert(n, longer, riding, 2)).toBeNull();
    expect(tripAlert(n, longer, riding, 3)?.message).toContain("Faltan 3 paradas");
    expect(tripAlert(n, longer, advanceGuide(longer, riding), 2)?.message).toContain("Faltan 2 paradas");
    const twoBefore = advanceGuide(longer, riding);
    const oneBefore = advanceGuide(longer, twoBefore);
    expect(tripAlert(n, longer, oneBefore, 2)?.message).toContain("Falta 1 parada");
    expect(tripAlert(n, longer, oneBefore, 2)?.key).not.toBe(tripAlert(n, longer, twoBefore, 2)?.key);
  });
  it("no deduce el abordaje únicamente por la ubicación", () =>
    expect(
      gpsAdvance(n, j, initialGuide, { ...n.stops[0], accuracy: 5 }),
    ).toEqual(initialGuide));
  it("avisa para bajar, exige confirmar el transbordo y finaliza en destino", () => {
    const riding = boardGuide(initialGuide);
    expect(guideMessage(n, j, riding)).toContain("Prepárate para bajar");
    const transfer = advanceGuide(j, riding);
    expect(transfer.phase).toBe("transfer");
    expect(guideMessage(n, j, transfer)).toContain("Baja en Cambio");
    expect(advanceGuide(j, transfer)).toBe(transfer);
    const completed = advanceGuide(j, boardGuide(transfer));
    expect(completed.phase).toBe("complete");
    expect(guideMessage(n, j, completed)).toContain("Has llegado a Destino");
  });
  it("avanza con GPS solo cerca del siguiente punto y con precisión suficiente", () => {
    const riding = boardGuide(initialGuide);
    expect(gpsAdvance(n, j, riding, { ...n.stops[0], accuracy: 5 })).toBe(
      riding,
    );
    expect(gpsAdvance(n, j, riding, { ...n.stops[1], accuracy: 500 })).toBe(
      riding,
    );
    expect(
      gpsAdvance(n, j, riding, { ...n.stops[1], accuracy: 10 }).phase,
    ).toBe("transfer");
  });
  it("genera indicaciones con esperas, abordajes, transbordos y descenso", () => {
    const steps = journeySteps(n, j, 28500)
      .map((s) => s.label)
      .join("\n");
    expect(steps).toContain("Espera 5 minutos");
    expect(steps).toContain("Aborda Ida 1");
    expect(steps).toContain("Transborda en Cambio");
    expect(steps).toContain("Espera 20 minutos");
    expect(steps).toContain("Baja en Destino");
  });
});
