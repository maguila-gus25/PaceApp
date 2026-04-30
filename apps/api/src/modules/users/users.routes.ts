import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { z } from "zod";
import type { FastifyPluginAsync } from "fastify";
import { authMiddleware } from "../../middlewares/auth.middleware.js";
import { prisma } from "../../lib/prisma.js";

const profileUpdateSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  bio: z.string().max(280).optional(),
  avatarUrl: z.string().url().optional(),
});

const avatarUploadSchema = z.object({
  extension: z.enum(["jpg", "jpeg", "png", "webp"]),
  contentType: z.string().min(1),
});

function makeS3Client() {
  return new S3Client({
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

export const userRoutes: FastifyPluginAsync = async (app) => {
  app.get("/users/me/dashboard", { preHandler: authMiddleware }, async (req) => {
    const now = new Date();
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const runs = await prisma.run.findMany({
      where: { userId: req.user!.id },
      select: { distanceMeters: true, durationSeconds: true, startedAt: true },
      orderBy: { startedAt: "desc" },
    });
    const monthRuns = runs.filter((r) => r.startedAt >= monthStart);
    const totalDistanceM = runs.reduce((acc, r) => acc + r.distanceMeters, 0);
    const pr5kSec =
      runs
        .filter((r) => r.distanceMeters >= 5000)
        .reduce<number | null>(
          (best, r) => (best === null ? r.durationSeconds : Math.min(best, r.durationSeconds)),
          null
        ) ?? null;
    const pr10kSec =
      runs
        .filter((r) => r.distanceMeters >= 10000)
        .reduce<number | null>(
          (best, r) => (best === null ? r.durationSeconds : Math.min(best, r.durationSeconds)),
          null
        ) ?? null;

    return {
      totalDistanceM,
      totalRuns: runs.length,
      runsThisMonth: monthRuns.length,
      distanceThisMonthM: monthRuns.reduce((acc, r) => acc + r.distanceMeters, 0),
      pr5kSec,
      pr10kSec,
    };
  });

  app.patch("/users/me", { preHandler: authMiddleware }, async (req, reply) => {
    const body = profileUpdateSchema.parse(req.body);
    const user = await prisma.user.update({
      where: { id: req.user!.id },
      data: body,
      select: {
        id: true,
        email: true,
        name: true,
        avatarUrl: true,
        bio: true,
        totalRuns: true,
        totalDistanceM: true,
      },
    });
    return reply.send(user);
  });

  app.post("/users/me/avatar-upload-url", { preHandler: authMiddleware }, async (req, reply) => {
    const body = avatarUploadSchema.parse(req.body);
    const bucket = process.env.AWS_S3_BUCKET;
    const region = process.env.AWS_REGION;
    if (!bucket || !region) {
      return reply.status(400).send({ error: "S3 não configurado no ambiente da API." });
    }
    const key = `avatars/${req.user!.id}/${Date.now()}.${body.extension}`;
    const client = makeS3Client();
    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: body.contentType,
    });
    const uploadUrl = await getSignedUrl(client, command, { expiresIn: 60 * 5 });
    const publicUrl = `https://${bucket}.s3.${region}.amazonaws.com/${key}`;
    return reply.send({ key, uploadUrl, publicUrl });
  });

  app.get("/users/:id", async (req, reply) => {
    const params = req.params as { id: string };
    const user = await prisma.user.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        name: true,
        avatarUrl: true,
        bio: true,
        totalRuns: true,
        totalDistanceM: true,
      },
    });
    if (!user) return reply.status(404).send({ error: "User not found" });
    return user;
  });

  app.get("/users/:id/runs", async (req) => {
    const params = req.params as { id: string };
    return prisma.run.findMany({
      where: { userId: params.id },
      orderBy: { startedAt: "desc" },
      take: 30,
      select: {
        id: true,
        startedAt: true,
        durationSeconds: true,
        distanceMeters: true,
        avgPaceSecPerKm: true,
      },
    });
  });
};
