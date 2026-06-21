# ⚡ PPT Agent

**AI가 기획·검증·수정까지 해주는 PPT 자동 제작기**

발표 주제, 목적, 대상 청중을 입력하면 AI가 자동으로 발표 구조를 설계하고 품질을 검증한 뒤, PowerPoint에서 바로 편집 가능한 `.pptx` 파일을 생성합니다.

---

## 프로젝트 소개

PPT Agent는 OpenAI GPT를 활용해 발표 기획안을 자동으로 만들고, 내부 검증 루프(Critique Loop)를 통해 품질을 보장하는 AI SaaS MVP입니다.

### 핵심 특징

- **진짜 PPTX**: 이미지가 아닌 PptxGenJS로 텍스트·도형·표 등 수정 가능한 요소 생성
- **AI 자기 검증**: 생성 → 검증 → 수정을 반복하는 자동 품질 루프
- **데모 모드**: API Key 없이도 샘플 데이터로 즉시 PPTX 다운로드
- **BYOK 지원**: 사용자가 직접 OpenAI API Key를 입력하거나 서버 환경변수 사용
- **교체 가능한 LLM**: `LLMProvider` 인터페이스로 OpenAI → Ollama 등 손쉽게 교체

---

## 실행 방법

### 사전 요구사항
- Node.js 18+
- npm 또는 pnpm

### 설치 및 실행

```bash
# 1. 레포지토리 클론 또는 폴더 이동
cd ppt-agent

# 2. 의존성 설치
npm install

# 3. 환경변수 설정 (선택)
cp .env.local.example .env.local
# .env.local에 OPENAI_API_KEY 입력 (없으면 데모 모드)

# 4. 개발 서버 실행
npm run dev
```

브라우저에서 `http://localhost:3000` 접속

### 프로덕션 빌드

```bash
npm run build
npm start
```

---

## 환경변수 설정

`.env.local` 파일을 생성하고 아래 내용을 입력합니다:

```env
# OpenAI API Key (선택 - 없으면 데모 모드)
OPENAI_API_KEY=sk-proj-your-key-here

# 사용할 GPT 모델 (기본값: gpt-4o-mini)
# OPENAI_MODEL=gpt-4o-mini

# AI 검증·수정 루프 최대 횟수 (기본값: 2, 최대: 3)
# MAX_REVISION_ITERATIONS=2

# Vercel/serverless URL 캡처 대안 (선택)
# SCREENSHOT_API_URL=https://your-screenshot-service.example.com/capture

# Google Slides OAuth (선택 - 없으면 mock 연결)
# GOOGLE_CLIENT_ID=your-google-client-id
# GOOGLE_REDIRECT_URI=https://your-app.example.com/api/oauth/google-slides/callback

# Canva OAuth (선택 - 없으면 mock 연결)
# CANVA_CLIENT_ID=your-canva-client-id
# CANVA_REDIRECT_URI=https://your-app.example.com/api/oauth/canva/callback

# 실시간 협업 WebSocket 서버 (선택 - 없으면 브라우저 mock 채널)
# NEXT_PUBLIC_COLLAB_WS_URL=wss://your-collab-server.example.com
```

| 변수 | 필수 | 설명 |
|------|------|------|
| `OPENAI_API_KEY` | 선택 | OpenAI API 키. 없으면 자동으로 데모 모드 |
| `OPENAI_MODEL` | 선택 | 사용할 모델 (기본: `gpt-4o-mini`) |
| `ENABLE_VISION_STYLE` | 선택 | URL 캡처 후 Vision 스타일 분석 (기본: API Key 있을 때 자동) |
| `SCREENSHOT_API_URL` | 선택 | Vercel 등 Playwright 실행이 어려운 환경에서 사용할 외부 Screenshot API |
| `GOOGLE_CLIENT_ID` | 선택 | Google Slides OAuth 인증 URL 생성용 Client ID |
| `GOOGLE_REDIRECT_URI` | 선택 | Google Slides OAuth Redirect URI |
| `CANVA_CLIENT_ID` | 선택 | Canva OAuth 인증 URL 생성용 Client ID |
| `CANVA_REDIRECT_URI` | 선택 | Canva OAuth Redirect URI |
| `NEXT_PUBLIC_COLLAB_WS_URL` | 선택 | 실시간 협업용 WebSocket 서버 URL. 없으면 BroadcastChannel mock 사용 |

