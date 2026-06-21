"use client";

import type { GenerationResult } from "@/types/deck";

interface DownloadButtonsProps {
  result: GenerationResult;
  pptxBase64: string;
}

function generateMarkdown(result: GenerationResult): string {
  const { deckSpec, critique, analysis, brief } = result;
  const lines = [
    `# ${deckSpec.title}`,
    "",
    `**목적:** ${deckSpec.purpose}`,
    `**대상:** ${deckSpec.targetAudience}`,
    `**언어:** ${deckSpec.language === "ko" ? "한국어" : "English"}`,
    `**톤:** ${deckSpec.tone}`,
    `**디자인:** ${deckSpec.designStyle}`,
    "",
    "---",
    "",
    "## 핵심 메시지",
    "",
    analysis.coreMessage,
    "",
    "## 핵심 포인트",
    "",
    ...analysis.keyPoints.map((p) => `- ${p}`),
    "",
    "---",
    "",
    "## 슬라이드 구성",
    "",
    ...deckSpec.slides.flatMap((slide) => [
      `### ${slide.slideNumber}. ${slide.title}`,
      slide.subtitle ? `*${slide.subtitle}*` : "",
      "",
      `**핵심 메시지:** ${slide.keyMessage}`,
      "",
      ...(slide.bullets && slide.bullets.length > 0
        ? ["**내용:**", ...slide.bullets.map((b) => `- ${b}`), ""]
        : []),
      ...(slide.speakerNote ? [`> 💬 발표자 노트: ${slide.speakerNote}`, ""] : []),
    ]),
    "---",
    "",
    "## AI 검증 리포트",
    "",
    `**점수:** ${critique.score}/100 (${critique.grade}등급)`,
    `**통과 여부:** ${critique.passed ? "✅ 통과" : "❌ 미통과"}`,
    "",
    critique.summary,
    "",
    "### 세부 점수",
    "",
    `| 항목 | 점수 |`,
    `|------|------|`,
    `| 주제 적합성 | ${critique.checks.topicRelevance} |`,
    `| 발표 흐름 | ${critique.checks.flowQuality} |`,
    `| 정보 밀도 | ${critique.checks.informationDensity} |`,
    `| 중복 없음 | ${critique.checks.uniqueness} |`,
    `| 제목 명확성 | ${critique.checks.titleClarity} |`,
    `| 대상 적합성 | ${critique.checks.audienceAlignment} |`,
    `| 결론 존재 | ${critique.checks.hasConclusion ? "✅" : "❌"} |`,
    "",
    `*생성일: ${new Date(deckSpec.generatedAt).toLocaleString("ko-KR")}*`,
  ];
  return lines.filter(Boolean).join("\n");
}

export default function DownloadButtons({ result, pptxBase64 }: DownloadButtonsProps) {
  function downloadPptx() {
    const bytes = Uint8Array.from(atob(pptxBase64), (c) => c.charCodeAt(0));
    const blob = new Blob([bytes], {
      type: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${result.deckSpec.title.replace(/[^\w\s가-힣]/g, "").trim() || "ppt-agent"}.pptx`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function downloadJson() {
    const json = JSON.stringify(
      {
        deckSpec: result.deckSpec,
        critique: result.critique,
        analysis: result.analysis,
      },
      null,
      2
    );
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${result.deckSpec.title.replace(/[^\w\s가-힣]/g, "").trim() || "deck-spec"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function downloadMarkdown() {
    const md = generateMarkdown(result);
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${result.deckSpec.title.replace(/[^\w\s가-힣]/g, "").trim() || "deck-plan"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-3">
      <button
        onClick={downloadPptx}
        className="w-full flex items-center gap-3 px-5 py-4 bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 text-white font-bold rounded-xl transition shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/30"
      >
        <span className="text-2xl">📊</span>
        <div className="text-left">
          <div className="text-sm font-bold">PPTX 다운로드</div>
          <div className="text-xs opacity-80">PowerPoint에서 바로 수정 가능</div>
        </div>
        <span className="ml-auto text-lg">↓</span>
      </button>

      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={downloadJson}
          className="flex items-center gap-2 px-4 py-3 bg-slate-700 hover:bg-slate-600 text-slate-200 font-medium rounded-xl transition border border-slate-600"
        >
          <span className="text-lg">{ }</span>
          <div className="text-left">
            <div className="text-xs font-semibold">JSON</div>
            <div className="text-xs opacity-70">덱 스펙 데이터</div>
          </div>
        </button>
        <button
          onClick={downloadMarkdown}
          className="flex items-center gap-2 px-4 py-3 bg-slate-700 hover:bg-slate-600 text-slate-200 font-medium rounded-xl transition border border-slate-600"
        >
          <span className="text-lg">📝</span>
          <div className="text-left">
            <div className="text-xs font-semibold">Markdown</div>
            <div className="text-xs opacity-70">기획안 문서</div>
          </div>
        </button>
      </div>

      {result.demoMode && (
        <div className="text-center text-xs text-slate-600 pt-1">
          데모 모드로 생성되었습니다. API Key를 추가하면 실제 AI로 더 정교한 PPT를 만들 수 있습니다.
        </div>
      )}
    </div>
  );
}
