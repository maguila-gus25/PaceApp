import { z } from "zod";

export const runPointSchema = z.object({
  lat: z.number(),
  lng: z.number(),
  timestamp: z.number().int().nonnegative(),
  altitude: z.number().nullable().optional(),
});

export const createRunSchema = z.object({
  startedAt: z.coerce.date(),
  finishedAt: z.coerce.date(),
  durationSeconds: z.number().int().positive(),
  distanceMeters: z.number().int().nonnegative(),
  elevationGainM: z.number().nonnegative().optional(),
  routePolyline: z.array(runPointSchema).min(1),
});

export type CreateRunInput = z.infer<typeof createRunSchema>;
