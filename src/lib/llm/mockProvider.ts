import type { LLMProvider } from "./types";
import type {
  BriefAnalysis,
  BriefInput,
  CritiqueResult,
  DeckSpec,
  SlideCritiqueResult,
  SlideSpec,
} from "@/types/deck";
import { getSampleDeck } from "@/lib/deck/sampleDeck";

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function createMockProvider(): LLMProvider {
  return {
    name: "mock",

    async analyzeBrief(brief: BriefInput): Promise<BriefAnalysis> {
      await delay(800);
      const isKo = brief.language === "ko";
      return {
        coreMessage: isKo
          ? `${brief.topic}의 핵심 가치를 ${brief.audience}에게 효과적으로 전달`
          : `Effectively communicate the core value of ${brief.topic} to ${brief.audience}`,
        keyPoints: isKo
          ? [
              `${brief.topic}의 배경과 필요성`,
              "현재 상황 분석",
              "핵심 솔루션 및 접근 방법",
              "기대 효과 및 ROI",
              "실행 계획 및 다음 단계",
            ]
          : [
              `Background and necessity of ${brief.topic}`,
              "Current situation analysis",
              "Core solution and approach",
              "Expected impact and ROI",
              "Execution plan and next steps",
            ],
        suggestedOutline: isKo
          ? ["소개", "문제 정의", "솔루션", "데이터/근거", "실행 계획", "결론"]
          : ["Introduction", "Problem Definition", "Solution", "Data/Evidence", "Action Plan", "Conclusion"],
        presentationGoal: isKo
          ? `${brief.purpose}를 통해 ${brief.audience}의 이해와 동의를 이끌어낸다`
          : `Lead understanding and agreement from ${brief.audience} through ${brief.purpose}`,
        audienceInsight: isKo
          ? `${brief.audience}는 구체적인 데이터와 실행 가능한 인사이트를 원한다`
          : `${brief.audience} wants concrete data and actionable insights`,
      };
    },

    async generateDeckSpec(brief: BriefInput, analysis: BriefAnalysis): Promise<DeckSpec> {
      await delay(1200);
      return getSampleDeck(brief, analysis);
    },

    async critiqueDeckSpec(deck: DeckSpec, _brief: BriefInput): Promise<CritiqueResult> {
      await delay(800);
      const score = 78 + Math.floor(Math.random() * 12);
      return {
        score,
        grade: score >= 90 ? "A" : score >= 80 ? "B" : score >= 70 ? "C" : "D",
        passed: score >= 85,
        summary:
          deck.language === "ko"
            ? `전반적으로 구성이 잘 되어 있으나 일부 슬라이드의 정보 밀도를 조정하면 더 효과적입니다. (${score}점)`
            : `Overall well-structured, but adjusting information density in some slides will be more effective. (${score} points)`,
        checks: {
          topicRelevance: 85,
          flowQuality: score,
          informationDensity: 75,
          uniqueness: 90,
          titleClarity: 88,
          audienceAlignment: 82,
          hasConclusion: true,
        },
        issues: [
          {
            severity: "medium",
            slideNumber: 3,
            description:
              deck.language === "ko"
                ? "슬라이드 3의 bullet 포인트가 너무 많습니다"
                : "Slide 3 has too many bullet points",
            suggestion:
              deck.language === "ko"
                ? "bullet을 최대 3개로 줄이고 핵심만 남기세요"
                : "Reduce bullets to max 3 and keep only key points",
          },
          {
            severity: "low",
            description:
              deck.language === "ko"
                ? "전환 슬라이드가 없어 섹션 간 흐름이 갑작스럽습니다"
                : "No transition slides make the flow between sections abrupt",
            suggestion:
              deck.language === "ko"
                ? "섹션 구분 슬라이드를 추가하세요"
                : "Add section divider slides",
          },
        ],
        fixInstructions:
          deck.language === "ko"
            ? [
                "슬라이드 3의 bullet을 3개로 줄이세요",
                "섹션 전환 슬라이드를 추가하면 흐름이 더 좋아집니다",
              ]
            : [
                "Reduce bullets in slide 3 to 3",
                "Add section transition slides for better flow",
              ],
      };
    },

    async reviseDeckSpec(
      deck: DeckSpec,
      critique: CritiqueResult,
      _brief: BriefInput
    ): Promise<DeckSpec> {
      await delay(1000);
      const revised = { ...deck };
      revised.slides = deck.slides.map((slide) => {
        if (slide.bullets && slide.bullets.length > 4) {
          return { ...slide, bullets: slide.bullets.slice(0, 4) };
        }
        return slide;
      });
      revised.generatedAt = new Date().toISOString();
      return revised;
    },

    async editSlide(
      deck: DeckSpec,
      slideNumber: number,
      instruction: string,
      brief: BriefInput
    ): Promise<SlideSpec> {
      await delay(600);
      const slide = deck.slides.find((s) => s.slideNumber === slideNumber);
      if (!slide) throw new Error(`슬라이드 ${slideNumber}을 찾을 수 없습니다.`);

      const isKo = brief.language === "ko";
      return {
        ...slide,
        title: isKo ? `${slide.title} (수정됨)` : `${slide.title} (edited)`,
        keyMessage: isKo
          ? `요청 반영: ${instruction.slice(0, 80)}`
          : `Applied: ${instruction.slice(0, 80)}`,
        bullets: slide.bullets?.map((b, i) =>
          i === 0 ? (isKo ? `[수정] ${b}` : `[Edited] ${b}`) : b
        ),
      };
    },

    async critiqueSlide(
      deck: DeckSpec,
      slideNumber: number,
      instruction: string,
      brief: BriefInput
    ): Promise<SlideCritiqueResult> {
      await delay(300);
      const slide = deck.slides.find((s) => s.slideNumber === slideNumber);
      if (!slide) throw new Error(`슬라이드 ${slideNumber}을 찾을 수 없습니다.`);

      const isKo = brief.language === "ko";
      const bulletCount = slide.bullets?.length ?? 0;
      const score = bulletCount > 4 ? 76 : 88;

      return {
        slideNumber,
        score,
        grade: score >= 90 ? "A" : score >= 80 ? "B" : score >= 70 ? "C" : "D",
        passed: score >= 85,
        summary: isKo
          ? `수정 요청("${instruction.slice(0, 40)}")이 해당 슬라이드에 반영되었습니다. 현재 구조는 발표에 바로 사용할 수 있는 수준입니다.`
          : `The edit request ("${instruction.slice(0, 40)}") was applied to this slide. The current structure is ready for presentation use.`,
        checks: {
          instructionAlignment: 90,
          clarity: 88,
          informationDensity: bulletCount > 3 ? 82 : 90,
          toneConsistency: 87,
        },
        issues:
          bulletCount > 3
            ? [
                {
                  severity: "low",
                  slideNumber,
                  description: isKo
                    ? "bullet이 다소 많아 시선이 분산될 수 있습니다"
                    : "The slide has several bullets, which may split attention",
                  suggestion: isKo
                    ? "핵심 bullet 2-3개만 남기면 더 선명합니다"
                    : "Keep only 2-3 key bullets for stronger focus",
                },
              ]
            : [],
        suggestions: isKo
          ? ["다음 수정에서는 제목과 첫 bullet의 중복 여부를 확인하세요."]
          : ["In the next edit, check whether the title and first bullet overlap."],
      };
    },
  };
}
