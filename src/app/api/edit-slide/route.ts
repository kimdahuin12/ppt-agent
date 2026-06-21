import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { renderPptx } from "@/lib/ppt/renderPptx";
import { normalizeDeckSpec } from "@/lib/deck/validators";
import { resolveLLMProvider } from "@/lib/llm/resolveProvider";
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
    llmProvider: z.enum(["openai", "gemini"]).optional(),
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
    const briefInput = {
      ...brief,
      apiKey: clientKey,
    } as BriefInput;

    const { provider } = resolveLLMProvider(briefInput);
    const result = await provider.editSlide(deck, slideNumber, instruction, briefInput);

    if (!result.applied) {
      return NextResponse.json(
        {
          applied: false,
          error: "수정이 반영되지 않았습니다. AI 응답 형식이 올바르지 않습니다.",
          validationErrors: result.validationErrors ?? [],
        },
        { status: 422 }
      );
    }

    const updatedDeck = normalizeDeckSpec({
      ...deck,
      ...(result.designStyle ? { designStyle: result.designStyle } : {}),
      slides: deck.slides.map((s) =>
        s.slideNumber === slideNumber ? result.slide : s
      ),
      generatedAt: new Date().toISOString(),
    });

    const pptxBuffer = await renderPptx(updatedDeck);
    const pptxBase64 = Buffer.from(pptxBuffer).toString("base64");

    return NextResponse.json({
      applied: true,
      deckSpec: updatedDeck,
      updatedSlide: result.slide,
      designStyleChanged: Boolean(result.designStyle),
      pptxBase64,
      demoMode: provider.name === "mock",
      llmProvider: provider.name,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "슬라이드 수정 중 오류가 발생했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
