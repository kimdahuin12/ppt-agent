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

/** 참조 PPT에서 추출한 스타일 프로필 */
export interface ReferenceStyleProfile {
  slideCount: number;
  slideStructure: string[];
  colors: {
    background: string;
    primary: string;
    accent: string;
    text: string;
    surface: string;
    isDark: boolean;
  };
  fonts: {
    title: string;
    body: string;
  };
  layoutPatterns: string[];
  /** LLM 프롬프트용 요약 설명 */
  summary: string;
}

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
  /** 참조 PPT에서 추출한 커스텀 테마 (있을 경우 렌더링에 우선 적용) */
  referenceStyle?: ReferenceStyleProfile;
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

export interface SlideCritiqueResult {
  slideNumber: number;
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
  summary: string;
  passed: boolean;
  checks: {
    instructionAlignment: number;
    clarity: number;
    informationDensity: number;
    toneConsistency: number;
  };
  issues: CritiqueIssue[];
  suggestions: string[];
}

export interface ReferenceMediaFile {
  name: string;
  mimeType: string;
  base64: string;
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
  /** 참조 PPT 스타일 매칭 활성화 */
  useReferenceStyle?: boolean;
  /** 참조 PPT 다운로드 URL (.pptx 직접 링크) */
  referencePptUrl?: string;
  /** 참조 PPT 파일 (base64, 클라이언트 업로드) */
  referencePptBase64?: string;
  /** 참조 PDF/이미지 시퀀스 파일 */
  referenceMediaFiles?: ReferenceMediaFile[];
  /** 서버에서 파싱 후 채워지는 스타일 프로필 */
  referenceStyle?: ReferenceStyleProfile;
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
