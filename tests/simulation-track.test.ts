import { describe, it, expect } from "vitest";
import {
  simulationTrack,
  simulationPosition,
} from "../src/features/planner/simulation-track";
import type { Journey } from "../src/domain/routing/planner";
const journey = {
  legs: [
    {
      roadGeometry: {
        coordinates: [
          [
            [0, 0],
            [1, 0],
            [1, 1],
          ],
          [
            [5, 5],
            [6, 5],
          ],
        ],
      },
    },
  ],
} as unknown as Journey;
describe("simulación vial", () => {
  it("inicia y termina en los extremos del trazado y no conecta huecos con rectas", () => {
    const track = simulationTrack(journey);
    expect(track.segments).toHaveLength(3);
    expect(simulationPosition(track, 0)).toEqual([0, 0]);
    expect(simulationPosition(track, 1)).toEqual([5, 6]);
    expect(simulationPosition(track, -1)).toEqual([0, 0]);
    expect(simulationPosition(track, 2)).toEqual([5, 6]);
    for (let i = 0; i <= 100; i++) {
      const [lat, lon] = simulationPosition(track, i / 100)!;
      expect(
        (lat === 0 && lon <= 1) ||
          (lon === 1 && lat <= 1) ||
          (lat === 5 && lon >= 5),
      ).toBe(true);
    }
  });
  it("omite puntos repetidos y no inventa geometría si faltan calles", () => {
    const empty = simulationTrack({ legs: [{}] } as Journey);
    expect(simulationPosition(empty, 0.5)).toBeNull();
    const repeated = simulationTrack({
      legs: [
        {
          roadGeometry: {
            coordinates: [
              [
                [1, 1],
                [1, 1],
              ],
            ],
          },
        },
      ],
    } as unknown as Journey);
    expect(repeated.length).toBe(0);
  });
});
