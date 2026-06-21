import { z } from "zod";
import type {
  BriefInput,
  DesignStyle,
  DeckSpec,
  SlideSpec,
  ToneType,
  VisualType,
} from "@/types/deck";
import {
  DeckSpecSchema,
  SlideSpecSchema,
  SlideTypeSchema,
  VisualTypeSchema,
} from "@/lib/deck/schema";

const TONE_VALUES = DeckSpecSchema.shape.tone.options;
const DESIGN_STYLE_VALUES = DeckSpecSchema.shape.designStyle.options;

const TONE_ALIASES: Record<string, ToneType> = {
  professional: "professional",
  pro: "professional",
  formal: "professional",
  business: "professional",
  전문: "professional",
  전문적: "professional",
  friendly: "friendly",
  casual: "friendly",
  warm: "friendly",
  친근: "friendly",
  친근한: "friendly",
  interview: "interview",
  면접: "interview",
  면접용: "interview",
  investment: "investment",
  investor: "investment",
  pitch: "investment",
  투자: "investment",
  투자제안: "investment",
  투자제안용: "investment",
  portfolio: "portfolio",
  포트폴리오: "portfolio",
  포트폴리오용: "portfolio",
};

const DESIGN_STYLE_ALIASES: Record<string, DesignStyle> = {
  minimal: "minimal",
  minimalist: "minimal",
  clean: "minimal",
  simple: "minimal",
  미니멀: "minimal",
  business: "business",
  corporate: "business",
  비즈니스: "business",
  tech: "tech",
  technology: "tech",
  dark: "tech",
  futuristic: "tech",
  테크: "tech",
  portfolio: "portfolio",
  creative: "portfolio",
  포트폴리오: "portfolio",
};

const VISUAL_TYPE_ALIASES: Record<string, VisualType> = {
  none: "none",
  empty: "none",
  없음: "none",
  "bullet-list": "bullet-list",
  bullet: "bullet-list",
  bullets: "bullet-list",
  list: "bullet-list",
  불릿: "bullet-list",
  "numbered-list": "numbered-list",
  numbered: "numbered-list",
  number: "numbered-list",
  ordered: "numbered-list",
  번호: "numbered-list",
  table: "table",
  grid: "table",
  표: "table",
  "card-grid": "card-grid",
  cards: "card-grid",
  card: "card-grid",
  gridcards: "card-grid",
  카드: "card-grid",
  timeline: "timeline",
  flow: "timeline",
  process: "timeline",
  roadmap: "timeline",
  타임라인: "timeline",
  "stats-block": "stats-block",
  stats: "stats-block",
  stat: "stats-block",
  statistics: "stats-block",
  metrics: "stats-block",
  kpi: "stats-block",
  chart: "stats-block",
  graph: "stats-block",
  통계: "stats-block",
  "quote-block": "quote-block",
  quote: "quote-block",
  citation: "quote-block",
  인용: "quote-block",
  "two-column": "two-column",
  twocolumn: "two-column",
  columns: "two-column",
  split: "two-column",
  "2column": "two-column",
  "2-column": "two-column",
  "두단": "two-column",
  divider: "divider",
  separator: "divider",
  line: "divider",
  구분선: "divider",
};

function normalizeKey(value: string): string {
  return value.trim().toLowerCase().replace(/[\s_]+/g, "-");
}

function pickEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  aliases: Record<string, T>,
  fallback?: T
): T | undefined {
  if (typeof value !== "string" || !value.trim()) return fallback;

  const key = normalizeKey(value);
  if ((allowed as readonly string[]).includes(key)) return key as T;
  if (aliases[key]) return aliases[key];

  for (const [alias, mapped] of Object.entries(aliases)) {
    if (alias.length >= 4 && (key.startsWith(alias) || alias.startsWith(key))) {
      return mapped;
    }
  }

  return fallback;
}

export function coerceTone(value: unknown, fallback?: ToneType): ToneType | undefined {
  return pickEnum(value, TONE_VALUES, TONE_ALIASES, fallback);
}

export function coerceDesignStyle(
  value: unknown,
  fallback?: DesignStyle
): DesignStyle | undefined {
  return pickEnum(value, DESIGN_STYLE_VALUES, DESIGN_STYLE_ALIASES, fallback);
}

export function coerceVisualType(
  value: unknown,
  fallback: VisualType = "none"
): VisualType {
  return pickEnum(value, VisualTypeSchema.options, VISUAL_TYPE_ALIASES, fallback) ?? fallback;
}

