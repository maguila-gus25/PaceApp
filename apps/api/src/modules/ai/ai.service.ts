import Anthropic from "@anthropic-ai/sdk";
import { prisma } from "../../lib/prisma.js";

type AnalyzeInput = {
  runId: string;
  userId: string;
};

function buildFallbackSummary(run: {
  distanceMeters: number;
  durationSeconds: number;
  avgPaceSecPerKm: number;
  elevationGainM: number;
}) {
  const km = (run.distanceMeters / 1000).toFixed(2);
  return `Você correu ${km} km em ${run.durationSeconds}s com pace médio de ${run.avgPaceSecPerKm}s/km e ganho de elevação de ${run.elevationGainM.toFixed(1)}m. Mantenha ritmo progressivo e hidratação adequada.`;
}

export async function processRunAnalysis(input: AnalyzeInput) {
  const run = await prisma.run.findFirst({
    where: { id: input.runId, userId: input.userId },
  });
  if (!run) return null;

  await prisma.runAnalysis.upsert({
    where: { runId: run.id },
    create: { runId: run.id, status: "PROCESSING" },
    update: { status: "PROCESSING" },
  });

  try {
    const apiKey = process.env.CLAUDE_API_KEY;
    let summary = buildFallbackSummary(run);
    let rawJson: unknown = { provider: "fallback" };

    if (apiKey) {
      const client = new Anthropic({ apiKey });
      const message = await client.messages.create({
        model: process.env.CLAUDE_MODEL ?? "claude-3-5-sonnet-latest",
        max_tokens: 300,
        system:
          "Você é um treinador de corrida. Gere análise curta em português, com pontos fortes, atenção e próximo treino sugerido.",
        messages: [
          {
            role: "user",
            content: `Distância: ${run.distanceMeters}m\nDuração: ${run.durationSeconds}s\nPace médio: ${run.avgPaceSecPerKm}s/km\nElevação: ${run.elevationGainM}m`,
          },
        ],
      });
      summary =
        message.content
          .map((block) => ("text" in block ? block.text : ""))
          .join("\n")
          .trim() || summary;
      rawJson = message;
    }

    const analysis = await prisma.runAnalysis.upsert({
      where: { runId: run.id },
      create: {
        runId: run.id,
        status: "COMPLETED",
        summary,
        rawJson: rawJson as object,
      },
      update: {
        status: "COMPLETED",
        summary,
        rawJson: rawJson as object,
      },
    });
    return analysis;
  } catch (error) {
    await prisma.runAnalysis.upsert({
      where: { runId: run.id },
      create: {
        runId: run.id,
        status: "FAILED",
        summary: "Não foi possível gerar análise neste momento.",
        rawJson: { error: error instanceof Error ? error.message : "unknown" },
      },
      update: {
        status: "FAILED",
        summary: "Não foi possível gerar análise neste momento.",
        rawJson: { error: error instanceof Error ? error.message : "unknown" },
      },
    });
    throw error;
  }
}

