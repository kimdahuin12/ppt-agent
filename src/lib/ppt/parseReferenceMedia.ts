import type { ReferenceMediaFile, ReferenceStyleProfile } from "@/types/deck";
import { extractColorsFromImage } from "./extractStyleFromImage";

const MAX_MEDIA_FILES = 8;

function decodeBase64(base64: string): Buffer {
  return Buffer.from(base64.replace(/^data:[^;]+;base64,/, ""), "base64");
}

function defaultDocumentColors(): ReferenceStyleProfile["colors"] {
  return {
    background: "FFFFFF",
    primary: "2563EB",
    accent: "F97316",
    text: "111827",
    surface: "F8FAFC",
    isDark: false,
  };
}

function buildProfile(
  files: ReferenceMediaFile[],
  colors: ReferenceStyleProfile["colors"],
  sourceLabel: string,
  layoutPatterns: string[]
): ReferenceStyleProfile {
  const fileNames = files.map((file) => file.name).slice(0, 4).join(", ");
  const darkLabel = colors.isDark ? "다크" : "라이트";

  return {
    slideCount: Math.max(4, Math.min(files.length || 1, MAX_MEDIA_FILES)),
    slideStructure: [
      "title",
      "agenda",
      "section",
      "content",
      "stats",
      "two-column",
      "timeline",
      "closing",
    ],
    colors,
    fonts: { title: "Pretendard", body: "Pretendard" },
    layoutPatterns,
    summary: [
      `${sourceLabel} 참조: ${darkLabel} 톤`,
      `배경:#${colors.background}, 강조:#${colors.primary}, 액센트:#${colors.accent}`,
      `참조 파일: ${fileNames}${files.length > 4 ? ` 외 ${files.length - 4}개` : ""}`,
    ].join(". "),
  };
}

export async function parseReferenceMedia(
  files: ReferenceMediaFile[]
): Promise<ReferenceStyleProfile> {
  const safeFiles = files.slice(0, MAX_MEDIA_FILES);
  if (safeFiles.length === 0) {
    throw new Error("참조 PDF 또는 이미지 파일을 제공해주세요.");
  }

  const imageFiles = safeFiles.filter((file) => file.mimeType.startsWith("image/"));
  if (imageFiles.length > 0) {
    for (const file of imageFiles) {
      try {
        const colors = await extractColorsFromImage(decodeBase64(file.base64));
        return buildProfile(
          safeFiles,
          colors,
          imageFiles.length > 1 ? "이미지 시퀀스" : "이미지",
          imageFiles.length > 1
            ? ["image-sequence", "visual-grid", "full-bleed-title"]
            : ["image-reference", "full-bleed-title", "accent-bar"]
        );
      } catch {
        // Try the next image before falling back to a generic document profile.
      }
    }
  }

  return buildProfile(
    safeFiles,
    defaultDocumentColors(),
    safeFiles.some((file) => file.mimeType === "application/pdf") ? "PDF 문서" : "미디어",
    ["document-reference", "content-heavy", "section-divider"]
  );
}

