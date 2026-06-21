"use client";

import type { GenerationStatus } from "@/types/deck";

interface GenerationStatusProps {
  status: GenerationStatus;
  demoMode?: boolean;
}

const STEPS = [
  { key: "analyzing", label: "브리프 분석", icon: "🔍" },
  { key: "generating", label: "초안 생성", icon: "✏️" },
  { key: "critiquing", label: "AI 검증", icon: "🧠" },
  { key: "revising", label: "수정 중", icon: "🔄" },
  { key: "rendering", label: "PPTX 생성", icon: "📊" },
  { key: "done", label: "완료", icon: "✅" },
];

const STEP_ORDER = ["analyzing", "generating", "critiquing", "revising", "rendering", "done"];

function getStepIndex(step: string): number {
  return STEP_ORDER.indexOf(step);
}

export default function GenerationStatusView({
  status,
  demoMode,
}: GenerationStatusProps) {
  const currentIdx = getStepIndex(status.step);

  return (
    <div className="space-y-6">
      {demoMode && (
        <div className="flex items-center gap-2 px-4 py-3 bg-yellow-500/10 border border-yellow-500/30 rounded-xl">
          <span className="text-yellow-400 text-lg">⚡</span>
          <div>
            <span className="text-yellow-300 font-semibold text-sm">데모 모드</span>
            <p className="text-yellow-400/70 text-xs">
              API Key 없이 샘플 데이터로 PPT를 생성합니다. OpenAI 또는 Gemini API Key를 입력하거나 서버 환경변수를 설정하세요.
            </p>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between gap-1">
        {STEPS.map((step, idx) => {
          const isDone = idx < currentIdx || status.step === "done";
          const isCurrent = step.key === status.step || (status.step === "revising" && step.key === "critiquing");
          const isPending = idx > currentIdx;

          return (
            <div key={step.key} className="flex items-center flex-1">
              <div className="flex flex-col items-center gap-1 flex-1">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-base transition-all ${
                    isDone
                      ? "bg-emerald-500 shadow-lg shadow-emerald-500/30"
                      : isCurrent
                      ? "bg-cyan-500 shadow-lg shadow-cyan-500/40 animate-pulse"
                      : "bg-slate-700"
                  }`}
                >
                  {isDone ? "✓" : step.icon}
                </div>
                <span
                  className={`text-xs text-center leading-tight ${
                    isDone ? "text-emerald-400" : isCurrent ? "text-cyan-300 font-semibold" : "text-slate-600"
                  }`}
                >
                  {step.label}
                </span>
              </div>
              {idx < STEPS.length - 1 && (
                <div
                  className={`h-0.5 flex-1 mx-1 rounded transition-all ${
                    idx < currentIdx ? "bg-emerald-500" : "bg-slate-700"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <span className="text-sm text-slate-300">{status.message}</span>
          {status.score !== undefined && (
            <span className="text-sm font-bold text-cyan-400">
              검증 점수: {status.score}/100
            </span>
          )}
        </div>
        <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500 bg-gradient-to-r from-cyan-500 to-purple-600"
            style={{ width: `${status.progress}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-slate-600">
          <span>{status.progress}%</span>
          {status.iteration !== undefined && status.iteration > 0 && (
            <span>수정 {status.iteration}회 완료</span>
          )}
        </div>
      </div>

      {status.step !== "done" && status.step !== "error" && (
        <div className="flex items-center gap-3 p-4 bg-slate-800/60 rounded-xl border border-slate-700">
          <div className="w-8 h-8 flex items-center justify-center">
            <div className="w-5 h-5 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
          </div>
          <div>
            <p className="text-sm text-slate-300 font-medium">AI가 열심히 작업 중입니다</p>
            <p className="text-xs text-slate-500">잠시만 기다려주세요...</p>
          </div>
        </div>
      )}

      {status.step === "error" && (
        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl">
          <p className="text-red-400 font-semibold text-sm">오류 발생</p>
          <p className="text-red-400/70 text-xs mt-1">{status.message}</p>
        </div>
      )}
    </div>
  );
}
