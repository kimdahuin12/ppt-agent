import type { ReferenceStyleProfile } from "@/types/deck";

export const BRAND_KIT_STORAGE_KEY = "ppt-agent-brand-kits";

export interface BrandKit {
  id: string;
  companyName: string;
  referenceStyle: ReferenceStyleProfile;
  createdAt: string;
  updatedAt: string;
}

function canUseStorage(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return Boolean(window.localStorage);
  } catch {
    return false;
  }
}

export function loadBrandKits(): BrandKit[] {
  if (!canUseStorage()) return [];

  try {
    const raw = localStorage.getItem(BRAND_KIT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as BrandKit[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveBrandKit(
  companyName: string,
  referenceStyle: ReferenceStyleProfile
): BrandKit[] {
  const kits = loadBrandKits();
  const now = new Date().toISOString();
  const normalizedName = companyName.trim();
  const existingIndex = kits.findIndex(
    (kit) => kit.companyName.toLowerCase() === normalizedName.toLowerCase()
  );

  const nextKit: BrandKit = {
    id: existingIndex >= 0 ? kits[existingIndex].id : `brand-${Date.now()}`,
    companyName: normalizedName,
    referenceStyle,
    createdAt: existingIndex >= 0 ? kits[existingIndex].createdAt : now,
    updatedAt: now,
  };

  const next =
    existingIndex >= 0
      ? kits.map((kit, index) => (index === existingIndex ? nextKit : kit))
      : [nextKit, ...kits];

  localStorage.setItem(BRAND_KIT_STORAGE_KEY, JSON.stringify(next.slice(0, 20)));
  return next.slice(0, 20);
}

export function deleteBrandKit(id: string): BrandKit[] {
  const next = loadBrandKits().filter((kit) => kit.id !== id);
  if (canUseStorage()) {
    localStorage.setItem(BRAND_KIT_STORAGE_KEY, JSON.stringify(next));
  }
  return next;
}