### URL 참조 스타일 (Phase 1)

웹 URL을 참조로 입력하면 Playwright로 페이지를 캡처해 색상·레이아웃을 추출합니다.
참조 파일은 PPTX 단일 업로드뿐 아니라 PDF 또는 이미지 시퀀스 업로드도 지원합니다.

```bash
# 최초 1회 — Chromium 설치 (로컬 개발)
npx playwright install chromium
```

캡처 실패 시 HTML 메타(`theme-color` 등) 기반 폴백으로 동작합니다.

Vercel/serverless 배포에서는 Playwright 브라우저 실행이 제한될 수 있으므로
`SCREENSHOT_API_URL`을 설정해 외부 Screenshot API를 우선 사용하세요.
자세한 설정은 [`docs/vercel-screenshot-api.md`](docs/vercel-screenshot-api.md)를 참고하세요.

PDF/이미지 참조의 현재 구현 범위:

- PPTX: 기존 파서로 색상·구조 추출
- 이미지: 첫 번째 유효 이미지에서 dominant colors 추출, 이미지 시퀀스 레이아웃 힌트 생성
- PDF: 외부 PDF 렌더러 없이 문서형 mock 스타일 프로필 생성
- 파일 제한: PPTX 1개 또는 PDF/이미지 최대 8개, 총 15MB 이하

---

### Google Slides / Canva 연동 (Phase 5)

결과 페이지의 "외부 연동" 카드에서 Google Slides 또는 Canva 연결을 시작할 수 있습니다.
OAuth 환경변수가 설정되어 있으면 인증 URL을 새 탭으로 열고, 설정이 없으면 데모용 mock
연결 완료 상태를 반환합니다.

현재 구현 범위:

- `POST /api/oauth/google-slides`: Google OAuth 인증 URL 생성 또는 mock 연결
- `POST /api/oauth/canva`: Canva OAuth 인증 URL 생성 또는 mock 연결
- 실제 토큰 교환/파일 업로드는 각 서비스의 Client Secret과 callback URL 설정 후 확장

---

### 실시간 협업 (Phase 5)

결과 페이지의 "실시간 협업" 카드는 `NEXT_PUBLIC_COLLAB_WS_URL`이 설정되어 있으면
해당 WebSocket 서버에 연결해 `join`, `leave`, `deck-update` 이벤트를 주고받습니다.
환경변수가 없으면 브라우저 `BroadcastChannel` 기반 mock 모드로 동작해 같은 브라우저의
다른 탭 사이에서 협업 이벤트를 확인할 수 있습니다.

WebSocket 서버는 아래 형태의 JSON 이벤트를 처리하면 됩니다:

```json
{
  "type": "join",
  "userId": "user-abc123",
  "deckId": "2026-06-21T13:00:00.000Z",
  "deckTitle": "Deck title",
  "timestamp": 1782046800000
}
```

서버가 `userCount`를 포함한 presence 이벤트를 브로드캐스트하면 UI 참여자 수가 갱신됩니다.

---

### 브랜드 키트 저장 (Phase 5)

참조 PPT/URL/PDF/이미지로 생성된 덱은 결과 페이지의 "브랜드 키트" 카드에서
현재 `referenceStyle`을 회사별 프리셋으로 저장할 수 있습니다. 저장된 키트는 브라우저
localStorage에 보관되며, 새 PPT 생성 폼의 "저장된 브랜드 키트" 선택 상자에서 다시
적용할 수 있습니다.

