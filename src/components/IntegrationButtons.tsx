"use client";

import { useState } from "react";

type ProviderId = "google-slides" | "canva";

interface OAuthStartResponse {
  provider: ProviderId;
  label: string;
  demoMode: boolean;
  connected: boolean;
  authUrl?: string;
  message: string;
}

const PROVIDERS: Array<{ id: ProviderId; label: string; endpoint: string }> = [
  {
    id: "google-slides",
    label: "Google Slides",
    endpoint: "/api/oauth/google-slides",
  },
  {
    id: "canva",
    label: "Canva",
    endpoint: "/api/oauth/canva",
  },
];

export default function IntegrationButtons() {
  const [loadingProvider, setLoadingProvider] = useState<ProviderId | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleConnect(provider: (typeof PROVIDERS)[number]) {
    setLoadingProvider(provider.id);
    setMessage(null);
    setError(null);

    try {
      const response = await fetch(provider.endpoint, { method: "POST" });
      const data = (await response.json()) as OAuthStartResponse & { error?: string };
      if (!response.ok) throw new Error(data.error ?? "OAuth 연결을 시작할 수 없습니다.");

      if (data.authUrl) {
        window.open(data.authUrl, "_blank", "noopener,noreferrer");
      }
      setMessage(data.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "OAuth 연결 중 오류가 발생했습니다.");
    } finally {
      setLoadingProvider(null);
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-500">
        생성한 덱을 외부 도구로 보낼 준비를 합니다. OAuth 키가 없으면 mock 연결로 동작합니다.
      </p>
      <div className="grid grid-cols-1 gap-2">
        {PROVIDERS.map((provider) => {
          const isLoading = loadingProvider === provider.id;
          return (
            <button
              key={provider.id}
              type="button"
              onClick={() => handleConnect(provider)}
              disabled={Boolean(loadingProvider)}
              className={`rounded-lg border px-3 py-2.5 text-left text-sm transition ${
                isLoading
                  ? "border-slate-700 bg-slate-800 text-slate-500"
                  : "border-slate-700 bg-slate-800/60 text-slate-200 hover:border-cyan-500/50 hover:bg-slate-800"
              }`}
            >
              <span className="font-semibold">
                {isLoading ? "연결 준비 중..." : `${provider.label} 연결`}
              </span>
              <span className="mt-0.5 block text-xs text-slate-500">
                OAuth 인증 URL 또는 mock 연결 상태 확인
              </span>
            </button>
          );
        })}
      </div>

      {message && (
        <p className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
          {message}
        </p>
      )}
      {error && (
        <p className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

