import type { BriefAnalysis, BriefInput, CritiqueResult, DeckSpec } from "@/types/deck";

export interface LLMProvider {
  name: string;
  analyzeBrief(brief: BriefInput): Promise<BriefAnalysis>;
  generateDeckSpec(brief: BriefInput, analysis: BriefAnalysis): Promise<DeckSpec>;
  critiqueDeckSpec(deck: DeckSpec, brief: BriefInput): Promise<CritiqueResult>;
  reviseDeckSpec(deck: DeckSpec, critique: CritiqueResult, brief: BriefInput): Promise<DeckSpec>;
}

export interface LLMConfig {
  apiKey?: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
}
