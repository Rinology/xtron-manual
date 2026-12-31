# 고객 의견함 시스템 가이드 (`FEEDBACK_SYSTEM.md`)

> [!TIP]
> **IDE에서 Markdown(.md) 미리보기 단축키**
> * **현재 탭 미리보기**: `Ctrl + Shift + V` *(Mac: `Cmd + Shift + V`)*
> * **우측 분할 미리보기**: `Ctrl + K` 누른 뒤 `V` *(Mac: `Cmd + K` → `V`)*

다른 컴퓨터(또는 다른 에이전트)에서도 바로 이어서 작업하고 운영할 수 있도록 정리한 **고객 의견함** 구조·설정·인수인계 문서입니다.  
작업 브랜치: `feature/full-guides`

> [!IMPORTANT]
> 보안상 이 문서에는 환경변수 이름, 실제 스프레드시트 URL, 웹훅 URL, Apps Script URL, 시크릿 값을 적지 않습니다. 모든 실제 값은 사내 별도 공유된 로컬 `.env`와 Vercel 환경변수에만 입력하세요.

---

## 1. 개요 및 전체 흐름

운영 마스터 시트(`AS메뉴얼`)는 읽기 전용 CSV로 서비스되므로, 고객이 자유롭게 의견을 남기는 **쓰기 영역은 별도 스프레드시트(`AS메뉴얼 의견`)로 분리**해 관리합니다.

```mermaid
flowchart LR
    User["고객 (웹 브라우저)"] --> Modal["FeedbackModal.jsx<br/>(동의서 v1.0 · 현재 페이지/진단경로 자동 첨부)"]
    Modal -->|"POST /api/feedback"| Api["Vercel Serverless<br/>api/feedback.js"]
    Api -->|"cardsV2 웹훅"| Chat["Google Chat 스페이스<br/>(관리자 실시간 알림)"]
    Api -->|"JSON + Secret"| GAS["전역 Google Apps Script<br/>feedback-apps-script.gs"]
    GAS --> Sheet["별도 스프레드시트 (AS메뉴얼 의견)<br/>의견목록 · 처리이력 · 동의정책"]
    Sheet --> AppSheet["AppSheet 관리자 앱<br/>(상태 변경 · 변경 이력 추적)"]
```

---

## 2. 관계형 시트 구조 (`AS메뉴얼 의견` · 한글 컬럼 헤더 · AppSheet 대응)

세 시트 모두 **1행 한글 컬럼 헤더 고정**, 헤더 배경색(`#E2E8F0`), 드롭다운 데이터 유효성 검사가 적용됩니다.
`scripts/feedback-apps-script.gs`는 한글/영문 시트명(`의견목록`/`Feedbacks`, `처리이력`/`ChangeLogs`, `동의정책`/`ConsentPolicies`)을 모두 자동 인식합니다.

### 1) `의견목록` (기존 `Feedbacks`, PK: `의견ID`, FK: `동의버전`)
고객이 접수한 의견 원본과 현재 처리 상태를 관리합니다.
* **컬럼 헤더 (19열, API payload 순서 일치)**:
  * 식별/접수: `의견ID`(PK, `FB-YYYYMMDD-XXXXXX`), `접수일시`(KST), `의견유형`
  * 자동 컨텍스트: `접수페이지`(의견 남긴 페이지), `자가진단경로`(최근 자가진단 선택 경로)
  * 내용: `제목`(AppSheet Label 권장), `의견내용`, `모델명`
  * 작성자/동의: `작성자명`, `이메일`, `연락처`, `개인정보동의`(`TRUE`/`FALSE`), `동의버전`(FK -> `동의정책.동의버전`, `v1.0`), `동의일시`
  * 처리 관리: `처리상태`, `대상시트`, `대상항목ID`, `담당자`, `최종수정일시`
* **`의견유형` 드롭다운**: `내용 추가 요청`, `설명 이해 어려움`, `오류·오타 제보`, `부품·호환 문의`, `기타 의견`
* **`처리상태` 드롭다운**: `접수됨` -> `검토중` -> `반영예정` -> `AI초안완료` -> `반영완료` / `보류`
* **`대상시트` 드롭다운**: `AS-manual`, `자가진단봇`, `FAQ`, `MD문서`, `UI/코드`, `해당없음`

