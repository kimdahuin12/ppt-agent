import { z } from "zod";

export const SlideTypeSchema = z.enum([
  "title",
  "agenda",
  "section",
  "content",
  "two-column",
  "quote",
  "stats",
  "comparison",
  "timeline",
  "closing",
]);

export const VisualTypeSchema = z.enum([
  "none",
  "bullet-list",
  "numbered-list",
  "table",
  "card-grid",
  "timeline",
  "stats-block",
  "quote-block",
  "two-column",
  "divider",
]);

export const SlideSpecSchema = z.object({
  slideNumber: z.number().int().positive(),
  slideType: SlideTypeSchema,
  title: z.string().min(1).max(80),
  subtitle: z.string().max(120).optional(),
  keyMessage: z.string().min(1).max(200),
  bullets: z.array(z.string().max(150)).max(4).optional(),
  visualType: VisualTypeSchema,
  speakerNote: z.string().max(500).optional(),
  layoutHint: z.string().max(100).optional(),
  tableData: z
    .object({
      headers: z.array(z.string()),
      rows: z.array(z.array(z.string())),
    })
    .optional(),
  stats: z
    .array(
      z.object({
        label: z.string(),
        value: z.string(),
        description: z.string().optional(),
      })
    )
    .optional(),
});

export const CritiqueIssueSchema = z.object({
  severity: z.enum(["high", "medium", "low"]),
  slideNumber: z.number().int().positive().optional(),
  description: z.string().min(1).max(240),
  suggestion: z.string().min(1).max(240),
});

export const SlideCritiqueResultSchema = z.object({
  slideNumber: z.number().int().positive(),
  score: z.number().int().min(0).max(100),
  grade: z.enum(["A", "B", "C", "D", "F"]),
  summary: z.string().min(1).max(320),
  passed: z.boolean(),
  checks: z.object({
    instructionAlignment: z.number().int().min(0).max(100),
    clarity: z.number().int().min(0).max(100),
    informationDensity: z.number().int().min(0).max(100),
    toneConsistency: z.number().int().min(0).max(100),
  }),
  issues: z.array(CritiqueIssueSchema).max(3),
  suggestions: z.array(z.string().min(1).max(160)).max(3),
});

export const DeckSpecSchema = z.object({
  title: z.string().min(1).max(100),
  purpose: z.string().min(1),
  targetAudience: z.string().min(1),
  tone: z.enum(["professional", "friendly", "interview", "investment", "portfolio"]),
  designStyle: z.enum(["minimal", "business", "tech", "portfolio"]),
  language: z.enum(["ko", "en"]),
  totalSlides: z.number().int().positive().max(30),
  slides: z.array(SlideSpecSchema),
  generatedAt: z.string(),
});

export type DeckSpecSchemaType = z.infer<typeof DeckSpecSchema>;
export type SlideSpecSchemaType = z.infer<typeof SlideSpecSchema>;
export type SlideCritiqueResultSchemaType = z.infer<typeof SlideCritiqueResultSchema>;
