# PPT Agent — Product Roadmap

> URL 캡처 참조 · 캔버스 미리보기 · 슬라이드별 AI 수정

## /automate 설정 (Phase 4·5 연속 개발)

Phase 4→5를 **항목 1개씩 자동 이어가려면** Cursor Automations prefill을 사용합니다.

→ 설정 방법: [`.cursor/automations/SETUP.md`](.cursor/automations/SETUP.md)

| prefill | 트리거 | 설명 |
|---------|--------|------|
| `phase-4-5-continuous.json` | Webhook | 호출할 때마다 다음 ROADMAP 항목 1개 |
| `phase-4-5-scheduled.json` | Cron (평일 9시 KST) | 매일 자동 1항목 |

**Agents Window**에서 prefill로 Automations 에디터를 연 뒤 저장·webhook URL을 받으면 됩니다.  
(일반 Composer 채팅에서는 에디터 prefill API를 사용할 수 없습니다.)

---

## 목표 기능 요약

| 기능 | 설명 | 상태 |
|------|------|------|
| F1 URL/PPT 참조 스타일 | PPT뿐 아니라 웹 URL 접속 → 캡처 → 유사 스타일 PPT | 🟢 Phase 1 (MVP) |
| F2 캔버스 미리보기 | 16:9 슬라이드를 실제 레이아웃처럼 시각적으로 탐색 | 🟢 Phase 2 (MVP) |
| F3 슬라이드별 AI 수정 | 각 페이지에서 자연어 요청 → 해당 슬라이드만 자동 수정 | 🟢 Phase 3 (MVP) |

---

## 아키텍처 개요

```
[참조 입력]
  ├─ .pptx URL / 업로드  → parseReferencePptx()
  └─ 일반 URL            → capturePageReference() → 스크린샷 + 색상/비전 분석
           ↓
    ReferenceStyleProfile
           ↓
[generate-deck] LLM → DeckSpec → renderPptx() → pptxBase64
           ↓
[SlideCanvasEditor] HTML/CSS 슬라이드 렌더 (미리보기)
           ↓
[edit-slide API] 슬라이드 N + 지시문 → LLM reviseSlide() → 재렌더
```

---

## Phase 0 — 기반 (✅ 완료)

- [x] BriefInput + 참조 PPT (.pptx URL/업로드)
- [x] PPTX 파서 → 테마 색상 추출
- [x] LLM 프롬프트 + renderPptx 테마 오버라이드
- [x] SSE 에러 프론트 표시

---

## Phase 1 — URL 캡처 참조 (F1)

**목표:** Google Slides 공유 링크, 랜딩 페이지, 포트폴리오 URL 등 **어떤 URL이든** 스타일 참조 가능.

### 1.1 캡처 파이프라인

| 작업 | 파일 | 설명 |
|------|------|------|
| URL 스크린샷 | `lib/ppt/capturePageReference.ts` | Playwright로 16:9 viewport 캡처 |
| HTML 폴백 | `lib/ppt/extractStyleFromHtml.ts` | 캡처 실패 시 meta/theme-color/CSS 힌트 |
| 색상 추출 | `lib/ppt/extractStyleFromImage.ts` | PNG에서 dominant colors |
| Vision (선택) | `lib/ppt/describeVisualStyle.ts` | GPT-4o vision → 레이아웃/톤 설명 |
| 통합 | `lib/ppt/resolveReferenceStyle.ts` | pptx vs url 분기 |

### 1.2 UI

- BriefForm: “PPT 링크 **또는 웹 URL**” 라벨 변경
- 참조 타입 자동 감지 (`.pptx` → 파서, 그 외 → 캡처)

### 1.3 배포 고려

| 환경 | 방식 |
|------|------|
| 로컬 dev | Playwright Chromium (`npx playwright install chromium`) |
| Vercel | `@sparticuz/chromium` + puppeteer-core **또는** 외부 Screenshot API |
| 폴백 | HTML 메타 추출만 (캡처 불가 환경) |

### 1.4 완료 기준

- [x] `https://example.com` URL로 덱 생성 시 참조 테마 반영 (HTML/캡처 폴백)
- [x] 캡처 실패 시 HTML 폴백 + 사용자에게 안내
- [x] 데모 모드에서 mock 스타일 프로필 반환
- [x] Vercel/serverless Playwright 배포 (Phase 4)

