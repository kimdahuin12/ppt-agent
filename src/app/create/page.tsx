"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import BriefForm from "@/components/BriefForm";
import GenerationStatusView from "@/components/GenerationStatus";
import SlideCanvasEditor from "@/components/SlideCanvasEditor";
import CritiqueReport from "@/components/CritiqueReport";
import DownloadButtons from "@/components/DownloadButtons";
import IntegrationButtons from "@/components/IntegrationButtons";
import CollaborationPanel from "@/components/CollaborationPanel";
import BrandKitPanel from "@/components/BrandKitPanel";
import type { BriefInput, GenerationResult, GenerationStatus } from "@/types/deck";
import { briefsMatch } from "@/lib/deck/validators";

type PageState = "form" | "generating" | "result";

const LEGACY_CACHE_KEY = "ppt-agent-last-result";
const RESULT_CACHE_KEY = "ppt-agent-last-result-v2";
const PPTX_CACHE_PREFIX = "ppt-agent-pptx:";

interface CachedResultRecord {
  version: 2;
  result: GenerationResult;
  pptxCacheKey: string;
  updatedAt: string;
}

function getPptxCacheKey(result: GenerationResult): string {
  const deckStamp = result.deckSpec.generatedAt || new Date().toISOString();
  return `${PPTX_CACHE_PREFIX}${deckStamp}:${result.deckSpec.totalSlides}`;
}

function getCachedPptx(pptxCacheKey: string): string | null {
  try {
    return sessionStorage.getItem(pptxCacheKey);
  } catch {
    return null;
  }
}

function setCachedPptx(pptxCacheKey: string, pptxBase64: string) {
  try {
    sessionStorage.setItem(pptxCacheKey, pptxBase64);
  } catch {
    // Large PPTX payloads should not break the metadata cache.
  }
}

function setCachedRecord(record: CachedResultRecord) {
  try {
    localStorage.setItem(RESULT_CACHE_KEY, JSON.stringify(record));
  } catch {
    // localStorage quota exceeded
  }
}

function getCachedResult(brief: BriefInput): { result: GenerationResult; pptxBase64: string } | null {
  try {
    const cached = localStorage.getItem(RESULT_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached) as CachedResultRecord;
      const cachedBrief = parsed.result?.brief as BriefInput | undefined;
      const pptxBase64 = getCachedPptx(parsed.pptxCacheKey);
      if (cachedBrief && pptxBase64 && briefsMatch(brief, cachedBrief)) {
        return { result: parsed.result, pptxBase64 };
      }
    }

    const legacyCached = localStorage.getItem(LEGACY_CACHE_KEY);
    if (legacyCached) {
      const parsed = JSON.parse(legacyCached) as {
        result?: GenerationResult;
        pptxBase64?: string;
      };
      const cachedBrief = parsed.result?.brief as BriefInput | undefined;
      if (parsed.result && parsed.pptxBase64 && cachedBrief && briefsMatch(brief, cachedBrief)) {
        setCachedResult(parsed.result, parsed.pptxBase64);
        localStorage.removeItem(LEGACY_CACHE_KEY);
        return { result: parsed.result, pptxBase64: parsed.pptxBase64 };
      }
    }

    if (!cached) return null;
    return null;
  } catch {
    return null;
  }
}

function setCachedResult(result: GenerationResult, pptxBase64: string) {
  const pptxCacheKey = getPptxCacheKey(result);
  setCachedPptx(pptxCacheKey, pptxBase64);
  setCachedRecord({
    version: 2,
    result,
    pptxCacheKey,
    updatedAt: new Date().toISOString(),
  });
}

function updateCachedDeckResult(result: GenerationResult) {
  try {
    const cached = localStorage.getItem(RESULT_CACHE_KEY);
    if (!cached) return;
    const parsed = JSON.parse(cached) as CachedResultRecord;
    setCachedRecord({
      ...parsed,
      result,
      updatedAt: new Date().toISOString(),
    });
  } catch {
    // Cache updates should never block slide editing.
  }
}

