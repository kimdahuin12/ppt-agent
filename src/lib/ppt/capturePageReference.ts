import { createHash } from "crypto";
import type { ReferenceStyleProfile } from "@/types/deck";
import { extractColorsFromImage } from "./extractStyleFromImage";
import { extractStyleFromHtml } from "./extractStyleFromHtml";
import { describeVisualStyle } from "./describeVisualStyle";

const CAPTURE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_CAPTURE_CACHE_ENTRIES = 100;

interface CaptureCacheEntry {
  profile: ReferenceStyleProfile;
  expiresAt: number;
  createdAt: number;
}

const captureCache = new Map<string, CaptureCacheEntry>();

function normalizeCacheUrl(url: string): string {
  const parsed = new URL(url.trim());
  parsed.hash = "";
  parsed.searchParams.sort();
  return parsed.toString();
}

function getCaptureCacheKey(url: string): string {
  return createHash("sha256").update(normalizeCacheUrl(url)).digest("hex");
}

function cloneProfile(profile: ReferenceStyleProfile): ReferenceStyleProfile {
  return JSON.parse(JSON.stringify(profile)) as ReferenceStyleProfile;
}

function pruneExpiredCaptureCache(now = Date.now()) {
  for (const [key, entry] of captureCache.entries()) {
    if (entry.expiresAt <= now) captureCache.delete(key);
  }
}

function trimCaptureCache() {
  if (captureCache.size <= MAX_CAPTURE_CACHE_ENTRIES) return;

  const entries = [...captureCache.entries()].sort(
    ([, a], [, b]) => a.createdAt - b.createdAt
  );
  for (const [key] of entries.slice(0, captureCache.size - MAX_CAPTURE_CACHE_ENTRIES)) {
    captureCache.delete(key);
  }
}

function getCachedCaptureProfile(cacheKey: string): ReferenceStyleProfile | null {
  const now = Date.now();
  const cached = captureCache.get(cacheKey);
  if (!cached) return null;
  if (cached.expiresAt <= now) {
    captureCache.delete(cacheKey);
    return null;
  }
  return cloneProfile(cached.profile);
}

function setCachedCaptureProfile(cacheKey: string, profile: ReferenceStyleProfile) {
  const now = Date.now();
  pruneExpiredCaptureCache(now);
  captureCache.set(cacheKey, {
    profile: cloneProfile(profile),
    createdAt: now,
    expiresAt: now + CAPTURE_CACHE_TTL_MS,
  });
  trimCaptureCache();
}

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
  apiKey?: string
): Promise<ReferenceStyleProfile> {
  const cacheKey = getCaptureCacheKey(url);
  const cached = getCachedCaptureProfile(cacheKey);
  if (cached) return cached;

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
    const profile = {
      ...htmlProfile,
      summary: `${htmlProfile.summary}. (스크린샷 폴백: ${captureError ?? "브라우저 미설치"})`,
    };
    setCachedCaptureProfile(cacheKey, profile);
    return profile;
  }

  const colors = await extractColorsFromImage(screenshot);
  const screenshotBase64 = screenshot.toString("base64");
  const visualDescription = await describeVisualStyle(screenshotBase64, apiKey);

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

  const profile = { ...base, summary };
  setCachedCaptureProfile(cacheKey, profile);
  return profile;
}
