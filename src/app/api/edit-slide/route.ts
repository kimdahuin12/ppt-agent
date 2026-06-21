import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createOpenAIProvider } from "@/lib/llm/openaiProvider";
import { createMockProvider } from "@/lib/llm/mockProvider";
import { renderPptx } from "@/lib/ppt/renderPptx";
import { normalizeDeckSpec } from "@/lib/deck/validators";
import type { BriefInput, DeckSpec } from "@/types/deck";

const EditSlideSchema = z.object({
  deckSpec: z.record(z.string(), z.unknown()),
  slideNumber: z.number().int().positive(),
  instruction: z.string().min(1).max(500),
  brief: z.object({
    topic: z.string(),
    purpose: z.string(),
    audience: z.string(),
    tone: z.enum(["professional", "friendly", "interview", "investment", "portfolio"]),
    language: z.enum(["ko", "en"]),
  }),
  apiKey: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = EditSlideSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "입력 값이 올바르지 않습니다." },
        { status: 400 }
      );
    }

    const { deckSpec, slideNumber, instruction, brief, apiKey: clientKey } = parsed.data;
    const deck = deckSpec as unknown as DeckSpec;
    const apiKey = clientKey || process.env.OPENAI_API_KEY;
    const provider = apiKey ? createOpenAIProvider({ apiKey }) : createMockProvider();

    const briefInput = brief as BriefInput;
    const updatedSlide = await provider.editSlide(deck, slideNumber, instruction, briefInput);

    const updatedDeck = normalizeDeckSpec({
      ...deck,
      slides: deck.slides.map((s) =>
        s.slideNumber === slideNumber ? updatedSlide : s
      ),
      generatedAt: new Date().toISOString(),
    });
    const slideCritique = await provider.critiqueSlide(
      updatedDeck,
      slideNumber,
      instruction,
      briefInput
    );

    const pptxBuffer = await renderPptx(updatedDeck);
    const pptxBase64 = Buffer.from(pptxBuffer).toString("base64");

    return NextResponse.json({
      deckSpec: updatedDeck,
      updatedSlide,
      slideCritique,
      pptxBase64,
      demoMode: provider.name === "mock",
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "슬라이드 수정 중 오류가 발생했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
