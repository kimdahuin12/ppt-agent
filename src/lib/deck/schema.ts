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
