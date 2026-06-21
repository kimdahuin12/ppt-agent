"use client";

import { useEffect, useState } from "react";
import type { BriefInput, ToneType, DesignStyle, OutputLanguage } from "@/types/deck";
import { loadBrandKits, type BrandKit } from "@/lib/brandKits";

interface BriefFormProps {
  onSubmit: (brief: BriefInput) => void;
  isLoading: boolean;
}

const TONE_OPTIONS: { value: ToneType; label: string; emoji: string }[] = [
  { value: "professional", label: "전문적", emoji: "💼" },
  { value: "friendly", label: "친근한", emoji: "😊" },
  { value: "interview", label: "면접용", emoji: "🎯" },
  { value: "investment", label: "투자제안용", emoji: "💰" },
  { value: "portfolio", label: "포트폴리오용", emoji: "🎨" },
];

const STYLE_OPTIONS: { value: DesignStyle; label: string; desc: string }[] = [
  { value: "minimal", label: "미니멀", desc: "깔끔하고 심플한 흰 배경" },
  { value: "business", label: "비즈니스", desc: "정통 기업 느낌의 네이비" },
  { value: "tech", label: "테크", desc: "다크 모드 개발자 스타일" },
  { value: "portfolio", label: "포트폴리오", desc: "감각적인 크리에이티브 스타일" },
];

const LANG_OPTIONS: { value: OutputLanguage; label: string }[] = [
  { value: "ko", label: "한국어" },
  { value: "en", label: "English" },
];

const MAX_REFERENCE_SIZE = 15 * 1024 * 1024;
const MAX_MEDIA_FILES = 8;

function readFileBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(",")[1] ?? result);
    };
    reader.onerror = () => reject(new Error("파일을 읽을 수 없습니다."));
    reader.readAsDataURL(file);
  });
}

