import type { LLMProvider, LLMProviderName } from "./types";
import type { BriefInput } from "@/types/deck";
import { createOpenAIProvider } from "./openaiProvider";
import { createGeminiProvider } from "./geminiProvider";
import { createMockProvider } from "./mockProvider";

export interface ResolvedLLM {
  provider: LLMProvider;
  isDemo: boolean;
  llmProvider: LLMProviderName | "mock";
}

function resolveProviderName(brief?: Pick<BriefInput, "llmProvider">): LLMProviderName {
  const fromBrief = brief?.llmProvider;
  if (fromBrief === "openai" || fromBrief === "gemini") return fromBrief;

  const fromEnv = process.env.LLM_PROVIDER;
  if (fromEnv === "gemini") return "gemini";
  return "openai";
}

function resolveApiKey(
  providerName: LLMProviderName,
  clientApiKey?: string
): string | undefined {
  const key = clientApiKey?.trim();
  if (key) return key;

  if (providerName === "gemini") {
    return process.env.GEMINI_API_KEY?.trim() || undefined;
  }
  return process.env.OPENAI_API_KEY?.trim() || undefined;
}

export function resolveLLMProvider(
  brief?: Pick<BriefInput, "llmProvider" | "apiKey">
): ResolvedLLM {
  const providerName = resolveProviderName(brief);
  const apiKey = resolveApiKey(providerName, brief?.apiKey);

  if (!apiKey) {
    return {
      provider: createMockProvider(),
      isDemo: true,
      llmProvider: "mock",
    };
  }

  if (providerName === "gemini") {
    return {
      provider: createGeminiProvider({
        apiKey,
        model: process.env.GEMINI_MODEL,
      }),
      isDemo: false,
      llmProvider: "gemini",
    };
  }

  return {
    provider: createOpenAIProvider({
      apiKey,
      model: process.env.OPENAI_MODEL,
    }),
    isDemo: false,
    llmProvider: "openai",
  };
}

export function getVisionModel(providerName: LLMProviderName): string {
  if (providerName === "gemini") {
    return process.env.GEMINI_VISION_MODEL ?? process.env.GEMINI_MODEL ?? "gemini-2.5-flash";
  }
  return process.env.OPENAI_VISION_MODEL ?? process.env.OPENAI_MODEL ?? "gpt-4o-mini";
}

export function resolveVisionApiKey(
  providerName: LLMProviderName,
  clientApiKey?: string
): string | undefined {
  return resolveApiKey(providerName, clientApiKey);
}
