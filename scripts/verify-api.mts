import assert from "node:assert/strict";
import { getSampleDeck } from "../src/lib/deck/sampleDeck.js";
import type { BriefInput } from "../src/types/deck.js";

const PORT = process.env.PORT ?? "3001";
const BASE = `http://localhost:${PORT}`;

const brief: BriefInput = {
  topic: "API 검증",
  purpose: "테스트",
  audience: "개발자",
  slideCount: 6,
  includeContent: "핵심",
  tone: "professional",
  designStyle: "business",
  language: "ko",
};

const analysis = {
  coreMessage: "핵심",
  keyPoints: ["A", "B", "C"],
  suggestedOutline: ["1", "2", "3"],
  presentationGoal: "목표",
  audienceInsight: "인사이트",
};

const deck = getSampleDeck(brief, analysis);

async function testEditSlideMockSuccess() {
  const res = await fetch(`${BASE}/api/edit-slide`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      deckSpec: deck,
      slideNumber: 3,
      instruction: "bullet 하나 추가해줘",
      brief: {
        topic: brief.topic,
        purpose: brief.purpose,
        audience: brief.audience,
        tone: brief.tone,
        language: brief.language,
      },
    }),
  });

  const data = (await res.json()) as Record<string, unknown>;
  assert.equal(res.status, 200, `status ${res.status}: ${JSON.stringify(data)}`);
  assert.equal(data.applied, true);
  assert.equal(data.demoMode, true);
  assert.equal(data.llmProvider, "mock");
  assert.ok(typeof data.pptxBase64 === "string" && data.pptxBase64.length > 100);
  assert.ok(data.deckSpec);
  console.log("✓ POST /api/edit-slide (mock) → 200 applied");
}

async function testEditSlideInvalidBody() {
  const res = await fetch(`${BASE}/api/edit-slide`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ slideNumber: 1 }),
  });
  assert.equal(res.status, 400);
  console.log("✓ POST /api/edit-slide (invalid body) → 400");
}

async function testCreatePage() {
  const res = await fetch(`${BASE}/create`);
  assert.equal(res.status, 200);
  console.log("✓ GET /create → 200");
}

async function main() {
  console.log(`\n=== API 통합 검증 (${BASE}) ===\n`);
  await testCreatePage();
  await testEditSlideInvalidBody();
  await testEditSlideMockSuccess();
  console.log("\n=== API 검증 완료 ===\n");
}

main().catch((err) => {
  console.error("✗ API 검증 실패:", err.message);
  process.exit(1);
});
