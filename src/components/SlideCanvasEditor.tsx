"use client";

import { useState, useCallback, useEffect } from "react";
import type { DeckSpec, SlideSpec, BriefInput } from "@/types/deck";
import { getTheme, isDarkTheme } from "@/lib/ppt/theme";

interface SlideCanvasEditorProps {
  deck: DeckSpec;
  brief: BriefInput;
  demoMode?: boolean;
  onDeckUpdate: (deck: DeckSpec, pptxBase64: string) => void;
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
        right: 0,
        height: `${6 * scale}px`,
        background: primary,
      }}
    />
  );

  if (slide.slideType === "title" || slide.slideType === "closing") {
    return (
      <div style={baseStyle} className="flex flex-col items-center justify-center px-8 text-center">
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: "40%",
            background: `linear-gradient(transparent, ${primary}22)`,
          }}
        />
        <h2
          style={{
            fontSize: `${36 * scale}px`,
            fontWeight: 800,
            color: slide.slideType === "closing" ? accent : text,
            zIndex: 1,
          }}
        >
          {slide.title}
        </h2>
        {slide.subtitle && (
          <p style={{ fontSize: `${16 * scale}px`, color: muted, marginTop: `${12 * scale}px`, zIndex: 1 }}>
            {slide.subtitle}
          </p>
        )}
        <p style={{ fontSize: `${13 * scale}px`, color: muted, marginTop: `${16 * scale}px`, zIndex: 1, maxWidth: "80%" }}>
          {slide.keyMessage}
        </p>
      </div>
    );
  }

  if (slide.slideType === "stats" && slide.stats?.length) {
    return (
      <div style={baseStyle}>
        {accentBar}
        <div style={{ padding: `${40 * scale}px ${48 * scale}px` }}>
          <h3 style={{ fontSize: `${24 * scale}px`, fontWeight: 700, marginBottom: `${24 * scale}px` }}>
            {slide.title}
          </h3>
          <div style={{ display: "flex", gap: `${16 * scale}px` }}>
            {slide.stats.slice(0, 3).map((stat, i) => (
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

  return (
    <div style={baseStyle}>
      {accentBar}
      <div style={{ padding: `${36 * scale}px ${48 * scale}px` }}>
        <h3 style={{ fontSize: `${22 * scale}px`, fontWeight: 700, marginBottom: `${8 * scale}px` }}>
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
    </div>
  );
}

export default function SlideCanvasEditor({
  deck,
  brief,
  demoMode,
  onDeckUpdate,
}: SlideCanvasEditorProps) {
  const [selected, setSelected] = useState(0);
  const [instruction, setInstruction] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const slide = deck.slides[selected];

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "ArrowLeft" && selected > 0) setSelected((s) => s - 1);
      if (e.key === "ArrowRight" && selected < deck.slides.length - 1) setSelected((s) => s + 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, deck.slides.length]);

  const handleEdit = useCallback(async () => {
    if (!instruction.trim() || !slide) return;
    setIsEditing(true);
    setEditError(null);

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

      onDeckUpdate(data.deckSpec as DeckSpec, data.pptxBase64 as string);
      setInstruction("");
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "슬라이드 수정 중 오류");
    } finally {
      setIsEditing(false);
    }
  }, [instruction, slide, deck, brief, onDeckUpdate]);

  if (!slide) return null;

  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
        {deck.slides.map((s, i) => (
          <button
            key={s.slideNumber}
            type="button"
            onClick={() => setSelected(i)}
            className={`shrink-0 rounded-lg overflow-hidden border-2 transition ${
              i === selected
                ? "border-cyan-400 shadow-lg shadow-cyan-500/20"
                : "border-slate-700 opacity-70 hover:opacity-100"
            }`}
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
          슬라이드 {selected + 1} / {deck.slides.length} · ← → 키로 이동
        </span>
        <span className="capitalize">{slide.slideType}</span>
      </div>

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
      </div>
    </div>
  );
}
