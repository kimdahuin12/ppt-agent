import sharp from "sharp";

export interface ExtractedColors {
  background: string;
  primary: string;
  accent: string;
  text: string;
  surface: string;
  isDark: boolean;
}

function rgbToHex(r: number, g: number, b: number): string {
  return [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
}

function luminanceHex(hex: string): number {
  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export async function extractColorsFromImage(buffer: Buffer): Promise<ExtractedColors> {
  const { data, info } = await sharp(buffer)
    .resize(120, 68, { fit: "cover" })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const buckets = new Map<string, number>();

  for (let i = 0; i < data.length; i += info.channels) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const qr = Math.round(r / 32) * 32;
    const qg = Math.round(g / 32) * 32;
    const qb = Math.round(b / 32) * 32;
    const key = rgbToHex(qr, qg, qb);
    buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }

  const sorted = [...buckets.entries()].sort((a, b) => b[1] - a[1]);
  const background = sorted[0]?.[0] ?? "FFFFFF";
  const primary = sorted.find(([c]) => c !== background)?.[0] ?? "4472C4";
  const accent = sorted.find(([c]) => c !== background && c !== primary)?.[0] ?? "10B981";
  const isDark = luminanceHex(background) < 0.4;

  return {
    background,
    primary,
    accent,
    text: isDark ? "E6EDF3" : "1A1A2E",
    surface: isDark ? "161B22" : "F5F5F5",
    isDark,
  };
}
