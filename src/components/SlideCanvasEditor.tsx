"use client";

import { useState, useCallback, useEffect, type DragEvent } from "react";
import type { DeckSpec, SlideSpec, BriefInput, SlideCritiqueResult } from "@/types/deck";
import { getTheme, isDarkTheme } from "@/lib/ppt/theme";

interface SlideCanvasEditorProps {
  deck: DeckSpec;
  brief: BriefInput;
  pptxBase64: string;
  demoMode?: boolean;
  onDeckUpdate: (deck: DeckSpec, pptxBase64: string) => void;
}

interface EditHistoryEntry {
  label: string;
  deck: DeckSpec;
  pptxBase64: string;
  selectedIndex: number;
  createdAt: string;
}

function SlideVisual({
  slide,
  deck,
  scale = 1,
}: {
  slide: SlideSpec;
  deck: DeckSpec;
  scale?: number;
}) {
  const theme = getTheme(deck.designStyle, deck.referenceStyle);
  const isDark = isDarkTheme(deck.designStyle, deck.referenceStyle);
  const bg = `#${theme.colors.background}`;
  const primary = `#${theme.colors.primary}`;
  const accent = `#${theme.colors.accent}`;
  const text = `#${isDark ? theme.colors.textLight : theme.colors.text}`;
  const muted = `#${theme.colors.textMuted}`;

  const baseStyle = {
    width: `${960 * scale}px`,
    height: `${540 * scale}px`,
    background: bg,
    color: text,
    fontFamily: theme.font.body,
    position: "relative" as const,
    overflow: "hidden" as const,
    borderRadius: `${8 * scale}px`,
    flexShrink: 0,
  };

  const accentBar = (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: `${8 * scale}px`,
        height: "100%",
        background: accent,
      }}
    />
  );
  const headerBar = (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: `${96 * scale}px`,
        background: primary,
      }}
    />
  );
  const slideNumber = (
    <span
      style={{
        position: "absolute",
        bottom: `${12 * scale}px`,
        right: `${16 * scale}px`,
        fontSize: `${10 * scale}px`,
        color: muted,
      }}
    >
      {slide.slideNumber}
    </span>
  );

  if (slide.slideType === "title") {
    return (
      <div style={{ ...baseStyle, background: primary, color: "#FFFFFF" }}>
        <div
          style={{
            position: "absolute",
            left: `${48 * scale}px`,
            top: `${65 * scale}px`,
            width: `${6 * scale}px`,
            height: `${410 * scale}px`,
            background: accent,
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: `${8 * scale}px`,
            background: accent,
          }}
        />
        <h2
          style={{
            position: "absolute",
            left: `${76 * scale}px`,
            top: `${150 * scale}px`,
            width: `${760 * scale}px`,
            fontSize: `${32 * scale}px`,
            fontWeight: 800,
            lineHeight: 1.15,
          }}
        >
          {slide.title}
        </h2>
        {(slide.subtitle || slide.keyMessage) && (
          <p
            style={{
              position: "absolute",
              left: `${76 * scale}px`,
              top: `${310 * scale}px`,
              width: `${760 * scale}px`,
              fontSize: `${16 * scale}px`,
              color: "#AAAACC",
              lineHeight: 1.4,
            }}
          >
            {slide.subtitle ?? slide.keyMessage}
          </p>
        )}
      </div>
    );
  }

  if (slide.slideType === "closing") {
    return (
      <div style={{ ...baseStyle, background: primary, color: "#FFFFFF" }} className="flex flex-col items-center justify-center px-8 text-center">
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: `${6 * scale}px`, background: accent }} />
        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: `${6 * scale}px`, background: accent }} />
        <h2 style={{ fontSize: `${32 * scale}px`, fontWeight: 800, maxWidth: "80%" }}>{slide.title}</h2>
        {slide.subtitle && (
          <p style={{ fontSize: `${16 * scale}px`, color: "#AAAACC", marginTop: `${16 * scale}px`, maxWidth: "75%" }}>
            {slide.subtitle}
          </p>
        )}
        {slide.keyMessage && slide.keyMessage !== slide.subtitle && (
          <p style={{ fontSize: `${12 * scale}px`, color: "#8888AA", marginTop: `${16 * scale}px`, fontStyle: "italic", maxWidth: "70%" }}>
            {slide.keyMessage}
          </p>
        )}
      </div>
    );
  }

  if (slide.slideType === "section") {
    return (
      <div style={{ ...baseStyle, background: isDark ? `#${theme.colors.surface}` : bg }} className="flex flex-col items-center justify-center px-10 text-center">
        <div style={{ position: "absolute", left: 0, right: 0, top: "42%", height: `${6 * scale}px`, background: accent }} />
        <h2 style={{ fontSize: `${32 * scale}px`, fontWeight: 800, maxWidth: "85%" }}>{slide.title}</h2>
        {(slide.subtitle || slide.keyMessage) && (
          <p style={{ fontSize: `${16 * scale}px`, color: muted, marginTop: `${42 * scale}px`, maxWidth: "75%" }}>
            {slide.subtitle ?? slide.keyMessage}
          </p>
        )}
        {slideNumber}
      </div>
    );
  }

  if (slide.slideType === "stats" && slide.stats?.length) {
    return (
      <div style={baseStyle}>
        {accentBar}
        {headerBar}
        <div style={{ padding: `${40 * scale}px ${48 * scale}px` }}>
          <h3 style={{ fontSize: `${24 * scale}px`, fontWeight: 700, marginBottom: `${52 * scale}px`, color: "#FFFFFF", position: "relative" }}>
            {slide.title}
          </h3>
          <div style={{ display: "flex", gap: `${16 * scale}px` }}>
            {slide.stats.slice(0, 4).map((stat, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  padding: `${16 * scale}px`,
                  borderRadius: `${8 * scale}px`,
                  background: `#${theme.colors.surface}`,
                  border: `1px solid #${theme.colors.border}`,
                }}
              >
                <div style={{ fontSize: `${28 * scale}px`, fontWeight: 800, color: accent }}>
                  {stat.value}
                </div>
                <div style={{ fontSize: `${11 * scale}px`, color: muted, marginTop: `${4 * scale}px` }}>
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
        {slideNumber}
      </div>
    );
  }

  if (slide.slideType === "quote") {
    return (
      <div style={baseStyle} className="flex items-center justify-center px-12">
        <div style={{ borderLeft: `${4 * scale}px solid ${accent}`, paddingLeft: `${24 * scale}px` }}>
          <p style={{ fontSize: `${20 * scale}px`, fontStyle: "italic", lineHeight: 1.5 }}>
            {slide.keyMessage}
          </p>
          <p style={{ fontSize: `${13 * scale}px`, color: muted, marginTop: `${12 * scale}px` }}>
            — {slide.title}
          </p>
        </div>
      </div>
    );
  }

  if (slide.slideType === "two-column" || slide.slideType === "comparison") {
    const bullets = slide.bullets ?? [];
    const mid = Math.ceil(bullets.length / 2);
    const columns = [bullets.slice(0, mid), bullets.slice(mid)];
    return (
      <div style={baseStyle}>
        {headerBar}
        {accentBar}
        <h3 style={{ position: "relative", color: "#FFFFFF", fontSize: `${24 * scale}px`, fontWeight: 800, padding: `${34 * scale}px ${48 * scale}px` }}>
          {slide.title}
        </h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: `${28 * scale}px`, padding: `${36 * scale}px ${48 * scale}px` }}>
          {columns.map((items, columnIndex) => (
            <div key={columnIndex} style={{ borderLeft: `${3 * scale}px solid ${columnIndex === 0 ? accent : primary}`, paddingLeft: `${16 * scale}px` }}>
              <p style={{ fontSize: `${13 * scale}px`, color: muted, marginBottom: `${12 * scale}px`, fontWeight: 700 }}>
                {columnIndex === 0 ? "A" : "B"}
              </p>
              {items.map((item, i) => (
                <p key={i} style={{ fontSize: `${12 * scale}px`, lineHeight: 1.45, marginBottom: `${10 * scale}px` }}>
                  {item}
                </p>
              ))}
            </div>
          ))}
        </div>
        {slideNumber}
      </div>
    );
  }

  if (slide.slideType === "timeline") {
    const items = (slide.bullets ?? []).slice(0, 4);
    return (
      <div style={baseStyle}>
        {headerBar}
        {accentBar}
        <h3 style={{ position: "relative", color: "#FFFFFF", fontSize: `${24 * scale}px`, fontWeight: 800, padding: `${34 * scale}px ${48 * scale}px` }}>
          {slide.title}
        </h3>
        {slide.keyMessage && (
          <p style={{ padding: `0 ${48 * scale}px`, color: muted, fontSize: `${13 * scale}px`, fontStyle: "italic" }}>
            {slide.keyMessage}
          </p>
        )}
        <div style={{ position: "relative", display: "grid", gridTemplateColumns: `repeat(${Math.max(items.length, 1)}, 1fr)`, gap: `${10 * scale}px`, margin: `${64 * scale}px ${48 * scale}px 0` }}>
          <div style={{ position: "absolute", left: "8%", right: "8%", top: `${18 * scale}px`, height: `${2 * scale}px`, background: `#${theme.colors.border}` }} />
          {items.map((item, i) => (
            <div key={i} style={{ position: "relative", textAlign: "center" }}>
              <div style={{ width: `${36 * scale}px`, height: `${36 * scale}px`, borderRadius: "999px", background: accent, color: "#FFFFFF", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: `${12 * scale}px`, fontWeight: 800 }}>
                {i + 1}
              </div>
              <p style={{ marginTop: `${16 * scale}px`, fontSize: `${11 * scale}px`, lineHeight: 1.35 }}>{item}</p>
            </div>
          ))}
        </div>
        {slideNumber}
      </div>
    );
  }

  return (
    <div style={baseStyle}>
      {headerBar}
      {accentBar}
      <div style={{ padding: `${36 * scale}px ${48 * scale}px` }}>
        <h3 style={{ fontSize: `${22 * scale}px`, fontWeight: 700, marginBottom: `${30 * scale}px`, color: "#FFFFFF", position: "relative" }}>
          {slide.title}
        </h3>
        {slide.subtitle && (
          <p style={{ fontSize: `${12 * scale}px`, color: muted, marginBottom: `${16 * scale}px` }}>
            {slide.subtitle}
          </p>
        )}
        <p style={{ fontSize: `${13 * scale}px`, color: muted, marginBottom: `${16 * scale}px` }}>
          {slide.keyMessage}
        </p>
        {slide.bullets && slide.bullets.length > 0 && (
          <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {slide.bullets.map((b, i) => (
              <li
                key={i}
                style={{
                  fontSize: `${12 * scale}px`,
                  marginBottom: `${8 * scale}px`,
                  paddingLeft: `${16 * scale}px`,
                  position: "relative",
                }}
              >
                <span
                  style={{
                    position: "absolute",
                    left: 0,
                    color: accent,
                    fontWeight: 700,
                  }}
                >
                  •
                </span>
                {b}
              </li>
            ))}
          </ul>
        )}
      </div>
      {slideNumber}
    </div>
  );
}

