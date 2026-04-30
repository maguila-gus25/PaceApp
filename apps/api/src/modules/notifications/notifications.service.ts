import { PublishCommand, SNSClient } from "@aws-sdk/client-sns";
import { prisma } from "../../lib/prisma.js";

function getSnsClient() {
  if (!process.env.AWS_REGION) return null;
  return new SNSClient({
    region: process.env.AWS_REGION,
    credentials:
      process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
        ? {
            accessKeyId: process.env.AWS_ACCESS_KEY_ID,
            secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
          }
        : undefined,
  });
}

export async function notifyAnalysisReady(userId: string, runId: string, summary: string) {
  const devices = await prisma.pushDevice.findMany({
    where: { userId },
    select: { expoPushToken: true },
  });
  if (devices.length === 0) return false;

  const topicArn = process.env.AWS_SNS_TOPIC_ARN;
  const client = getSnsClient();
  if (!client || !topicArn) return false;

  const payload = {
    type: "analysis_ready",
    runId,
    summary,
    tokens: devices.map((d) => d.expoPushToken),
  };

  await client.send(
    new PublishCommand({
      TopicArn: topicArn,
      Message: JSON.stringify(payload),
    })
  );
  return true;
}

