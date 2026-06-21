import OpenAI from "openai";
import type { LLMProvider, LLMConfig } from "./types";
import type {
  BriefAnalysis,
  BriefInput,
  CritiqueResult,
  DeckSpec,
} from "@/types/deck";
import { parseDeckRaw, parseEditedSlide, type EditSlideResult } from "@/lib/deck/normalizeLlmOutput";
import { parseJsonResponse } from "./parseJsonResponse";
import {
  buildAnalyzeBriefPrompt,
  buildCritiquePrompt,
  buildEditSlidePrompt,
  buildGenerateDeckPrompt,
  buildReviseDeckPrompt,
  buildSystemPrompt,
  unwrapSlideJson,
} from "./prompts";

const DECK_MAX_TOKENS = 8192;

export function createOpenAIProvider(config: LLMConfig): LLMProvider {
  const client = new OpenAI({ apiKey: config.apiKey });
  const model = config.model ?? process.env.OPENAI_MODEL ?? "gpt-4o-mini";

  async function callJSON<T>(
    systemPrompt: string,
    userPrompt: string,
    maxTokens = config.maxTokens ?? 4000
  ): Promise<T> {
    const response = await client.chat.completions.create({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
      temperature: config.temperature ?? 0.7,
      max_tokens: maxTokens,
    });
    const content = response.choices[0]?.message?.content ?? "{}";
    return parseJsonResponse<T>(content);
  }

  return {
    name: "openai",

    async analyzeBrief(brief: BriefInput): Promise<BriefAnalysis> {
      return callJSON<BriefAnalysis>(
        buildSystemPrompt(brief.language),
        buildAnalyzeBriefPrompt(brief)
      );
    },

    async generateDeckSpec(brief: BriefInput, analysis: BriefAnalysis): Promise<DeckSpec> {
      const raw = await callJSON<Record<string, unknown>>(
        buildSystemPrompt(brief.language),
        buildGenerateDeckPrompt(brief, analysis),
        DECK_MAX_TOKENS
      );
      const { deck, valid, validationErrors } = parseDeckRaw(raw, brief);
      if (!valid) {
        console.error("DeckSpec validation error:", validationErrors);
      }
      return deck;
    },

    async critiqueDeckSpec(deck: DeckSpec, brief: BriefInput): Promise<CritiqueResult> {
      return callJSON<CritiqueResult>(
        buildSystemPrompt(brief.language),
        buildCritiquePrompt(deck, brief)
      );
    },

    async reviseDeckSpec(
      deck: DeckSpec,
      critique: CritiqueResult,
      brief: BriefInput
    ): Promise<DeckSpec> {
      const raw = await callJSON<Record<string, unknown>>(
        buildSystemPrompt(brief.language),
        buildReviseDeckPrompt(deck, critique),
        DECK_MAX_TOKENS
      );
      const { deck: revised, valid } = parseDeckRaw(raw, brief);
      if (!valid) {
        return deck;
      }
      return revised;
    },

    async editSlide(
      deck: DeckSpec,
      slideNumber: number,
      instruction: string,
      brief: BriefInput
    ): Promise<EditSlideResult> {
      const slide = deck.slides.find((s) => s.slideNumber === slideNumber);
      if (!slide) throw new Error(`슬라이드 ${slideNumber}을 찾을 수 없습니다.`);

      const raw = await callJSON<Record<string, unknown>>(
          buildSystemPrompt(brief.language),
          buildEditSlidePrompt(deck, slide, slideNumber, instruction)
        );
      const slideContent = unwrapSlideJson(raw);
      return parseEditedSlide(
        {
          ...slideContent,
          ...(raw.designStyle ? { designStyle: raw.designStyle } : {}),
        },
        slide,
        slideNumber
      );
    },
  };
}
