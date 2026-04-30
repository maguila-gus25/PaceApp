import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { authMiddleware } from "../../middlewares/auth.middleware.js";
import { prisma } from "../../lib/prisma.js";

const followParamsSchema = z.object({
  userId: z.string().min(1),
});

export const socialRoutes: FastifyPluginAsync = async (app) => {
  app.post("/social/follow/:userId", { preHandler: authMiddleware }, async (req, reply) => {
    const params = followParamsSchema.parse(req.params);
    if (params.userId === req.user!.id) {
      return reply.status(400).send({ error: "Cannot follow yourself" });
    }
    await prisma.follow.upsert({
      where: {
        followerId_followingId: {
          followerId: req.user!.id,
          followingId: params.userId,
        },
      },
      create: {
        followerId: req.user!.id,
        followingId: params.userId,
      },
      update: {},
    });
    return reply.status(204).send();
  });

  app.delete("/social/follow/:userId", { preHandler: authMiddleware }, async (req, reply) => {
    const params = followParamsSchema.parse(req.params);
    await prisma.follow.deleteMany({
      where: {
        followerId: req.user!.id,
        followingId: params.userId,
      },
    });
    return reply.status(204).send();
  });

  app.get("/social/search", { preHandler: authMiddleware }, async (req) => {
    const query = req.query as { q?: string };
    const q = (query.q ?? "").trim();
    if (!q) return [];
    return prisma.user.findMany({
      where: {
        id: { not: req.user!.id },
        OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }],
      },
      select: {
        id: true,
        name: true,
        avatarUrl: true,
        bio: true,
      },
      take: 20,
    });
  });

  app.get("/social/feed", { preHandler: authMiddleware }, async (req) => {
    const query = req.query as { cursor?: string; limit?: string };
    const limit = Math.min(Math.max(Number(query.limit ?? 20), 1), 50);
    const followed = await prisma.follow.findMany({
      where: { followerId: req.user!.id },
      select: { followingId: true },
    });
    const ids = followed.map((f) => f.followingId);
    if (ids.length === 0) return { items: [], nextCursor: null };

    const items = await prisma.run.findMany({
      where: {
        userId: { in: ids },
        isPublic: true,
        ...(query.cursor
          ? {
              createdAt: {
                lt: new Date(query.cursor),
              },
            }
          : {}),
      },
      include: {
        user: {
          select: { id: true, name: true, avatarUrl: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: limit + 1,
    });

    const hasMore = items.length > limit;
    const page = hasMore ? items.slice(0, limit) : items;
    const nextCursor = hasMore ? page[page.length - 1]!.createdAt.toISOString() : null;
    return { items: page, nextCursor };
  });
};

