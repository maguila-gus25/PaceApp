import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { authMiddleware } from "../../middlewares/auth.middleware.js";
import { prisma } from "../../lib/prisma.js";

const registerDeviceSchema = z.object({
  expoPushToken: z.string().min(10),
});

export const notificationRoutes: FastifyPluginAsync = async (app) => {
  app.post("/notifications/register-device", { preHandler: authMiddleware }, async (req, reply) => {
    const body = registerDeviceSchema.parse(req.body);
    await prisma.pushDevice.upsert({
      where: { expoPushToken: body.expoPushToken },
      create: {
        userId: req.user!.id,
        expoPushToken: body.expoPushToken,
      },
      update: {
        userId: req.user!.id,
      },
    });
    return reply.status(204).send();
  });
};

