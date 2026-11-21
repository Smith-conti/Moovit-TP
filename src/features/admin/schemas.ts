import { z } from "zod";
const name = z.string().trim().min(1).max(150);
export const adminSchemas = {
  lines: z
    .object({
      code: z.string().trim().min(1).max(20),
      name,
      color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    })
    .strict(),
  stops: z
    .object({
      name,
      latitude: z.number().min(-90).max(90),
      longitude: z.number().min(-180).max(180),
    })
    .strict(),
  routes: z
    .object({
      line_id: z.uuid(),
      name,
      direction: z.union([z.literal(0), z.literal(1)]),
    })
    .strict(),
  schedules: z
    .object({
      route_id: z.uuid(),
      departure_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/),
    })
    .strict(),
  service_alerts: z
    .object({
      title: name,
      description: z.string().trim().min(1).max(2000),
      line_id: z.uuid().nullable(),
      stop_id: z.uuid().nullable(),
      starts_at: z.iso.datetime({ offset: true }),
      ends_at: z.iso.datetime({ offset: true }),
    })
    .strict()
    .refine(
      (v) => Date.parse(v.ends_at) > Date.parse(v.starts_at),
      "El fin debe ser posterior al inicio.",
    ),
};
export const sequenceSchema = z
  .object({
    routeId: z.uuid(),
    stops: z
      .array(
        z
          .object({
            stop_id: z.uuid(),
            elapsed_seconds: z.number().int().min(0).max(21600),
          })
          .strict(),
      )
      .min(2)
      .max(50),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.stops[0]?.elapsed_seconds !== 0)
      ctx.addIssue({
        code: "custom",
        message: "La primera parada debe comenzar en cero.",
      });
    if (new Set(value.stops.map((s) => s.stop_id)).size !== value.stops.length)
      ctx.addIssue({ code: "custom", message: "No repitas paradas." });
    if (
      value.stops.some(
        (s, i) =>
          i > 0 && s.elapsed_seconds <= value.stops[i - 1].elapsed_seconds,
      )
    )
      ctx.addIssue({
        code: "custom",
        message: "Los tiempos deben ser crecientes.",
      });
  });
