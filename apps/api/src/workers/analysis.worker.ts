import "dotenv/config";
import { Worker } from "bullmq";
import { processRunAnalysis } from "../modules/ai/ai.service.js";
import { notifyAnalysisReady } from "../modules/notifications/notifications.service.js";

const redisUrl = process.env.REDIS_URL;

if (!redisUrl) {
  console.error("REDIS_URL não definido. Worker não iniciado.");
  process.exit(1);
}

const worker = new Worker(
  "run-analysis",
  async (job) => {
    const data = job.data as { runId: string; userId: string };
    const analysis = await processRunAnalysis(data);
    if (analysis?.summary) {
      await notifyAnalysisReady(data.userId, data.runId, analysis.summary);
    }
    return analysis;
  },
  { connection: { url: redisUrl } }
);

worker.on("completed", (job) => {
  console.log("Analysis completed", job.id);
});

worker.on("failed", (job, err) => {
  console.error("Analysis failed", job?.id, err);
});

