// Unified AI gateway. Routes to Ollama when available, falls back to mock.

import { isOllamaAvailable, ollamaGenerate, OLLAMA_MODEL } from "./ollama";
import {
  mockCoachAnswer,
  mockReportNarrative,
  mockCategorize,
  mockSuggestions,
  mockUnusualSpending,
  type MockAIContext,
} from "./mock-ai";
import {
  COACH_SYSTEM,
  CATEGORIZE_PROMPT,
  REPORT_NARRATIVE_PROMPT,
  SUGGESTION_PROMPT,
  PREDICTION_EXPLAIN_PROMPT,
  buildCoachPrompt,
} from "./prompts";

async function shouldUseMock(): Promise<boolean> {
  if (process.env.USE_MOCK_AI === "true") return true;
  const available = await isOllamaAvailable();
  return !available;
}

export async function aiCoach(question: string, ctx: MockAIContext, tone = "friendly"): Promise<{ answer: string; source: "ollama" | "mock"; model?: string }> {
  if (await shouldUseMock()) {
    return { answer: mockCoachAnswer({ ...ctx, question }), source: "mock" };
  }
  try {
    const prompt = buildCoachPrompt(question, ctx, tone);
    const answer = await ollamaGenerate({ prompt, temperature: 0.4, maxTokens: 600 });
    if (!answer || answer.length < 5) {
      return { answer: mockCoachAnswer({ ...ctx, question }), source: "mock" };
    }
    return { answer, source: "ollama", model: OLLAMA_MODEL };
  } catch {
    return { answer: mockCoachAnswer({ ...ctx, question }), source: "mock" };
  }
}

export async function aiCategorize(description: string, direction: "debit" | "credit" = "debit"): Promise<string> {
  if (await shouldUseMock()) {
    return mockCategorize(description, direction);
  }
  try {
    const prompt = CATEGORIZE_PROMPT.replace("{description}", description).replace("{direction}", direction);
    const raw = await ollamaGenerate({ prompt, temperature: 0.1, maxTokens: 20 });
    const cleaned = raw.split("\n")[0].replace(/[^a-zA-Z ]/g, "").trim();
    return cleaned || mockCategorize(description, direction);
  } catch {
    return mockCategorize(description, direction);
  }
}

export async function aiReportNarrative(ctx: MockAIContext): Promise<string> {
  if (await shouldUseMock()) return mockReportNarrative(ctx);
  try {
    const prompt = REPORT_NARRATIVE_PROMPT.replace("{summary}", JSON.stringify(ctx, null, 2));
    const out = await ollamaGenerate({ prompt, temperature: 0.5, maxTokens: 350 });
    return out || mockReportNarrative(ctx);
  } catch {
    return mockReportNarrative(ctx);
  }
}

export async function aiSuggestions(ctx: MockAIContext): Promise<string> {
  if (await shouldUseMock()) return mockSuggestions(ctx);
  try {
    const prompt = SUGGESTION_PROMPT.replace("{context}", JSON.stringify(ctx, null, 2));
    const out = await ollamaGenerate({ prompt, temperature: 0.6, maxTokens: 400 });
    return out || mockSuggestions(ctx);
  } catch {
    return mockSuggestions(ctx);
  }
}

export async function aiExplainForecast(forecast: any): Promise<string> {
  if (await shouldUseMock()) {
    if (forecast?.trend === "rising") return `Spending is on a rising trend (${forecast.trendPercent?.toFixed(1) || 0}%). Watch for category creep. This is an estimate based on your recent activity.`;
    if (forecast?.trend === "falling") return `Spending is trending down (${Math.abs(forecast.trendPercent || 0).toFixed(1)}%) — keep the momentum. This is an estimate based on your recent activity.`;
    return `Spending looks stable month over month. This is an estimate based on your recent activity.`;
  }
  try {
    const prompt = PREDICTION_EXPLAIN_PROMPT.replace("{forecast}", JSON.stringify(forecast, null, 2));
    const out = await ollamaGenerate({ prompt, temperature: 0.4, maxTokens: 250 });
    return out || `Spending trend: ${forecast.trend}. This is an estimate.`;
  } catch {
    return `Spending trend: ${forecast.trend}. This is an estimate.`;
  }
}

export async function aiUnusualSpending(ctx: MockAIContext): Promise<string> {
  if (await shouldUseMock()) return mockUnusualSpending(ctx);
  try {
    const prompt = `Identify unusual spending patterns from this data:\n${JSON.stringify(ctx, null, 2)}\n\nWrite 2-3 short observations. End with: "This is an estimate."`;
    return (await ollamaGenerate({ prompt, temperature: 0.4, maxTokens: 300 })) || mockUnusualSpending(ctx);
  } catch {
    return mockUnusualSpending(ctx);
  }
}

export async function getAIStatus(): Promise<{ available: boolean; mode: "ollama" | "mock"; model: string }> {
  const forcedMock = process.env.USE_MOCK_AI === "true";
  const available = !forcedMock && (await isOllamaAvailable());
  return {
    available,
    mode: available ? "ollama" : "mock",
    model: OLLAMA_MODEL,
  };
}
