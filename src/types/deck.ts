export type SlideType =
  | "title"
  | "agenda"
  | "section"
  | "content"
  | "two-column"
  | "quote"
  | "stats"
  | "comparison"
  | "timeline"
  | "closing";

export type VisualType =
  | "none"
  | "bullet-list"
  | "numbered-list"
  | "table"
  | "card-grid"
  | "timeline"
  | "stats-block"
  | "quote-block"
  | "two-column"
  | "divider";

export type ToneType =
  | "professional"
  | "friendly"
  | "interview"
  | "investment"
  | "portfolio";

export type DesignStyle =
  | "minimal"
  | "business"
  | "tech"
  | "portfolio";

export type OutputLanguage = "ko" | "en";

export interface SlideSpec {
  slideNumber: number;
  slideType: SlideType;
  title: string;
  subtitle?: string;
  keyMessage: string;
  bullets?: string[];
  visualType: VisualType;
  speakerNote?: string;
  layoutHint?: string;
  tableData?: {
    headers: string[];
    rows: string[][];
  };
  stats?: Array<{ label: string; value: string; description?: string }>;
}

export interface DeckSpec {
  title: string;
  purpose: string;
  targetAudience: string;
  tone: ToneType;
  designStyle: DesignStyle;
  language: OutputLanguage;
  totalSlides: number;
  slides: SlideSpec[];
  generatedAt: string;
}

export interface CritiqueResult {
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
  issues: CritiqueIssue[];
  fixInstructions: string[];
  summary: string;
  passed: boolean;
  checks: {
    topicRelevance: number;
    flowQuality: number;
    informationDensity: number;
    uniqueness: number;
    titleClarity: number;
    audienceAlignment: number;
    hasConclusion: boolean;
  };
}

export interface CritiqueIssue {
  severity: "high" | "medium" | "low";
  slideNumber?: number;
  description: string;
  suggestion: string;
}

export interface BriefInput {
  topic: string;
  purpose: string;
  audience: string;
  slideCount: number;
  includeContent: string;
  excludeContent?: string;
  tone: ToneType;
  designStyle: DesignStyle;
  language: OutputLanguage;
  apiKey?: string;
}

export interface BriefAnalysis {
  coreMessage: string;
  keyPoints: string[];
  suggestedOutline: string[];
  presentationGoal: string;
  audienceInsight: string;
}

export interface GenerationResult {
  deckSpec: DeckSpec;
  critique: CritiqueResult;
  iterations: number;
  demoMode: boolean;
  brief: BriefInput;
  analysis: BriefAnalysis;
}

export interface GenerationStatus {
  step:
    | "idle"
    | "analyzing"
    | "generating"
    | "critiquing"
    | "revising"
    | "rendering"
    | "done"
    | "error";
  message: string;
  progress: number;
  iteration?: number;
  score?: number;
}
