import type { FastifyPluginAsync } from "fastify";
import { authMiddleware } from "../../middlewares/auth.middleware.js";
import { prisma } from "../../lib/prisma.js";
import { createRunSchema } from "./runs.schema.js";

function derivePaceSecPerKm(durationSeconds: number, distanceMeters: number): number {
  if (distanceMeters <= 0) {
    return 0;
  }
  const km = distanceMeters / 1000;
  return Math.round(durationSeconds / km);
}

export const runRoutes: FastifyPluginAsync = async (app) => {
  app.post("/runs", { preHandler: authMiddleware }, async (req, reply) => {
    const body = createRunSchema.parse(req.body);
    const userId = req.user!.id;
    const avgPaceSecPerKm = derivePaceSecPerKm(body.durationSeconds, body.distanceMeters);

    const firstPoint = body.routePolyline[0];
    const lastPoint = body.routePolyline[body.routePolyline.length - 1];

    const run = await prisma.$transaction(async (tx) => {
      const created = await tx.run.create({
        data: {
          userId,
          startedAt: body.startedAt,
          finishedAt: body.finishedAt,
          durationSeconds: body.durationSeconds,
          distanceMeters: body.distanceMeters,
          avgPaceSecPerKm,
          maxPaceSecPerKm: avgPaceSecPerKm,
          minPaceSecPerKm: avgPaceSecPerKm,
          elevationGainM: body.elevationGainM ?? 0,
          routePolyline: body.routePolyline,
          startLat: firstPoint.lat,
          startLng: firstPoint.lng,
          endLat: lastPoint.lat,
          endLng: lastPoint.lng,
        },
      });

      await tx.user.update({
        where: { id: userId },
        data: {
          totalRuns: { increment: 1 },
          totalDistanceM: { increment: body.distanceMeters },
        },
      });

      return created;
    });

    return reply.status(201).send({
      id: run.id,
      distanceMeters: run.distanceMeters,
      durationSeconds: run.durationSeconds,
      avgPaceSecPerKm: run.avgPaceSecPerKm,
      startedAt: run.startedAt.toISOString(),
      finishedAt: run.finishedAt.toISOString(),
      pointsCount: body.routePolyline.length,
    });
  });
};