export function coerceSlideType(
  value: unknown,
  fallback?: z.infer<typeof SlideTypeSchema>
): z.infer<typeof SlideTypeSchema> | undefined {
  if (typeof value !== "string" || !value.trim()) return fallback;
  const key = normalizeKey(value);
  if ((SlideTypeSchema.options as readonly string[]).includes(key)) {
    return key as z.infer<typeof SlideTypeSchema>;
  }
  const slideAliases: Record<string, z.infer<typeof SlideTypeSchema>> = {
    intro: "title",
    cover: "title",
    opening: "title",
    end: "closing",
    conclusion: "closing",
    summary: "closing",
    outline: "agenda",
    toc: "agenda",
    sectionheader: "section",
    content: "content",
    body: "content",
    compare: "comparison",
    versus: "comparison",
    vs: "comparison",
    stat: "stats",
    statistics: "stats",
    quote: "quote",
    timeline: "timeline",
    twocolumn: "two-column",
  };
  return slideAliases[key] ?? fallback;
}

export function formatZodErrors(error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join(".") : "root";
    return `${path}: ${issue.message}`;
  });
}

export function normalizeSlideRaw(
  raw: Record<string, unknown>,
  existing?: SlideSpec
): Record<string, unknown> {
  const normalized = { ...raw };

  if (existing) {
    normalized.slideNumber ??= existing.slideNumber;
    normalized.slideType = coerceSlideType(normalized.slideType, existing.slideType);
    normalized.visualType = coerceVisualType(
      normalized.visualType,
      existing.visualType ?? "bullet-list"
    );
  } else {
    normalized.slideType = coerceSlideType(normalized.slideType, "content");
    normalized.visualType = coerceVisualType(normalized.visualType, "bullet-list");
  }

  if (typeof normalized.title === "string") {
    normalized.title = normalized.title.slice(0, 80);
  }
  if (typeof normalized.subtitle === "string") {
    normalized.subtitle = normalized.subtitle.slice(0, 120);
  }
  if (typeof normalized.keyMessage === "string") {
    normalized.keyMessage = normalized.keyMessage.slice(0, 200);
  }
  if (Array.isArray(normalized.bullets)) {
    normalized.bullets = normalized.bullets
      .filter((b): b is string => typeof b === "string")
      .slice(0, 4)
      .map((b) => b.slice(0, 150));
  }

  return normalized;
}

export function normalizeDeckRaw(
  raw: Record<string, unknown>,
  brief?: BriefInput
): Record<string, unknown> {
  const normalized = { ...raw };

  normalized.tone = coerceTone(normalized.tone, brief?.tone ?? "professional");
  normalized.designStyle = coerceDesignStyle(
    normalized.designStyle,
    brief?.designStyle ?? "business"
  );
  normalized.language = brief?.language ?? normalized.language ?? "ko";

  if (Array.isArray(normalized.slides)) {
    normalized.slides = normalized.slides.map((slide, idx) => {
      if (!slide || typeof slide !== "object" || Array.isArray(slide)) return slide;
      const slideObj = slide as Record<string, unknown>;
      slideObj.slideNumber = idx + 1;
      return normalizeSlideRaw(slideObj);
    });
  }

  return normalized;
}

export interface EditSlideResult {
  slide: SlideSpec;
  applied: boolean;
  validationErrors?: string[];
  designStyle?: DesignStyle;
}

export function parseEditedSlide(
  raw: Record<string, unknown>,
  existing: SlideSpec,
  slideNumber: number
): EditSlideResult {
  const designStyle = coerceDesignStyle(raw.designStyle);
  const slideRaw = normalizeSlideRaw(raw, existing);
  slideRaw.slideNumber = slideNumber;

  const parsed = SlideSpecSchema.safeParse(slideRaw);
  if (parsed.success) {
    return {
      slide: parsed.data as SlideSpec,
      applied: true,
      ...(designStyle ? { designStyle } : {}),
    };
  }

  return {
    slide: existing,
    applied: false,
    validationErrors: formatZodErrors(parsed.error),
  };
}

export function parseDeckRaw(
  raw: Record<string, unknown>,
  brief?: BriefInput
): { deck: DeckSpec; valid: boolean; validationErrors?: string[] } {
  const normalized = normalizeDeckRaw(raw, brief);
  normalized.generatedAt = new Date().toISOString();
  const parsed = DeckSpecSchema.safeParse(normalized);
  if (parsed.success) {
    return { deck: parsed.data as DeckSpec, valid: true };
  }
  return {
    deck: normalized as unknown as DeckSpec,
    valid: false,
    validationErrors: formatZodErrors(parsed.error),
  };
}
