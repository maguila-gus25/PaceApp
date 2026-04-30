import type { FastifyPluginAsync } from "fastify";
import { enqueueRunAnalysisJob } from "../../lib/queue.js";
import { authMiddleware } from "../../middlewares/auth.middleware.js";
import { prisma } from "../../lib/prisma.js";
import { createRunSchema, type CreateRunInput } from "./runs.schema.js";

function derivePaceSecPerKm(durationSeconds: number, distanceMeters: number): number {
  if (distanceMeters <= 0) {
    return 0;
  }
  const km = distanceMeters / 1000;
  return Math.round(durationSeconds / km);
}

type SplitDraft = {
  kmNumber: number;
  paceSecPerKm: number;
  durationSec: number;
};

const KM_IN_METERS = 1000;

function haversineMeters(
  a: Pick<CreateRunInput["routePolyline"][number], "lat" | "lng">,
  b: Pick<CreateRunInput["routePolyline"][number], "lat" | "lng">
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusM = 6371000;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
  const c = 2 * Math.asin(Math.min(1, Math.sqrt(h)));
  return earthRadiusM * c;
}

function deriveSplitsPerKm(points: CreateRunInput["routePolyline"]): SplitDraft[] {
  if (points.length < 2) return [];

  const splits: SplitDraft[] = [];
  let cumulativeMeters = 0;
  let splitStartMs = points[0]!.timestamp;
  let nextSplitMarkMeters = KM_IN_METERS;

  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1]!;
    const current = points[i]!;
    const segmentMeters = haversineMeters(prev, current);
    if (segmentMeters <= 0) continue;

    const segStartMeters = cumulativeMeters;
    const segEndMeters = cumulativeMeters + segmentMeters;

    while (nextSplitMarkMeters <= segEndMeters) {
      const ratio = (nextSplitMarkMeters - segStartMeters) / segmentMeters;
      const hitTimestampMs = prev.timestamp + (current.timestamp - prev.timestamp) * ratio;
      const splitDurationSec = Math.max(1, Math.round((hitTimestampMs - splitStartMs) / 1000));
      const kmNumber = Math.round(nextSplitMarkMeters / KM_IN_METERS);

      splits.push({
        kmNumber,
        durationSec: splitDurationSec,
        paceSecPerKm: splitDurationSec,
      });

      splitStartMs = hitTimestampMs;
      nextSplitMarkMeters += KM_IN_METERS;
    }

    cumulativeMeters = segEndMeters;
  }

  return splits;
}

function deriveElevationGain(points: CreateRunInput["routePolyline"]): number {
  if (points.length < 2) return 0;
  let gain = 0;
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1]!;
    const current = points[i]!;
    if (typeof prev.altitude !== "number" || typeof current.altitude !== "number") continue;
    const delta = current.altitude - prev.altitude;
    if (delta > 0) gain += delta;
  }
  return Number(gain.toFixed(1));
}

export const runRoutes: FastifyPluginAsync = async (app) => {
  app.post("/runs", { preHandler: authMiddleware }, async (req, reply) => {
    const body = createRunSchema.parse(req.body);
    const userId = req.user!.id;
    const splitsDraft = deriveSplitsPerKm(body.routePolyline);
    const avgPaceSecPerKm = derivePaceSecPerKm(body.durationSeconds, body.distanceMeters);
    const maxPaceSecPerKm =
      splitsDraft.length > 0
        ? Math.max(...splitsDraft.map((split) => split.paceSecPerKm))
        : avgPaceSecPerKm;
    const minPaceSecPerKm =
      splitsDraft.length > 0
        ? Math.min(...splitsDraft.map((split) => split.paceSecPerKm))
        : avgPaceSecPerKm;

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
          maxPaceSecPerKm,
          minPaceSecPerKm,
          elevationGainM: body.elevationGainM ?? deriveElevationGain(body.routePolyline),
          routePolyline: body.routePolyline,
          startLat: firstPoint.lat,
          startLng: firstPoint.lng,
          endLat: lastPoint.lat,
          endLng: lastPoint.lng,
        },
      });

      if (splitsDraft.length > 0) {
        await tx.runSplit.createMany({
          data: splitsDraft.map((split) => ({
            runId: created.id,
            kmNumber: split.kmNumber,
            paceSecPerKm: split.paceSecPerKm,
            durationSec: split.durationSec,
            elevationChange: 0,
          })),
        });
      }

      await tx.user.update({
        where: { id: userId },
        data: {
          totalRuns: { increment: 1 },
          totalDistanceM: { increment: body.distanceMeters },
        },
      });

      return created;
    });

    await prisma.runAnalysis.upsert({
      where: { runId: run.id },
      create: { runId: run.id, status: "PENDING" },
      update: { status: "PENDING" },
    });
    await enqueueRunAnalysisJob({ runId: run.id, userId });

    return reply.status(201).send({
      id: run.id,
      distanceMeters: run.distanceMeters,
      durationSeconds: run.durationSeconds,
      avgPaceSecPerKm: run.avgPaceSecPerKm,
      startedAt: run.startedAt.toISOString(),
      finishedAt: run.finishedAt.toISOString(),
      pointsCount: body.routePolyline.length,
      splitsCount: splitsDraft.length,
    });
  });

  app.get("/runs/latest", { preHandler: authMiddleware }, async (req, reply) => {
    const run = await prisma.run.findFirst({
      where: { userId: req.user!.id },
      orderBy: { startedAt: "desc" },
      include: { splits: { orderBy: { kmNumber: "asc" } } },
    });
    if (!run) return reply.status(404).send({ error: "No runs found" });
    return run;
  });

  app.get("/runs/:id", { preHandler: authMiddleware }, async (req, reply) => {
    const params = req.params as { id: string };
    const run = await prisma.run.findUnique({
      where: { id: params.id },
      include: { splits: { orderBy: { kmNumber: "asc" } } },
    });
    if (!run || run.userId !== req.user!.id) {
      return reply.status(404).send({ error: "Run not found" });
    }
    return run;
  });

  app.get("/runs", { preHandler: authMiddleware }, async (req) => {
    const query = req.query as { limit?: string };
    const limit = Number(query.limit ?? 20);
    return prisma.run.findMany({
      where: { userId: req.user!.id },
      orderBy: { startedAt: "desc" },
      take: Number.isFinite(limit) ? Math.min(Math.max(limit, 1), 100) : 20,
      include: { splits: { orderBy: { kmNumber: "asc" } } },
    });
  });
};