---

## Phase 2 — 캔버스 미리보기 (F2)

**목표:** 텍스트 목록이 아닌 **16:9 슬라이드 캔버스**로 덱 탐색.

### 2.1 렌더링 레이어

| 작업 | 파일 | 설명 |
|------|------|------|
| HTML 슬라이드 렌더 | `lib/ppt/renderSlideHtml.tsx` | DeckSpec + Theme → React 슬라이드 |
| 캔버스 UI | `components/SlideCanvasEditor.tsx` | 그리드/캐러셀, 선택, 확대 |
| 결과 페이지 연동 | `app/create/page.tsx` | DeckPreview → SlideCanvasEditor |

### 2.2 UX

- 좌측: 슬라이드 썸네일 스트립
- 중앙: 선택 슬라이드 대형 미리보기 (16:9)
- 우측: 슬라이드 메타 + AI 수정 패널 (Phase 3)

### 2.3 완료 기준

- [x] title/content/stats/closing/quote 등 주요 slideType 시각 렌더
- [x] referenceStyle 커스텀 테마 반영
- [x] 키보드 ←/→ 슬라이드 이동
- [ ] 모든 slideType 100% PPTX 일치 (Phase 4)

---

## Phase 3 — 슬라이드별 AI 수정 (F3)

**목표:** “3번 슬라이드 bullet을 2개로 줄이고 톤을 더 캐주얼하게” → 해당 슬라이드만 수정 + PPTX 재생성.

### 3.1 API

```
POST /api/edit-slide
Body: { deckSpec, slideNumber, instruction, apiKey? }
Response: { deckSpec, updatedSlide, pptxBase64 }
```

| 작업 | 파일 |
|------|------|
| API Route | `app/api/edit-slide/route.ts` |
| LLM | `LLMProvider.editSlide()` |
| OpenAI | `openaiProvider.editSlide()` |
| Mock | `mockProvider.editSlide()` |

### 3.2 UI

- SlideCanvasEditor 하단: “이 슬라이드 수정 요청” 입력
- 수정 중 로딩 → 캔버스 + pptxBase64 갱신
- 수정 히스토리 (undo 1단계, 선택)

### 3.3 완료 기준

- [x] 단일 슬라이드 수정 후 나머지 슬라이드 유지
- [x] 수정 후 PPTX 다운로드 파일 반영
- [x] 데모 모드 mock 수정
- [ ] 수정 undo / 히스토리 (Phase 4)

---

## Phase 4 — 품질 & 성능

- [x] 슬라이드 수정 후 경량 critique (해당 슬라이드만)
- [x] pptxBase64 클라이언트 캐시 최적화 (슬라이드 수정 시 partial update 검토)
- [x] 참조 캡처 결과 서버 캐시 (URL hash → 24h)
- [x] Playwright Vercel 배포 가이드 (`Dockerfile` 또는 Screenshot API)

---

## Phase 5 — 고도화 (선택)

- [x] Google Slides / Canva OAuth 연동
- [x] 슬라이드 드래그 재정렬
- [x] 실시간 협업 (WebSocket)
- [x] PDF / 이미지 시퀀스 참조
- [x] 브랜드 키트 저장 (회사별 referenceStyle 프리셋)

---

## 개발 순서 (권장)

```
Phase 0 ✅ → Phase 1 (URL 캡처) → Phase 2 (캔버스) → Phase 3 (AI 수정) → Phase 4 → Phase 5
```

각 Phase는 **독립 PR** 단위로 리뷰 가능하게 유지.

---

## 의존성

| 패키지 | Phase | 용도 |
|--------|-------|------|
| `jszip` | 0 | PPTX 파싱 |
| `playwright` | 1 | URL 스크린샷 |
| `sharp` | 1 | 이미지 색상 추출 (선택) |
| OpenAI Vision | 1 | 스크린샷 스타일 설명 (선택) |

---

## 환경변수 (추가 예정)

```env
# Phase 1
PLAYWRIGHT_BROWSERS_PATH=0          # CI/Docker
SCREENSHOT_API_URL=                 # Vercel 대안 (선택)
ENABLE_VISION_STYLE=true            # Vision 분석 on/off
```

---

*마지막 업데이트: Phase 1~3 MVP 구현 완료, Phase 4~5 남음*