저장 범위:

- 회사명
- 참조 색상 팔레트
- 참조 폰트 이름
- 레이아웃 패턴과 요약 설명

---

## 데모 모드 사용 방법

API Key 없이도 즉시 PPTX를 체험할 수 있습니다.

1. `/create` 페이지로 이동
2. API Key 입력 없이 발표 정보만 입력
3. "PPT 생성 시작" 클릭
4. 샘플 데이터를 기반으로 PPTX 자동 생성
5. PPTX 다운로드

> 데모 모드에서는 `mockProvider`가 실행되며, 실제 AI 호출 없이 약 3초만에 결과물이 생성됩니다.

---

## PPT 생성 파이프라인

```
[사용자 입력]
     ↓
A. analyzeBrief()        — 발표 목적·핵심 메시지·목차 분석
     ↓
B. generateDeckSpec()    — 슬라이드별 JSON 구조 생성 (Zod 스키마 검증)
     ↓
C. critiqueDeckSpec()    — 7가지 항목 검증 (0-100점 산출)
     ↓
D. reviseDeckSpec()      — 문제점 수정 후 재생성
     ↑___________|
   (85점 미만이면 반복, 최대 3회)
     ↓
E. renderPptx()          — PptxGenJS로 .pptx 파일 변환
     ↓
[PPTX 다운로드]
```

### 각 함수 설명

| 함수 | 파일 | 역할 |
|------|------|------|
| `analyzeBrief()` | `lib/deck/pipeline.ts` | 브리프 분석 → 핵심 메시지, 키포인트, 목차 생성 |
| `generateDeckSpec()` | `lib/deck/pipeline.ts` | JSON 형태의 완전한 슬라이드 구조 생성 |
| `critiqueDeckSpec()` | `lib/deck/pipeline.ts` | 7가지 항목 검증, 점수·이슈·수정 지시 반환 |
| `reviseDeckSpec()` | `lib/deck/pipeline.ts` | critique 결과로 JSON 수정 |
| `renderPptx()` | `lib/ppt/renderPptx.ts` | PptxGenJS로 실제 PPTX 바이너리 생성 |

---

## AI 검증 루프 (Critique Loop)

```typescript
// lib/deck/pipeline.ts
while (shouldContinueRevision(critique, iteration)) {
  deck = await provider.reviseDeckSpec(deck, critique, brief);
  critique = await provider.critiqueDeckSpec(deck, brief);
  iteration++;
}
```

### 검증 항목 (100점 만점)

| 항목 | 설명 |
|------|------|
| 주제 적합성 | 슬라이드 내용이 주제에 맞는지 |
| 발표 흐름 | 서론 → 본론 → 결론 구조 |
| 정보 밀도 | 슬라이드당 적정 정보량 |
| 중복 없음 | 슬라이드 간 내용 중복 여부 |
| 제목 명확성 | 슬라이드 제목의 명확성 |
| 대상 적합성 | 청중 눈높이에 맞는지 |
| 결론 존재 | 마무리 슬라이드 존재 여부 |

- **85점 이상**: 루프 종료
- **85점 미만**: 자동 수정 후 재검증 (기본 2회, 최대 3회)

---

## 폴더 구조

