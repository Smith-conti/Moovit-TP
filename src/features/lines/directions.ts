import type { Route } from "@/domain/entities/network";

// Preserve the published destination alongside the two display directions.
export function lineDirection(route: Route) {
  const [code, index] = (route.referenceKey ?? "").split(":");
  const downward = ["RTU-23", "RTU-18", "RTU-02"].includes(code) ? 1 : 0;
  return Number(index) === downward
    ? { label: "Bajada", color: "#2563eb" }
    : { label: "Subida", color: "#dc2626" };
}
