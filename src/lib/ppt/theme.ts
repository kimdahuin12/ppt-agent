import type { DesignStyle } from "@/types/deck";
import type { ReferenceStyleProfile } from "@/types/deck";

export interface ThemeColors {
  background: string;
  primary: string;
  secondary: string;
  accent: string;
  text: string;
  textLight: string;
  textMuted: string;
  surface: string;
  border: string;
  slideNumColor: string;
}

export interface ThemeFont {
  title: string;
  body: string;
}

export interface Theme {
  colors: ThemeColors;
  font: ThemeFont;
  titleFontSize: number;
  bodyFontSize: number;
  slideNumFontSize: number;
}

const themes: Record<DesignStyle, Theme> = {
  minimal: {
    colors: {
      background: "FFFFFF",
      primary: "1A1A2E",
      secondary: "16213E",
      accent: "0F3460",
      text: "1A1A2E",
      textLight: "FFFFFF",
      textMuted: "666666",
      surface: "F8F9FA",
      border: "E0E0E0",
      slideNumColor: "999999",
    },
    font: { title: "Pretendard", body: "Pretendard" },
    titleFontSize: 36,
    bodyFontSize: 18,
    slideNumFontSize: 10,
  },
  business: {
    colors: {
      background: "FFFFFF",
      primary: "003087",
      secondary: "0050A0",
      accent: "E8A000",
      text: "1E1E1E",
      textLight: "FFFFFF",
      textMuted: "555555",
      surface: "EEF2FF",
      border: "C5CAE9",
      slideNumColor: "888888",
    },
    font: { title: "Pretendard", body: "Pretendard" },
    titleFontSize: 34,
    bodyFontSize: 18,
    slideNumFontSize: 10,
  },
  tech: {
    colors: {
      background: "0D1117",
      primary: "00D4FF",
      secondary: "7C3AED",
      accent: "10B981",
      text: "E6EDF3",
      textLight: "FFFFFF",
      textMuted: "8B949E",
      surface: "161B22",
      border: "30363D",
      slideNumColor: "8B949E",
    },
    font: { title: "Pretendard", body: "Pretendard" },
    titleFontSize: 36,
    bodyFontSize: 18,
    slideNumFontSize: 10,
  },
  portfolio: {
    colors: {
      background: "FAFAFA",
      primary: "2D3436",
      secondary: "636E72",
      accent: "FD79A8",
      text: "2D3436",
      textLight: "FFFFFF",
      textMuted: "636E72",
      surface: "DFE6E9",
      border: "B2BEC3",
      slideNumColor: "636E72",
    },
    font: { title: "Pretendard", body: "Pretendard" },
    titleFontSize: 38,
    bodyFontSize: 19,
    slideNumFontSize: 10,
  },
};

export function getTheme(
  style: DesignStyle,
  referenceStyle?: ReferenceStyleProfile
): Theme {
  const base = themes[style] ?? themes.minimal;
  if (!referenceStyle) return base;
  return applyReferenceStyle(base, referenceStyle);
}

export function applyReferenceStyle(
  base: Theme,
  ref: ReferenceStyleProfile
): Theme {
  const { colors: c, fonts } = ref;
  return {
    ...base,
    colors: {
      ...base.colors,
      background: c.background,
      primary: c.primary,
      accent: c.accent,
      text: c.text,
      textLight: c.isDark ? c.text : "FFFFFF",
      textMuted: c.isDark ? "8B949E" : "666666",
      surface: c.surface,
      secondary: c.primary,
      border: c.isDark ? "30363D" : "E0E0E0",
      slideNumColor: c.isDark ? "8B949E" : "999999",
    },
    font: {
      title: fonts.title || base.font.title,
      body: fonts.body || base.font.body,
    },
  };
}

export function isDarkTheme(
  designStyle: DesignStyle,
  referenceStyle?: ReferenceStyleProfile
): boolean {
  if (referenceStyle) return referenceStyle.colors.isDark;
  return designStyle === "tech";
}

export function hexToRgb(hex: string): string {
  return hex.startsWith("#") ? hex.slice(1) : hex;
}
