import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { enqueueRunAnalysisJob } from "../../lib/queue.js";
import { authMiddleware } from "../../middlewares/auth.middleware.js";
import { prisma } from "../../lib/prisma.js";
import { processRunAnalysis } from "./ai.service.js";
import { notifyAnalysisReady } from "../notifications/notifications.service.js";

const runParamsSchema = z.object({
  runId: z.string().min(1),
});

export const aiRoutes: FastifyPluginAsync = async (app) => {
  app.post("/ai/analyze/:runId", { preHandler: authMiddleware }, async (req) => {
    const params = runParamsSchema.parse(req.params);
    const run = await prisma.run.findFirst({
      where: { id: params.runId, userId: req.user!.id },
      select: { id: true, userId: true },
    });
    if (!run) {
      return { queued: false, error: "Run not found" };
    }

    await prisma.runAnalysis.upsert({
      where: { runId: run.id },
      create: { runId: run.id, status: "PENDING" },
      update: { status: "PENDING" },
    });

    const queued = await enqueueRunAnalysisJob({ runId: run.id, userId: run.userId });
    if (!queued) {
      const analysis = await processRunAnalysis({ runId: run.id, userId: run.userId });
      if (analysis?.summary) {
        await notifyAnalysisReady(run.userId, run.id, analysis.summary);
      }
    }

    return { queued: true };
  });

  app.get("/ai/analysis/:runId", { preHandler: authMiddleware }, async (req, reply) => {
    const params = runParamsSchema.parse(req.params);
    const run = await prisma.run.findFirst({
      where: { id: params.runId, userId: req.user!.id },
      select: { id: true },
    });
    if (!run) return reply.status(404).send({ error: "Run not found" });
    const analysis = await prisma.runAnalysis.findUnique({ where: { runId: run.id } });
    if (!analysis) return reply.status(404).send({ error: "Analysis not found" });
    return analysis;
  });
};

