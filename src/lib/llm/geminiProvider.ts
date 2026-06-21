import { GoogleGenerativeAI } from "@google/generative-ai";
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

const DEFAULT_MAX_TOKENS = 4000;
const DECK_MAX_TOKENS = 8192;

export function createGeminiProvider(config: LLMConfig): LLMProvider {
  const genAI = new GoogleGenerativeAI(config.apiKey!);
  const modelName = config.model ?? process.env.GEMINI_MODEL ?? "gemini-2.5-flash";

  async function callJSON<T>(
    systemPrompt: string,
    userPrompt: string,
    maxOutputTokens = DEFAULT_MAX_TOKENS
  ): Promise<T> {
    const model = genAI.getGenerativeModel({
      model: modelName,
      systemInstruction: systemPrompt,
      generationConfig: {
        responseMimeType: "application/json",
        temperature: config.temperature ?? 0.7,
        maxOutputTokens,
      },
    });

    async function request(prompt: string): Promise<string> {
      const result = await model.generateContent(prompt);
      return result.response.text();
    }

    try {
      const text = await request(userPrompt);
      return parseJsonResponse<T>(text);
    } catch (firstError) {
      console.warn("Gemini JSON parse failed, retrying once:", firstError);
      const retryPrompt = `${userPrompt}

IMPORTANT: Your previous response was invalid JSON. Return ONLY valid JSON. Escape all quotes inside strings. Do not truncate the response.`;
      const text = await request(retryPrompt);
      return parseJsonResponse<T>(text);
    }
  }

  return {
    name: "gemini",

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
