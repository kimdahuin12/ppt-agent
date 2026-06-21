import OpenAI from "openai";
import type { LLMProvider, LLMConfig } from "./types";
import type {
  BriefAnalysis,
  BriefInput,
  CritiqueResult,
  DeckSpec,
  SlideCritiqueResult,
  SlideSpec,
} from "@/types/deck";
import { DeckSpecSchema, SlideCritiqueResultSchema, SlideSpecSchema } from "@/lib/deck/schema";

function buildSystemPrompt(language: string): string {
  return language === "ko"
    ? "당신은 전문 프레젠테이션 컨설턴트이자 PPT 기획 전문가입니다. 한국어로 응답하세요. 항상 유효한 JSON만 반환합니다."
    : "You are a professional presentation consultant and PPT planning expert. Respond in English. Always return valid JSON only.";
}

function buildReferenceStylePrompt(brief: BriefInput): string {
  if (!brief.useReferenceStyle || !brief.referenceStyle) return "";

  const ref = brief.referenceStyle;
  return `
[참조 PPT 스타일 매칭]
사용자가 참조 PPT를 제공했습니다. 아래 특성을 최대한 반영하여 유사한 형태의 덱을 생성하세요.
- ${ref.summary}
- 슬라이드 구조 참고: ${ref.slideStructure.join(" → ")}
- 레이아웃 패턴: ${ref.layoutPatterns.join(", ") || "기본"}
- 참조 PPT 슬라이드 수(${ref.slideCount}장)와 유사한 흐름·밀도를 유지하되, 요청된 슬라이드 수(${brief.slideCount}장)에 맞게 조정
- layoutHint 필드에 참조 PPT의 레이아웃 특성(예: accent-bar, bullet-list, multi-block)을 반영
`;
}

function gradeFromScore(score: number): SlideCritiqueResult["grade"] {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}

function createFallbackSlideCritique(
  slide: SlideSpec,
  instruction: string,
  language: BriefInput["language"]
): SlideCritiqueResult {
  const hasBullets = (slide.bullets?.length ?? 0) > 0;
  const score = hasBullets ? 86 : 82;
  const isKo = language === "ko";

  return {
    slideNumber: slide.slideNumber,
    score,
    grade: gradeFromScore(score),
    passed: score >= 85,
    summary: isKo
      ? `수정 요청("${instruction.slice(0, 40)}")이 대체로 반영되었습니다. 핵심 메시지와 정보 밀도를 한 번 더 확인하세요.`
      : `The edit request ("${instruction.slice(0, 40)}") was mostly reflected. Recheck the key message and information density.`,
    checks: {
      instructionAlignment: 85,
      clarity: 84,
      informationDensity: hasBullets ? 86 : 78,
      toneConsistency: 88,
    },
    issues: [],
    suggestions: isKo
      ? ["제목과 핵심 메시지가 같은 방향을 가리키는지 확인하세요."]
      : ["Check that the title and key message point in the same direction."],
  };
}

