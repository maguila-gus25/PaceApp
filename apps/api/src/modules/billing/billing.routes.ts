import type { FastifyPluginAsync } from "fastify";
import Stripe from "stripe";
import { authMiddleware } from "../../middlewares/auth.middleware.js";
import { prisma } from "../../lib/prisma.js";

function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  return new Stripe(key, { apiVersion: "2025-08-27.basil" });
}

export const billingRoutes: FastifyPluginAsync = async (app) => {
  app.get("/billing/success", async (_req, reply) => {
    const html =
      "<!doctype html><meta charset=\"utf-8\"><title>PaceApp</title><body style=\"font-family:system-ui;padding:24px\">" +
      "<h1>Pagamento concluído</h1><p>Você pode fechar esta página e voltar ao app no Expo Go.</p></body></html>";
    return reply.type("text/html; charset=utf-8").send(html);
  });

  app.get("/billing/cancel", async (_req, reply) => {
    const html =
      "<!doctype html><meta charset=\"utf-8\"><title>PaceApp</title><body style=\"font-family:system-ui;padding:24px\">" +
      "<h1>Pagamento cancelado</h1><p>Você pode voltar ao app e tentar de novo quando quiser.</p></body></html>";
    return reply.type("text/html; charset=utf-8").send(html);
  });

  app.post("/billing/checkout", { preHandler: authMiddleware }, async (req, reply) => {
    const stripe = getStripe();
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { email: true, id: true },
    });
    if (!user) return reply.status(404).send({ error: "User not found" });

    if (!stripe || !process.env.STRIPE_PRICE_ID || !process.env.STRIPE_SUCCESS_URL || !process.env.STRIPE_CANCEL_URL) {
      return reply.send({
        checkoutUrl: null,
        warning: "Stripe não configurado. Defina STRIPE_SECRET_KEY, STRIPE_PRICE_ID, STRIPE_SUCCESS_URL e STRIPE_CANCEL_URL.",
      });
    }

    const priceId = process.env.STRIPE_PRICE_ID.trim();
    if (!priceId.startsWith("price_")) {
      return reply.send({
        checkoutUrl: null,
        warning:
          "STRIPE_PRICE_ID inválido: use um Price ID do Stripe (começa com price_), não um Product ID (prod_). No Dashboard: Products → seu produto → copie o Price ID.",
      });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer_email: user.email,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: process.env.STRIPE_SUCCESS_URL,
      cancel_url: process.env.STRIPE_CANCEL_URL,
      metadata: { userId: user.id },
    });

    await prisma.subscription.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        plan: "PREMIUM",
        status: "INACTIVE",
        stripeSessionId: session.id,
      },
      update: {
        plan: "PREMIUM",
        status: "INACTIVE",
        stripeSessionId: session.id,
      },
    });

    return { checkoutUrl: session.url };
  });

  app.post("/billing/webhook", async (req, reply) => {
    const stripe = getStripe();
    const sig = req.headers["stripe-signature"];
    if (!stripe || !sig || !process.env.STRIPE_WEBHOOK_SECRET) {
      return reply.status(400).send({ error: "Stripe webhook not configured" });
    }

    const rawBody = req.body as string;
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(rawBody, sig, process.env.STRIPE_WEBHOOK_SECRET);
    } catch {
      return reply.status(400).send({ error: "Invalid signature" });
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.userId;
      if (userId) {
        await prisma.subscription.upsert({
          where: { userId },
          create: {
            userId,
            plan: "PREMIUM",
            status: "ACTIVE",
            stripeCustomerId: session.customer?.toString(),
            stripeSessionId: session.id,
          },
          update: {
            plan: "PREMIUM",
            status: "ACTIVE",
            stripeCustomerId: session.customer?.toString(),
            stripeSessionId: session.id,
          },
        });
        await prisma.user.update({
          where: { id: userId },
          data: { role: "PREMIUM" },
        });
      }
    }

    return reply.status(204).send();
  });

  app.get("/billing/me-subscription", { preHandler: authMiddleware }, async (req) => {
    const sub = await prisma.subscription.findFirst({
      where: { userId: req.user!.id },
      orderBy: { updatedAt: "desc" },
    });
    return (
      sub ?? {
        plan: "FREE",
        status: "INACTIVE",
      }
    );
  });
};

