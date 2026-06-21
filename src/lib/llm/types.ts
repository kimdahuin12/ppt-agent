import type { BriefAnalysis, BriefInput, CritiqueResult, DeckSpec, LLMProviderName } from "@/types/deck";
import type { EditSlideResult } from "@/lib/deck/normalizeLlmOutput";

export type { EditSlideResult };

export type { LLMProviderName };

export interface LLMProvider {
  name: LLMProviderName | "mock";
  analyzeBrief(brief: BriefInput): Promise<BriefAnalysis>;
  generateDeckSpec(brief: BriefInput, analysis: BriefAnalysis): Promise<DeckSpec>;
  critiqueDeckSpec(deck: DeckSpec, brief: BriefInput): Promise<CritiqueResult>;
  reviseDeckSpec(deck: DeckSpec, critique: CritiqueResult, brief: BriefInput): Promise<DeckSpec>;
  editSlide(deck: DeckSpec, slideNumber: number, instruction: string, brief: BriefInput): Promise<EditSlideResult>;
}

export interface LLMConfig {
  apiKey?: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
}
