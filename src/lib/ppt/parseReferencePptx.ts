import JSZip from "jszip";
import type { ReferenceStyleProfile } from "@/types/deck";

function extractColor(xml: string, tag: string): string | null {
  const re = new RegExp(`<a:${tag}[^>]*>[\\s\\S]*?<a:srgbClr val="([A-Fa-f0-9]{6})"`, "i");
  const match = xml.match(re);
  return match?.[1]?.toUpperCase() ?? null;
}

function extractFont(xml: string, script: "latin" | "ea"): string | null {
  const re = new RegExp(
    `<a:${script}[^>]*>[\\s\\S]*?<a:latin typeface="([^"]+)"`,
    "i"
  );
  const match = xml.match(re);
  return match?.[1] ?? null;
}

function luminance(hex: string): number {
  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function inferSlideType(slideXml: string, index: number, total: number): string {
  const textMatches = slideXml.match(/<a:t>([^<]*)<\/a:t>/g) ?? [];
  const texts = textMatches.map((t) => t.replace(/<\/?a:t>/g, "").trim()).filter(Boolean);
  const bulletCount = (slideXml.match(/<a:buChar/g) ?? []).length;
  const hasChart = slideXml.includes("<c:chart");
  const hasTable = slideXml.includes("<a:tbl");

  if (index === 0) return "title";
  if (index === total - 1) return "closing";
  if (texts.some((t) => /목차|agenda|outline/i.test(t))) return "agenda";
  if (hasChart || (slideXml.match(/<a:t>\d+/g)?.length ?? 0) >= 2) return "stats";
  if (hasTable) return "comparison";
  if (bulletCount >= 2 && texts.length >= 4) return "two-column";
  if (texts.length <= 2 && texts.some((t) => t.length > 40)) return "quote";
  if (texts.some((t) => /^\d+\./.test(t) || /step|단계|phase/i.test(t))) return "timeline";
  if (texts.length <= 3 && bulletCount === 0) return "section";
  return "content";
}

function detectLayoutPatterns(slideXmls: string[]): string[] {
  const patterns = new Set<string>();

  for (const xml of slideXmls) {
    if (xml.includes("p:sp") && xml.match(/<a:off x="0" y="0"/)) {
      patterns.add("full-bleed-background");
    }
    if (xml.includes("<p:pic")) patterns.add("image-heavy");
    if ((xml.match(/<a:buChar/g) ?? []).length > 0) patterns.add("bullet-list");
    if (xml.includes("<a:tbl")) patterns.add("table-layout");
    const shapeCount = (xml.match(/<p:sp/g) ?? []).length;
    if (shapeCount >= 4) patterns.add("multi-block");
    if (xml.match(/<a:solidFill>[\s\S]*?<a:srgbClr val="([A-Fa-f0-9]{6})"/)?.[1]) {
      patterns.add("accent-bar");
    }
  }

  return Array.from(patterns);
}

function buildSummary(profile: Omit<ReferenceStyleProfile, "summary">): string {
  const darkLabel = profile.colors.isDark ? "다크" : "라이트";
  return [
    `참조 PPT: ${profile.slideCount}장, ${darkLabel} 테마`,
    `주요 색상 - 배경:#${profile.colors.background}, 강조:#${profile.colors.primary}, 액센트:#${profile.colors.accent}`,
    `폰트 - 제목:${profile.fonts.title}, 본문:${profile.fonts.body}`,
    `슬라이드 구조: ${profile.slideStructure.join(" → ")}`,
    profile.layoutPatterns.length > 0
      ? `레이아웃 패턴: ${profile.layoutPatterns.join(", ")}`
      : "",
  ]
    .filter(Boolean)
    .join(". ");
}

export async function parseReferencePptx(buffer: ArrayBuffer): Promise<ReferenceStyleProfile> {
  const zip = await JSZip.loadAsync(buffer);

  let themeXml = "";
  const themeFile = zip.file(/ppt\/theme\/theme1\.xml$/i)?.[0];
  if (themeFile) {
    themeXml = await themeFile.async("string");
  }

  const dk1 = extractColor(themeXml, "dk1") ?? "1A1A2E";
  const lt1 = extractColor(themeXml, "lt1") ?? "FFFFFF";
  const dk2 = extractColor(themeXml, "dk2") ?? "333333";
  const lt2 = extractColor(themeXml, "lt2") ?? "F5F5F5";
  const accent1 = extractColor(themeXml, "accent1") ?? "4472C4";
  const accent2 = extractColor(themeXml, "accent2") ?? "ED7D31";

  let fontXml = "";
  const fontFile = zip.file(/ppt\/theme\/theme1\.xml$/i)?.[0];
  if (fontFile) {
    fontXml = themeXml;
  }
  const titleFont =
    extractFont(fontXml, "latin") ?? extractFont(fontXml, "ea") ?? "Pretendard";
  const bodyFont = titleFont;

  const slideFiles = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const numA = parseInt(a.match(/slide(\d+)/i)?.[1] ?? "0", 10);
      const numB = parseInt(b.match(/slide(\d+)/i)?.[1] ?? "0", 10);
      return numA - numB;
    });

  const slideXmls: string[] = [];
  for (const path of slideFiles) {
    const file = zip.file(path);
    if (file) slideXmls.push(await file.async("string"));
  }

  const slideCount = slideXmls.length || 1;
  const slideStructure = slideXmls.map((xml, i) =>
    inferSlideType(xml, i, slideCount)
  );

  // 첫 슬라이드 배경색으로 다크/라이트 판단
  let bgColor = lt1;
  const firstSlideBg = slideXmls[0]?.match(
    /<p:bg>[\s\S]*?<a:srgbClr val="([A-Fa-f0-9]{6})"/i
  )?.[1];
  if (firstSlideBg) {
    bgColor = firstSlideBg.toUpperCase();
  } else if (luminance(lt1) < luminance(dk1)) {
    bgColor = dk1;
  }

  const isDark = luminance(bgColor) < 0.4;
  const textColor = isDark ? lt1 : dk1;
  const primaryColor = accent1;
  const surfaceColor = isDark ? dk2 : lt2;

  const layoutPatterns = detectLayoutPatterns(slideXmls);

  const base: Omit<ReferenceStyleProfile, "summary"> = {
    slideCount,
    slideStructure: slideStructure.length > 0 ? slideStructure : ["title", "content", "closing"],
    colors: {
      background: bgColor,
      primary: primaryColor,
      accent: accent2,
      text: textColor,
      surface: surfaceColor,
      isDark,
    },
    fonts: { title: titleFont, body: bodyFont },
    layoutPatterns,
  };

  return { ...base, summary: buildSummary(base) };
}
