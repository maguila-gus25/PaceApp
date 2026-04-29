import type { FastifyReply, FastifyRequest } from "fastify";
import { verifyAccessToken } from "../lib/tokens.js";

export async function authMiddleware(req: FastifyRequest, reply: FastifyReply) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return reply.status(401).send({ error: "Missing or invalid Authorization header" });
  }
  const token = header.slice(7);
  try {
    const { sub, email } = await verifyAccessToken(token);
    req.user = { id: sub, email };
  } catch {
    return reply.status(401).send({ error: "Invalid or expired access token" });
  }
}