export default function BriefForm({ onSubmit, isLoading }: BriefFormProps) {
  const [form, setForm] = useState<BriefInput>({
    topic: "",
    purpose: "",
    audience: "",
    slideCount: 8,
    includeContent: "",
    excludeContent: "",
    tone: "professional",
    designStyle: "tech",
    language: "ko",
    apiKey: "",
  });

  const [showApiKey, setShowApiKey] = useState(false);
  const [referenceFileName, setReferenceFileName] = useState<string | null>(null);
  const [referenceError, setReferenceError] = useState<string | null>(null);
  const [brandKits, setBrandKits] = useState<BrandKit[]>([]);

  useEffect(() => {
    setBrandKits(loadBrandKits());
  }, []);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: name === "slideCount" ? Number(value) : value,
    }));
  }

  async function handleReferenceFile(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    setReferenceError(null);

    if (files.length > MAX_MEDIA_FILES) {
      setReferenceError(`참조 파일은 최대 ${MAX_MEDIA_FILES}개까지 업로드할 수 있습니다.`);
      return;
    }

    const totalSize = files.reduce((sum, file) => sum + file.size, 0);
    if (totalSize > MAX_REFERENCE_SIZE) {
      setReferenceError("참조 파일 총 크기는 15MB 이하여야 합니다.");
      return;
    }

    const pptxFiles = files.filter((file) => file.name.toLowerCase().endsWith(".pptx"));
    if (pptxFiles.length > 0) {
      if (files.length > 1) {
        setReferenceError("PPTX 참조는 단일 파일만 업로드할 수 있습니다.");
        return;
      }

      try {
        const base64 = await readFileBase64(pptxFiles[0]);
        setForm((prev) => ({
          ...prev,
          useReferenceStyle: true,
          referencePptBase64: base64,
          referenceMediaFiles: undefined,
          referenceStyle: undefined,
          referencePptUrl: "",
        }));
        setReferenceFileName(pptxFiles[0].name);
      } catch {
        setReferenceError("파일을 읽을 수 없습니다.");
      }
      return;
    }

    const invalidFile = files.find(
      (file) => file.type !== "application/pdf" && !file.type.startsWith("image/")
    );
    if (invalidFile) {
      setReferenceError("PPTX, PDF 또는 이미지 파일만 업로드할 수 있습니다.");
      return;
    }

    try {
      const mediaFiles = await Promise.all(
        files.map(async (file) => ({
          name: file.name,
          mimeType: file.type || "application/octet-stream",
          base64: await readFileBase64(file),
        }))
      );
      setForm((prev) => ({
        ...prev,
        useReferenceStyle: true,
        referencePptBase64: undefined,
        referenceMediaFiles: mediaFiles,
        referenceStyle: undefined,
        referencePptUrl: "",
      }));
      setReferenceFileName(
        mediaFiles.length === 1 ? mediaFiles[0].name : `${mediaFiles.length}개 미디어 파일`
      );
    } catch {
      setReferenceError("파일을 읽을 수 없습니다.");
    }
  }

  function clearReferenceFile() {
    setReferenceFileName(null);
    setForm((prev) => ({
      ...prev,
      referencePptBase64: undefined,
      referenceMediaFiles: undefined,
      referenceStyle: undefined,
    }));
  }

  function applyBrandKit(kitId: string) {
    const kit = brandKits.find((item) => item.id === kitId);
    if (!kit) return;

    setReferenceError(null);
    setReferenceFileName(`브랜드 키트: ${kit.companyName}`);
    setForm((prev) => ({
      ...prev,
      useReferenceStyle: true,
      referencePptUrl: "",
      referencePptBase64: undefined,
      referenceMediaFiles: undefined,
      referenceStyle: kit.referenceStyle,
    }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const brief = { ...form };
    if (!brief.apiKey) delete brief.apiKey;
    if (!brief.excludeContent) delete brief.excludeContent;
    if (!brief.useReferenceStyle) {
      delete brief.useReferenceStyle;
      delete brief.referencePptUrl;
      delete brief.referencePptBase64;
      delete brief.referenceMediaFiles;
      delete brief.referenceStyle;
    } else {
      if (
        !brief.referencePptUrl &&
        !brief.referencePptBase64 &&
        !brief.referenceMediaFiles?.length &&
        !brief.referenceStyle
      ) {
        setReferenceError("참조 링크 또는 파일을 입력해주세요.");
        return;
      }
      if (!brief.referencePptUrl) delete brief.referencePptUrl;
      if (!brief.referencePptBase64) delete brief.referencePptBase64;
      if (!brief.referenceMediaFiles?.length) delete brief.referenceMediaFiles;
      if (!brief.referenceStyle) delete brief.referenceStyle;
    }
    setReferenceError(null);
    onSubmit(brief);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <label className="block text-sm font-semibold text-slate-300 mb-1.5">
            발표 주제 <span className="text-red-400">*</span>
          </label>
          <input
            name="topic"
            value={form.topic}
            onChange={handleChange}
            required
            placeholder="예: AI 기반 B2B SaaS 투자 제안"
            className="w-full bg-slate-800 border border-slate-600 text-white rounded-lg px-4 py-2.5 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 placeholder-slate-500 transition"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-300 mb-1.5">
            발표 목적 <span className="text-red-400">*</span>
          </label>
          <input
            name="purpose"
            value={form.purpose}
            onChange={handleChange}
            required
            placeholder="예: 시리즈 A 투자 유치"
            className="w-full bg-slate-800 border border-slate-600 text-white rounded-lg px-4 py-2.5 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 placeholder-slate-500 transition"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-300 mb-1.5">
            대상 청중 <span className="text-red-400">*</span>
          </label>
          <input
            name="audience"
            value={form.audience}
            onChange={handleChange}
            required
            placeholder="예: VC 심사역, 엔젤 투자자"
            className="w-full bg-slate-800 border border-slate-600 text-white rounded-lg px-4 py-2.5 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 placeholder-slate-500 transition"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-semibold text-slate-300 mb-1.5">
            포함해야 할 내용 <span className="text-red-400">*</span>
          </label>
          <textarea
            name="includeContent"
            value={form.includeContent}
            onChange={handleChange}
            required
            rows={3}
            placeholder="예: 팀 소개, 시장 분석, 제품 데모, 수익 모델, 투자금 사용 계획"
            className="w-full bg-slate-800 border border-slate-600 text-white rounded-lg px-4 py-2.5 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 placeholder-slate-500 transition resize-none"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-300 mb-1.5">
            제외할 내용
          </label>
          <input
            name="excludeContent"
            value={form.excludeContent}
            onChange={handleChange}
            placeholder="예: 기술 세부 스펙, 내부 재무 데이터"
            className="w-full bg-slate-800 border border-slate-600 text-white rounded-lg px-4 py-2.5 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 placeholder-slate-500 transition"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-300 mb-1.5">
            슬라이드 수
          </label>
          <div className="flex items-center gap-3">
            <input
              type="range"
              name="slideCount"
              min={4}
              max={20}
              value={form.slideCount}
              onChange={handleChange}
              className="flex-1 accent-cyan-400"
            />
            <span className="w-10 text-center text-cyan-400 font-bold text-lg">
              {form.slideCount}
            </span>
          </div>
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-slate-300 mb-2">
          발표 톤
        </label>
        <div className="grid grid-cols-5 gap-2">
          {TONE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setForm((p) => ({ ...p, tone: opt.value }))}
              className={`flex flex-col items-center gap-1 py-2.5 px-2 rounded-lg border text-xs font-medium transition ${
                form.tone === opt.value
                  ? "border-cyan-400 bg-cyan-400/10 text-cyan-300"
                  : "border-slate-600 bg-slate-800 text-slate-400 hover:border-slate-400"
              }`}
            >
              <span className="text-xl">{opt.emoji}</span>
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-slate-300 mb-2">
          디자인 스타일
        </label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {STYLE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setForm((p) => ({ ...p, designStyle: opt.value }))}
              className={`flex flex-col items-start gap-1 p-3 rounded-lg border text-left transition ${
                form.designStyle === opt.value
                  ? "border-purple-400 bg-purple-400/10 text-purple-300"
                  : "border-slate-600 bg-slate-800 text-slate-400 hover:border-slate-400"
              }`}
            >
              <span className="font-semibold text-sm">{opt.label}</span>
              <span className="text-xs opacity-70">{opt.desc}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div>
          <label className="block text-sm font-semibold text-slate-300 mb-1.5">
            출력 언어
          </label>
          <div className="flex gap-2">
            {LANG_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setForm((p) => ({ ...p, language: opt.value }))}
                className={`px-4 py-2 rounded-lg border text-sm font-medium transition ${
                  form.language === opt.value
                    ? "border-emerald-400 bg-emerald-400/10 text-emerald-300"
                    : "border-slate-600 bg-slate-800 text-slate-400 hover:border-slate-400"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="border border-slate-700 rounded-xl p-4 bg-slate-800/50 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <label className="block text-sm font-semibold text-slate-300">
              참조 PPT 스타일 매칭
            </label>
            <p className="text-xs text-slate-500 mt-1">
              참고 PPT·웹 URL·파일을 제공하면 유사한 색상·레이아웃·구조로 생성합니다.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (form.useReferenceStyle) {
                setReferenceFileName(null);
                setReferenceError(null);
              }
              setForm((prev) => ({
                ...prev,
                useReferenceStyle: !prev.useReferenceStyle,
                ...(prev.useReferenceStyle
                  ? {
                      referencePptUrl: "",
                      referencePptBase64: undefined,
                      referenceMediaFiles: undefined,
                    }
                  : {}),
              }));
            }}
            className={`relative w-11 h-6 rounded-full transition shrink-0 ${
              form.useReferenceStyle ? "bg-cyan-500" : "bg-slate-600"
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
                form.useReferenceStyle ? "translate-x-5" : ""
              }`}
            />
          </button>
        </div>

        {form.useReferenceStyle && (
          <div className="space-y-3 pt-1">
            {brandKits.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  저장된 브랜드 키트
                </label>
                <select
                  value=""
                  onChange={(event) => applyBrandKit(event.target.value)}
                  className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-4 py-2.5 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 text-sm transition"
                >
                  <option value="" disabled>
                    브랜드 키트 선택
                  </option>
                  {brandKits.map((kit) => (
                    <option key={kit.id} value={kit.id}>
                      {kit.companyName} · #{kit.referenceStyle.colors.primary}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                참조 링크 (PPT .pptx 또는 웹 URL)
              </label>
              <input
                name="referencePptUrl"
                value={form.referencePptUrl ?? ""}
                onChange={(e) => {
                  handleChange(e);
                  if (e.target.value) {
                    setReferenceFileName(null);
                    setForm((prev) => ({
                      ...prev,
                      referencePptBase64: undefined,
                      referenceMediaFiles: undefined,
                      referenceStyle: undefined,
                    }));
                  }
                }}
                placeholder="https://example.com 또는 https://.../template.pptx"
                className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-4 py-2.5 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 placeholder-slate-600 text-sm transition"
              />
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="flex-1 h-px bg-slate-700" />
              또는
              <span className="flex-1 h-px bg-slate-700" />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                참조 파일 업로드
              </label>
              {referenceFileName ? (
                <div className="flex items-center gap-2 bg-slate-900 border border-slate-600 rounded-lg px-4 py-2.5">
                  <span className="text-sm text-cyan-300 flex-1 truncate">
                    📎 {referenceFileName}
                  </span>
                  <button
                    type="button"
                    onClick={clearReferenceFile}
                    className="text-xs text-slate-400 hover:text-red-400 transition"
                  >
                    제거
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-slate-600 rounded-lg cursor-pointer bg-slate-900/50 hover:border-cyan-400/50 hover:bg-slate-900 transition">
                  <span className="text-2xl mb-1">📄</span>
                  <span className="text-xs text-slate-400">
                    PPTX 1개 또는 PDF/이미지 최대 8개 (총 15MB)
                  </span>
                  <input
                    type="file"
                    multiple
                    accept=".pptx,.pdf,image/png,image/jpeg,image/webp,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                    onChange={handleReferenceFile}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            {referenceError && (
              <p className="text-xs text-red-400">{referenceError}</p>
            )}
          </div>
        )}
      </div>

      <div className="border border-slate-700 rounded-xl p-4 bg-slate-800/50">
        <button
          type="button"
          onClick={() => setShowApiKey((p) => !p)}
          className="flex items-center gap-2 text-sm text-slate-400 hover:text-slate-200 transition"
        >
          <span className="text-lg">{showApiKey ? "🔒" : "🔑"}</span>
          <span>OpenAI API Key (선택) — 없으면 데모 모드로 실행</span>
          <span className="ml-auto">{showApiKey ? "▲" : "▼"}</span>
        </button>
        {showApiKey && (
          <div className="mt-3">
            <input
              name="apiKey"
              value={form.apiKey}
              onChange={handleChange}
              type="password"
              placeholder="sk-proj-..."
              className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-4 py-2.5 focus:outline-none focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400 placeholder-slate-600 font-mono text-sm transition"
            />
            <p className="mt-1.5 text-xs text-slate-500">
              Key는 브라우저에서 서버로만 전송되며 저장되지 않습니다.
              서버에 OPENAI_API_KEY 환경변수가 설정된 경우 입력 불필요.
            </p>
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className={`w-full py-4 rounded-xl font-bold text-lg transition flex items-center justify-center gap-2 ${
          isLoading
            ? "bg-slate-700 text-slate-400 cursor-not-allowed"
            : "bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-white shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/30"
        }`}
      >
        {isLoading ? (
          <>
            <span className="animate-spin text-xl">⚙️</span>
            AI가 PPT를 생성하고 있습니다...
          </>
        ) : (
          <>
            <span>✨</span>
            PPT 생성 시작
          </>
        )}
      </button>
    </form>
  );
}
