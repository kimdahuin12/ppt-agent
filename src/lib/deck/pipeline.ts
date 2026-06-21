import type { LLMProvider } from "@/lib/llm/types";
import type {
  BriefAnalysis,
  BriefInput,
  GenerationResult,
  GenerationStatus,
  DeckSpec,
  CritiqueResult,
} from "@/types/deck";
import {
  shouldContinueRevision,
  normalizeDeckSpec,
  getMaxRevisionIterations,
} from "./validators";

export type StatusCallback = (status: GenerationStatus) => void;

function attachReferenceStyle(deck: DeckSpec, brief: BriefInput): DeckSpec {
  if (!brief.referenceStyle) return deck;
  return { ...deck, referenceStyle: brief.referenceStyle };
}

export { renderPptx } from "@/lib/ppt/renderPptx";

export async function analyzeBrief(
  brief: BriefInput,
  provider: LLMProvider
): Promise<BriefAnalysis> {
  return provider.analyzeBrief(brief);
}

export async function generateDeckSpec(
  brief: BriefInput,
  analysis: BriefAnalysis,
  provider: LLMProvider
): Promise<DeckSpec> {
  const deck = await provider.generateDeckSpec(brief, analysis);
  return normalizeDeckSpec(deck);
}

export async function critiqueDeckSpec(
  deck: DeckSpec,
  brief: BriefInput,
  provider: LLMProvider
): Promise<CritiqueResult> {
  return provider.critiqueDeckSpec(deck, brief);
}

export async function reviseDeckSpec(
  deck: DeckSpec,
  critique: CritiqueResult,
  brief: BriefInput,
  provider: LLMProvider
): Promise<DeckSpec> {
  const revised = await provider.reviseDeckSpec(deck, critique, brief);
  return normalizeDeckSpec(revised);
}

export async function runDeckPipeline(
  brief: BriefInput,
  provider: LLMProvider,
  onStatus: StatusCallback
): Promise<GenerationResult> {
  const maxIterations = getMaxRevisionIterations();

  onStatus({
    step: "analyzing",
    message: "발표 브리프 분석 중...",
    progress: 10,
  });

  const analysis = await analyzeBrief(brief, provider);

  onStatus({
    step: "generating",
    message: "PPT 초안 생성 중...",
    progress: 30,
  });

  let deck = await generateDeckSpec(brief, analysis, provider);
  deck = attachReferenceStyle(deck, brief);

  let critique: CritiqueResult;
  let iteration = 0;

  onStatus({
    step: "critiquing",
    message: "AI 품질 검증 중...",
    progress: 55,
    iteration: 0,
  });

  critique = await critiqueDeckSpec(deck, brief, provider);

  while (shouldContinueRevision(critique, iteration, maxIterations)) {
    iteration++;

    onStatus({
      step: "revising",
      message: `AI 수정 중... (${iteration}/${maxIterations}회)`,
      progress: 55 + iteration * 12,
      iteration,
      score: critique.score,
    });

    deck = await reviseDeckSpec(deck, critique, brief, provider);
    deck = attachReferenceStyle(deck, brief);

    onStatus({
      step: "critiquing",
      message: `재검증 중... (${iteration}/${maxIterations}회)`,
      progress: 60 + iteration * 12,
      iteration,
    });

    critique = await critiqueDeckSpec(deck, brief, provider);
  }

  onStatus({
    step: "rendering",
    message: "PPTX 파일 생성 중...",
    progress: 90,
    score: critique.score,
  });

  return {
    deckSpec: deck,
    critique,
    iterations: iteration,
    demoMode: provider.name === "mock",
    llmProvider: provider.name,
    brief,
    analysis,
  };
}
