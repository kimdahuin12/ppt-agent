import type { BriefInput, DeckSpec, CritiqueResult } from "@/types/deck";

export const DEFAULT_MAX_REVISION_ITERATIONS = 2;
export const ABSOLUTE_MAX_REVISION_ITERATIONS = 3;
export const REVISION_PASS_THRESHOLD = 85;

export function getMaxRevisionIterations(): number {
  const env = process.env.MAX_REVISION_ITERATIONS;
  if (env) {
    const parsed = Number.parseInt(env, 10);
    if (!Number.isNaN(parsed)) {
      return Math.min(
        Math.max(parsed, 1),
        ABSOLUTE_MAX_REVISION_ITERATIONS
      );
    }
  }
  return DEFAULT_MAX_REVISION_ITERATIONS;
}

export function briefsMatch(a: BriefInput, b: BriefInput): boolean {
  return (
    a.topic === b.topic &&
    a.purpose === b.purpose &&
    a.audience === b.audience &&
    a.slideCount === b.slideCount &&
    a.includeContent === b.includeContent &&
    (a.excludeContent ?? "") === (b.excludeContent ?? "") &&
    a.tone === b.tone &&
    a.designStyle === b.designStyle &&
    a.language === b.language &&
    (a.llmProvider ?? "openai") === (b.llmProvider ?? "openai") &&
    (a.useReferenceStyle ?? false) === (b.useReferenceStyle ?? false) &&
    (a.referencePptUrl ?? "") === (b.referencePptUrl ?? "")
  );
}

export function validateDeckSpec(deck: DeckSpec): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!deck.title || deck.title.length === 0) {
    errors.push("덱 제목이 없습니다.");
  }

  if (!deck.slides || deck.slides.length === 0) {
    errors.push("슬라이드가 없습니다.");
  }

  const firstSlide = deck.slides[0];
  if (firstSlide?.slideType !== "title") {
    errors.push("첫 번째 슬라이드는 title 타입이어야 합니다.");
  }

  const lastSlide = deck.slides[deck.slides.length - 1];
  if (lastSlide?.slideType !== "closing") {
    errors.push("마지막 슬라이드는 closing 타입이어야 합니다.");
  }

  deck.slides.forEach((slide, idx) => {
    if (!slide.title || slide.title.length === 0) {
      errors.push(`슬라이드 ${idx + 1}의 제목이 없습니다.`);
    }
    if (slide.title && slide.title.length > 80) {
      errors.push(`슬라이드 ${idx + 1}의 제목이 너무 깁니다 (${slide.title.length}자).`);
    }
    if (slide.bullets && slide.bullets.length > 4) {
      errors.push(`슬라이드 ${idx + 1}의 bullet이 4개를 초과합니다.`);
    }
    if (slide.slideNumber !== idx + 1) {
      errors.push(`슬라이드 번호 불일치: 예상 ${idx + 1}, 실제 ${slide.slideNumber}`);
    }
  });

  const titles = deck.slides.map((s) => s.title.toLowerCase().trim());
  const duplicates = titles.filter((t, i) => titles.indexOf(t) !== i);
  if (duplicates.length > 0) {
    errors.push(`중복된 슬라이드 제목이 있습니다: ${duplicates.join(", ")}`);
  }

  return { valid: errors.length === 0, errors };
}

export function shouldContinueRevision(
  critique: CritiqueResult,
  iteration: number,
  maxIterations: number = getMaxRevisionIterations()
): boolean {
  if (iteration >= maxIterations) return false;
  if (critique.score >= REVISION_PASS_THRESHOLD) return false;
  if (critique.passed) return false;

  return true;
}

export function normalizeDeckSpec(deck: DeckSpec): DeckSpec {
  return {
    ...deck,
    slides: deck.slides.map((slide, idx) => ({
      ...slide,
      slideNumber: idx + 1,
      title: slide.title?.slice(0, 80) ?? "Untitled",
      subtitle: slide.subtitle?.slice(0, 120),
      keyMessage: slide.keyMessage?.slice(0, 200) ?? "",
      bullets: slide.bullets?.slice(0, 4).map((b) => b.slice(0, 150)),
      speakerNote: slide.speakerNote?.slice(0, 500),
    })),
  };
}