export default function SlideCanvasEditor({
  deck,
  brief,
  pptxBase64,
  demoMode,
  onDeckUpdate,
}: SlideCanvasEditorProps) {
  const [selected, setSelected] = useState(0);
  const [instruction, setInstruction] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [isReordering, setIsReordering] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [reorderError, setReorderError] = useState<string | null>(null);
  const [slideCritique, setSlideCritique] = useState<SlideCritiqueResult | null>(null);
  const [history, setHistory] = useState<EditHistoryEntry[]>([]);

  const slide = deck.slides[selected];
  const latestSlideCritique =
    slideCritique?.slideNumber === slide?.slideNumber ? slideCritique : null;

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "ArrowLeft" && selected > 0) setSelected((s) => s - 1);
      if (e.key === "ArrowRight" && selected < deck.slides.length - 1) setSelected((s) => s + 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, deck.slides.length]);

  const pushHistory = useCallback(
    (label: string, selectedIndex: number) => {
      setHistory((prev) =>
        [
          {
            label,
            deck,
            pptxBase64,
            selectedIndex,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ].slice(0, 5)
      );
    },
    [deck, pptxBase64]
  );

  const handleUndo = useCallback(() => {
    const [latest, ...rest] = history;
    if (!latest) return;

    onDeckUpdate(latest.deck, latest.pptxBase64);
    setSelected(Math.min(latest.selectedIndex, latest.deck.slides.length - 1));
    setHistory(rest);
    setSlideCritique(null);
    setEditError(null);
    setReorderError(null);
  }, [history, onDeckUpdate]);

  const handleEdit = useCallback(async () => {
    if (!instruction.trim() || !slide) return;
    setIsEditing(true);
    setEditError(null);
    setSlideCritique(null);

    try {
      const res = await fetch("/api/edit-slide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deckSpec: deck,
          slideNumber: slide.slideNumber,
          instruction: instruction.trim(),
          brief: {
            topic: brief.topic,
            purpose: brief.purpose,
            audience: brief.audience,
            tone: brief.tone,
            language: brief.language,
          },
          apiKey: brief.apiKey,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "수정 실패");

      pushHistory(`슬라이드 ${slide.slideNumber} 수정 전`, selected);
      onDeckUpdate(data.deckSpec as DeckSpec, data.pptxBase64 as string);
      setSlideCritique(data.slideCritique as SlideCritiqueResult);
      setInstruction("");
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "슬라이드 수정 중 오류");
    } finally {
      setIsEditing(false);
    }
  }, [instruction, slide, deck, brief, onDeckUpdate, pushHistory, selected]);

  const handleDragStart = useCallback(
    (index: number, event: DragEvent<HTMLButtonElement>) => {
      setDraggedIndex(index);
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", String(index));
    },
    []
  );

  const handleDrop = useCallback(
    async (toIndex: number, event: DragEvent<HTMLButtonElement>) => {
      event.preventDefault();
      const rawIndex = event.dataTransfer.getData("text/plain");
      const fromIndex = draggedIndex ?? Number.parseInt(rawIndex, 10);
      setDraggedIndex(null);

      if (!Number.isInteger(fromIndex) || fromIndex === toIndex) return;

      setIsReordering(true);
      setReorderError(null);
      setSlideCritique(null);

      try {
        const res = await fetch("/api/reorder-slides", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            deckSpec: deck,
            fromIndex,
            toIndex,
          }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "재정렬 실패");

        pushHistory(`슬라이드 ${fromIndex + 1} → ${toIndex + 1} 이동 전`, selected);
        onDeckUpdate(data.deckSpec as DeckSpec, data.pptxBase64 as string);
        setSelected(toIndex);
      } catch (err) {
        setReorderError(err instanceof Error ? err.message : "슬라이드 재정렬 중 오류");
      } finally {
        setIsReordering(false);
      }
    },
    [deck, draggedIndex, onDeckUpdate, pushHistory, selected]
  );

  if (!slide) return null;

  const critiqueChecks = latestSlideCritique
    ? [
        ["요청 반영", latestSlideCritique.checks.instructionAlignment],
        ["명확성", latestSlideCritique.checks.clarity],
        ["정보 밀도", latestSlideCritique.checks.informationDensity],
        ["톤 일관성", latestSlideCritique.checks.toneConsistency],
      ]
    : [];

  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
        {deck.slides.map((s, i) => (
          <button
            key={s.slideNumber}
            type="button"
            draggable={!isReordering}
            onDragStart={(event) => handleDragStart(i, event)}
            onDragEnd={() => setDraggedIndex(null)}
            onDragOver={(event) => {
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
            }}
            onDrop={(event) => handleDrop(i, event)}
            onClick={() => setSelected(i)}
            disabled={isReordering}
            aria-label={`슬라이드 ${i + 1} 선택 또는 드래그 재정렬`}
            className={`shrink-0 rounded-lg overflow-hidden border-2 transition ${
              i === selected
                ? "border-cyan-400 shadow-lg shadow-cyan-500/20"
                : "border-slate-700 opacity-70 hover:opacity-100"
            } ${
              draggedIndex === i ? "scale-95 opacity-50" : ""
            } ${isReordering ? "cursor-wait" : "cursor-grab active:cursor-grabbing"}`}
          >
            <SlideVisual slide={s} deck={deck} scale={0.12} />
          </button>
        ))}
      </div>

      <div className="flex justify-center bg-slate-950/50 rounded-xl p-4 border border-slate-800">
        <SlideVisual slide={slide} deck={deck} scale={0.55} />
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>
          슬라이드 {selected + 1} / {deck.slides.length} · ← → 키 이동 · 드래그로 순서 변경
        </span>
        <span className="capitalize">{slide.slideType}</span>
      </div>
      {isReordering && <p className="text-xs text-cyan-300">슬라이드 순서를 저장 중...</p>}
      {reorderError && <p className="text-xs text-red-400">{reorderError}</p>}

      <div className="p-4 bg-slate-800/50 rounded-xl border border-slate-700 space-y-3">
        <label className="block text-sm font-semibold text-slate-300">
          이 슬라이드 AI 수정
          {demoMode && (
            <span className="ml-2 text-xs font-normal text-yellow-400/80">데모 모드</span>
          )}
        </label>
        <textarea
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          rows={2}
          placeholder='예: bullet을 2개로 줄이고 톤을 더 친근하게, 제목을 더 임팩트 있게'
          className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-cyan-400 resize-none placeholder-slate-600"
        />
        {editError && <p className="text-xs text-red-400">{editError}</p>}
        <button
          type="button"
          onClick={handleEdit}
          disabled={isEditing || !instruction.trim()}
          className={`w-full py-2.5 rounded-lg text-sm font-semibold transition ${
            isEditing || !instruction.trim()
              ? "bg-slate-700 text-slate-500 cursor-not-allowed"
              : "bg-cyan-600 hover:bg-cyan-500 text-white"
          }`}
        >
          {isEditing ? "AI 수정 중..." : "이 슬라이드 수정 적용"}
        </button>

        <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-300">수정 히스토리</p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                최근 5개 수정/재정렬 상태를 되돌릴 수 있습니다.
              </p>
            </div>
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0 || isEditing || isReordering}
              className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                history.length === 0 || isEditing || isReordering
                  ? "bg-slate-800 text-slate-600 cursor-not-allowed"
                  : "bg-slate-700 text-slate-200 hover:bg-slate-600"
              }`}
            >
              Undo
            </button>
          </div>

          {history.length > 0 && (
            <ul className="mt-2 space-y-1">
              {history.slice(0, 3).map((entry) => (
                <li key={entry.createdAt} className="text-[11px] text-slate-500">
                  {entry.label}
                </li>
              ))}
            </ul>
          )}
        </div>

        {latestSlideCritique && (
          <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/10 p-3 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-cyan-200">
                  슬라이드 경량 검증
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  {latestSlideCritique.summary}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-lg font-black text-cyan-200">
                  {latestSlideCritique.score}
                </div>
                <div className="text-[10px] text-slate-400">
                  {latestSlideCritique.passed ? "통과" : "확인 필요"}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {critiqueChecks.map(([label, score]) => (
                <div key={label} className="rounded-lg bg-slate-900/70 px-2.5 py-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">{label}</span>
                    <span className="font-semibold text-slate-200">{score}</span>
                  </div>
                </div>
              ))}
            </div>

            {latestSlideCritique.issues.length > 0 && (
              <div className="space-y-1">
                {latestSlideCritique.issues.map((issue, i) => (
                  <p key={i} className="text-xs text-yellow-200/90">
                    {issue.description} - {issue.suggestion}
                  </p>
                ))}
              </div>
            )}

            {latestSlideCritique.suggestions.length > 0 && (
              <ul className="space-y-1">
                {latestSlideCritique.suggestions.map((suggestion, i) => (
                  <li key={i} className="text-xs text-slate-400">
                    다음 제안: {suggestion}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
