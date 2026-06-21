"use client";

import type { CritiqueResult } from "@/types/deck";

interface CritiqueReportProps {
  critique: CritiqueResult;
  iterations: number;
}

const CHECK_LABELS: Record<string, string> = {
  topicRelevance: "주제 적합성",
  flowQuality: "발표 흐름",
  informationDensity: "정보 밀도",
  uniqueness: "중복 없음",
  titleClarity: "제목 명확성",
  audienceAlignment: "대상 적합성",
};

function ScoreBar({ value, max = 100 }: { value: number; max?: number }) {
  const pct = Math.round((value / max) * 100);
  const color =
    pct >= 85 ? "from-emerald-500 to-emerald-400"
    : pct >= 70 ? "from-cyan-500 to-cyan-400"
    : pct >= 50 ? "from-yellow-500 to-yellow-400"
    : "from-red-500 to-red-400";

  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 bg-slate-700 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${color} transition-all duration-700`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs text-slate-400 w-8 text-right">{value}</span>
    </div>
  );
}

function SeverityBadge({ severity }: { severity: "high" | "medium" | "low" }) {
  const styles: Record<string, string> = {
    high: "bg-red-500/20 text-red-400 border-red-500/30",
    medium: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    low: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  };
  const labels: Record<string, string> = { high: "높음", medium: "중간", low: "낮음" };
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full border ${styles[severity]}`}>
      {labels[severity]}
    </span>
  );
}

export default function CritiqueReport({ critique, iterations }: CritiqueReportProps) {
  const scoreColor =
    critique.score >= 90 ? "text-emerald-400"
    : critique.score >= 80 ? "text-cyan-400"
    : critique.score >= 70 ? "text-yellow-400"
    : "text-red-400";

  const gradeColor =
    critique.grade === "A" ? "text-emerald-400"
    : critique.grade === "B" ? "text-cyan-400"
    : critique.grade === "C" ? "text-yellow-400"
    : "text-red-400";

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-4">
        <div className="text-center">
          <div className={`text-5xl font-black ${scoreColor}`}>{critique.score}</div>
          <div className="text-xs text-slate-500 mt-0.5">/ 100</div>
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-3xl font-black ${gradeColor}`}>{critique.grade}</span>
            {critique.passed ? (
              <span className="text-xs px-2 py-0.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full">
                검증 통과
              </span>
            ) : (
              <span className="text-xs px-2 py-0.5 bg-orange-500/20 text-orange-400 border border-orange-500/30 rounded-full">
                개선 권장
              </span>
            )}
          </div>
          <p className="text-sm text-slate-400">{critique.summary}</p>
          <p className="text-xs text-slate-600 mt-1">AI 검증 {iterations}회 수행</p>
        </div>
      </div>

      <div className="space-y-2">
        <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">세부 점수</h4>
        {Object.entries(critique.checks)
          .filter(([key]) => key !== "hasConclusion")
          .map(([key, val]) => (
            <div key={key} className="grid grid-cols-[1fr,2fr] gap-3 items-center">
              <span className="text-xs text-slate-400">{CHECK_LABELS[key] ?? key}</span>
              <ScoreBar value={val as number} />
            </div>
          ))}
        <div className="grid grid-cols-[1fr,2fr] gap-3 items-center">
          <span className="text-xs text-slate-400">결론 존재</span>
          <span className={`text-xs font-semibold ${critique.checks.hasConclusion ? "text-emerald-400" : "text-red-400"}`}>
            {critique.checks.hasConclusion ? "✓ 있음" : "✗ 없음"}
          </span>
        </div>
      </div>

      {critique.issues.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">발견된 문제</h4>
          {critique.issues.map((issue, i) => (
            <div
              key={i}
              className="p-3 bg-slate-800/60 rounded-lg border border-slate-700 space-y-1"
            >
              <div className="flex items-center gap-2">
                <SeverityBadge severity={issue.severity} />
                {issue.slideNumber && (
                  <span className="text-xs text-slate-500">슬라이드 {issue.slideNumber}</span>
                )}
              </div>
              <p className="text-xs text-slate-300">{issue.description}</p>
              <p className="text-xs text-slate-500">💡 {issue.suggestion}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
