import cors from "@fastify/cors";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import { Prisma } from "@prisma/client";
import Fastify from "fastify";
import { ZodError } from "zod";
import { authRoutes } from "./modules/auth/auth.routes.js";
import { AuthError } from "./modules/auth/auth.errors.js";
import { aiRoutes } from "./modules/ai/ai.routes.js";
import { billingRoutes } from "./modules/billing/billing.routes.js";
import { notificationRoutes } from "./modules/notifications/notifications.routes.js";
import { runRoutes } from "./modules/runs/runs.routes.js";
import { socialRoutes } from "./modules/social/social.routes.js";
import { userRoutes } from "./modules/users/users.routes.js";

export function createServer() {
  const app = Fastify({
    logger: true,
  });

  // Stripe webhook signature verification requires the raw JSON string (not a parsed object).
  app.addContentTypeParser("application/json", { parseAs: "buffer" }, (req, body, done) => {
    try {
      const url = (req.url ?? "").split("?")[0] ?? "";
      if (req.method === "POST" && url === "/billing/webhook") {
        done(null, body.length === 0 ? "" : body.toString("utf8"));
        return;
      }
      if (body.length === 0) {
        done(null, {});
        return;
      }
      done(null, JSON.parse(body.toString("utf8")));
    } catch (err) {
      done(err as Error, undefined);
    }
  });

  app.setErrorHandler((error, _req, reply) => {
    if (error instanceof ZodError) {
      return reply.status(400).send({
        error: "Validation error",
        details: error.flatten(),
      });
    }
    if (error instanceof AuthError) {
      return reply.status(error.statusCode).send({ error: error.message });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return reply.status(409).send({ error: "Conflict" });
      }
    }
    app.log.error(error);
    return reply.status(500).send({ error: "Internal Server Error" });
  });

  app.register(cors, { origin: true });
  app.register(swagger, {
    openapi: {
      info: {
        title: "PaceApp API",
        version: "0.1.0",
      },
    },
  });
  app.register(swaggerUi, {
    routePrefix: "/docs",
  });

  app.register(authRoutes);
  app.register(runRoutes);
  app.register(userRoutes);
  app.register(socialRoutes);
  app.register(aiRoutes);
  app.register(notificationRoutes);
  app.register(billingRoutes);

  app.get("/health", async () => {
    return { status: "ok" };
  });

  return app;
}
