import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { runDeckPipeline } from "@/lib/deck/pipeline";
import { renderPptx } from "@/lib/ppt/renderPptx";
import { createOpenAIProvider } from "@/lib/llm/openaiProvider";
import { createMockProvider } from "@/lib/llm/mockProvider";
import { resolveReferenceStyle } from "@/lib/ppt/resolveReferenceStyle";
import type { BriefInput, GenerationStatus } from "@/types/deck";

const ReferenceStyleSchema = z.object({
  slideCount: z.number().int().positive(),
  slideStructure: z.array(z.string()),
  colors: z.object({
    background: z.string(),
    primary: z.string(),
    accent: z.string(),
    text: z.string(),
    surface: z.string(),
    isDark: z.boolean(),
  }),
  fonts: z.object({
    title: z.string(),
    body: z.string(),
  }),
  layoutPatterns: z.array(z.string()),
  summary: z.string(),
});

const BriefInputSchema = z.object({
  topic: z.string().min(1).max(200),
  purpose: z.string().min(1).max(300),
  audience: z.string().min(1).max(200),
  slideCount: z.number().int().min(4).max(20),
  includeContent: z.string().min(1).max(500),
  excludeContent: z.string().max(300).optional(),
  tone: z.enum(["professional", "friendly", "interview", "investment", "portfolio"]),
  designStyle: z.enum(["minimal", "business", "tech", "portfolio"]),
  language: z.enum(["ko", "en"]),
  apiKey: z.string().optional(),
  useReferenceStyle: z.boolean().optional(),
  referencePptUrl: z.string().max(2000).optional(),
  referencePptBase64: z.string().max(20_000_000).optional(),
  referenceMediaFiles: z
    .array(
      z.object({
        name: z.string().min(1).max(200),
        mimeType: z.string().min(1).max(100),
        base64: z.string().max(20_000_000),
      })
    )
    .max(8)
    .optional(),
  referenceStyle: ReferenceStyleSchema.optional(),
});

export async function POST(req: NextRequest) {
  const encoder = new TextEncoder();

  const readable = new ReadableStream({
    async start(controller) {
      function sendEvent(data: object) {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(data)}\n\n`)
        );
      }

      try {
        const body = await req.json();
        const parsed = BriefInputSchema.safeParse(body);

        if (!parsed.success) {
          sendEvent({
            type: "error",
            message: "입력 값이 올바르지 않습니다: " + parsed.error.message,
          });
          controller.close();
          return;
        }

        const brief = parsed.data as BriefInput;
        const serverApiKey = process.env.OPENAI_API_KEY;
        const apiKey = brief.apiKey || serverApiKey;
        const isDemo = !apiKey;

        if (brief.useReferenceStyle) {
          sendEvent({
            type: "status",
            status: {
              step: "analyzing",
              message: "참조 PPT 스타일 분석 중...",
              progress: 3,
            } satisfies GenerationStatus,
            demoMode: isDemo,
          });

          brief.referenceStyle = (await resolveReferenceStyle(brief)) ?? undefined;
          delete brief.referencePptBase64;
          delete brief.referenceMediaFiles;
        }

        const provider = isDemo
          ? createMockProvider()
          : createOpenAIProvider({
              apiKey,
              model: process.env.OPENAI_MODEL,
            });

        sendEvent({
          type: "status",
          status: {
            step: "analyzing",
            message: isDemo
              ? "[데모 모드] 발표 브리프 분석 중..."
              : "발표 브리프 분석 중...",
            progress: 5,
          } satisfies GenerationStatus,
          demoMode: isDemo,
        });

        const result = await runDeckPipeline(
          brief,
          provider,
          (status: GenerationStatus) => {
            sendEvent({ type: "status", status, demoMode: isDemo });
          }
        );

        sendEvent({
          type: "status",
          status: {
            step: "rendering",
            message: "PPTX 파일 생성 중...",
            progress: 90,
            score: result.critique.score,
          } satisfies GenerationStatus,
          demoMode: isDemo,
        });

        const pptxBuffer = await renderPptx(result.deckSpec);
        const base64Pptx = Buffer.from(pptxBuffer).toString("base64");

        sendEvent({
          type: "complete",
          result: {
            deckSpec: result.deckSpec,
            critique: result.critique,
            iterations: result.iterations,
            demoMode: result.demoMode,
            brief: result.brief,
            analysis: result.analysis,
          },
          pptxBase64: base64Pptx,
        });

        sendEvent({
          type: "status",
          status: {
            step: "done",
            message: "완료!",
            progress: 100,
            score: result.critique.score,
          } satisfies GenerationStatus,
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "알 수 없는 오류가 발생했습니다.";
        console.error("Generate deck error:", err);
        sendEvent({ type: "error", message });
      } finally {
        controller.close();
      }
    },
  });

  return new NextResponse(readable, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
