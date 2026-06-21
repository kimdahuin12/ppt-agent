"use client";

import { useEffect, useState } from "react";
import type { ReferenceStyleProfile } from "@/types/deck";
import { deleteBrandKit, loadBrandKits, saveBrandKit, type BrandKit } from "@/lib/brandKits";

interface BrandKitPanelProps {
  deckTitle: string;
  referenceStyle?: ReferenceStyleProfile;
}

export default function BrandKitPanel({ deckTitle, referenceStyle }: BrandKitPanelProps) {
  const [companyName, setCompanyName] = useState("");
  const [kits, setKits] = useState<BrandKit[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setKits(loadBrandKits());
  }, []);

  function handleSave() {
    if (!referenceStyle) {
      setMessage("참조 스타일이 있는 덱에서만 브랜드 키트를 저장할 수 있습니다.");
      return;
    }

    const name = companyName.trim() || deckTitle.trim();
    if (!name) {
      setMessage("회사명 또는 브랜드명을 입력해주세요.");
      return;
    }

    setKits(saveBrandKit(name, referenceStyle));
    setCompanyName("");
    setMessage(`${name} 브랜드 키트를 저장했습니다.`);
  }

  function handleDelete(id: string) {
    setKits(deleteBrandKit(id));
    setMessage("브랜드 키트를 삭제했습니다.");
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-500">
        현재 참조 스타일을 회사별 프리셋으로 저장하고 다음 생성에서 재사용합니다.
      </p>
      <div className="flex gap-2">
        <input
          value={companyName}
          onChange={(event) => setCompanyName(event.target.value)}
          placeholder={deckTitle || "회사명"}
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder-slate-600 focus:border-cyan-400 focus:outline-none"
        />
        <button
          type="button"
          onClick={handleSave}
          disabled={!referenceStyle}
          className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
            referenceStyle
              ? "bg-cyan-600 text-white hover:bg-cyan-500"
              : "bg-slate-800 text-slate-600 cursor-not-allowed"
          }`}
        >
          저장
        </button>
      </div>

      {message && <p className="text-xs text-cyan-300">{message}</p>}

      <div className="space-y-2">
        {kits.length === 0 ? (
          <p className="rounded-lg bg-slate-800/50 px-3 py-2 text-xs text-slate-500">
            저장된 브랜드 키트가 없습니다.
          </p>
        ) : (
          kits.slice(0, 4).map((kit) => (
            <div
              key={kit.id}
              className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/50 px-3 py-2"
            >
              <div
                className="h-5 w-5 rounded-full border border-slate-600"
                style={{ background: `#${kit.referenceStyle.colors.primary}` }}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-slate-200">{kit.companyName}</p>
                <p className="truncate text-[11px] text-slate-500">
                  #{kit.referenceStyle.colors.primary} / #{kit.referenceStyle.colors.accent}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(kit.id)}
                className="text-[11px] text-slate-500 hover:text-red-300"
              >
                삭제
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

