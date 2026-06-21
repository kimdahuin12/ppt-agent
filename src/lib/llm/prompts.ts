import type {
  BriefAnalysis,
  BriefInput,
  CritiqueResult,
  DeckSpec,
  SlideSpec,
} from "@/types/deck";

export function buildSystemPrompt(language: string): string {
  const jsonRule =
    language === "ko"
      ? "문자열 값 안의 따옴표와 줄바꿈은 JSON 규칙에 맞게 이스케이프하세요."
      : "Escape quotes and newlines inside string values per JSON rules.";
  return language === "ko"
    ? `당신은 전문 프레젠테이션 컨설턴트이자 PPT 기획 전문가입니다. 한국어로 응답하세요. 항상 유효한 JSON만 반환합니다. ${jsonRule}`
    : `You are a professional presentation consultant and PPT planning expert. Respond in English. Always return valid JSON only. ${jsonRule}`;
}

export function buildReferenceStylePrompt(brief: BriefInput): string {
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

export function buildAnalyzeBriefPrompt(brief: BriefInput): string {
  const lang = brief.language === "ko" ? "한국어" : "English";
  return `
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
}

export function buildGenerateDeckPrompt(
  brief: BriefInput,
  analysis: BriefAnalysis
): string {
  const lang = brief.language === "ko" ? "한국어" : "English";
  const toneMap: Record<string, string> = {
    professional: "전문적",
    friendly: "친근한",
    interview: "면접용",
    investment: "투자제안용",
    portfolio: "포트폴리오용",
  };

  return `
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
}

export function buildCritiquePrompt(deck: DeckSpec, brief: BriefInput): string {
  return `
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
}

export function buildReviseDeckPrompt(
  deck: DeckSpec,
  critique: CritiqueResult
): string {
  return `
다음 PPT 덱을 검증 결과를 바탕으로 수정해주세요.

현재 덱:
${JSON.stringify(deck, null, 2)}

검증 결과 (점수: ${critique.score}/100):
문제점: ${critique.issues.map((i) => i.description).join(", ")}
수정 지시: ${critique.fixInstructions.join(", ")}

위 문제점들을 모두 수정하여 개선된 덱 스펙을 동일한 JSON 형식으로 반환하세요.
슬라이드 수는 ${deck.slides.length}개를 유지하세요.`;
}

const SLIDE_TYPE_ENUM =
  '"title" | "agenda" | "section" | "content" | "two-column" | "quote" | "stats" | "comparison" | "timeline" | "closing"';
const VISUAL_TYPE_ENUM =
  '"none" | "bullet-list" | "numbered-list" | "table" | "card-grid" | "timeline" | "stats-block" | "quote-block" | "two-column" | "divider"';
const DESIGN_STYLE_ENUM = '"minimal" | "business" | "tech" | "portfolio"';

export function buildEditSlidePrompt(
  deck: DeckSpec,
  slide: SlideSpec,
  slideNumber: number,
  instruction: string
): string {
  const lang = deck.language === "ko" ? "한국어" : "English";
  return `
다음 PPT 슬라이드 하나만 사용자 지시에 맞게 수정하세요. 언어: ${lang}

덱 컨텍스트:
- 제목: ${deck.title}
- 톤: ${deck.tone}
- 디자인 스타일: ${deck.designStyle}
- 언어: ${deck.language}

현재 슬라이드:
${JSON.stringify(slide, null, 2)}

사용자 수정 요청:
${instruction}

반환 규칙:
- slideNumber는 반드시 ${slideNumber} (변경 금지)
- slideType: ${SLIDE_TYPE_ENUM} — 시각화 추가가 필요하면 slideType도 변경 가능 (예: stats, timeline, quote)
- visualType: ${VISUAL_TYPE_ENUM} — 위 문자열 중 하나만 사용 (한글·별칭·chart 등 사용 금지)
- stats 시각화: slideType을 "stats"로, visualType을 "stats-block"으로, stats 배열 포함
- 표 시각화: visualType을 "table"로, tableData { headers, rows } 포함
- 카드/타임라인: visualType을 "card-grid" 또는 "timeline"으로, bullets 배열 포함
- 색상·테마 변경 요청 시 슬라이드 필드 대신 최상위 designStyle: ${DESIGN_STYLE_ENUM} 포함

슬라이드 필드 (필요 시):
- title (최대 80자), subtitle (선택), keyMessage (최대 200자)
- bullets (최대 4개), visualType, layoutHint (선택), speakerNote (선택)
- stats: [{ label, value, description? }]
- tableData: { headers: string[], rows: string[][] }

반환 형식 (단일 JSON 객체, slides 배열 아님):
{
  "slideNumber": ${slideNumber},
  "slideType": "...",
  "title": "...",
  "keyMessage": "...",
  "visualType": "...",
  ...
  "designStyle": "..."  // 색상/테마 변경 시에만 최상위에 포함
}`;
}

/** LLM이 slide 객체를 래핑해 반환하는 경우 언랩 */
export function unwrapSlideJson(raw: Record<string, unknown>): Record<string, unknown> {
  const nested =
    raw.slide ?? raw.updatedSlide ?? raw.slideSpec ?? raw.data;
  if (nested && typeof nested === "object" && !Array.isArray(nested)) {
    return nested as Record<string, unknown>;
  }
  return raw;
}
