import cors from "@fastify/cors";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import Fastify from "fastify";

export function createServer() {
  const app = Fastify({
    logger: true,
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

  app.get("/health", async () => {
    return { status: "ok" };
  });

  return app;
}