```
src/
├── app/
│   ├── page.tsx                    # 랜딩 페이지
│   ├── create/page.tsx             # PPT 생성 페이지
│   └── api/generate-deck/route.ts  # API Route (SSE 스트리밍)
├── components/
│   ├── BriefForm.tsx               # 입력 폼
│   ├── GenerationStatus.tsx        # 생성 진행 상태 UI
│   ├── DeckPreview.tsx             # 슬라이드 미리보기
│   ├── CritiqueReport.tsx          # 검증 리포트 UI
│   └── DownloadButtons.tsx         # 다운로드 버튼들
├── lib/
│   ├── llm/
│   │   ├── types.ts               # LLMProvider 인터페이스
│   │   ├── openaiProvider.ts      # OpenAI 구현체
│   │   └── mockProvider.ts        # 데모용 Mock 구현체
│   ├── ppt/
│   │   ├── renderPptx.ts          # PptxGenJS 렌더링
│   │   ├── layouts.ts             # 슬라이드 레이아웃 상수
│   │   └── theme.ts               # 4가지 디자인 테마
│   └── deck/
│       ├── schema.ts              # Zod 스키마 정의
│       ├── pipeline.ts            # 생성 파이프라인 오케스트레이터
│       ├── validators.ts          # 덱 검증 유틸리티
│       └── sampleDeck.ts          # 데모 샘플 덱 생성기
└── types/
    └── deck.ts                    # 공통 TypeScript 타입
```

---

## LLM 교체 방법

`LLMProvider` 인터페이스를 구현하면 어떤 LLM이든 교체 가능합니다:

```typescript
// src/lib/llm/types.ts
export interface LLMProvider {
  name: string;
  analyzeBrief(brief: BriefInput): Promise<BriefAnalysis>;
  generateDeckSpec(brief: BriefInput, analysis: BriefAnalysis): Promise<DeckSpec>;
  critiqueDeckSpec(deck: DeckSpec, brief: BriefInput): Promise<CritiqueResult>;
  reviseDeckSpec(deck: DeckSpec, critique: CritiqueResult, brief: BriefInput): Promise<DeckSpec>;
}
```

Ollama 예시:

```typescript
// src/lib/llm/ollamaProvider.ts
export function createOllamaProvider(baseUrl: string): LLMProvider {
  return {
    name: "ollama",
    async analyzeBrief(brief) { /* Ollama API 호출 */ },
    // ...
  };
}
```

---

## 배포 방법

### Vercel (권장)

```bash
# Vercel CLI 설치
npm install -g vercel

# 배포
vercel

# 환경변수 설정
vercel env add OPENAI_API_KEY
vercel env add OPENAI_MODEL
vercel env add SCREENSHOT_API_URL
vercel env add GOOGLE_CLIENT_ID
vercel env add GOOGLE_REDIRECT_URI
vercel env add CANVA_CLIENT_ID
vercel env add CANVA_REDIRECT_URI
vercel env add NEXT_PUBLIC_COLLAB_WS_URL
```

### 자체 서버

```bash
npm run build
npm start
```

---

## 향후 수익화 아이디어

### Freemium 모델
| 플랜 | 가격 | 기능 |
|------|------|------|
| 무료 | $0 | 데모 모드, 월 3회 무료 생성 |
| Pro | $9.9/월 | AI 생성 무제한, 모든 디자인 |
| Team | $29/월 | 팀 공유, 커스텀 템플릿 |
| Enterprise | 협의 | 온프레미스, 커스텀 LLM |

### 추가 기능 아이디어
- **템플릿 마켓플레이스**: 사용자 제작 템플릿 판매
- **Figma 연동**: 디자인 시스템에서 PPT 자동 생성
- **Notion 연동**: Notion 페이지를 PPT로 변환
- **슬라이드 번역**: 한국어 ↔ 영어 자동 번역
- **음성 발표 연습**: 발표자 노트 기반 TTS 연습 모드
- **협업 편집**: 실시간 팀 편집 기능
- **브랜드 키트**: 회사 CI/BI 자동 적용

---

## 기술 스택

- **Frontend**: Next.js 16 (App Router), TypeScript, Tailwind CSS v4
- **Backend**: Next.js API Routes, Server-Sent Events (SSE)
- **AI**: OpenAI GPT-4o-mini (교체 가능한 Provider 구조)
- **PPT 생성**: PptxGenJS
- **검증**: Zod
- **캐싱**: localStorage (동일 브리프 입력 시 최근 생성 결과 재사용)

---

## 라이선스

MIT License

---

Built with ❤️ using Next.js + PptxGenJS + OpenAI
