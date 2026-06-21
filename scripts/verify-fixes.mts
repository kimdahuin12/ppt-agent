import assert from "node:assert/strict";
import {
  coerceDesignStyle,
  coerceTone,
  coerceVisualType,
  parseDeckRaw,
  parseEditedSlide,
} from "../src/lib/deck/normalizeLlmOutput";
import { getSampleDeck } from "../src/lib/deck/sampleDeck";
import type { BriefInput, SlideSpec } from "../src/types/deck";

const brief: BriefInput = {
  topic: "테스트",
  purpose: "검증",
  audience: "개발자",
  slideCount: 6,
  includeContent: "핵심",
  tone: "professional",
  designStyle: "business",
  language: "ko",
};

const analysis = {
  coreMessage: "핵심 메시지",
  keyPoints: ["A", "B", "C"],
  suggestedOutline: ["1", "2", "3"],
  presentationGoal: "목표",
  audienceInsight: "인사이트",
};

const deck = getSampleDeck(brief, analysis);
const baseSlide: SlideSpec = deck.slides[2]!;

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    console.log(`✓ ${name}`);
    passed++;
  } catch (err) {
    console.error(`✗ ${name}`);
    console.error(`  ${err instanceof Error ? err.message : err}`);
    failed++;
  }
}

console.log("\n=== 1. enum 정규화 ===\n");

test("한글 tone → professional", () => {
  assert.equal(coerceTone("전문적"), "professional");
});

test("별칭 visualType chart → stats-block", () => {
  assert.equal(coerceVisualType("chart"), "stats-block");
});

test("별칭 designStyle dark → tech", () => {
  assert.equal(coerceDesignStyle("dark"), "tech");
});

test("카드 별칭 → card-grid", () => {
  assert.equal(coerceVisualType("카드"), "card-grid");
});

console.log("\n=== 2. DeckSpec 정규화 (이전 Gemini tone 오류 재현) ===\n");

test("한글 tone 덱 → valid", () => {
  const raw = {
    title: deck.title,
    purpose: deck.purpose,
    targetAudience: deck.targetAudience,
    tone: "전문적",
    designStyle: deck.designStyle,
    language: "ko",
    totalSlides: deck.slides.length,
    slides: deck.slides,
  };
  const { valid, deck: parsed } = parseDeckRaw(raw, brief);
  assert.equal(valid, true);
  assert.equal(parsed.tone, "professional");
});

console.log("\n=== 3. SlideSpec 정규화 (이전 visualType 오류 재현) ===\n");

test("chart visualType → applied + stats-block", () => {
  const result = parseEditedSlide(
    {
      title: baseSlide.title,
      keyMessage: baseSlide.keyMessage,
      visualType: "chart",
      bullets: baseSlide.bullets,
      stats: [
        { label: "성장", value: "42%" },
        { label: "매출", value: "1.2억" },
      ],
    },
    baseSlide,
    baseSlide.slideNumber
  );
  assert.equal(result.applied, true);
  assert.equal(result.slide.visualType, "stats-block");
});

test("card-grid visualType → applied", () => {
  const result = parseEditedSlide(
    {
      title: "카드 레이아웃",
      keyMessage: "시각화 테스트",
      visualType: "cards",
      bullets: ["항목 1", "항목 2"],
    },
    baseSlide,
    baseSlide.slideNumber
  );
  assert.equal(result.applied, true);
  assert.equal(result.slide.visualType, "card-grid");
});

test("designStyle tech 추출", () => {
  const result = parseEditedSlide(
    {
      title: baseSlide.title,
      keyMessage: baseSlide.keyMessage,
      visualType: "bullet-list",
      designStyle: "tech",
    },
    baseSlide,
    baseSlide.slideNumber
  );
  assert.equal(result.applied, true);
  assert.equal(result.designStyle, "tech");
});

console.log("\n=== 4. 검증 실패 케이스 ===\n");

test("keyMessage 누락 → applied false", () => {
  const result = parseEditedSlide(
    { title: "제목만", visualType: "bullet-list" },
    baseSlide,
    baseSlide.slideNumber
  );
  assert.equal(result.applied, false);
  assert.ok(result.validationErrors && result.validationErrors.length > 0);
});

test("422 응답 조건: applied false 시 validationErrors 존재", () => {
  const result = parseEditedSlide(
    { title: "제목", visualType: "bullet-list" },
    baseSlide,
    baseSlide.slideNumber
  );
  assert.equal(result.applied, false);
  assert.ok(result.validationErrors?.length);
  // edit-slide route가 반환하는 형태와 동일한 조건
  const apiResponse = {
    applied: result.applied,
    error: "수정이 반영되지 않았습니다. AI 응답 형식이 올바르지 않습니다.",
    validationErrors: result.validationErrors ?? [],
  };
  assert.equal(apiResponse.applied, false);
  assert.ok(apiResponse.validationErrors.length > 0);
});

console.log("\n=== 5. 터미널 오류 재현 (Gemini 응답 패턴) ===\n");

test("Gemini tone 오류 패턴: 전문적 → valid deck", () => {
  const { valid, deck: parsed } = parseDeckRaw(
    {
      title: "테스트 덱",
      purpose: "목적",
      targetAudience: "대상",
      tone: "전문적",
      designStyle: "business",
      language: "ko",
      totalSlides: 2,
      slides: [
        {
          slideNumber: 1,
          slideType: "title",
          title: "제목",
          keyMessage: "핵심",
          visualType: "none",
        },
        {
          slideNumber: 2,
          slideType: "closing",
          title: "감사",
          keyMessage: "마무리",
          visualType: "none",
        },
      ],
    },
    brief
  );
  assert.equal(valid, true);
  assert.equal(parsed.tone, "professional");
});

test("Gemini visualType 오류 패턴: chart → applied (구 fallback 없음)", () => {
  const result = parseEditedSlide(
    {
      title: baseSlide.title,
      keyMessage: baseSlide.keyMessage,
      visualType: "chart",
      bullets: ["a", "b"],
    },
    baseSlide,
    baseSlide.slideNumber
  );
  assert.equal(result.applied, true);
  assert.equal(result.slide.visualType, "stats-block");
  assert.equal(result.slide.keyMessage.includes("(수정됨)"), false);
});

test("완전히 잘못된 visualType → fallback으로 applied true", () => {
  const result = parseEditedSlide(
    {
      title: baseSlide.title,
      keyMessage: baseSlide.keyMessage,
      visualType: "completely-unknown-xyz",
    },
    baseSlide,
    baseSlide.slideNumber
  );
  assert.equal(result.applied, true);
  assert.equal(result.slide.visualType, baseSlide.visualType);
});

console.log(`\n=== 결과: ${passed} passed, ${failed} failed ===\n`);
process.exit(failed > 0 ? 1 : 0);