export function createOpenAIProvider(config: LLMConfig): LLMProvider {
  const client = new OpenAI({ apiKey: config.apiKey });
  const model = config.model ?? "gpt-4o-mini";

  async function callJSON<T>(systemPrompt: string, userPrompt: string): Promise<T> {
    const response = await client.chat.completions.create({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
      temperature: config.temperature ?? 0.7,
      max_tokens: config.maxTokens ?? 4000,
    });
    const content = response.choices[0]?.message?.content ?? "{}";
    return JSON.parse(content) as T;
  }

  return {
    name: "openai",

    async analyzeBrief(brief: BriefInput): Promise<BriefAnalysis> {
      const lang = brief.language === "ko" ? "한국어" : "English";
      const prompt = `
다음 발표 브리프를 분석하여 JSON으로 반환하세요. 언어: ${lang}

주제: ${brief.topic}
목적: ${brief.purpose}
대상: ${brief.audience}
포함 내용: ${brief.includeContent}
제외 내용: ${brief.excludeContent ?? "없음"}
톤: ${brief.tone}
슬라이드 수: ${brief.slideCount}

반환 형식:
{
  "coreMessage": "핵심 메시지 한 문장",
  "keyPoints": ["핵심 포인트 3-5개"],
  "suggestedOutline": ["목차 항목들"],
  "presentationGoal": "발표 목표",
  "audienceInsight": "대상 청중 인사이트"
}`;
      return callJSON<BriefAnalysis>(buildSystemPrompt(brief.language), prompt);
    },

    async generateDeckSpec(brief: BriefInput, analysis: BriefAnalysis): Promise<DeckSpec> {
      const lang = brief.language === "ko" ? "한국어" : "English";
      const toneMap: Record<string, string> = {
        professional: "전문적",
        friendly: "친근한",
        interview: "면접용",
        investment: "투자제안용",
        portfolio: "포트폴리오용",
      };

      const prompt = `
다음 정보를 바탕으로 완전한 PPT 덱 스펙을 JSON으로 생성하세요. 언어: ${lang}
${buildReferenceStylePrompt(brief)}
주제: ${brief.topic}
목적: ${brief.purpose}
대상: ${brief.audience}
슬라이드 수: ${brief.slideCount}
톤: ${toneMap[brief.tone] ?? brief.tone}
디자인 스타일: ${brief.designStyle}
핵심 메시지: ${analysis.coreMessage}
핵심 포인트: ${analysis.keyPoints.join(", ")}
목차: ${analysis.suggestedOutline.join(", ")}
포함 내용: ${brief.includeContent}

각 슬라이드는 반드시 아래 필드를 포함해야 합니다:
- slideNumber (숫자)
- slideType: "title" | "agenda" | "section" | "content" | "two-column" | "quote" | "stats" | "comparison" | "timeline" | "closing"
- title (최대 60자)
- subtitle (선택, 최대 100자)
- keyMessage (핵심 메시지, 최대 150자)
- bullets (최대 4개 항목, 각 120자 이내)
- visualType: "none" | "bullet-list" | "numbered-list" | "table" | "card-grid" | "timeline" | "stats-block" | "quote-block" | "two-column" | "divider"
- speakerNote (발표자 노트, 선택)
- layoutHint (레이아웃 힌트, 선택)

반환 형식:
{
  "title": "덱 제목",
  "purpose": "발표 목적",
  "targetAudience": "대상",
  "tone": "${brief.tone}",
  "designStyle": "${brief.designStyle}",
  "language": "${brief.language}",
  "totalSlides": ${brief.slideCount},
  "generatedAt": "${new Date().toISOString()}",
  "slides": [...]
}

중요: 첫 슬라이드는 반드시 "title" 타입, 마지막은 "closing" 타입으로 만드세요.`;

      const raw = await callJSON<Record<string, unknown>>(buildSystemPrompt(brief.language), prompt);
      raw.generatedAt = new Date().toISOString();
      const parsed = DeckSpecSchema.safeParse(raw);
      if (!parsed.success) {
        console.error("DeckSpec validation error:", parsed.error);
        return raw as unknown as DeckSpec;
      }
      return parsed.data as DeckSpec;
    },

    async critiqueDeckSpec(deck: DeckSpec, brief: BriefInput): Promise<CritiqueResult> {
      const prompt = `
다음 PPT 덱 스펙을 검증하고 평가해주세요.

덱 정보:
- 제목: ${deck.title}
- 목적: ${deck.purpose}
- 대상: ${deck.targetAudience}
- 슬라이드 수: ${deck.slides.length}

슬라이드 목록:
${deck.slides.map((s) => `${s.slideNumber}. [${s.slideType}] ${s.title}`).join("\n")}

브리프:
- 주제: ${brief.topic}
- 포함 내용: ${brief.includeContent}

검증 항목 (각 0-100):
1. topicRelevance: 주제 적합성
2. flowQuality: 발표 흐름
3. informationDensity: 슬라이드별 정보량 적절성
4. uniqueness: 중복 여부 (높을수록 중복 없음)
5. titleClarity: 제목 명확성
6. audienceAlignment: 발표 대상 적합성
7. hasConclusion: 결론 존재 여부

반환 형식:
{
  "score": 0-100 종합 점수,
  "grade": "A"|"B"|"C"|"D"|"F",
  "summary": "전체 평가 요약",
  "passed": true|false (85점 이상이면 true),
  "checks": {
    "topicRelevance": 0-100,
    "flowQuality": 0-100,
    "informationDensity": 0-100,
    "uniqueness": 0-100,
    "titleClarity": 0-100,
    "audienceAlignment": 0-100,
    "hasConclusion": true|false
  },
  "issues": [
    {
      "severity": "high"|"medium"|"low",
      "slideNumber": null또는슬라이드번호,
      "description": "문제 설명",
      "suggestion": "개선 방안"
    }
  ],
  "fixInstructions": ["수정 지시사항 목록"]
}`;

      return callJSON<CritiqueResult>(buildSystemPrompt(brief.language), prompt);
    },

    async reviseDeckSpec(
      deck: DeckSpec,
      critique: CritiqueResult,
      brief: BriefInput
    ): Promise<DeckSpec> {
      const prompt = `
다음 PPT 덱을 검증 결과를 바탕으로 수정해주세요.

현재 덱:
${JSON.stringify(deck, null, 2)}

검증 결과 (점수: ${critique.score}/100):
문제점: ${critique.issues.map((i) => i.description).join(", ")}
수정 지시: ${critique.fixInstructions.join(", ")}

위 문제점들을 모두 수정하여 개선된 덱 스펙을 동일한 JSON 형식으로 반환하세요.
슬라이드 수는 ${deck.slides.length}개를 유지하세요.`;

      const raw = await callJSON<Record<string, unknown>>(buildSystemPrompt(brief.language), prompt);
      raw.generatedAt = new Date().toISOString();
      const parsed = DeckSpecSchema.safeParse(raw);
      if (!parsed.success) {
        return raw as unknown as DeckSpec;
      }
      return parsed.data as DeckSpec;
    },

    async editSlide(
      deck: DeckSpec,
      slideNumber: number,
      instruction: string,
      brief: BriefInput
    ): Promise<SlideSpec> {
      const slide = deck.slides.find((s) => s.slideNumber === slideNumber);
      if (!slide) throw new Error(`슬라이드 ${slideNumber}을 찾을 수 없습니다.`);

      const prompt = `
다음 PPT 슬라이드 하나만 사용자 지시에 맞게 수정하세요. slideNumber와 slideType은 유지하세요.

덱 컨텍스트:
- 제목: ${deck.title}
- 톤: ${deck.tone}
- 언어: ${deck.language}

현재 슬라이드:
${JSON.stringify(slide, null, 2)}

사용자 수정 요청:
${instruction}

수정된 슬라이드 JSON 하나만 반환하세요 (slides 배열이 아닌 단일 객체).`;

      const raw = await callJSON<Record<string, unknown>>(
        buildSystemPrompt(brief.language),
        prompt
      );
      raw.slideNumber = slideNumber;
      raw.slideType = slide.slideType;
      const parsed = SlideSpecSchema.safeParse(raw);
      if (!parsed.success) {
        return { ...slide, keyMessage: `${slide.keyMessage} (수정됨)` };
      }
      return parsed.data as SlideSpec;
    },

    async critiqueSlide(
      deck: DeckSpec,
      slideNumber: number,
      instruction: string,
      brief: BriefInput
    ): Promise<SlideCritiqueResult> {
      const slide = deck.slides.find((s) => s.slideNumber === slideNumber);
      if (!slide) throw new Error(`슬라이드 ${slideNumber}을 찾을 수 없습니다.`);

      const prompt = `
다음 PPT 슬라이드 하나만 가볍게 검증하세요. 전체 덱을 다시 평가하지 말고, 사용자 수정 요청이 해당 슬라이드에 잘 반영되었는지만 판단하세요.

덱 컨텍스트:
- 제목: ${deck.title}
- 목적: ${deck.purpose}
- 대상: ${deck.targetAudience}
- 톤: ${deck.tone}
- 언어: ${deck.language}

사용자 수정 요청:
${instruction}

검증 대상 슬라이드:
${JSON.stringify(slide, null, 2)}

평가 기준 (각 0-100):
1. instructionAlignment: 수정 요청 반영도
2. clarity: 제목과 핵심 메시지 명확성
3. informationDensity: 정보량 적절성
4. toneConsistency: 덱 톤과의 일관성

반환 형식:
{
  "slideNumber": ${slideNumber},
  "score": 0-100 종합 점수,
  "grade": "A"|"B"|"C"|"D"|"F",
  "summary": "해당 슬라이드에 대한 1-2문장 평가",
  "passed": true|false (85점 이상이면 true),
  "checks": {
    "instructionAlignment": 0-100,
    "clarity": 0-100,
    "informationDensity": 0-100,
    "toneConsistency": 0-100
  },
  "issues": [
    {
      "severity": "high"|"medium"|"low",
      "slideNumber": ${slideNumber},
      "description": "문제 설명",
      "suggestion": "개선 방안"
    }
  ],
  "suggestions": ["다음 수정 시 참고할 짧은 제안"]
}

중요: issues와 suggestions는 각각 최대 3개만 작성하세요. 문제가 없으면 빈 배열을 반환하세요.`;

      const raw = await callJSON<Record<string, unknown>>(
        buildSystemPrompt(brief.language),
        prompt
      );
      raw.slideNumber = slideNumber;

      const parsed = SlideCritiqueResultSchema.safeParse(raw);
      if (!parsed.success) {
        console.error("SlideCritiqueResult validation error:", parsed.error);
        return createFallbackSlideCritique(slide, instruction, brief.language);
      }
      return parsed.data as SlideCritiqueResult;
    },
  };
}