### 2) `처리이력` (기존 `ChangeLogs`, PK: `이력ID`, FK: `의견ID`)
관리자나 AI 에이전트가 의견을 바탕으로 **기존 내용을 변경하거나 신규 내용을 추가한 이력**을 누적 기록합니다.
* **컬럼 헤더 (12열)**:
  * `이력ID`(PK, `LOG-YYYYMMDD-XXXXXX`), `의견ID`(FK -> `의견목록.의견ID`), `변경일시`
  * `처리자구분`(`관리자`, `AI에이전트`, `시스템`), `처리자명`, `작업유형`(`접수`, `상태변경`, `기존내용수정`, `신규내용추가`, `검토메모`, `반영완료`)
  * `이전상태`, `변경상태`, `대상시트`, `대상항목ID`, `변경요약`, `참고자료`
* **이력 기록 규칙**: AI 에이전트나 관리자가 `의견ID` 건을 처리할 때는 `의견목록.처리상태`를 갱신함과 동시에 `처리이력`에 1행을 추가해 누가(`관리자`/`AI에이전트`) 무엇을 바꿨는지 남깁니다.

### 3) `동의정책` (기존 `ConsentPolicies`, PK: `동의버전`)
개인정보 수집·이용 동의서 문구와 버전을 관리합니다.
* **컬럼 헤더 (6열)**: `동의버전`(PK), `시행일`, `수집목적`, `수집항목`, `보유기간`, `동의서전문`
* 현재 `v1.0` 정책 행이 등록되어 있습니다.

### AppSheet 연결 팁
1. `의견목록`: Key = `의견ID`, Label = `제목`, `동의버전` = `Ref (Source table: 동의정책)`
2. `처리이력`: Key = `이력ID`, `의견ID` 컬럼 타입을 **`Ref` (`Source table: 의견목록`)**로 지정 -> 상세 화면 하단에 변경 이력(`Related 처리이력s`)이 자동 노출됩니다.
3. `동의정책`: Key = `동의버전`

---

## 3. 다른 컴퓨터 · Vercel 환경 세팅 체크리스트

### 1) 브랜치 및 로컬 환경 설정 준비
```bash
git checkout feature/full-guides
git pull origin feature/full-guides
```
사내에서 별도로 공유된 로컬 `.env`와 Vercel 프로젝트 Settings → Environment Variables에 아래 4가지 항목을 등록합니다. *(정확한 변수명은 `api/feedback.js` 코드와 로컬 `.env`를 직접 확인하세요.)*

1. **의견함 시트 정보** (Google Chat 카드의 `의견함 시트 열기` 버튼 링크 및 시트 ID)
2. **Apps Script 웹 앱 주소** (`Feedbacks`/`ChangeLogs` 자동 적재용 `.../exec` 주소)
3. **Google Chat 스페이스 웹훅 주소** (관리자 실시간 `cardsV2` 알림 발송용)
4. **인증 시크릿** *(선택 권장)* — 서버 API와 Apps Script 간 요청 검증용 비밀번호

### 2) 전역 Google Apps Script 배포 (최초 1회)
1. `https://script.google.com` 에서 **[새 프로젝트]** 생성 (전역/Standalone 배포)
2. [scripts/feedback-apps-script.gs](./scripts/feedback-apps-script.gs) 내용을 그대로 붙여넣기
3. 상단 `SPREADSHEET_URL` 상수에 실제 `AS메뉴얼 의견` 스프레드시트 주소(또는 시트 ID) 입력 *(스크립트 속성 `FEEDBACK_SPREADSHEET_URL`로 분리 가능)*
4. **보안 토큰 필수 설정 (Fail-Closed)**:
   * 에디터 상단에서 `generateWebhookSecret` 함수 실행 -> 실행 로그에 출력된 48자 토큰 복사
   * **[프로젝트 설정] -> [스크립트 속성]**에 키 `FEEDBACK_WEBHOOK_SECRET`, 값에 복사한 토큰 등록
   * Vercel 환경변수 및 로컬 `.env`의 `FEEDBACK_WEBHOOK_SECRET`에도 동일한 토큰 등록
   * *(미설정 또는 16자 미만이면 보안상 모든 POST 요청이 자동 거부됩니다.)*
