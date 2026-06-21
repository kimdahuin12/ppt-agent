"use client";

import type { DeckSpec, SlideSpec } from "@/types/deck";

interface DeckPreviewProps {
  deck: DeckSpec;
}

const SLIDE_TYPE_COLORS: Record<string, string> = {
  title: "bg-purple-500/20 text-purple-300 border-purple-500/30",
  agenda: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  section: "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
  content: "bg-slate-500/20 text-slate-300 border-slate-500/30",
  "two-column": "bg-indigo-500/20 text-indigo-300 border-indigo-500/30",
  quote: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30",
  stats: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  comparison: "bg-orange-500/20 text-orange-300 border-orange-500/30",
  timeline: "bg-teal-500/20 text-teal-300 border-teal-500/30",
  closing: "bg-pink-500/20 text-pink-300 border-pink-500/30",
};

const SLIDE_TYPE_LABELS: Record<string, string> = {
  title: "타이틀",
  agenda: "목차",
  section: "섹션",
  content: "내용",
  "two-column": "2단",
  quote: "인용",
  stats: "통계",
  comparison: "비교",
  timeline: "타임라인",
  closing: "마무리",
};

const VISUAL_TYPE_ICONS: Record<string, string> = {
  "none": "",
  "bullet-list": "•",
  "numbered-list": "1.",
  "table": "▦",
  "card-grid": "▣",
  "timeline": "→",
  "stats-block": "#",
  "quote-block": "❝",
  "two-column": "∥",
  "divider": "—",
};

function SlideCard({ slide, index }: { slide: SlideSpec; index: number }) {
  const typeStyle = SLIDE_TYPE_COLORS[slide.slideType] ?? "bg-slate-700 text-slate-300 border-slate-600";
  const typeLabel = SLIDE_TYPE_LABELS[slide.slideType] ?? slide.slideType;
  const visualIcon = VISUAL_TYPE_ICONS[slide.visualType] ?? "";

  return (
    <div className="flex gap-3 p-3 bg-slate-800/50 rounded-xl border border-slate-700 hover:border-slate-600 transition group">
      <div className="flex-shrink-0 w-10 h-10 bg-slate-700 rounded-lg flex items-center justify-center text-sm font-bold text-slate-400">
        {index + 1}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap mb-1">
          <span className={`text-xs px-2 py-0.5 rounded-full border ${typeStyle}`}>
            {typeLabel}
          </span>
          {visualIcon && (
            <span className="text-xs text-slate-600 font-mono">{visualIcon}</span>
          )}
          {slide.bullets && slide.bullets.length > 0 && (
            <span className="text-xs text-slate-600">{slide.bullets.length}개 항목</span>
          )}
          {slide.stats && slide.stats.length > 0 && (
            <span className="text-xs text-slate-600">{slide.stats.length}개 지표</span>
          )}
        </div>
        <p className="text-sm font-semibold text-slate-200 truncate group-hover:text-white transition">
          {slide.title}
        </p>
        {slide.subtitle && (
          <p className="text-xs text-slate-500 truncate mt-0.5">{slide.subtitle}</p>
        )}
        <p className="text-xs text-slate-500 mt-1 line-clamp-2">{slide.keyMessage}</p>
        {slide.bullets && slide.bullets.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {slide.bullets.slice(0, 2).map((b, bi) => (
              <span
                key={bi}
                className="text-xs text-slate-600 bg-slate-800 px-2 py-0.5 rounded truncate max-w-[200px]"
              >
                {b}
              </span>
            ))}
            {slide.bullets.length > 2 && (
              <span className="text-xs text-slate-700">+{slide.bullets.length - 2}</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function DeckPreview({ deck }: DeckPreviewProps) {
  const typeCount = deck.slides.reduce<Record<string, number>>((acc, s) => {
    acc[s.slideType] = (acc[s.slideType] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <div className="p-3 bg-slate-800/50 rounded-xl border border-slate-700 text-center">
          <div className="text-2xl font-black text-cyan-400">{deck.totalSlides}</div>
          <div className="text-xs text-slate-500 mt-0.5">슬라이드</div>
        </div>
        <div className="p-3 bg-slate-800/50 rounded-xl border border-slate-700 text-center">
          <div className="text-sm font-bold text-purple-400 capitalize">{deck.designStyle}</div>
          <div className="text-xs text-slate-500 mt-0.5">디자인</div>
        </div>
        <div className="p-3 bg-slate-800/50 rounded-xl border border-slate-700 text-center">
          <div className="text-sm font-bold text-emerald-400">{deck.language === "ko" ? "한국어" : "English"}</div>
          <div className="text-xs text-slate-500 mt-0.5">언어</div>
        </div>
      </div>

      {deck.referenceStyle && (
        <div className="p-3 bg-cyan-500/10 rounded-xl border border-cyan-500/20 text-xs text-cyan-300/90">
          <span className="font-semibold">참조 PPT 스타일 적용</span>
          <span className="text-cyan-400/70"> — {deck.referenceStyle.summary}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {Object.entries(typeCount).map(([type, count]) => (
          <span
            key={type}
            className={`text-xs px-2 py-0.5 rounded-full border ${SLIDE_TYPE_COLORS[type] ?? "bg-slate-700 text-slate-400 border-slate-600"}`}
          >
            {SLIDE_TYPE_LABELS[type] ?? type} {count}
          </span>
        ))}
      </div>

      <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1 scrollbar-thin">
        {deck.slides.map((slide, i) => (
          <SlideCard key={slide.slideNumber} slide={slide} index={i} />
        ))}
      </div>
    </div>
  );
}
