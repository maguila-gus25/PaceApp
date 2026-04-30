import { Queue } from "bullmq";

type AnalysisJobData = {
  runId: string;
  userId: string;
};

let analysisQueue: Queue<AnalysisJobData> | null = null;

function getRedisConnection() {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) return null;
  return { connection: { url: redisUrl } };
}

export function getAnalysisQueue() {
  if (analysisQueue) return analysisQueue;
  const redis = getRedisConnection();
  if (!redis) return null;
  analysisQueue = new Queue<AnalysisJobData>("run-analysis", redis);
  return analysisQueue;
}

export async function enqueueRunAnalysisJob(data: AnalysisJobData) {
  const queue = getAnalysisQueue();
  if (!queue) return false;
  await queue.add("analyze-run", data, {
    attempts: 3,
    removeOnComplete: 50,
    removeOnFail: 100,
    backoff: { type: "exponential", delay: 1000 },
  });
  return true;
}

