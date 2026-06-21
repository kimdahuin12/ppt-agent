import type { LLMProviderName, ReferenceStyleProfile } from "@/types/deck";
import { extractColorsFromImage } from "./extractStyleFromImage";
import { extractStyleFromHtml } from "./extractStyleFromHtml";
import { describeVisualStyle } from "./describeVisualStyle";

async function takeScreenshot(url: string): Promise<Buffer> {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 720 },
    });
    await page.goto(url, { waitUntil: "networkidle", timeout: 30000 });
    const screenshot = await page.screenshot({ type: "png", fullPage: false });
    return Buffer.from(screenshot);
  } finally {
    await browser.close();
  }
}

export async function capturePageReference(
  url: string,
  options?: { apiKey?: string; llmProvider?: LLMProviderName }
): Promise<ReferenceStyleProfile> {
  let screenshot: Buffer | null = null;
  let captureError: string | null = null;

  try {
    screenshot = await takeScreenshot(url);
  } catch (err) {
    captureError =
      err instanceof Error ? err.message : "스크린샷 캡처에 실패했습니다.";
  }

  if (!screenshot) {
    const htmlProfile = await extractStyleFromHtml(url);
    return {
      ...htmlProfile,
      summary: `${htmlProfile.summary}. (스크린샷 폴백: ${captureError ?? "브라우저 미설치"})`,
    };
  }

  const colors = await extractColorsFromImage(screenshot);
  const screenshotBase64 = screenshot.toString("base64");
  const visualDescription = await describeVisualStyle(screenshotBase64, options);

  const layoutPatterns = ["full-bleed-title", "accent-bar"];
  if (colors.isDark) layoutPatterns.push("multi-block");

  const base: Omit<ReferenceStyleProfile, "summary"> = {
    slideCount: 8,
    slideStructure: ["title", "agenda", "section", "content", "stats", "two-column", "timeline", "closing"],
    colors,
    fonts: { title: "Pretendard", body: "Pretendard" },
    layoutPatterns,
  };

  const darkLabel = colors.isDark ? "다크" : "라이트";
  const summary = [
    `URL 캡처 참조: ${darkLabel} 톤`,
    `배경:#${colors.background}, 강조:#${colors.primary}, 액센트:#${colors.accent}`,
    visualDescription ?? "스크린샷 기반 색상·레이아웃 매칭",
  ].join(". ");

  return { ...base, summary };
}
