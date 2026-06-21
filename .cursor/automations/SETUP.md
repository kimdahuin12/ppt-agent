# Cursor Automations — Phase 4·5 연속 개발 설정

Phase 4(품질·성능) → Phase 5(고도화)를 **항목 1개씩 순차 구현**하는 Automation prefill입니다.

## 준비 (1회)

1. **변경사항 커밋·푸시**  
   Automation이 `ROADMAP.md` 등을 참조하려면 **main에 커밋된 상태**여야 합니다.

   ```bash
   git add ROADMAP.md .cursor/
   git commit -m "Add Phase 4-5 roadmap and automation prefill"
   git push origin main
   ```

2. **Cloud Agent** (선택)  
   [Cloud Agent 대시보드](https://cursor.com/dashboard?tab=cloud-agents)에서 compute가 켜져 있으면 webhook/cron 실행이 안정적입니다.

---

## Automation 등록 (Agents Window에서)

> **중요:** Automations 에디터 prefill은 **Agents Window**(에이전트 전용 창)에서만 열립니다.  
> 일반 채팅(Composer)에서는 `open_automation` 도구를 쓸 수 없습니다.

### A. Webhook — 수동으로 “다음 항목” 실행 (권장)

연속 작업할 때 **원할 때마다** webhook을 호출해 다음 ROADMAP 항목 1개를 처리합니다.

1. **Agents Window** 열기 (Cursor → Agents)
2. 새 대화에서 아래처럼 요청:

   ```
   .cursor/automation-prefill.json prefill로 Automations 에디터 열어줘
   ```

   또는: **Cursor Settings → Automations → New** 후 JSON 내용을 `.cursor/automations/phase-4-5-continuous.json`에서 복사

3. 에디터에서 **저장** → 표시되는 **Webhook URL** 복사
4. Phase 4→5를 이어가려면 webhook URL로 POST (또는 Automations UI의 “Run”)

**연속 진행 예:** Phase 4 항목 4개 + Phase 5 항목 5개 → webhook **9번** 호출 (실행마다 1체크리스트)

### B. Cron — 평일 자동 1항목 (선택)

`.cursor/automations/phase-4-5-scheduled.json`  
- 트리거: `0 0 * * 1-5` (UTC 00:00 = **KST 09:00**, 월–금)
- Agents Window에서 동일하게 prefill 후 저장

---

## prefill 파일 비교

| 파일 | 트리거 | 용도 |
|------|--------|------|
| `phase-4-5-continuous.json` | Webhook | 내가 원할 때 다음 ROADMAP 항목 1개 |
| `phase-4-5-scheduled.json` | Cron (평일 9시 KST) | 매일 자동 1항목 |

둘 다 **memoryEnabled: true** — 이전 실행 맥락을 이어 받습니다.

---

## 로컬에서 바로 이어하기 (Automations 없이)

같은 채팅에서:

```
/loop 1d ROADMAP.md Phase 4 첫 미완료 항목 1개 구현하고 build 후 체크박스 갱신
```

또는 Phase 4·5 전용 Cursor Rule (`.cursor/rules/phase-4-5-roadmap.mdc`)이 켜진 상태에서  
「ROADMAP Phase 4 다음 항목 진행해줘」라고 요청해도 됩니다.

---

## 완료 확인

`ROADMAP.md`에서 Phase 4·5 모든 `- [ ]`가 `- [x]`로 바뀌면 Automation을 비활성화하세요.

---

## 트러블슈팅

| 문제 | 해결 |
|------|------|
| 에디터가 안 열림 | **Agents Window**에서 `/automate` 또는 prefill 요청 |
| ROADMAP을 못 읽음 | main에 `ROADMAP.md` 커밋·푸시 여부 확인 |
| build 실패 | Agent가 수정 후 재시도; 수동으로 `npm run build` 확인 |
| Playwright 항목 | 로컬 `npx playwright install chromium` / Vercel은 Phase 4 Dockerfile 항목 참고 |

---

## 등록된 Webhook

```
https://api2.cursor.sh/automations/webhook/a0abd1c8-5483-4fa3-84bc-e19d51618fb0
```

### 실행 (curl)

Automations UI → **Generate auth header** → `crsr_...` 토큰 복사:

```bash
curl -X POST "https://api2.cursor.sh/automations/webhook/a0abd1c8-5483-4fa3-84bc-e19d51618fb0" \
  -H "Authorization: Bearer crsr_<토큰>" \
  -H "Content-Type: application/json" \
  -d '{}'
```

토큰 없이 호출 시 `401` — 정상. 실행 상태는 [cursor.com/automations](https://cursor.com/automations) → Runs에서 확인.