5. **한글 컬럼 헤더·드롭다운 적용 (기존 시트 전환 시 1회 실행)**:
   * 에디터 상단에서 `setupKoreanHeadersAndValidation` 함수 실행 (기존 2행 이후 데이터 유지, 1행 헤더와 드롭다운만 갱신)
6. **[배포] -> [새 배포] -> 유형: [웹 앱]**
   * 다음 사용자 권한으로 실행: `나`
   * 액세스 권한이 있는 사용자: `모든 사용자`
7. 발급된 `.../exec` 주소를 로컬 `.env` 및 Vercel 환경설정에 입력

### 3) Google Chat 스페이스 웹훅 발급 (최초 1회)
1. 알림 받을 Google Chat 스페이스 이름 클릭 → **[앱 및 통합] → [웹훅 관리]**
2. 이름(예: `XTRON 가이드 의견함`) 입력 후 생성 → 복사한 주소를 로컬 `.env` 및 Vercel 환경설정에 입력

---

## 4. 관련 파일 목록

| 파일 | 역할 |
| :--- | :--- |
| [api/feedback.js](./api/feedback.js) | Vercel Serverless `POST /api/feedback` 수신기 (검증 · `FB-`/`LOG-` 발급 · Google Chat `cardsV2` 전송 · Apps Script 전달) |
| [vercel.json](./vercel.json) | `/((?!api/).*)` 리라이트 설정으로 `/api/*` 정상 라우팅 보장 |
| [scripts/feedback-apps-script.gs](./scripts/feedback-apps-script.gs) | Google Sheets `Feedbacks`/`ChangeLogs` 적재용 Apps Script 코드 |
| [src/components/FeedbackModal.jsx](./src/components/FeedbackModal.jsx) | 고객 의견 등록 모달 (현재 페이지·자가진단 경로 자동 첨부, 연락처 선택 수집, 접이식 동의서 `v1.0`) |
| [src/components/Footer.jsx](./src/components/Footer.jsx) | 하단 `가이드 의견 보내기` 버튼 |
| [src/App.jsx](./src/App.jsx) | `FeedbackModal` 상태 및 `Footer` 연결 |

---

## 5. 현재 진행 상태 & 이어서 할 작업 (TODO)

### 완료됨
* [x] 별도 스프레드시트(`AS메뉴얼 의견`)에 `Feedbacks` · `ChangeLogs` · `ConsentPolicies` 3개 시트 생성 및 드롭다운 적용
* [x] `ConsentPolicies`에 개인정보 동의서 `v1.0` 기본 행 등록
* [x] Vercel `/api/feedback` 서버리스 함수(스팸 허니팟 · 연락처 입력 시 동의 필수 검증 · Google Chat `cardsV2` 카드 · Apps Script 전달) 구현
* [x] `scripts/feedback-apps-script.gs` 작성 및 `vercel.json` 리라이트 수정
* [x] `FeedbackModal.jsx` UI + `Footer.jsx` / `App.jsx` 연동 및 `npm run build` 성공 확인

### 이어서 할 작업 (남은 TODO)
* [ ] Apps Script 웹 앱 배포 후 발급 주소를 로컬 `.env` 및 Vercel 환경설정에 등록
* [ ] Google Chat 스페이스 웹훅 발급 후 주소를 로컬 `.env` 및 Vercel 환경설정에 등록
* [ ] Vercel Preview 배포 환경에서 **익명 접수 1건 + 연락처/동의 접수 1건** 테스트 (시트 적재 및 Google Chat 카드 v2 수신 확인)
* [ ] AppSheet 앱 생성 및 `Feedbacks` ↔ `ChangeLogs` (`Ref`) 연결
* [ ] *(선택)* 로컬 `npm run dev`는 Vite만 띄우므로 `/api/feedback` 테스트 시 `vercel dev` 또는 Vercel Preview URL 사용
* [ ] *(별도 진행)* 자가진단 마법사 Phase 2(진단 내역 복사 후 카카오톡 CS 상담 연동 UI) 작업
