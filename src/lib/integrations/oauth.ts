import { randomBytes } from "crypto";

export type OAuthProviderId = "google-slides" | "canva";

interface ProviderConfig {
  id: OAuthProviderId;
  label: string;
  envPrefix: "GOOGLE" | "CANVA";
  authBaseUrl: string;
  scopes: string[];
}

const PROVIDERS: Record<OAuthProviderId, ProviderConfig> = {
  "google-slides": {
    id: "google-slides",
    label: "Google Slides",
    envPrefix: "GOOGLE",
    authBaseUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    scopes: [
      "https://www.googleapis.com/auth/presentations",
      "https://www.googleapis.com/auth/drive.file",
    ],
  },
  canva: {
    id: "canva",
    label: "Canva",
    envPrefix: "CANVA",
    authBaseUrl: "https://www.canva.com/api/oauth/authorize",
    scopes: ["design:content:read", "design:content:write"],
  },
};

export interface OAuthStartResult {
  provider: OAuthProviderId;
  label: string;
  demoMode: boolean;
  connected: boolean;
  authUrl?: string;
  message: string;
}

function getEnv(name: string): string | undefined {
  return process.env[name]?.trim() || undefined;
}

export function startOAuth(providerId: OAuthProviderId): OAuthStartResult {
  const provider = PROVIDERS[providerId];
  const clientId = getEnv(`${provider.envPrefix}_CLIENT_ID`);
  const redirectUri = getEnv(`${provider.envPrefix}_REDIRECT_URI`);

  if (!clientId || !redirectUri) {
    return {
      provider: provider.id,
      label: provider.label,
      demoMode: true,
      connected: true,
      message: `${provider.label} OAuth 환경변수가 없어 mock 연결로 처리했습니다.`,
    };
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: provider.scopes.join(" "),
    state: randomBytes(16).toString("hex"),
  });

  if (provider.id === "google-slides") {
    params.set("access_type", "offline");
    params.set("prompt", "consent");
  }

  return {
    provider: provider.id,
    label: provider.label,
    demoMode: false,
    connected: false,
    authUrl: `${provider.authBaseUrl}?${params.toString()}`,
    message: `${provider.label} OAuth 인증 URL을 생성했습니다.`,
  };
}

