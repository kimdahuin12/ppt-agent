import type { ReferenceStyleProfile } from "@/types/deck";

function hexFromMeta(content: string): string | null {
  const match = content.match(/#?([A-Fa-f0-9]{6})/);
  return match?.[1]?.toUpperCase() ?? null;
}

function luminance(hex: string): number {
  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function buildProfile(
  base: Omit<ReferenceStyleProfile, "summary">,
  extra: string
): ReferenceStyleProfile {
  const darkLabel = base.colors.isDark ? "다크" : "라이트";
  return {
    ...base,
    summary: [
      `웹 페이지 참조 (HTML 분석): ${darkLabel} 톤`,
      `배경:#${base.colors.background}, 강조:#${base.colors.primary}`,
      extra,
    ]
      .filter(Boolean)
      .join(". "),
  };
}

export async function extractStyleFromHtml(url: string): Promise<ReferenceStyleProfile> {
  const response = await fetch(url, {
    headers: { "User-Agent": "PPT-Agent/1.0 (style-reference)" },
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error(`페이지를 불러올 수 없습니다 (${response.status})`);
  }

  const html = await response.text();
  const title = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim() ?? "Web Reference";

  const themeColor =
    html.match(/<meta[^>]+name=["']theme-color["'][^>]+content=["']([^"']+)["']/i)?.[1] ??
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']theme-color["']/i)?.[1];

  const ogColor =
    html.match(/<meta[^>]+property=["']og:color["'][^>]+content=["']([^"']+)["']/i)?.[1];

  const primary = hexFromMeta(themeColor ?? ogColor ?? "") ?? "4472C4";
  const bgMatch = html.match(/background(?:-color)?:\s*#([A-Fa-f0-9]{6})/i);
  const background = bgMatch?.[1]?.toUpperCase() ?? (luminance(primary) < 0.5 ? "FFFFFF" : "0D1117");
  const isDark = luminance(background) < 0.4;

  const hasHero = /hero|banner|jumbotron|landing/i.test(html);
  const hasGrid = /grid|card|feature/i.test(html);
  const layoutPatterns: string[] = [];
  if (hasHero) layoutPatterns.push("full-bleed-title");
  if (hasGrid) layoutPatterns.push("multi-block");
  if (html.includes("<table")) layoutPatterns.push("table-layout");

  const base: Omit<ReferenceStyleProfile, "summary"> = {
    slideCount: 8,
    slideStructure: ["title", "agenda", "section", "content", "stats", "content", "timeline", "closing"],
    colors: {
      background,
      primary,
      accent: isDark ? "00D4FF" : "ED7D31",
      text: isDark ? "E6EDF3" : "1A1A2E",
      surface: isDark ? "161B22" : "F8F9FA",
      isDark,
    },
    fonts: { title: "Pretendard", body: "Pretendard" },
    layoutPatterns: layoutPatterns.length > 0 ? layoutPatterns : ["accent-bar", "bullet-list"],
  };

  return buildProfile(base, `페이지 제목: ${title}`);
}
