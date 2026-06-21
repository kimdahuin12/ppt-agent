import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { normalizeDeckSpec } from "@/lib/deck/validators";
import { renderPptx } from "@/lib/ppt/renderPptx";
import type { DeckSpec } from "@/types/deck";

const ReorderSlidesSchema = z.object({
  deckSpec: z.record(z.string(), z.unknown()),
  fromIndex: z.number().int().nonnegative(),
  toIndex: z.number().int().nonnegative(),
});

function moveSlide(deck: DeckSpec, fromIndex: number, toIndex: number): DeckSpec {
  if (fromIndex >= deck.slides.length || toIndex >= deck.slides.length) {
    throw new Error("슬라이드 순서 값이 범위를 벗어났습니다.");
  }

  const slides = [...deck.slides];
  const [moved] = slides.splice(fromIndex, 1);
  slides.splice(toIndex, 0, moved);

  return normalizeDeckSpec({
    ...deck,
    slides,
    generatedAt: new Date().toISOString(),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ReorderSlidesSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "입력 값이 올바르지 않습니다." },
        { status: 400 }
      );
    }

    const { deckSpec, fromIndex, toIndex } = parsed.data;
    const deck = deckSpec as unknown as DeckSpec;
    const updatedDeck = moveSlide(deck, fromIndex, toIndex);
    const pptxBuffer = await renderPptx(updatedDeck);
    const pptxBase64 = Buffer.from(pptxBuffer).toString("base64");

    return NextResponse.json({
      deckSpec: updatedDeck,
      pptxBase64,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "슬라이드 재정렬 중 오류가 발생했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

