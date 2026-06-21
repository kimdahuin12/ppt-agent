import type {
  BriefAnalysis,
  BriefInput,
  CritiqueResult,
  DeckSpec,
  SlideCritiqueResult,
  SlideSpec,
} from "@/types/deck";

export interface LLMProvider {
  name: string;
  analyzeBrief(brief: BriefInput): Promise<BriefAnalysis>;
  generateDeckSpec(brief: BriefInput, analysis: BriefAnalysis): Promise<DeckSpec>;
  critiqueDeckSpec(deck: DeckSpec, brief: BriefInput): Promise<CritiqueResult>;
  reviseDeckSpec(deck: DeckSpec, critique: CritiqueResult, brief: BriefInput): Promise<DeckSpec>;
  editSlide(deck: DeckSpec, slideNumber: number, instruction: string, brief: BriefInput): Promise<SlideSpec>;
  critiqueSlide(
    deck: DeckSpec,
    slideNumber: number,
    instruction: string,
    brief: BriefInput
  ): Promise<SlideCritiqueResult>;
}

export interface LLMConfig {
  apiKey?: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
}