function updateCachedPptx(result: GenerationResult, pptxBase64: string) {
  const pptxCacheKey = getPptxCacheKey(result);
  setCachedPptx(pptxCacheKey, pptxBase64);

  try {
    const cached = localStorage.getItem(RESULT_CACHE_KEY);
    const parsed = cached ? (JSON.parse(cached) as CachedResultRecord) : null;
    if (parsed?.pptxCacheKey && parsed.pptxCacheKey !== pptxCacheKey) {
      sessionStorage.removeItem(parsed.pptxCacheKey);
    }
    setCachedRecord({
      version: 2,
      result,
      pptxCacheKey,
      updatedAt: new Date().toISOString(),
    });
  } catch {
    setCachedRecord({
      version: 2,
      result,
      pptxCacheKey,
      updatedAt: new Date().toISOString(),
    });
  }
}

export default function CreatePage() {
  const [pageState, setPageState] = useState<PageState>("form");
  const [status, setStatus] = useState<GenerationStatus>({
    step: "idle",
    message: "",
    progress: 0,
  });
  const [demoMode, setDemoMode] = useState(false);
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [pptxBase64, setPptxBase64] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleDeckUpdate = useCallback((updatedDeck: GenerationResult["deckSpec"], newPptxBase64: string) => {
    setResult((prev) => {
      if (!prev) return prev;
      const next = { ...prev, deckSpec: updatedDeck };
      updateCachedDeckResult(next);
      updateCachedPptx(next, newPptxBase64);
      return next;
    });
    setPptxBase64(newPptxBase64);
  }, []);

  const handleSubmit = useCallback(async (brief: BriefInput) => {
    setIsSubmitting(true);

    const cached = !brief.useReferenceStyle && !brief.referencePptBase64
      ? getCachedResult(brief)
      : null;
    if (cached) {
      setResult(cached.result);
      setPptxBase64(cached.pptxBase64);
      setDemoMode(cached.result.demoMode);
      setPageState("result");
      setIsSubmitting(false);
      return;
    }

    setPageState("generating");
    setError(null);
    setStatus({ step: "analyzing", message: "요청 전송 중...", progress: 3 });

    try {
      const res = await fetch("/api/generate-deck", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(brief),
      });

      if (!res.ok || !res.body) {
        throw new Error(`서버 오류: ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let streamError: string | null = null;
      let completed = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const event = JSON.parse(line.slice(6));

            if (event.type === "status") {
              setStatus(event.status as GenerationStatus);
              if (event.demoMode !== undefined) setDemoMode(event.demoMode);
            } else if (event.type === "complete") {
              completed = true;
              setResult(event.result as GenerationResult);
              setPptxBase64(event.pptxBase64 as string);
              setDemoMode(event.result.demoMode);
              setCachedResult(event.result, event.pptxBase64);
            } else if (event.type === "error") {
              streamError = event.message as string;
              setError(streamError);
              setStatus({
                step: "error",
                message: streamError,
                progress: 0,
              });
            }
          } catch {
            // JSON parse error - skip
          }
        }
      }

      if (streamError) {
        setPageState("generating");
      } else if (completed) {
        setPageState("result");
      } else {
        const msg = "생성이 완료되지 않았습니다. 다시 시도해주세요.";
        setError(msg);
        setStatus({ step: "error", message: msg, progress: 0 });
        setPageState("generating");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "알 수 없는 오류";
      setError(msg);
      setStatus({ step: "error", message: msg, progress: 0 });
      setPageState("generating");
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  function handleReset() {
    setPageState("form");
    setResult(null);
    setPptxBase64("");
    setError(null);
    setIsSubmitting(false);
    setStatus({ step: "idle", message: "", progress: 0 });
  }

  return (
    <main className="min-h-screen bg-[#0D1117] text-white">
      <nav className="sticky top-0 z-50 border-b border-slate-800 bg-[#0D1117]/90 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition">
            <span>⚡</span>
            <span className="font-black">PPT Agent</span>
          </Link>
          <div className="flex items-center gap-4">
            {pageState === "result" && (
              <button
                onClick={handleReset}
                className="text-sm text-slate-400 hover:text-white transition px-3 py-1.5 rounded-lg hover:bg-slate-800"
              >
                ← 새로 만들기
              </button>
            )}
            <span className="text-xs text-slate-600 bg-slate-800 px-2.5 py-1 rounded-full">
              {pageState === "form" ? "입력" : pageState === "generating" ? "생성 중" : "완료"}
            </span>
          </div>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-6 py-10">
        {pageState === "form" && (
          <div className="max-w-2xl mx-auto">
            <div className="mb-8">
              <h1 className="text-3xl font-black mb-2">PPT 생성</h1>
              <p className="text-slate-400 text-sm">
                발표 정보를 입력하면 AI가 자동으로 기획·검증·수정하여 PPTX를 만들어드립니다.
              </p>
            </div>
            <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6">
              <BriefForm onSubmit={handleSubmit} isLoading={isSubmitting} />
            </div>
          </div>
        )}

        {pageState === "generating" && (
          <div className="max-w-xl mx-auto">
            <div className="mb-8 text-center">
              <h1 className="text-2xl font-black mb-2">AI가 PPT를 만들고 있습니다</h1>
              <p className="text-slate-500 text-sm">
                분석 → 생성 → 검증 → 수정 파이프라인이 실행 중입니다
              </p>
            </div>
            <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6">
              <GenerationStatusView status={status} demoMode={demoMode} />
            </div>

            {error && (
              <div className="mt-4 p-4 bg-red-500/10 border border-red-500/30 rounded-xl">
                <p className="text-red-400 font-semibold text-sm">오류 발생</p>
                <p className="text-red-400/70 text-xs mt-1">{error}</p>
                <button
                  onClick={handleReset}
                  className="mt-3 text-sm text-slate-400 hover:text-white underline"
                >
                  처음으로 돌아가기
                </button>
              </div>
            )}
          </div>
        )}

        {pageState === "result" && result && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-black">{result.deckSpec.title}</h1>
                <p className="text-slate-500 text-sm mt-1">
                  {result.demoMode ? "⚡ 데모 모드로 생성됨" : "🤖 AI로 생성됨"} ·
                  슬라이드 {result.deckSpec.totalSlides}장 ·
                  검증 {result.iterations}회
                </p>
              </div>
              <div className="text-right">
                <div className={`text-3xl font-black ${
                  result.critique.score >= 85 ? "text-emerald-400" : "text-cyan-400"
                }`}>
                  {result.critique.score}점
                </div>
                <div className="text-xs text-slate-500">AI 검증 점수</div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5">
                  <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">
                    슬라이드 캔버스
                  </h2>
                  <SlideCanvasEditor
                    deck={result.deckSpec}
                    brief={result.brief}
                    pptxBase64={pptxBase64}
                    demoMode={result.demoMode}
                    onDeckUpdate={handleDeckUpdate}
                  />
                </div>

                <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5">
                  <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">
                    핵심 분석
                  </h2>
                  <div className="space-y-3">
                    <div className="p-3 bg-slate-800/50 rounded-xl">
                      <div className="text-xs text-slate-500 mb-1">핵심 메시지</div>
                      <p className="text-sm text-slate-200">{result.analysis.coreMessage}</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="p-3 bg-slate-800/50 rounded-xl">
                        <div className="text-xs text-slate-500 mb-1.5">핵심 포인트</div>
                        <ul className="space-y-1">
                          {result.analysis.keyPoints.slice(0, 4).map((p, i) => (
                            <li key={i} className="text-xs text-slate-400 flex gap-1.5">
                              <span className="text-cyan-500">•</span>{p}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="p-3 bg-slate-800/50 rounded-xl">
                        <div className="text-xs text-slate-500 mb-1.5">청중 인사이트</div>
                        <p className="text-xs text-slate-400">{result.analysis.audienceInsight}</p>
                        <div className="text-xs text-slate-500 mt-2 mb-1">발표 목표</div>
                        <p className="text-xs text-slate-400">{result.analysis.presentationGoal}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5">
                  <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">
                    다운로드
                  </h2>
                  <DownloadButtons result={result} pptxBase64={pptxBase64} />
                </div>

                <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5">
                  <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">
                    외부 연동
                  </h2>
                  <IntegrationButtons />
                </div>

                <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5">
                  <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">
                    실시간 협업
                  </h2>
                  <CollaborationPanel
                    deckId={result.deckSpec.generatedAt}
                    deckTitle={result.deckSpec.title}
                  />
                </div>

                <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5">
                  <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">
                    브랜드 키트
                  </h2>
                  <BrandKitPanel
                    deckTitle={result.deckSpec.title}
                    referenceStyle={result.deckSpec.referenceStyle}
                  />
                </div>

                <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5">
                  <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">
                    AI 검증 리포트
                  </h2>
                  <CritiqueReport critique={result.critique} iterations={result.iterations} />
                </div>

                <button
                  onClick={handleReset}
                  className="w-full py-3 text-sm text-slate-400 hover:text-white border border-slate-700 hover:border-slate-500 rounded-xl transition"
                >
                  새로운 PPT 만들기
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
