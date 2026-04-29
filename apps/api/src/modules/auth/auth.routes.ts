import type { FastifyPluginAsync } from "fastify";
import { authMiddleware } from "../../middlewares/auth.middleware.js";
import { prisma } from "../../lib/prisma.js";
import { loginSchema, logoutSchema, refreshSchema, registerSchema } from "./auth.schema.js";
import * as authService from "./auth.service.js";

export const authRoutes: FastifyPluginAsync = async (app) => {
  app.post("/auth/register", async (req, reply) => {
    const body = registerSchema.parse(req.body);
    const result = await authService.register(body);
    return reply.status(201).send(result);
  });

  app.post("/auth/login", async (req, reply) => {
    const body = loginSchema.parse(req.body);
    const result = await authService.login(body);
    return reply.send(result);
  });

  app.post("/auth/refresh", async (req, reply) => {
    const body = refreshSchema.parse(req.body);
    const result = await authService.refreshSession(body.refreshToken);
    return reply.send(result);
  });

  app.post("/auth/logout", async (req, reply) => {
    const body = logoutSchema.parse(req.body);
    await authService.logout(body.refreshToken);
    return reply.status(204).send();
  });

  app.get(
    "/auth/me",
    { preHandler: authMiddleware },
    async (req, reply) => {
      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
        select: {
          id: true,
          email: true,
          name: true,
          avatarUrl: true,
          bio: true,
          totalRuns: true,
          totalDistanceM: true,
          createdAt: true,
        },
      });
      if (!user) {
        return reply.status(404).send({ error: "User not found" });
      }
      return user;
    }
  );
};
