# 패치 노트 (Patch Notes)

본 문서는 향후 메인(main) 브랜치에 코드를 병합할 때 참고하기 위해 작성된 변경 사항 기록입니다.

---

## [2027-01-01] 미사용 파일 정리 및 보안 강화

- **미사용 파일·폴더 삭제 및 `.gitignore` 정비**: 미사용 컴포넌트(`PedalRotationAnim.jsx`, `Troubleshooting.jsx`), 고아 문서(`motor_sub_3.md`), 임시·메모 파일(`test-ast.mjs`, `3d-flow-prompt.md`), `dev-dist/`(및 `.gitignore` 등록), `backups/`, `scripts/__pycache__/`를 제거했습니다.
- **피드백 API 보안 강화 (`api/feedback.js`)**: 허용 `Origin` 검증(403), `Content-Type: application/json` 강제(415), `x-real-ip`·`x-vercel-forwarded-for` 우선 IP 추출, 첨부 이미지 Magic Bytes(JPEG/PNG/WebP) 검증, Google Chat 카드 전 필드 HTML 이스케이프, Apps Script 시크릿 Fail-Fast(16자 미만 차단) 및 응답 JSON `ok === true` 검증을 적용했습니다.
- **CSP 및 보안 헤더 강화 (`vercel.json`)**: `script-src`에서 `'unsafe-inline'`, `'unsafe-eval'`, `fonts.googleapis.com`을 제거하고 `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`를 추가했습니다. `Referrer-Policy`, `Permissions-Policy`를 추가하고 비권장 `X-XSS-Protection`과 CSP와 충돌하는 `X-Frame-Options`를 제거했으며, `media-src`를 허용 도메인(`cdn.xtron-guide.kr`, `*.r2.dev`)으로 축소했습니다.
- **미디어·링크 URL 정제 강화 (`GuideContent.jsx`, `FaqBoard.jsx`, `ManualDownloadsGuide.jsx`)**: `resolveMediaUrl()`에서 `data:` 직접 허용을 제거하고 반환값에 `sanitizeMediaSrc()`를 적용했으며, `resolvePdfUrl()` 결과에 `sanitizeUrl()`을 적용했습니다.

---

## [2027-01-01] 부품별 가이드 '자주 발생하는 문제' 클릭 직결 UX 개편

- **증상 → 해결 가이드 1:1 매핑 (`src/data/bikeParts.js`)**: 7개 부품의 `symptoms` 목록을 `{ text, guideId, actionLabel }` 구조로 개편해 각 증상이 실제 해결 매뉴얼로 바로 연결됩니다.
- **클릭형 카드 버튼 UI (`src/components/BikePartsViewer.jsx`)**: 기존 단순 불릿 목록을 `해결 보기 →` 버튼 행으로 교체하고, 하단에 연결 문서 제목을 함께 표시해 직관적으로 눌러볼 수 있도록 개선했습니다.
- **계기판 시뮬레이터 좌우 화살표 고정 & CDN 실물 사진 점등 구조 준비 (`src/components/LcdInteractiveGuide.jsx`)**: 계기판 모델 크기가 달라져도 좌우 화살표가 흔들리지 않도록 무대 높이(`minHeight: 300px`)와 화살표 위치(`top: 170px`)를 고정했습니다. 추후 CDN 실물 사진(`photoUrl`)과 아이콘 좌표(`indicatorSpots`)를 연결하면 해당 메뉴/상태가 점등 오버레이로 렌더링되도록 분기를 추가했습니다.

---

## [2026-12-31] 모바일 홈 사이드바 열기 UX 개편 (상단 미니 아이콘, 스와이프 제스처, 로고 닫기 통일)

- **열린 사이드바 로고 동작 통일 (`src/components/Sidebar.jsx`)**: PC·모바일 모두 열린 사이드바의 `XTRON x qualisports` 로고 클릭 시 홈 이동과 함께 사이드바가 닫히도록 통일하고, 모바일 상단 메뉴 열기 버튼은 `X` 로고로 유지했습니다(`Header.jsx`).
- **모바일 홈 검색창 상단 빠른 아이콘 행 (`src/components/Hero.jsx`, `src/index.css`)**: 모바일(`<= 768px`)에서만 검색창 바로 위에 순수 픽토그램 4개(`Xenie` · `부품별 가이드` · `빠른 답변 (FAQ)` · `매뉴얼 목차`)를 배치했습니다.
- **아이콘 통일 (`src/components/Hero.jsx`, `src/components/Sidebar.jsx`)**: `부품별 가이드`는 자전거(`Bike`), `빠른 답변 (FAQ)`는 Q&A 말풍선(`MessagesSquare`) 아이콘으로 홈 화면 및 사이드바(열림·닫힘)에 일괄 통일했습니다.
- **좌측 가장자리 스와이프 제스처 (`src/App.jsx`)**: 모바일에서 좌측 끝(`24px` 이내)을 우측으로 스와이프하면 사이드바가 열리고, 열린 상태에서 좌측으로 스와이프하면 닫힙니다.

---

## [2026-12-31] 이륜·삼륜·사륜 대분류 개편, 케어엑스 사륜 분리 및 신규 AS 매뉴얼·스무고개 반영

- **로컬 MD 폴더 분리 (`src/data/markdown/four-wheel/`, `src/data/markdown/three-wheel/`)**: 케어엑스(CareX) 초안 3건을 `four-wheel/`(사륜 전동차)으로 이동하고 `three-wheel/three-wheel-guide.md`(삼륜 전동차 기본 점검) 초안을 추가했습니다.
- **기존 MD 17개 보강 및 이륜 신규 4개 초안 추가**: 접수된 AS/FAQ 메모를 바탕으로 기존 17개 문서에 중간 확인 단계·소음 레퍼런스(`audio` 블록)·3요소 사진 자리·CS 접수 안내를 보강하고, 신규 초안 4개(`safety-r-brake-sensor.md`, `brake-r-mech-tension.md`, `drive-r-speed-erratic.md`, `battery-voltage-guide.md`)를 추가했습니다.
- **Google Sheets `AS-manual` 신규 8건 등록 (`Status = BranchDeploy`)**: `three-wheel`(삼륜 전동차), `four-wheel`(사륜 전동차) 대분류를 신설하고 이륜 신규 4건·삼륜 1건·사륜(케어엑스) 3건을 등록했습니다.
- **자가진단봇(`자가진단봇` 시트) 차량별 분기 개편 및 `TroubleshootingWizard.jsx` 동기화**: `start` 노드를 차량 유형 선택(`이륜` → `cat_2w`, `삼륜` → `cat_3w`, `사륜` → `cat_4w`)으로 분리하고 기존 `start` 5행을 `cat_2w`로 이관했으며, 신규 문서 8건의 분기·결과 노드를 `OPT-410`~`OPT-428`에 연결했습니다. `TroubleshootingWizard.jsx`의 경로 라벨(`차량 유형 선택`) 및 롤링 티커 필터(`cat_2w` 게이트 제외)도 동기화했습니다.
- **기존 미연결 매뉴얼 2건(`gear-auto-mode`, `gear-auto-manual`) 분기 연결 (`OPT-429`~`OPT-433`)**: `cat_usage` 하위에 전자식 자동 변속 분기(`usage_gear_auto_q1`)를 추가해 `AS-manual` 고객용 매뉴얼 미연결 0건(`PASS (0 issues)`)을 달성했습니다.
- **에이전트 무결성 규칙 강화 (`.agents/AGENTS.md`, `.agents/WIZARD_RULES.md`, `.agents/skills/manual-writer/SKILL.md`)**: 신규 작업분뿐 아니라 기존 시트의 고아 노드·미연결 문서도 방치하지 않고 함께 연결·정리하여 `validate_wizard_sheet.py`가 `RESULT: PASS (0 issues)`를 출력할 때까지 작업을 완료하지 않는 무관용(0건 필수 게이트) 규칙을 추가했습니다.
- **계기판 매뉴얼 깨진 이미지 문구 정리 (`lcd-display-mode.md`, `lcd-light.md`)**: 구버전 영문 URL 치환 과정에서 본문 밖으로 노출된 `+Display)`(2건), `+to+Turn+ON+Light)`(1건)를 제거했습니다.
- **계기판 인터랙티브 화면 실물 계기판 체험 시뮬레이터 개편 (`src/components/LcdInteractiveGuide.jsx`)**: 3종 실물 계기판 외형(`컬러 계기판 기본`, `신형 와이드형 좌측 +/- · 하단 돌출 전원`, `컴팩트 세로형 하단 3버튼`)을 구현하고, 실제 물리 버튼을 짧게 클릭하거나 0.7초 길게 눌러(테두리 홀드 게이지) 전원·PAS/주행 모드(ECO~TURBO)·전조등 백라이트·DST/ODO/TTM/VOL·6km/h 도보 모드를 직접 체험하도록 개편했습니다. 보조 상태 토글(`브레이크 표시`, `크루즈 표시`), 방금 조작한 기능에 맞는 연관 매뉴얼 동적 연결, 원본 설명서 전체 표 접힘 보기 아코디언을 함께 제공합니다.

---

## [2026-12-31] 부품별 점검·교체 주기 주행거리별 스텝 선택형 및 밑줄 인덱스 스타일 개편

- **주행거리별 5단계 스텝 바 (`src/components/MaintenanceCycleGuide.jsx`, `src/index.css`)**: 기존 4카드 2×2 격자(줄글 목록·분홍 경고 배경)를 `1천 ~ 3만 km` 5단계 스텝 선택형으로 교체하고 `부품 그룹별` 탭과 기간 문구를 제거해 주행거리 기준으로 통일했습니다.
- **리튬 배터리 기간 기준 분리 & 폴딩 프레임 점검 위주 반영**: `리튬 배터리`는 주행거리 대신 사용 기간(약 2~4년) 기준 전용 안내로 분리하고, `폴딩 프레임`은 반영구적 특성에 맞게 `3만 km 교체` 대신 접이식 점검 위주로 변경했습니다.
- **밑줄 인덱스 부품 스타일 & 상세 연동**: 네모/알약 테두리 대신 하단 밑줄 + 도트(`교체` 빨강 / `점검` 주황)로 부품명을 표시하고, 클릭 시 `부품별 조회` 탭으로 즉시 이동합니다.
- **Google Sheets `FAQ!D5` (`FAQ-004`) 보증기간 2열 표 개편**: 모바일 가로 스크롤과 `프/레/임` 세로 꺾임을 없애기 위해 2열 표(`구분 | 무상 보증 기간 (선도래 기준)`)로 축약하고, `.faq-td-picto-wrap`에 `white-space: nowrap`을 적용했습니다.

---

## [2026-12-31] 하단 퀵링크·의견 남기기 개편, 제미나이 스타일 표 확장 모달 및 충전 계산기 배치 개선

- **하단 CTA 개편 (`src/components/ResolutionFooter.jsx`, `src/index.css`)**: `구매 매장 방문 수리` 안내 카드를 제거하고 대형 노란 카드·원형 아이콘을 `QUICK LINKS` 및 `이 가이드에 개선 의견 남기기` 톤으로 통일했습니다. PC에서는 1줄 가로 pill 버튼으로, 모바일에서는 얇은 구분선이 있는 단일 세로 리스트 카드로 압축됩니다.
- **표 확장 모달 추가 (`src/components/ExpandableTable.jsx`, `GuideContent.jsx`, `FaqBoard.jsx`)**: 가로로 넘치는 표를 `ResizeObserver`로 감지해 우측 상단 원형 `표 확장` 버튼(툴팁 포함)과 우측 끝 페이드 힌트를 표시합니다. 클릭 시 전체화면 모달(`96vw × 88vh`)에서 상단 헤더·첫 번째 열 고정 및 줄바꿈 방지(`white-space: nowrap`)로 넓게 확인할 수 있습니다.
- **배터리 충전 계산기 개선 (`src/components/BatteryChargingVisual.jsx`, `src/index.css`)**: 상단 10칸 시간 막대를 제거하고 `현재 잔량(LED · 전압)으로 계산하기` 슬라이더를 기본 펼침 상태로 전환했으며, 용량·충전기 선택 드롭다운을 배터리 픽토그램 옆으로 이동했습니다. 모바일 슬라이더 눈금(`방전 ~ 완충 근접`)이 thumb 위치와 정확히 일치하도록 좌표 배치 및 탭 선택을 적용하고, 예상 완충 시간을 단일 수치(0.5시간 단위 반올림, 예: `약 4.5시간`)로 통일했습니다.
- **닫힌 좌측 사이드바 `매뉴얼 목차` 픽토그램 추가 (`src/components/Sidebar.jsx`)**: 사이드바가 닫혀 있을 때 `검색` 아래 얇은 구분선과 `매뉴얼 목차`(`FileText`) 아이콘을 추가해 일반 문서 열람 시 활성 상태 표시 및 원클릭 목차 열기를 지원합니다.
- **Google Sheets `FAQ!D2` (`FAQ-001`) 표 헤더 축약**: 모바일 기본 가독성 개선을 위해 `배터리 타입` → `타입`, `완전 방전 기준 완충 시간` → `완충 시간`으로 축약했습니다.

---

## [2026-12-31] 마크다운/FAQ XSS 방어 강화, 의견함 API 요청 제한 및 에러 메시지 정리

- **공통 HTML/URL 보안 필터 추가 (`src/utils/security.js`)**: `rehype-raw` 직후 실행되는 HAST 기반 XSS 정제 플러그인(`rehypeSafeHtml`), HTML 이스케이프(`escapeHtml`), 미디어 경로 검증(`sanitizeMediaSrc`)을 추가하고 `sanitizeUrl`에서 프로토콜 상대 URL(`//`) 차단을 강화했습니다.
- **FAQ 및 가이드 본문 보안 강화 (`src/components/FaqBoard.jsx`, `src/components/GuideContent.jsx`)**: `rehypeSafeHtml` 필터를 적용하고 Mermaid `securityLevel`을 `'strict'`로 전환했으며, FAQ `[결론]` 텍스트 이스케이프 및 모든 `a`/`img` 링크·픽토그램 경로 검증을 일괄 적용했습니다.
- **의견함 API 도배 방지 및 에러 메시지 정리 (`api/feedback.js`)**: IP당 1분 최대 5회 슬라이딩 윈도우 요청 제한(`429 Too Many Requests`, `Retry-After` 헤더)을 추가하고, 503 응답에서 내부 환경변수 키 이름 노출을 제거해 일반 설정 오류 안내 문구로 단순화했습니다.
- **프로젝트 문서 최신화 및 역할별 에이전트 스킬 추가 (`README.md`, `readme_history.md`, `.agents/skills/`)**: `README.md` 이모티콘·구버전 예시 정리 및 최신 기능 동기화, `readme_history.md` 이력 기록, 5개 역할별 워크스페이스 스킬 템플릿(`security-auditor`, `manual-writer`, `manual-verifier`, `project-researcher`, `ux-ui-inspector`)을 추가했습니다.

---

## [2026-12-31] FAQ 순수 마크다운 복원(표 자동 픽토그램 유지) & 본문 충전 계산기 이동

- **본문 매뉴얼로 충전 계산기 이동 (`src/components/GuideContent.jsx`)**: `BatteryChargingVisual`을 `배터리 충전 방법 (공통)`(`charging` / `battery-guide.md`) 본문 하단으로 이동했습니다.
- **FAQ 순수 마크다운 복원 & 표 셀 자동 픽토그램 (`src/components/FaqBoard.jsx`, `src/index.css`)**: `[보증카드]`/`[충전가이드]` 단축 태그를 제거해 직원이 Google Sheets에서 바로 수정할 수 있도록 복원하고, 표 셀의 부품명(`프레임`, `배터리 · 모터`, `컨트롤러 · 전기 계통`, `소모품 · 분실 부품`)에 실사 SVG 픽토그램(`32px` 원형 / `22px` 아이콘)이 자동 표시되도록 추가했습니다.
- **Google Sheets `FAQ` 탭 업데이트**: `FAQ!D2`(`FAQ-001` 48v/36v 요약 표), `FAQ!F2`(`RelatedItemID` → `charging`), `FAQ!D5`(`FAQ-004` 순수 마크다운 보증 표) 반영 완료.
- **에이전트 규칙 업데이트 (`.agents/AGENTS.md`)**: FAQ 순수 마크다운 유지 / 인터랙티브 UI 본문 배치 원칙을 명시했습니다.

---

## [2026-12-31] FAQ 배터리 충전 시간 용량별 탭 및 충전기 LED 시각화 추가

- **배터리 충전 가이드 UX 단순화 안 B & 단독 픽토그램 (`src/components/BatteryChargingVisual.jsx`, `src/index.css`)**: 상단 1줄(`48v · KTX형` / `36v · 싯포스트형` 탭 + 용량·충전기 드롭다운)과 기본 접힘 토글 **`현재 잔량으로 계산하기`(5단계 가로 슬라이더)**로 버튼 과다를 해소했습니다. `36v 싯포스트`에서는 LED 4칸 바를 숨기고 LCD 전압·잔량 `%`만 표시하며, `battery-ktx.svg`(KTX 단독)와 실물 기반 `battery-seatpost.svg`(클램프 헤드·원통·하단 케이블) 픽토그램을 적용했습니다.
- **FAQ `[충전가이드]` 단축 태그 연동 (`src/components/FaqBoard.jsx`)**: Google Sheets `FAQ!D2`(`FAQ-001`)의 표·텍스트 LED 안내를 `[충전가이드]`로 교체해 인터랙티브 시각화 카드로 렌더링합니다.

---

## [2026-12-31] 품질 보증 안내 탭 전환(26년 이후/이전) 및 큰 픽토그램 4분할 카드 개편

- **품질 보증 안내 인터랙티브 탭 카드 (`src/components/WarrantyPolicyGuide.jsx`, `GuideContent.jsx`, `src/index.css`)**: `부품별 점검 및 교체 주기`와 동일한 탭 UI로 `2026.01.01 이후 구매`(기본 탭, `현행 · 정품 등록 시`)와 `2026.01.01 이전 구매`를 전환해 볼 수 있도록 개편했습니다. 각 카드에 큰 실사 기반 SVG 픽토그램(`84px` 원형 / `56px` 아이콘, PC 4열·모바일 2×2)을 적용했습니다.
- **FAQ `[보증카드]` 동기화 (`src/components/FaqBoard.jsx`)**: 기존 정적 HTML 추출 방식을 제거하고 `<warranty-cards>` 커스텀 태그로 동일한 `WarrantyCardsTabs` 컴포넌트를 렌더링합니다.

---

## [2026-12-31] 사이드바 폴더 통일형, 분류3 제목 위계 강화, 문서 픽토그램 카운트 및 Sticky 헤더

- **폴더 통일형 전환 (`src/components/Sidebar.jsx`, `src/index.css`)**: 2단 패널의 모든 중분류를 `>` 드릴다운 폴더 행으로 통일해 폴더와 바로 열리는 문서 목록이 섞이던 혼동을 해소했습니다.
- **문서 픽토그램 카운트 표시**: 1단/2단 폴더 행과 3단 분류3 섹션 헤더 우측에 문서 픽토그램(`FileText`) + 개수를 함께 표시합니다.
- **분류3 연회색 둥근 띠 & 접기/펼치기 (대안 B) + 활성 항목 좌측 점·굵은 글씨 (대안 C)**: 좌측 `|` 세로 막대를 전면 제거하고, 분류3 헤더에 연회색 둥근 띠(`#f8fafc`)와 클릭 접기/펼치기(기본 펼침, `ChevronDown` 회전)를 적용했습니다. 선택 문서는 배경 없이 좌측 작은 점(`4.5px`) + 브랜드 컬러 Bold로 표시합니다.
- **Sticky 뒤로가기 헤더 & 상위 경로 브레드크럼**: `< 상위 메뉴명` 헤더를 `position: sticky`로 고정하고, 3단 패널 상단에 대분류 브레드크럼을 표시합니다.

---

## [2026-12-31] Vercel 스타일 드릴다운 사이드바(안 B), 5대 대분류 3단 IA 및 자동 변속 MD 2건 추가

- **Vercel 스타일 3단 드릴다운 사이드바 (`src/components/Sidebar.jsx`, `src/index.css`)**: 기존 아코디언 트리를 슬라이드 전환 드릴다운(안 B: 소분류가 있는 중분류만 `>` 진입, 나머지는 섹션 라벨 + 문서 즉시 나열)으로 개편했습니다. 상단 `< 상위 메뉴명` 뒤로가기 바와 검색/자가진단봇/URL 해시 자동 경로 동기화를 지원합니다.
- **Google Sheets `AS-manual` 5대 대분류 + 3단 세분화 IA 반영**: `분류4` 열 추가 없이 기존 `ItemID`를 100% 유지하면서, `교체 가이드` 통합(중분류 5개), `상황별 해결방법` 통합(중분류 11개: `전원` / `배터리 · 충전` / `계기판 · 에러코드` / `라이트` 등 완전 분리), `기어 변속` 3단(`물리 기어` / `자동 변속`) 개편을 완료했습니다.
- **자동 변속 신규 MD 2건 및 물리 기어 안내 보강 (`src/data/markdown/basic/`)**: `gear-auto-mode.md`(자동 모드 전환 방법), `gear-auto-manual.md`(자동 변속기 수동 조작 방법) 초안을 추가하고, `gear-guide.md` 상단에 물리 레버 모델 구분 1줄 안내를 보강했습니다.

---

## [2026-12-31] XTRON PRO 실사 기반 단색 SVG 픽토그램 4종 및 보증 카드 적용안 A 반영

- **실사 기반 단색 SVG 픽토그램 4종 추가 (`public/icons/pictograms/*.svg`)**: XTRON PRO 실사 외형을 반영한 `frame-xtron.svg`(아치형 접이식 프레임), `battery-motor-ktx.svg`(KTX형 슬랜트 배터리·리어 허브 모터), `controller-xtron.svg`(알루미늄 방열판 컨트롤러·방수 커넥터), `consumables-bolt.svg`(볼트·육각 너트)를 Vercel 정적 자산(각 0.5~1.5KB, `viewBox="0 0 64 64"`, `#0f172a`)으로 추가했습니다.
- **품질 보증 카드 적용안 A 반영 (`src/data/markdown/basic/warranty-policy.md`, `src/index.css`)**: 기존 2열 비교 카드 각 행 좌측에 38px 원형 배경 + 26px 단색 픽토그램을 배치했습니다.
- **렌더러 예외 처리 및 FAQ `[보증카드]` 추출기 안정화 (`src/components/GuideContent.jsx`, `src/components/FaqBoard.jsx`)**: `/icons/pictograms/` 및 `.picto-icon` 이미지가 CDN 경로 치환·사진 테두리 없이 그대로 렌더링되도록 처리하고, `extractWarrantyGridBlock`을 `<div>` 중첩 깊이 파서로 개선했습니다.
- **에이전트 규칙 업데이트 (`.agents/AGENTS.md`, `.agents/GUIDE_STYLE_RULES.md`)**: 실사 기반 단색 하드웨어 SVG 픽토그램 제작·저장 규칙을 추가했습니다.

---

## [2026-12-31] 설명서 연도 드롭다운, 소음 오디오 플레이어, 법규 카드 및 FAQ 시트 직접 정리

- **설명서 다운로드 연도 분리 (`src/components/ManualDownloadsGuide.jsx`, `downloads.md`, `GuideContent.jsx`)**: 최상단 연도 섹션만 `최신`으로 즉시 노출하고, 이전 연도는 `과거 설명서 다운로드` 드롭다운 + `다운로드 ↓` 버튼으로 선택하도록 개편했습니다.
- **소음 레퍼런스 컴팩트 오디오 플레이어 (`src/components/AudioReferencePlayer.jsx`, `GuideContent.jsx`)**: `.mp3`/`.wav`/`.m4a`/`.aac`/`.flac` 단일 링크 및 ```` ```audio ```` 멀티 음원 블록(2~4개 버전 버튼 / 5개 이상 드롭다운)을 지원합니다. `preload="none"` 자동재생 금지, 타 플레이어 재생 시 자동 정지 처리.
- **전기자전거 관련 법규 타이포그래피 카드 (`src/data/markdown/general-guide/drive-mode.md`, `src/index.css`)**: `PAS 전용` vs `PAS/스로틀 겸용(PM)` 2단 비교 카드와 핵심 키워드/배지(`면허 필수`, `법적 의무`)로 압축했습니다.
- **FAQ 두괄식 `[결론]` 문법 & 시트 단일 원본 복원 (`src/components/FaqBoard.jsx`)**: 임시 하드코딩했던 `warrantyPolicyMd` import를 제거해 Google Sheets `FAQ` 탭을 다시 단일 원본으로 복원하고, `[결론] ...` 한 줄 강조 문법을 추가했습니다.
- **Google Sheets `FAQ` 탭 직접 업데이트 (`1OkAfl4ogHo5mjpzvebYgTzC1IKnK3erKK0meN45ySfA`)**: `FAQ-001`, `FAQ-004`(본문 보증기간 카드 동일화), `FAQ-006`/`007`/`016`/`025`/`046`/`047`(`결론` 두괄식 및 HTML/이모지 제거), `FAQ-044`/`051`(원문자·이모지 정리) 총 10건 반영.

---

## [2026-12-30] 점검·교체 주기 3탭 인터랙티브 뷰 및 FAQ 컴팩트 Alert UX 개선

- **점검·교체 주기 3탭 가이드 (`src/components/MaintenanceCycleGuide.jsx`, `GuideContent.jsx`, `src/index.css`)**: `주행거리별` / `부품 그룹별` / `수명 막대표`(전체 14개 부품) 3가지 보기 탭을 제공해 사용자가 원하는 방식으로 점검·교체 주기를 확인할 수 있도록 개편했습니다.
- **FAQ 컴팩트 Alert & 미니멀 UI (`src/components/FaqBoard.jsx`, `src/index.css`)**: Alert 아이콘·영문 헤더를 제거하고 좌측 2px 컬러 라인 + 한글 라벨(`안내`/`팁`/`중요`/`주의`/`위험`) + `0.83rem` 컴팩트 인라인 스타일로 축소해 본문보다 경고 영역이 커지던 문제를 해결했습니다. 질문 행의 반복 전구 아이콘을 제거하고 PDF 다운로드 링크를 `PDF` 배지 + `다운로드 ↓` 행으로 통일했습니다.
- **에이전트 규칙 업데이트 (`.agents/AGENTS.md`)**: FAQ 컴팩트 Alert 기준을 추가했습니다.

---

## [2026-12-30] 전체 가이드 114개 제목·폰트 위계 통일 및 에이전트 규칙 업데이트

- **중복 페이지 제목 제거 (10개)**: 본문 첫 줄에 중복 노출되던 `#`/`###` 제목을 제거했습니다 (`maintenance-cycle.md`, `warranty-policy.md`, `downloads.md`, `release_checklist.md`, `battery-ktx-4pin/6pin.md`, `battery-seatpost.md`, `keybox-replacement.md`, `lcd-display-replacement.md`, `suntour-seatpost.md`).
- **1차 단계 제목 `####` 승격 (20개)**: `parking.md`, `brake-guide.md` 등 제목 태그 없이 `**01 ...**`만 쓰이던 20개 문서의 단계 제목을 `#### 01 ...`로 통일했습니다.
- **`###` 혼용 정리 (3개)**: `drive-mode.md`, `pedal.md`, `release_checklist.md`의 `###` 제목을 `####` 표준으로 정리하고, `pedal.md` 하위 단계를 `**01**`/`**02**`로 2차 위계화했으며 깨진 문자(`\ufffd`)를 수정했습니다.
- **Alert 중복 소제목 & 레거시 HTML 정리**: `> [!ALERT]` 바로 아래의 단독 중복 소제목 34곳과 `<span style="color:red">` 등 인라인 HTML 4곳을 정리했습니다.
- **렌더러 & 에이전트 규칙 동기화**: `GuideContent.jsx`의 `h4`를 `0.98rem` Bold로 조정하고, `.agents/AGENTS.md`, `.agents/GUIDE_STYLE_RULES.md`, `MARKDOWN_GUIDE.md`에 미니멀 타이포그래피·노이모지(No-Emoji)·3단계 제목 위계 규칙을 반영했습니다.

---

## [2026-12-30] 본문 미니멀 타이포그래피 & 노이모지(No-Emoji) UI 전면 적용

- `src/components/GuideContent.jsx`: 제목 앞 둥근 아이콘 박스(`?` 폴백 포함)를 제거하고 카테고리 라벨 + 굵은 제목 + 구분선으로 정리했습니다. Alert(`[!NOTE]`~`[!CAUTION]`)를 아이콘 없는 좌측 2px 컬러 라인 + 한글 라벨(`안내`, `팁`, `중요`, `주의`, `위험`)로 변경했습니다. PDF 다운로드 링크를 `PDF` 배지 + `다운로드 ↓` 리스트 행으로 개편하고, 표 안의 `점검`/`교체` 셀을 자동 텍스트 배지로 렌더링하도록 추가했습니다.
- `src/data/markdown/**/*.md`: 전체 가이드의 `❶❷❸❹`를 `01`, `02`, `03`, `04`로, `✔️`/`🔄`를 `점검`/`교체`로, 본문 내 `⚠️`/`💡`/`👉`/`🔧`/`✅`/`🚑`/`📊` 등 이모티콘을 전면 제거·정리했습니다. (남은 이모티콘 0건)
- `src/data/markdown/admin.md`, `MARKDOWN_GUIDE.md`, `.agents/GUIDE_STYLE_RULES.md`: 관리자 문서와 깃허브 마크다운 가이드, 작성 규칙에 노이모지 & 미니멀 타이포그래피 톤 기준을 반영했습니다.

---

## 📅 [2026-12-29] 마크다운 이미지 URL 뒤 깨진 인코딩 문자열 7곳 수정

- `inform.md`(2곳), `seat-height.md`(2곳), `gear-guide.md`(1곳), `winter-battery.md`(1곳), `uphill-riding.md`(1곳)에서 이미지 문법 닫는 괄호 `)` 뒤에 중복 노출되던 URL 인코딩 꼬리(`%EC%9D%B4+...`)를 일괄 제거했습니다.

---

## 📅 [2026-12-29] Phase 2. 자가진단 분기 내용 → 카카오톡 CS 상담 연동 및 `ResolutionFooter` 단일화

### ✨ 신규 유틸 (`src/utils/wizardSummary.js`)
- `KAKAO_CHAT_URL`(`https://pf.kakao.com/_xhxhRZxl/chat`) 및 `sessionStorage` 키(`xtron_wizard_session_v1`, `xtron_wizard_last_diagnosis_v1`) 상수를 통합 관리합니다.
- `decisionPath`와 최종 진단 결과를 `[엑스트론 자가진단 내역]` 표준 상담 메시지로 자동 조합하는 `formatWizardSummary()`와 `extractDiagnosisTitle()`를 추가했습니다.
- 최근 완료 진단 내역 저장·조회·초기화(`saveLastDiagnosis`, `readLastDiagnosis`, `clearLastDiagnosis`) 및 `navigator.clipboard` + `execCommand` 폴백을 지원하는 `copyTextToClipboard()` 유틸을 구현했습니다.

### 🔗 자가진단 마법사 연동 (`src/components/TroubleshootingWizard.jsx`)
- 매뉴얼/FAQ 연결 여부와 관계없이 **모든 최종 진단 결과 카드**에 **`[진단 내역 복사 후 카카오톡 상담하기]`**, **`[내역만 복사]`**, **`[복사될 내용 미리보기]`** 토글을 상시 노출합니다.
- 상담 버튼 클릭 시 요약 텍스트를 클립보드에 자동 복사하고, `"진단 내역이 복사되었습니다. 카카오톡 채팅창에 바로 붙여넣기 해주세요."` 안내 배너(팝업 차단 대비 직접 이동 링크 포함)를 표시한 뒤 공식 채널을 새 탭으로 엽니다.
- 최종 결과 도달 시 `sessionStorage`에 최근 진단 내역을 저장하고, `[다시 시작]` 시 함께 초기화합니다.

### 🧩 상세 매뉴얼 하단 `ResolutionFooter` 단일화 및 중복 CTA 정리 (`src/components/ResolutionFooter.jsx`, `src/components/GuideContent.jsx`, `src/data/markdown/**/*.md`)
- `ResolutionFooter.jsx`의 구버전 카카오 링크(`http://pf.kakao.com/_xnknxkj`)를 공식 채널(`https://pf.kakao.com/_xhxhRZxl/chat`)로 통일하고, 부제를 `엑스트론 본사 공식 채널`로 정리했습니다. 전국 대리점 안내 링크도 `https://xtronmap.kr`로 통일했습니다.
- 자가진단에서 상세 매뉴얼로 넘어온 경우(`sessionStorage`에 최근 진단 내역 존재), 문서 하단에 **`[방금 진단한 내역 복사 후 카카오톡 상담하기]`** 강조 카드와 미리보기·단독 복사 버튼을 함께 노출합니다.
- `GuideContent.jsx`에 `<ResolutionFooter activePage={activePage} />`를 마운트하고(`admin` 제외), 에러 화면의 카카오 링크도 `KAKAO_CHAT_URL`로 통일했습니다.
- 마크다운 60개 파일 하단에 개별 하드코딩되어 있던 중복 `<div class="md-cta-container">` HTML 블록을 일괄 제거해(총 537줄 삭제, 잔존 0건) 하단 CTA 유지보수 포인트를 `ResolutionFooter.jsx` 단일 컴포넌트로 통합했습니다.

---

## 📅 [2026-12-29] 자가진단 봇(Xenie) 무결성 규칙 문서화 및 미연결 문서·고아 노드 전면 연결

### ✨ 고객 의견함(관계형 DB · Google Chat 카드 v2 웹훅 · 개인정보 동의서) 신설 (`feature/full-guides`)
- **별도 의견함 스프레드시트 3개 시트 관계형 구조 구축 (AppSheet 연동 대응)**
  - `Feedbacks`(PK: `FeedbackID`, 고객 의견·자동 첨부 페이지/자가진단 경로·연락처·동의 버전·처리 상태)
  - `ChangeLogs`(FK: `FeedbackID`, 관리자·AI에이전트·시스템의 변경/반영 이력 추적)
  - `ConsentPolicies`(PK: `ConsentVersion`, 개인정보 수집·이용 동의서 버전 관리 `v1.0` 등록)
- **Vercel 서버리스 수신기 & Google Chat 카드 v2 알림 (`api/feedback.js`, `vercel.json`)**
  - `/api/feedback` POST 엔드포인트 추가(스팸 방지 허니팟, 연락처 입력 시 개인정보 동의 필수 검증, KST 타임스탬프 및 `FB-`/`LOG-` 고유 ID 발급).
  - Google Chat `cardsV2` 포맷 웹훅 전송 및 Google Apps Script(`scripts/feedback-apps-script.gs`) 연동을 통한 관계형 시트 자동 적재 지원.
  - `vercel.json` 리라이트를 `/((?!api/).*)`로 수정해 `/api/*` 경로가 서버리스 함수로 정상 라우팅되도록 보정.
- **프론트엔드 의견 등록 UI (`src/components/FeedbackModal.jsx`, `src/components/Footer.jsx`, `src/App.jsx`)**
  - 하단 `가이드 의견 보내기` 버튼 및 모달 추가(현재 페이지·최근 자가진단 경로 자동 첨부, 이름·이메일·연락처 선택 수집, 접이식 개인정보 수집·이용 동의서 `v1.0`).

### ✨ 2026 현장 AS 사례(전기자전거) 반영 및 행동 결심·사진 자리 규칙 강화
- **에이전트 규칙 보강 (`.agents/WIZARD_RULES.md`, `.agents/GUIDE_STYLE_RULES.md`)**
  - **물음표(`?`) 없는 행동 결심 원칙** 신설: 모든 결과 노드와 가이드를 `① 지금 손으로 해볼 1가지 행동 → ② 여분 부품이 없거나 미해결 시 찍어 보낼 사진 + 본사 CS/대리점 접수 안내` 구조로 마무리하도록 명문화했습니다.
  - **촬영 담당자용 사진 자리 3요소 필수화**: 모든 `placehold.co` 자리에 `[부위 위치] + [강조 요소(빨간 화살표·줄자·비교)] + [촬영 구도]`를 기재하고, `드롭아웃`, `방수 커넥터 화살표`, `스피드센서·자석 간격`, `변속 차단 빨간 커넥터`, `4핀/6핀 단자` 등 위치가 헷갈리는 부위에 위치 안내 사진 자리를 필수로 배치하도록 추가했습니다.
- **신규 공식 가이드 2건 추가 및 기존 1건 보강 (`BranchDeploy`, `AS-manual` A115:P116)**
  - `src/data/markdown/troubleshooting/error-code-guide.md` (`error-code-guide`): 공통 1차 점검 3단계, 에러코드별 표(`E37`, `E09/E30`, `에러 1·6`, `Motor position sensor fault!`, `short circuit fault!`), 미드모터 빨간 커넥터 확인 및 연쇄 합선 경고 수록.
  - `src/data/markdown/parts/model-year-parts.md` (`model-year-parts`): 차대번호·휠 모양·드롭아웃(160/170mm)·4핀/6핀 단자 촬영 지시형 사진 자리 4종 및 엑스트론 프로 연식별 비교표 수록.
  - `src/data/markdown/troubleshooting/noise-fender-vibe.md`: 저속 진동 소음 5mm 고무와셔 보강 단계 및 사진 자리 추가.
- **`FAQ` 시트 4건 신규 추가 및 `FAQ-032` 보강**
  - `FAQ-032` 보강(삼성 10만 원·LG 15만 원, 본사 입고 약 2주, 왕복 택배비 및 일괄 교체 부품 명시).
  - 신규 추가: `FAQ-048`(겨울철 저온 충전 차단·초록불), `FAQ-049`(워킹모드 시속 5km), `FAQ-050`(에러코드 1차 대처), `FAQ-051`(연식별·볼트 S/B 부품 주문 주의).
- **`자가진단봇` 시트 전기자전거 현장 분기 19행 추가 (`A394:I412`)**
  - `drive_err_mono_q1`(E37, E30/E09, 에러 1·6), `cat_drive → drive_intermittent_q1`(유성기어 헛돔, 미드모터 변속 차단 센서, 연쇄 합선 일괄 점검), `power_charge_green_q1`(겨울철 초록불), `noise_front_q1`(앞브레이크 패드 유격 vs 앞샥 판별), `cat_usage`(연식·부품 규격 확인) 연결.
  - *(Phase 2 카카오톡 CS 진단 내역 복사·연동 UI 및 사륜스쿠터 분기는 이번 작업에서 제외)*

### 📋 에이전트 규칙 및 자동 검증 도구 추가 (`.agents/WIZARD_RULES.md`, `.agents/AGENTS.md`, `scripts/validate_wizard_sheet.py`)
- **자가진단 봇 편집 표준 문서 신설 (`.agents/WIZARD_RULES.md`)**
  - 스무고개(자가진단 봇)의 풍부한 분기 설계 원칙, 구조 무결성 5대 절대 규칙(고아 노드·깨진 `NextNodeID`·미연결 `ResultItemID`·빈 `Status`·미연결 고객용 문서 각 0건), 고객 눈높이 용어 순화 기준을 명문화하고 `.agents/AGENTS.md`에 연동했습니다.
- **무결성 자동 검증 스크립트 추가 (`scripts/validate_wizard_sheet.py`)**
  - 내보낸 `AS메뉴얼` 시트를 기준으로 고아 노드, 깨진 분기, 미연결 `ResultItemID`, 빈 `Status`, `AS-manual` 미연결 고객용 문서를 한 번에 검사하는 자동 검증 도구를 추가했습니다.

### 🔗 `자가진단봇` 시트 구조 정비·미연결 문서 31건 전면 연결 및 용어 순화
- **고아 노드 3건 및 `Status` 누락 1건 해결**
  - `start`(Row 4) → `cat_noise_check` 연결로 부착물 1차 확인 분기 복원, `drive_display_q1`(Row 191) → `drive_display_swap_q1` → `drive_r_lcd_board_dead` 연결 및 고객 친화 문구로 개선, Row 115(`power_no_on_q3`) 누락된 `Status`를 `BranchDeploy`로 보정했습니다.
- **미연결 고객용 매뉴얼 31건 전면 연결 (총 70행 확장, A324:I393)**
  - 흙받이 진동 소음 결과 노드(`noise_r_fender_*`)의 `ResultItemID`를 실제 문서(`noise-fender-vibe`)로 바로잡고, 오르막·출발 시 모터 진동음(`noise-fender`) 분기를 `noise_elec_vib_q1` 하위에 연결했습니다.
  - `cat_usage` 하위에 배터리 탈착·폐기(`battery-seatpost`, `battery-ktx-4pin`, `battery-ktx-6pin`, `battery-disposal`), 부품 장착(`kickstand-TypeA/B`, `frontrack-typec-front/rear`, `battery-braket`, `suntour-seatpost`), 계기판·주행 기능(`lcd-image`, `lcd-display-mode`, `lcd-walk-mode`, `lcd-cruise-mode`, `drive`) 분기를 확장했습니다.
  - 신규 5번째 대분류 `cat_riding_care`(주행 세팅 · 안전 수칙 · 보증·설명서 안내)를 추가해 자세·통증(`seat`, `seat-height`, `handle-height`, `setting`, `riding-pain-care`), 주행·점검(`brake-downhill`, `uphill-riding`, `tire-pressure-basic`, `inform`), 법규·보관(`drive-mode`, `parking`, `regulation`), 보증·설명서(`warranty-policy`, `maintenance-cycle`, `downloads`)까지 모든 고객용 문서를 연결했습니다.
- **어려운 정비 전문 용어 23개 행 고객 눈높이 문구로 순화**
  - `베어링`, `유격`, `단선`, `쇼트`, `블리딩`, `캘리퍼`, `프리휠`, `MOSFET` 등 이해하기 어려운 용어를 쉬운 일상 표현으로 다듬었습니다.

### 🐛 코드 동기화 (`src/components/TroubleshootingWizard.jsx`)
- **롤링 티커(`rollingOptions`) 동적 카테고리 추출 적용**
  - 하드코딩된 `midCategoryIds` 대신 시트의 `cat_*` 분기(`cat_usage`, `cat_riding_care` 포함)에서 자동으로 세부 증상 예시를 추출하도록 개선했습니다.

---

## 📅 [2026-12-14] 자가진단 마법사(Xenie) 시작 화면 대분류 노출 및 최종 진단 결과 카드 UI 개선

### 🐛 버그 수정 및 UI 개선 (`src/components/TroubleshootingWizard.jsx`)
- **최종 결과 노드 빈 `[ > ]` 버튼 출력 오류 해결 및 전용 결과 카드 도입**
  - 구글 시트 2번 탭(`WizardFlow`)에서 `OptionLabel`과 `NextNodeID`가 비어 있는 최종 결과 노드에 도달했을 때, 빈 선택지 버튼(`[ > ]`)이 생성되던 현상을 수정했습니다.
  - 해당 노드에서는 **`진단 결과` 전용 카드 UI**로 진단 설명(`Question`)을 표시하며, `ResultItemID`가 실제 매뉴얼 또는 FAQ ID와 매칭될 경우 **`[상세 매뉴얼 보기]` / `[관련 FAQ 보기]`** 직통 버튼을 노출합니다.
  - `ResultItemID`가 `'결과생성대기중'`이거나 미연결 상태인 경우 에러 화면(`not-found`)으로 이동하지 않고 준비 중 안내 및 **카카오톡 채널 상담하기** 버튼을 제공하도록 예외 처리를 보강했습니다.
- **시작 화면(`start`) 롤링 티커 유지 및 전체 대분류 선택지 기본 노출**
  - 기존 `start` 화면에서 검색어가 없을 때 1줄 롤링 티커만 보이고 대분류 목록이 숨겨져 있던 UX를 개선하여, 상단 **자주 찾는 증상 예시 롤링 티커**는 그대로 유지(클릭 시 해당 분기로 즉시 진입)하면서 하단에 **`start` 노드의 전체 대분류 버튼 리스트**가 기본으로 함께 노출되도록 수정했습니다.
- **롤링 티커에 중간 세부 증상 예시 노출 및 직통 분기 연결**
  - 롤링 티커가 `start` 대분류 명칭 대신 실제 세부 증상(`cat_electric`, `cat_electric_on`, `cat_drive`, `cat_safety`, `cat_gear`, `cat_light`, `cat_noise` 하위 구체적 증상)을 분야별로 번갈아 노출하도록 개선했습니다. 티커 클릭 시 해당 증상의 다음 세부 질문 노드로 즉시 이동해 진단을 이어갈 수 있습니다.
- **자가진단 시트(`자가진단봇`) 사지선다 세분화 및 `AS-manual` `Hold` 항목 57건 연동**
  - `자가진단봇` 시트의 12개 과밀·복합 노드를 2~4지선다(1질문=1관찰 기준)로 세분화하여 총 64개 질문 노드로 재구성했습니다.
  - 기존 `'결과생성대기중'` 57개 결과 노드에 고유 `ItemID`를 부여하고, 1번 시트(`AS-manual`) 하단에 `Status = Hold` 상태로 57개 항목을 사전 생성해 두었습니다. 향후 문서 작성 완료 후 `Status`만 `BranchDeploy`/`Deploy`로 변경하면 마법사 결과 카드와 자동 연결됩니다.

---

## 📅 [2026-12-07] `index.html` 파비콘 경로 `VITE_CDN_URL` 환경변수 적용

### 🔧 수정 및 개선 (Fixes & Improvements)
- **파비콘 CDN URL 환경변수 치환 적용 (`index.html`)**
  - 기존에 직접 하드코딩되어 있던 파비콘 경로(`https://cdn.xtron-guide.kr/Common-logo/X_logo_black_v2.webp`)를 Vite HTML 환경변수 치환 문법인 `%VITE_CDN_URL%/Common-logo/X_logo_black_v2.webp`로 변경하여, `.env` 및 Vercel 환경변수(`VITE_CDN_URL`)가 `index.html`에도 일관되게 반영되도록 개선했습니다.

---

## 📅 [2026-11-27] 품질 보증 안내 및 부품별 점검·교체 주기 가이드 추가 (`BranchDeploy`)

### ✨ 신규 콘텐츠 및 메뉴 등록
- **품질 보증 안내 문서 추가 (`src/data/markdown/basic/warranty-policy.md`)**
  - 2026년 1월 1일 이전/이후 구매 기준별 무상 보증 기간 비교표 및 세부 기준(프레임, 배터리·모터, 컨트롤러·전기 계통, 소모품 제외)을 GFM 마크다운 표와 GitHub Alerts(`[!IMPORTANT]`, `[!NOTE]`)로 작성했습니다.
- **부품별 점검 및 교체 주기 문서 추가 (`src/data/markdown/basic/maintenance-cycle.md`)**
  - 14개 주요 부품 × 5개 주행거리(기간) 구간별 점검(`✔️`) 및 적극 점검/교체 권장(`🔄`) 기준표를 GFM 마크다운으로 작성했습니다.
- **Google Sheets CMS 메뉴 등록 (`AS메뉴얼` → `AS-manual` 탭)**
  - 신규 대분류 `품질 보증 및 점검`(`warranty`) 하위에 `품질 보증 안내`(`warranty-policy`) 및 `부품별 점검 및 교체 주기`(`maintenance-cycle`) 메뉴를 `Status: BranchDeploy` 상태로 추가했습니다.

---

## 📅 [2026-11-24] FAQ `RelatedItemID` 자기참조(FAQ ↔ FAQ) 지원 추가 및 메인 가이드 1차 간결화

### ✨ 기능 개선 및 콘텐츠 정리 (Features & Content)
- **에이전트 공통 매뉴얼 작성 규칙 추가 (`.agents/AGENTS.md`, `.agents/GUIDE_STYLE_RULES.md`)**
  - 모든 메인 가이드 MD 문서가 `1줄 행위 지시(글) → 2D 일러스트(그림)` 순서와 `1동작 = 1이미지` 원칙을 일관되게 유지하도록 프로젝트 공통 에이전트 규칙 문서를 추가했습니다.
- **프론트랙(타입C) 가이드 전면/후면 2개 문서 분리 및 시트 반영 (`frontrack-typeC-front.md`, `frontrack-typeC-rear.md`, `AS-manual`)**
  - 기존 `Frontrack-TypeC.md`에 혼재되어 있던 전면(프론트) 및 후면(리어랙) 장착 방법을 두 개의 독립 문서로 분리하고, `AS-manual` 시트에서도 `타입C_전면(프론트) 장착`과 `타입C_후면(리어랙) 장착` 2개 행으로 분리·반영했습니다.
- **메인 가이드 MD 1차 시범 간결화 (`tire-pressure-basic.md`, `inform.md`, `brake-pad.md`, `error-brake.md`)**
  - `Deploy` 레퍼런스(`kickstand-TypeA.md`, `pedal.md`) 기준에 맞춰 `1줄 행위 지시(글) → 2D 일러스트(그림)` 순서로 전면 통일하고, 장황한 부연 설명과 불필요한 HTML/`<br>`을 제거했습니다.
  - 1동작 = 1이미지 원칙에 따라 행위 묘사가 필요한 구간마다 `placehold.co` 플레이스홀더로 촬영/제작할 일러스트 장면 자리를 명확히 배치했습니다.
- **FAQ 연관 항목(`RelatedItemID`)에 다른 `FAQ_ID` 연결 지원 (`src/components/FaqBoard.jsx`)**
  - 기존에는 `RelatedItemID`가 1번 탭 매뉴얼(`allGuideItems`)만 검색하도록 되어 있어 `FAQ-001` 같은 다른 FAQ ID를 입력하면 버튼이 노출되지 않던 부분을 개선했습니다.
  - 1번 탭 매뉴얼에서 먼저 검색한 뒤 매칭 항목이 없을 경우 `faqItems`(자기 자신 제외)에서도 검색하여 관련 항목 버튼으로 노출하고, 클릭 시 해당 FAQ 아코디언이 자동으로 펼쳐지며 스크롤 이동하도록 보완했습니다.

---

## 📅 [2026-11-02] 사이드바 UX 고도화: 스크롤바 슬림·투명도 최적화, 아코디언 독립 토글 복원, 대분류 미니멀 룩 통일, 단일 메뉴 타이포 규격 일원화

### ✨ 신규 기능 및 UX 개선 (Features & UX Improvements)
- **사이드바 및 본문 스크롤바 두께·불투명도 50% 슬림화 (`src/index.css`)**
  - **두께 반감 (Ultra-slim 3px)**: 사이드바(`.custom-scrollbar`)와 본문/글로벌(`::-webkit-scrollbar`) 스크롤바 폭을 기존 5~6px에서 절반 수준인 **`3px`**로 슬림화했습니다.
  - **은은한 투명도 50% 완화**: 스크롤바 썸(Thumb)의 배경색 불투명도를 절반(`0.1~0.15`) 수준으로 옅게 조정하여, 페이지 본문 및 사이드바 텍스트를 읽을 때 시각적으로 거슬리지 않는 프리미엄 미니멀 스크롤바를 구현했습니다.
- **아코디언 토글 자동 닫힘 로직 전면 롤백 및 안정적인 독립 토글 복원 (`Sidebar.jsx`)**
  - 대분류, 중분류, 소분류 간에 메뉴 조작이나 문서 진입 시 다른 메뉴가 예기치 않게 닫히던 자동 계층 리셋 코드를 전면 롤백했습니다.
  - 대분류, 중분류, 소분류가 모두 개별적으로 자유롭게 열고 닫히며, 사용자가 펼쳐놓은 폴더 구조가 다른 메뉴 클릭으로 인해 닫히거나 시선을 잃어버리지 않도록 안정적인 기존 독립 토글 방식으로 완전히 복원했습니다.
- **대분류 미니멀 룩 통일 (과한 인디케이터 바/꾸밈 제거) (`Sidebar.jsx`)**
  - 대분류 좌측의 두꺼운 파란색 인디케이터 바와 짙은 배경 틴트를 완전히 제거했습니다.
  - 현재 열람 중인 대분류도 열려 있는 다른 대분류와 동일하게 **은은한 소프트 틴트(`rgba(0, 0, 0, 0.025)`), Bold 700 및 브랜드 컬러 타이포그래피, 세련된 꺾쇠 화살표** 수준으로 단정하게 통일하여 시각적 피로도를 없앴습니다.
- **대분류/중분류 없는 단일 메뉴 폰트 규격 일원화 (`Sidebar.jsx`)**
  - 중분류나 소분류 없이 단독으로 존재하는 가이드 메뉴(예: 전체 가이드, 법규 안내 등)가 기존에 어색한 0.8rem 헤딩 스타일로 표시되던 문제를 수정했습니다.
  - 중분류 및 소분류 가이드 항목과 동일한 **`0.86rem` 폰트 크기, 500/600 가중치, 편안한 터치 패딩(`0.52rem 0.7rem`)** 규격으로 완전히 일원화하여 전체 사이드바의 시각적 계층이 정돈되었습니다.
- **최초 웹사이트 진입 안내 팝업 다크 제미나이 툴팁 통일 및 텍스트 정돈 (`FirstVisitHintPopup.jsx`, `src/index.css`)**
  - Xenie/빠른답변/홈버튼의 세련된 다크 플로팅 툴팁(`#1f2937`, 백색 텍스트, 일관된 뾰족 화살표) 디자인 규격으로 안내 팝업을 전면 통일했습니다.
  - 손가락 이모지를 제거하고 "좌측 메뉴를 열어보세요" 타이포그래피만 정갈하게 배치하여 군더더기 없는 프리미엄 테크 매뉴얼 룩을 완성했습니다.
  - 세션당 1회 노출(`sessionStorage`), 8.5초 후 자동 닫힘, 사이드바 오픈 시 즉시 소멸 로직을 유지했습니다.
- **슬림 미니멀 "I |" 사이드바 닫기 핸들 경계선 밀착 및 여백 최적화 (`Sidebar.jsx`, `src/index.css`)**
  - **사이드바 폭 슬림화**: 오픈 시 너비를 기존 `300px`에서 `260px`로 축소하고 `<nav>` 좌우 패딩을 `0.85rem`으로 줄여, 메뉴 우측의 과도한 빈 여백을 없앴습니다.
  - **닫힘 상태 핸들 미노출**: 사이드바가 닫혀 있을 때 불필요하게 떠 있던 열기 핸들을 완전히 제거하여 닫힌 상태를 깔끔하게 정돈했습니다.
  - **"I |" 미니멀 슬림 핸들 경계선 밀착**: 열려 있을 때 나타나는 핸들을 8px 폭의 슬림 버티컬 노치로 사이드바 1px 우측 경계선 정중앙(`right: -5px`)에 완벽 밀착시켰습니다.
  - **본문 영역과 간격 밀착**: 메인 페이지 컨테이너(`.page-container`) 좌우 패딩을 `1.5rem`으로 슬림화하여, 사이드바 닫기 핸들과 우측 본문 사이의 거리를 자연스럽고 군더더기 없이 바짝 붙였습니다.
  - **다크 플로팅 툴팁 연동**: 브라우저 기본 사각 툴팁 대신 핸들 호버 시 공통 다크 스타일의 `사이드바 닫기` 플로팅 툴팁이 노출됩니다.
- **자가진단 마법사 내 퀵메뉴 위치 안내 문구 정정 (`TroubleshootingWizard.jsx`)**
  - 실제 사이트 UI에 맞춰 '우측 하단의 퀵 메뉴' 오기재 문구를 '상단 또는 사이드바 하단의 퀵메뉴'로 정확하게 수정했습니다.
- **모바일 환경에서 본문·빠른 답변·자가진단 마법사 진입 시 사이드바 자동 닫힘 (`App.jsx`, `Sidebar.jsx`)**
  - 모바일 화면(768px 이하)에서 빠른 답변(FAQ), 자가진단 마법사, 가이드 문서로 페이지를 이동할 경우 열려 있던 사이드바를 자동으로 닫아 본문 읽기를 방해하지 않도록 최적화했습니다.


## 📅 [2026-11-01] 메인 화면 미니멀화, 구글 제미나이 스타일 검색 UI 및 마법사 롤링 티커 개편

### ✨ 신규 기능 및 UX 개선 (Features & UX Improvements)
- **Cloudflare R2 CDN 환경변수 단일화 (`VITE_CDN_URL`) 및 레거시 변수 전면 정리 (`src/components/FaqBoard.jsx`, `src/components/GuideContent.jsx`, `.env`)**
  - 기존에 이미지/동영상/PDF 처리를 위해 분리·혼용되던 `VITE_R2_URL`, `VITE_CDN_URL`, `VITE_R2_PDF_URL` 3개 환경변수를 단일 규격인 **`VITE_CDN_URL`**로 전면 통일했습니다.
  - Vercel 프로젝트 환경변수 및 로컬 `.env` 설정 시 중복 입력을 없애고 관리 포인트를 1개로 단순화하여 설정 누락이나 혼선을 완벽히 방지했습니다.
  - 마크다운 이미지/동영상 처리 함수(`resolveMediaUrl`) 및 PDF 다운로드 링크 렌더러에서 `VITE_CDN_URL`을 최우선으로 바라보며, 기본 폴백(`https://cdn.xtron-guide.kr`)을 유지하여 배포 안정성을 높였습니다.
- **모바일 반응형 순서도(세로 자동 전환) 및 표(Table) 가로 터치 스크롤 최적화 (`src/components/FaqBoard.jsx`, `src/index.css`)**
  - 모바일(화면 폭 768px 이하)에서 가로 순서도가 30% 수준으로 찌그러져 글씨를 읽을 수 없던 문제를 해결하기 위해, `[순서도]` 태그 작성 시 **모바일에서는 항시 위에서 아래로 흐르는 세로형(`flowchart TD`)으로 자동 전환**되도록 구현했습니다.
  - 작성자가 방향을 고정하고 싶을 때를 위해 **`[세로순서도]`(항시 세로)**와 **`[가로순서도]`(항시 가로)** 태그를 추가 지원합니다.
  - 가로 순서도 및 표가 모바일 화면 폭에 갇혀 글자가 쪼그라들지 않도록 `min-width: 440px` 및 `max-width: none !important`를 보장하여, 모바일에서도 폰트가 원래 크기로 또렷하게 표시되고 부드러운 가로 터치 스크롤이 가능하도록 완벽히 방어했습니다.
- **빠른 답변(FAQ) 실시간 롤링 추천 질문 카드 미니멀화 및 질문 텍스트 공간 2.5배 확보 (`src/components/FaqBoard.jsx`)**
  - 모바일 환경에서 텍스트 잘림 현상을 유발하던 중복 요소인 내부 `[💡 추천]` 배지와 `답변 보기` 텍스트를 제거하고 간결한 우측 꺾쇠(`>`) 아이콘만 남겨 질문 노출 공간을 대폭 확장했습니다.
  - 불필요하게 공간을 차지하던 `Q.` 접두사를 롤링 카드 및 FAQ 아코디언 헤더 전체에서 제거하여, 질문 내용 자체가 모바일과 PC 모두에서 시원하고 깔끔하게 한눈에 들어오도록 개선했습니다.
- **FAQ 메뉴명 "빠른 답변 (FAQ)" 개편 및 연관 컴포넌트·헤더·브라우저 타이틀 일괄 동기화**
  - 기존의 "자주 묻는 질문 (FAQ)" 메뉴 명칭을 더 직관적이고 즉각적인 해결감을 주는 **"빠른 답변 (FAQ)"**으로 변경했습니다.
  - 좌측 사이드바 버튼/툴팁, FAQ 게시판 헤더 및 로딩 안내, 헤더 브레드크럼, 브라우저 탭 타이틀(`document.title`), 통합 검색 모달 및 메인 인라인 검색 결과 태그까지 관련된 모든 UI 요소를 "빠른 답변"으로 일괄 동기화했습니다.
- **좌측 메뉴 및 메인 문서 폰트 굵기 1단계씩 부드럽게 완화 (Lighten Typography)**
  - 사이드바 대분류 폴더(700 -> 600 SemiBold), 중/소분류(600 -> 500 Medium), 개별 문서 항목(400 Regular)으로 굵기를 1단계씩 낮추어 폴더 목록의 답답함을 해소했습니다.
  - 메인 문서 가이드 대제목(700 -> 600 SemiBold), 마크다운 내부 소제목(h1~h4: 600 SemiBold), 본문 속 볼드 텍스트(`strong`: 600)로 부드럽게 조정하여 빽빽한 느낌을 없애고 세련된 테크 매뉴얼 룩을 완성했습니다.
- **메인 헤드라인("어떤 도움이 필요하신가요?") CI/BI 브랜드 컬러 복원 (`src/components/Hero.jsx`)**
  - 메인 타이틀의 "어떤 도움이"에 CI 브랜드 블루(`--ci-primary`), "필요하신가요?"에 BI 브랜드 그린(`--ci-secondary`)을 다시 적용하여 브랜드 아이덴티티와 생동감을 복원했습니다.
- **전체 사이트 타이포그래피(폰트) 색상 딥 블랙/차콜 톤 다운 (`src/index.css`, `GuideContent.jsx`, `FaqBoard.jsx`, `Hero.jsx`)**
  - 기존에 옅은 파란빛(#2f6286)과 청회색(#475569)으로 렌더링되어 전체 페이지가 다소 가볍고 흐릿해 보이던 타이포그래피 톤을 **단단하고 또렷한 딥 블랙(#111827) 및 다크 차콜(#374151)**로 교체했습니다.
  - 메인 헤드라인("어떤 도움이 필요하신가요?"), 가이드 제목, 소제목(h1, h2, h3), 문단 본문(p, ul, ol), 표(Table) 헤더 및 셀 텍스트, FAQ 질문 텍스트에 깊이감 있는 블랙 톤을 일괄 적용하여 시각적 안정감과 가독성을 극대화했습니다.
- **FAQ 시트 전용 초간편 표(`[표] ~ [/표]`), 순서도(`[순서도] ~ [/순서도]`), 외부 링크 버튼(`버튼명 | URL`) 자동 변환 파서 탑재 (`src/components/FaqBoard.jsx`)**
  - 마크다운이나 IDE에 익숙하지 않은 실무 직원이 구글 스프레드시트 3번 탭(`FAQ`)의 `Answer` 셀 안에서 한글 키워드만으로 **표(Table)**, **순서도(Mermaid Flowchart)**, **외부 구매/안내 링크 바로가기 버튼**을 손쉽게 작성할 수 있도록 전처리기(`preprocessFaqAnswer`) 및 Mermaid 렌더링 엔진(`MermaidChart`)을 탑재했습니다.
  - **간편 표(`[표]` ~ `[/표]`)** (오작동 방지 대괄호 필수, 열·행 불일치 자동 패딩 보정): 복잡한 `|---|---|` 구분선 없이 첫 줄에 열 제목, 다음 줄부터 내용을 `|` 기호로만 구분해 적으면 자동으로 깔끔한 마크다운 표로 변환됩니다.
  - **간편 순서도(`[순서도]` ~ `[/순서도]`)** (오작동 방지 대괄호 필수): 영문 노드 ID나 Mermaid 문법 없이 `단계1 > 단계2 > 단계3` 처럼 `>` 기호만 적으면 자동으로 Mermaid 플로우차트로 변환·렌더링됩니다.
  - **본문 내 링크 바로가기 버튼(`버튼이름 | https://...`)**: 본문 줄에 `페달 구매하기 | https://...` 형태로 작성하면 즉시 세련된 외부 링크 바로가기 버튼(`ExternalLink` 아이콘 포함)으로 변환됩니다.
- **동영상 플레이어(`VideoPlayer`) 기본값 정지(Paused) 전환 및 Xenie 그라데이션 타이포그래피 적용 (`src/components/VideoPlayer.jsx`, `src/index.css`, `Sidebar.jsx`, `Hero.jsx`, `SearchModal.jsx`, `TroubleshootingWizard.jsx`)**
  - 자전거 접기/펴기 등 본문 내 MP4 시연 영상 진입 시 자동 재생으로 인한 산만함을 방지하기 위해 기본 재생 상태를 **정지(Paused, `autoPlay = false`)**로 전환했습니다. 사용자가 영상 클릭 시 재생되고 재생 상태가 직관적으로 표시됩니다.
  - Xenie 브랜드 명칭에 적용되었던 산만한 개별 단색(`X` 녹색, `enie` 남색)을 자연스러운 **녹색 ➡️ 남색 원톤 그라데이션(`.xenie-gradient-text`, `linear-gradient(135deg, var(--ci-secondary) 0%, var(--ci-primary) 100%)`)**으로 통일하여 시각적 피로도를 없애고 세련된 프리미엄 BI를 구현했습니다.
- **MD 가이드 메인 타이틀 및 본문 타이포그래피 비율 축소 정돈 (`src/components/GuideContent.jsx`, `src/index.css`)**
  - 사이드바 메뉴(15px / `0.9rem`) 및 메인 화면 폰트 크기 비율에 자연스럽게 조화되도록 가이드 상단 대형 제목(`h2`) 크기를 기존 `2rem(30px)`에서 **`1.35rem(20.25px)`**로 대폭 축소 조정했습니다.
  - 마크다운 본문 내부 소제목(`h1`: 1.25rem, `h2`: 1.15rem, `h3`: 1.05rem, `h4`: 0.95rem)과 본문 문단(`p`, `ul`, `ol`을 기존 0.95rem에서 **`0.85rem(12.75px)`**) 및 인용/경고 박스(`0.85rem`)의 크기 및 상하 여백을 컴팩트하게 정돈하여 화면 조망감과 정보 밀도를 극대화했습니다.
- **메인 인라인 검색 vs 좌측 모달 검색(`Ctrl + K`) 역할 분리 (`src/components/Hero.jsx`, `src/components/SearchModal.jsx`)**
  - 메인 화면의 빠른 인라인 검색과 사이드바의 전문 커맨드 팔레트 검색(`Ctrl + K`)의 고유 역할을 분리하여 각 환경에 최적화된 UX를 제공합니다.
- **메인 화면 극단적 미니멀화 및 구글 제미나이 스타일 소프트 알약 검색창 적용 (`src/components/Hero.jsx`, `src/index.css`)**
  - 기본 화면에서 외부로 노출되어 산만함을 주던 자가진단 마법사 배너와 자주 찾는 질문 영역을 과감히 제거하고, **`무엇을 도와드릴까요?` 타이틀과 `인라인 검색창` 단 2개만 단독 노출**되도록 정돈했습니다.
  - 구글 제미나이(Google Gemini) 웹사이트 레퍼런스를 반영하여, 기존에 도드라지던 강한 2px 테두리 대신 **섬세하고 은은한 1px 테두리(`border: 1px solid #e2e8f0`, 포커스 시 `rgba(47, 98, 134, 0.45)`)와 부드러운 소프트 앰비언트 섀도우**를 적용했습니다.
  - 메인 검색창 플레이스홀더("상황이나 키워드를 검색하세요.")를 더 작고 흐린 톤(`color: #94a3b8`, `font-size: 0.91rem`, `font-weight: 300`)으로 다듬어 시각적 부담을 최소화했으며, 메인 헤드라인(`무엇을 도와드릴까요?`)의 폰트 굵기도 기존 `700(Bold)`에서 **`500(Medium)`**으로 조정해 부드럽고 세련된 인상을 주었습니다.
- **전체 사이트 기본 폰트 크기 1p 축소 (`src/index.css`)**
  - `html { font-size: 15px; }`를 적용하여 웹사이트 전반의 타이포그래피 크기를 약 1p(1px) 축소, PC 및 모바일 화면 모두에서 깔끔하고 정제된 가독성과 정보 밀도를 확보했습니다.
- **포커스 시 지능형 드롭다운 및 라벨/카운터 없는 롤링 티커 적용 (`src/components/Hero.jsx`)**
  - 사용자가 검색창을 클릭(포커스)하는 순간에만 드롭다운 패널이 부드럽게 펼쳐지며, **`증상별 자가진단 마법사 퀵 버튼`**과 **`라벨 없는 1줄 롤링 질문 추천`**이 나타납니다.
  - 가로 공간을 낭비하던 `📌 자주 찾는 질문` 텍스트와 `1/3` 카운터 배지를 완전히 제거하여, 모바일에서도 질문 본문 텍스트가 시원하게 노출되도록 개선했습니다.
  - 검색어 타이핑 시에는 즉시 실시간 가이드/FAQ 검색 결과 리스트로 부드럽게 전환됩니다.
- **좌측 검색 모달(`SearchModal.jsx`) 중복 리스트 제거 및 미니멀 런치패드 정돈**
  - 모달 상단에 이미 1줄 롤링 추천 질문이 제공되므로, 초기 화면에 중복 나열되어 복잡함을 주던 **`📌 추천 바로가기(Pinned TOP 5)` 리스트 블록을 완전히 제거**했습니다.
  - 불필요한 목록 대신 시원한 여백과 직관적인 검색 안내 힌트를 배치하여 깔끔한 모던 커맨드 팔레트 UI를 완성했습니다.
- **자가진단 마법사(`TroubleshootingWizard.jsx`) 자주 찾는 증상 1줄 롤링 티커 도입**
  - 시작 단계(`start`)에서 자주 찾는 증상 예시 버튼들이 세로로 길게 나열되어 복잡하고 어렵게 느껴지던 문제를 해결했습니다.
  - 검색어 입력 전에는 자주 찾는 질문 롤링과 동일하게 **1줄 롤링 증상 티커(3.5초 주기, 호버 일시정지, 클릭 시 해당 증상 진단 즉시 시작)**로 콤팩트하게 표시됩니다.
  - 사용자가 증상 검색창에 키워드를 입력할 때만 실시간 필터링된 증상 버튼 목록이 나타나도록 전환하여, 검색 중심의 직관적이고 깔끔한 진단 흐름을 구현했습니다.
- **롤링 티커 `Pinned` 우선순위 + 미지정(빈칸) 항목 랜덤 롤링 지원 (`src/components/Hero.jsx`, `src/components/SearchModal.jsx`)**
  - `Pinned` 컬럼에 숫자가 입력된 항목들을 지정된 순서대로 먼저 노출하고, `Pinned`를 빈칸으로 둔 일반 매뉴얼(`admin` 제외) 및 FAQ 항목들은 그 뒤를 이어 랜덤(셔플) 순서로 자연스럽게 롤링되도록 개선했습니다.
- **FAQ 진입 및 탭 전환 시 아코디언 기본 접힘 처리 (`src/components/FaqBoard.jsx`)**
  - 자주 묻는 질문(FAQ) 진입 및 카테고리 탭 전환 시 질문 목록만 깔끔하게 보이고 모든 답변은 닫힌 상태로 시작하며, 사용자가 원하는 질문을 클릭했을 때만 답변이 펼쳐지도록 변경했습니다. (단, 특정 FAQ 해시 링크로 직접 진입 시에는 해당 질문 자동 펼침 유지)
- **FAQ 복수 연관 매뉴얼 링크(`,` 구분자) 배열 나열 및 예외 방어 처리 (`src/utils/googleSheetsCMS.jsx`, `src/components/FaqBoard.jsx`)**
  - 3번 탭 `RelatedItemID` 컬럼에 `,`로 구분하여 1개 이상의 문서 ID를 입력하면, 답변 하단에 관련 매뉴얼 버튼들을 배열 형태로 나열합니다.
  - 구분자를 잘못 입력했거나 존재하지 않는 문서 ID를 적은 경우에도 에러를 발생시키지 않고 유효하지 않은 매뉴얼 링크만 안전하게 숨기도록 방어 로직을 적용했습니다.
- **구글 시트 1번 탭(매뉴얼) `Keywords` 컬럼 검색 연동 (`src/utils/googleSheetsCMS.jsx`, `src/components/Hero.jsx`, `src/components/SearchModal.jsx`)**
  - 1번 탭에도 `Keywords` 컬럼을 추가하여, 메인 인라인 검색창과 좌측 통합 검색(`Ctrl + K`)에서 매뉴얼 제목/요약뿐만 아니라 보조 키워드로도 문서를 검색할 수 있도록 확장했습니다.
- **본문 및 FAQ 이미지 규격 대응 최적화 (`src/components/GuideContent.jsx`, `src/components/FaqBoard.jsx`)**
  - 이미지 스타일을 `width: auto`, `maxWidth: min(100%, 600px)`(FAQ는 `520px`)로 개선하여, 규격보다 작은 이미지가 강제로 늘어나 흐릿해지는 현상을 방지하고 큰 이미지는 비율을 유지하며 축소되도록 다듬었습니다.
- **추천/핵심 아이콘 녹색 전구(`Lightbulb`)로 통일 및 자가진단 마법사 헤더 안내 보강 (`src/components/FaqBoard.jsx`, `src/components/TroubleshootingWizard.jsx`)**
  - FAQ의 `Pinned` 항목(`📌 핵심` 뱃지)과 자가진단 마법사의 롤링 티커(`💡 추천` 뱃지)를 메인 검색창과 동일한 **녹색 전구 아이콘(`Lightbulb`)**으로 디자인을 통일했습니다.
  - 자가진단 마법사 진입 시 상단 헤더를 `자가진단 마법사 Xenie` 타이틀과 기능 설명 서브타이틀("어떤 키워드로 검색할지 고민될 때, Xenie의 간단한 단계별 문답으로 증상에 꼭 맞는 해결책을 찾아보세요.")로 개편하여 FAQ 보드와 일관된 레이아웃을 갖추었습니다.
- **자가진단 마법사 브랜드 모델명 `Xenie` 적용 (`TroubleshootingWizard.jsx`, `Hero.jsx`, `SearchModal.jsx`, `Sidebar.jsx`, `Header.jsx`)**
  - 엑스트론(Xtron)과 마법사(Genie)를 결합한 **`Xenie`**를 전면에 배치하고 뒤에 `(자가진단 마법사)` 부연 설명을 붙이는 표기 방식으로 헤더, 사이드바, 메인 검색 드롭다운, `Ctrl + K` 검색 모달을 통일했습니다.
  - `Xenie` 화면 내 검색창 플레이스홀더를 `"증상이나 키워드를 입력하세요."`로 간결하게 다듬고, 롤링 티커 하단의 중복 안내 문구를 제거하여 미니멀한 구성을 완성했습니다.
- **FAQ '전체' 탭 1줄 롤링 메뉴 도입 및 핵심 질문(`Pinned` 최대 10개) 노출 제한 (`src/components/FaqBoard.jsx`)**
  - FAQ 항목이 많아져도 초기 화면이 지저분해지지 않도록, `'전체'` 탭에서는 `Xenie` 화면과 동일한 **1줄 실시간 추천 질문 롤링 티커**를 상단에 배치하고 하단 리스트에는 **`Pinned`(숫자 또는 `TRUE`)로 지정된 핵심 질문만 최대 10개까지** 정돈하여 노출합니다. (롤링 티커 클릭 시 해당 질문의 답변이 즉시 펼쳐지며 스크롤 이동하고, 개별 카테고리 탭 선택이나 검색 시에는 해당 분류의 전체 질문이 표시됩니다.)
- **FAQ 아코디언 3D 뎁스 강화, 복수 관련 매뉴얼 팝업화 및 카테고리 가로 스크롤(`< >`) 도입 (`src/components/FaqBoard.jsx`)**
  - 열린 FAQ 카드의 3D 그림자 범위와 농도를 약 20% 이상 강화(`0 14px 32px -4px rgba(47, 98, 134, 0.24)`, `translateY(-3px)`)하여 입체적으로 돋보이도록 디자인했습니다.
  - 관련 매뉴얼이 **1개일 때**는 `'관련 매뉴얼:'` 접두사를 제거하고 **`[아이콘] 매뉴얼 이름 [외부링크]`** 버튼만 깔끔하게 노출하며, **2개 이상일 때**는 모바일 줄바꿈 깨짐을 막기 위해 **`[아이콘] 관련 매뉴얼 (N)`** 퀵메뉴 버튼과 플로팅 팝업 리스트로 묶어 제공합니다.
  - 카테고리 탭이 많아지거나 모바일 화면에서 줄바꿈되는 현상을 방지하기 위해 **1줄 가로 스크롤(`nowrap`) 및 좌/우 `< >` 화살표 이동 버튼**을 적용했습니다.
- **MD 파일 미연결 메뉴 클릭 시 '해당 마법서를 찾을 수 없습니다' 화면 연동 (`src/components/GuideContent.jsx`, `src/utils/googleSheetsCMS.jsx`)**
  - 스프레드시트에 `MarkdownFile` 또는 `ItemID`가 비어있거나 매칭되는 `.md` 파일이 없을 때, 메인 화면으로 이동하거나 빈 화면이 나오지 않고 **"해당 마법서를 찾을 수 없습니다 😢"** 에러 안내 화면이 일관되게 표시되도록 개선했습니다.
- **웹 브라우저 탭(파비콘 우측) 동적 페이지 타이틀 적용 (`src/App.jsx`)**
  - 현재 보고 있는 매뉴얼 제목, 자주 묻는 질문, Xenie(자가진단 마법사), 메인 홈 상태에 맞춰 브라우저 탭 타이틀(`document.title`)이 실시간으로 업데이트되도록 구현했습니다.
- **사이드바 열림/닫힘, 검색창(`Ctrl + K`) 진입/종료, 메뉴 전환 시 화면 반짝임(깜빡임) 근본 원인 제거 및 스프레드시트 단일 배치 로딩 최적화 (`src/App.jsx`, `src/components/GuideContent.jsx`, `src/components/Sidebar.jsx`, `src/components/SearchModal.jsx`, `src/components/Header.jsx`, `src/components/Footer.jsx`, `src/context/GuideContext.jsx`)**
  - `App.jsx`의 `isSidebarOpen` 및 `isSearchOpen` 상태 변경 시 메인 본문(`GuideContent`, `Hero`, `FaqBoard`, `TroubleshootingWizard`)까지 연쇄 리렌더링되던 문제를 `React.memo` 및 `useCallback`으로 격리하여, 사이드바나 검색창을 여닫을 때 본문 영역이 전혀 리렌더링되지 않도록 원천 차단했습니다.
  - `GuideContent.jsx` 내부에 인라인 중첩 함수 컴포넌트로 선언되어 부모 리렌더링마다 DOM에서 언마운트·재마운트되던 `TopActions` 및 `NavigationButtons`를 일반 JSX 엘리먼트로 전환하고, `MermaidChart` SVG 인메모리 캐시(`mermaidSvgCache`) 및 `ReactMarkdown` 메모이제이션(`useMemo`)을 적용했습니다.
  - `Sidebar.jsx`에서 열림/닫힘 시 `<head>`에 스타일 태그를 동적 주입하며 레이아웃 플리커를 유발하던 `<AnimatePresence mode="popLayout">`을 제거하고, 상단 로고 이미지 2종과 카테고리 트리를 DOM에 상시 유지(`display` 토글)하여 이미지 재디코딩 깜빡임을 제거했습니다.
  - `SearchModal.jsx`를 조건부 언마운트(`return null`) 대신 DOM에 상시 유지(`visibility`/`opacity` 토글)하고 종료 시 `inputRef.current.blur()`를 안전하게 선행 호출하도록 개선하여, 포커스된 `<input>`이 DOM에서 강제 제거될 때 브라우저가 발생시키던 뷰포트 리플로우 및 포커스 복구 깜빡임을 해결했습니다.
  - `Header.jsx` 및 `Footer.jsx`의 무거운 GPU `backdropFilter: blur(...)` 합성 레이어를 고불투명 단색/그라데이션 배경으로 대체하여, 고정 오버레이(`SearchModal`)나 사이드바 너비 변경 시 발생하던 크롬/엣지 GPU 컴포지터 번쩍임을 제거했습니다.
  - 마크다운(`.md`) 파일을 빌드 타임에 동기식(`eager: true`)으로 즉시 로드하여, 메뉴 클릭 시 비동기 로딩 지연으로 인해 빈 화면이 잠깐 보였다가 본문이 튀어나오던 레이아웃 출렁임을 완전히 제거했습니다.
  - `.main-content` 스크롤 영역에 `scrollbar-gutter: stable`을 적용하여 문서 길이에 따라 우측 스크롤바가 생겼다 사라지며 화면이 좌우로 흔들리던 현상을 방지했습니다.
  - 구글 스프레드시트 데이터를 **실제 운영 서버(`xtron-guide.kr` / `main`)에서는 5분(`sessionStorage`) 캐싱**하고, **로컬 및 테스트(브랜치) 서버에서는 0초(실시간 반영)**로 동작하도록 분기 처리함과 동시에, `GuideContext.jsx`에서 1·2·3번 시트 응답을 `Promise.all` 완료 후 단일 React 배치(Batch)로 일괄 업데이트하여 테스트 서버에서도 다단계 리렌더링 깜빡임이 발생하지 않도록 개선했습니다.
- **헤더 '처음으로' 버튼 단일 아이콘화 및 사이드바 일관 플로팅 툴팁 적용 (`src/components/Header.jsx`)**
  - 기존의 캡슐형 테두리와 텍스트("처음으로")를 제거하고 깔끔한 미니멀 집 아이콘(`Home`) 단독 버튼으로 변경했습니다.
  - 마우스 오버 시 브라우저 기본 네모 툴팁 대신 사이드바와 통일된 다크 플로팅 툴팁(어두운 라운드 배경 + 상단 꼭짓점 핀)이 나타나도록 구현했습니다.
  - 헤더 퀵링크 버튼의 불필요한 브라우저 기본 `title` 속성을 제거하여 시각적 잡음을 차단했습니다.
- **메인 카피 문구 변경 및 상단 헤더 퀵메뉴(Quick Links) 접근성 확장 (`src/components/Hero.jsx`, `src/components/Header.jsx`, `src/components/Sidebar.jsx`)**
  - 메인 헤드라인을 친근하고 목적성이 뚜렷한 **`어떤 도움이 필요하신가요?`**로 업데이트했습니다.
  - 좌측 사이드바 하단에만 위치해 이동이 번거롭던 퀵메뉴(카카오톡, 브랜드스토어, 대리점안내 등)를 **상단 헤더 우측(`Header.jsx`)에도 아이콘 팝업 형태로 추가 배치**하여 PC와 모바일 어디서든 다른 서비스로 원클릭 이동할 수 있도록 개선했습니다.
  - 사이드바 메뉴의 부가 텍스트(`(FAQ)`, `(Ctrl + K)`)를 본문보다 작고 흐린 톤(`opacity: 0.65`)으로 정돈하여 가독성을 높였습니다.

---

## 📅 [2026-10-27] 구글 스프레드시트 3번 탭(FAQ) 연동 및 아코디언 전용 보드 신규 구축

### ✨ 신규 기능 (Features)
- **구글 시트 3번 탭(`FAQ`) CMS 파서 및 전역 상태 연동 (`src/utils/googleSheetsCMS.jsx`, `src/context/GuideContext.jsx`, `.env`)**
  - 별도의 `.md` 파일을 생성하지 않고도 단답형 질문과 간단한 해결 가이드를 스프레드시트 단일 탭에서 일괄 추가·수정·삭제할 수 있는 `fetchFaqFromGoogleSheet` 로더를 구현했습니다.
  - `FAQ_ID`, `Category`, `Question`, `Answer`, `Keywords`, `RelatedItemID`, `Pinned`, `Status` 8개 표준 컬럼을 지원하며, 1·2번 탭과 동일한 `Status` 기반 배포 제어(`Deploy`, `BranchDeploy`, `Hide`)가 적용됩니다.
- **FAQ 전용 아코디언 보드 컴포넌트 신규 구현 (`src/components/FaqBoard.jsx`)**
  - 상단 카테고리 필터 탭(`전체` 및 시트 내 고유 분류 자동 추출)과 실시간 키워드 검색창, 부드러운 접기/펼치기 아코디언 UI를 제공합니다.
  - `Answer` 셀 내 마크다운 문법(`**강조**`, 알림 박스 `> [!TIP]`, 줄바꿈 `Alt+Enter`) 및 Cloudflare R2 이미지/MP4 스마트 비디오 플레이어(`VideoPlayer.jsx`) 렌더링을 완벽히 지원합니다.
  - `RelatedItemID` 입력 시 답변 하단에 **`[관련 매뉴얼 보러가기]`** 직통 버튼을 자동 생성하며, 개별 질문의 직통 해시 링크(`/#FAQ-001`) 복사 기능을 제공합니다.
- **사이드바, 메인 홈(`Pinned`), 통합 검색(`Ctrl+K`), 자가진단 마법사 전면 연동 (`Sidebar.jsx`, `Hero.jsx`, `SearchModal.jsx`, `App.jsx`, `Header.jsx`)**
  - 3번 탭에 유효한 배포 항목이 1개 이상 존재할 때 좌측 사이드바 상단에 **`자주 묻는 질문 (FAQ)`** 진입 버튼이 자동 노출됩니다.
  - **1번 탭(매뉴얼) 및 3번 탭(FAQ) 통합 `Pinned` 우선순위(1~10) 연동**: 두 시트의 `Pinned` 컬럼에 `1`~`10`의 숫자가 입력된 항목들을 합산하여 숫자 오름차순으로 메인 홈(`Hero.jsx`) 하단의 `'자주 찾는 질문:'` 알약 태그에 진열합니다. 동일한 번호(예: `1`번 중복)가 입력되어도 누락 없이 모두 표시되며, **동일 번호 시 1번 탭(매뉴얼) → 3번 탭(FAQ) → 시트 내 위쪽 행 순서**로 우선 배치됩니다. (`Pinned` 값이 있는 항목이 1개 이상일 때만 영역이 노출되며 기존 하드코딩 항목은 제거되었습니다.)
  - 통합 검색 모달(`SearchModal.jsx`), 메인 검색창, 자가진단 마법사(`ResultItemID`에 `FAQ_ID` 입력 시)에서 특정 FAQ로 즉시 이동하여 해당 답변이 자동으로 펼쳐지도록 딥링크 라우팅을 구현했습니다.

---

## 📅 [2026-10-23] 커스텀 스마트 비디오 플레이어 신규 구축 및 반복재생(Loop) 제어 버튼 도입

### ✨ 신규 기능 (Features)
- **프리미엄 커스텀 비디오 플레이어 컴포넌트 신규 구현 (`src/components/VideoPlayer.jsx`)**
  - 기존 브라우저 기본 `<video controls>`의 투박한 컨트롤 바를 대체하는 엑스트론 브랜드 전용 글래스모피즘 비디오 플레이어를 신규 구축했습니다.
  - **반복재생(Loop) On/Off 토글 버튼**: 기본값은 GIF처럼 편리한 무한 반복 재생(`Loop ON`)을 유지하며, 볼트 규격이나 주의사항 텍스트 정독 시 시선 분산을 방지할 수 있도록 원클릭 `Loop OFF`(1회 재생 후 멈춤) 토글 버튼을 제공합니다.
  - **원클릭 재생 / 일시정지 (Play / Pause)**: 영상 화면 어디든 탭/클릭하거나 하단 재생 버튼을 눌러 부드럽게 정지하고 다시 재생할 수 있습니다.
  - **처음부터 다시보기 (Replay) 버튼**: 정비 중 놓친 조립 과정을 즉시 0초로 되감아 확인할 수 있는 전용 버튼을 지원합니다.
  - **인터랙티브 탐색바(Timeline Scrubber) & 타임스탬프**: 재생 구간을 클릭하여 원하는 초 단위로 즉시 이동할 수 있으며, `현재 시간 / 총 시간`이 정밀하게 표시됩니다.
  - **음소거 토글(Mute) & 전체화면(Fullscreen)**: 작은 부품이나 정밀한 손동작을 모바일/PC 화면 전체로 크게 확대하여 확인할 수 있습니다.

### 🛠️ 코드 개선 및 버그 수정 (GuideContent.jsx)
- **전체 미디어 렌더링 파이프라인에 `VideoPlayer` 전면 적용 (`src/components/GuideContent.jsx`)**
  - 마크다운 이미지 문법(`![설명](영상.mp4)`), HTML 태그(`<video src="...">`), 그리고 JSON 가이드 스텝 영상에 이르기까지 모든 동영상 요소가 신규 `VideoPlayer`로 일관되게 렌더링되도록 연동했습니다.
- **보안 정책(CSP) 미디어 로드 차단 오류 해결 (`vercel.json`)**
  - `Content-Security-Policy` 헤더에 `media-src 'self' data: blob: https:;`를 추가하여, 브라우저가 `default-src 'self'`로 폴백하며 Cloudflare R2 외부 비디오 파일 로드를 차단하던 문제를 완벽하게 해결했습니다.
  - Vercel 프리뷰 툴바 및 외부 스토리지(R2 CDN)와의 정상 통신을 위해 `script-src`, `connect-src`, `frame-src`에 Vercel 프리뷰 도메인(`https://vercel.live`) 및 환경변수(`VITE_CDN_URL`, `VITE_R2_URL`)로 관리되는 허용 도메인을 등록했습니다.
- **Cloudflare R2 `/xtron-guide/` 미디어 경로 자동 정규화 및 404 해결 (`src/components/GuideContent.jsx`)**
  - 기존 AWS S3 레거시 로직에서 `/project/xtron-guide/`를 강제로 덧붙이던 문제로 인해, R2 대시보드의 커스텀 도메인 경로(`/xtron-guide/...`)를 입력 시 `/project/`가 중복 삽입되어 이미지가 404로 출력되지 않던 현상을 수정했습니다.
  - S3 시절 작성된 기존 문서의 `project/xtron-guide/...` 경로와 신규 R2 문서의 `xtron-guide/...`, `/xtron-guide/...` 경로가 모두 단일 R2 도메인으로 정상 서빙되도록 하위 호환성을 완벽히 구현했습니다.

### 📝 마크다운 가이드 콘텐츠 업데이트
- **빠른 연결 버튼(CTA) 스타일 유틸리티 확충 및 마크다운 간소화 (`index.css`, `error-throttle.md`, `power-check.md`, `pedal.md`)**
  - 마크다운 문서 내에서 인라인 스타일이나 장황한 SVG 태그 없이도 카카오톡 상담 버튼과 대리점 안내 버튼을 생성할 수 있도록 `.md-btn-kakao` 및 `.md-btn-dealer` 전역 스타일을 구축했습니다.
  - 급발진 가이드(`error-throttle.md`)에 하드코딩되어 있던 과거 Vercel 임시 브랜치 프리뷰 URL을 표준 내부 라우트 경로(`/#throttle`)로 전면 교체하여, 어떤 도메인 환경에서도 튕김 없이 즉시 스로틀 교체 매뉴얼로 이동하도록 최적화했습니다.
  - 마크다운 기본 문법 가이드(`MARKDOWN_GUIDE.md`)에 7번 섹션으로 '빠른 연결 버튼(CTA 버튼) 넣는 법' 가이드를 공식 추가했습니다.
- **자전거 접기/펴기 가이드 (`folding.md`) 표준 동영상 문법 전환**
  - 5개 접기 단계의 HTML `<video src="...">` 태그를 표준 마크다운 문법(`![단계명](xtron-guide/basic/...)`)으로 전면 교체하여 스마트 플레이어와 안정적인 CDN 스트리밍이 연동되도록 조치했습니다.
- **배터리 보조 브라켓 장착 가이드 (`battery-braket.md`) 동영상 예시 추가**
  - 최종 결합 점검 단계에 동작 테스트용 임시 MP4 비디오를 순수 마크다운 이미지 문법(`![최종 점검 시연 영상](...)`)으로 적용했습니다.
  - 추후 Cloudflare R2에 실제 장착 시연 영상 업로드 후 `xtron-guide/...` 상대 경로 또는 R2 URL로 즉시 교체 가능하도록 가이드를 구성했습니다.

---

## 📅 [2026-10-22] 미디어 스토리지 Cloudflare R2 전환 및 CDN 단일화 (S3 ➡️ R2)

### 🚀 인프라 및 환경 설정 (Storage & CDN)
- **미디어 스토리지 전환 (AWS S3 ➡️ Cloudflare R2)**
  - 이미지, MP4 동영상, PDF 설명서 등 모든 정적 미디어 자산의 저장소를 AWS S3에서 Cloudflare R2로 전환했습니다.
  - R2 버킷에 커스텀 도메인 및 캐시 규칙(Cache-Control Rule)을 적용하여 트래픽 비용(Egress 전면 무료) 절감과 응답 속도를 최적화했습니다.
- **환경변수 일원화 및 보강 (`.env`)**
  - 신규 R2 미디어 스토리지 환경변수 `VITE_R2_URL`을 추가했습니다.
  - 기존 `VITE_CDN_URL` 및 `VITE_R2_PDF_URL`도 동일한 R2 도메인 주소를 바라보도록 통일하여 하위 호환성을 완벽하게 보장했습니다.

### 🛠️ 코드 개선 (GuideContent.jsx)
- **미디어 및 PDF 링크 해석 로직 통일 (`GuideContent.jsx`)**
  - 마크다운 이미지/동영상 처리 함수(`resolveMediaUrl`)와 PDF 다운로드 링크 처리 로직에서 `VITE_R2_URL`을 최우선으로 참조하도록 개선했습니다.
  - 이미지, MP4 비디오, PDF 설명서 모두 단일 R2 커스텀 도메인을 통해 안정적으로 서빙됩니다.

---

## 📅 [2026-10-20] 마크다운 MP4 동영상 지원 및 GIF 대체 최적화

### ✨ 신규 기능 (Features)
- **마크다운 이미지 문법을 통한 MP4/비디오 자동 변환 렌더링 (`src/components/GuideContent.jsx`)**
  - 기존 마크다운 이미지 문법(`![설명](영상.mp4)`)을 그대로 사용하여 동영상을 삽입할 수 있도록 지능형 미디어 스위처(`resolveMediaUrl`, `isVideoUrl`)를 구현했습니다.
  - 파일 확장자가 `.mp4`, `.webm`, `.mov`, `.ogg`인 경우 브라우저가 재생하지 못하는 `<img>` 태그 대신 `<video>` 태그로 자동 변환 렌더링됩니다.
  - 용량이 무거운 GIF 대신 압축률이 높은 MP4/WebM 비디오를 호스팅하여 사용할 때 GIF처럼 **무한 자동 재생(`autoPlay`, `loop`, `muted`, `playsInline`)**되도록 최적화했습니다.
  - 사용자가 일시정지하거나 재생 구간을 탐색할 수 있도록 비디오 컨트롤러(`controls`)를 함께 제공합니다.
- **HTML `<video>` 태그 및 스토리지 경로 자동 정규화 지원 (`src/components/GuideContent.jsx`)**
  - 마크다운 본문에 `<video src="...">` HTML 태그를 직접 작성하더라도 동일하게 일관된 스타일(최대 600px, 둥근 모서리, 중앙 정렬 등)과 자동 재생 옵션이 적용됩니다.
  - S3 / Cloudflare R2의 풀 URL(`https://...`)뿐만 아니라, 기존 이미지처럼 CDN 상대 경로(`project/xtron-guide/...` 또는 `parts/...`)를 적어도 환경변수(`VITE_CDN_URL`) 기반의 절대 경로로 자동 보정 결합됩니다.
- **JSON 가이드 단계(JSON Steps) 동영상 호환 지원 (`src/components/GuideContent.jsx`)**
  - CMS나 로컬 JSON 데이터의 `step.image`에 MP4 영상 파일이 입력되더라도 자동으로 `<video>`로 분기하여 정상 재생되도록 안정성을 강화했습니다.

---

## 📅 [2026-10-18] 자가진단 마법사 복원 및 구글 시트 2번 탭 Status 연동

### ✨ 기능 복원 및 고도화 (Features & UX)
- **사이드바(좌측 패널) 및 메인 홈 '자가진단 마법사' 진입 버튼 복원 (`Sidebar.jsx`, `Hero.jsx`)**
  - 사이드바 구조 개편 시 임시 숨김 처리되어 있던 '자가진단 마법사' 바로가기 버튼(`Sparkles` 아이콘)을 사이드바(확장/축소 모드 모두)와 메인 홈 배너에 정상 복원했습니다.
  - 마법사 버튼 클릭 시 자가진단 마법사 화면(`activePage === 'troubleshooting-wizard'`)으로 자연스럽게 라우팅됩니다.

### 🛡️ 안정성 및 구글 스프레드시트 2번 탭(자가진단봇) Status 연동 (`googleSheetsCMS.jsx`)
- **구글 시트 2번 탭(WizardFlow)의 Status 기반 노출 제어 일원화**
  - 1번 탭(가이드 목차)과 동일하게 2번 탭의 각 문답 행에도 `Status` 컬럼(`Deploy`, `BranchDeploy`) 기준을 적용하여, 배포 환경(라이브 서버: `Deploy`만 노출, 로컬/테스트 서버: `BranchDeploy` 및 `Deploy` 노출)에 맞게 옵션이 필터링되도록 보강했습니다.
  - 2번 탭의 시작 노드(`start`)에 유효한 `Status` 옵션이 1개 이상 존재할 때만 사이드바 및 메인 홈에 '자가진단 마법사' 버튼이 자동으로 노출되며, 모든 항목이 비활성화되거나 미배포 상태일 경우 버튼이 자동으로 숨겨지도록 반응형 노출 로직을 적용했습니다.
  - 비정상적인 빈 행 무시 및 노드 ID / 옵션 라벨 공백 트림 처리를 강화하여 파싱 안정성을 확보했습니다.

---

## 📅 [2026-09-10] R2 버킷 PDF URL 설정 및 다운로드 링크 적용

### ✨ 환경 설정 및 콘텐츠 업데이트
- **R2 버킷 주소 설정 (`.env`)**
  - Cloudflare R2 버킷의 외부 접근용 URL을 환경변수에 적용하여 안전하게 PDF 다운로드 라우팅을 구성했습니다.
- **다운로드 마크다운 업데이트 (`downloads.md`)**
  - 새로 업로드된 `manual/2026_qualibike_manual_v1.pdf` 파일을 참조하도록 다운로드 링크를 갱신했습니다.

### 🐛 버그 수정 및 안정성 향상 (Bug Fixes & Stability)
- **외부 링크(해시) 접속 시 메인 화면으로 튕기는 현상 완벽 수정 (`App.jsx`)**
  - 브라우저에 특정 가이드 주소(예: `/#battery-guide`)를 직접 입력하거나 링크 복사로 접속했을 때, 구글 시트 데이터 로딩 직후 `AnimatePresence`의 애니메이션 스케줄링과 상태 업데이트가 충돌하여 본문에 메인 화면(Hero)이 노출되는 심각한 Race Condition 버그를 수정했습니다.
  - 데이터 로드 완료 및 초기 라우팅 해시 검증이 모두 완료되기 전까지는 불필요한 메인 화면 렌더링을 차단하고 로딩 스피너를 유지하도록 `isInitialRouteResolved` 상태를 추가하여 렌더링 안정성을 확보했습니다.
  - 브라우저 뒤로 가기(popstate) 이벤트 핸들러의 클로저(Closure)에 이전 데이터가 갇혀있는 버그를 해결하기 위해 `useEffect` 의존성 배열을 보강하고, 불필요한 URL `pushState` 중복 실행을 방지했습니다.

---

## 📅 [2026-09-08] 사이드바 메뉴 빈 폴더 생략 및 직통 링크(Direct Link) 렌더링 추가

### ✨ UX 개선 및 기능 고도화 (UX Improvements & Features)
- **빈 하위 카테고리 폴더(아코디언) 생성 방지 및 직통 연결 (`googleSheetsCMS.jsx`, `Sidebar.jsx`)**
  - 스프레드시트 작성 시 `SubCategoryTitle` 또는 `ChildCategoryTitle` 열을 비워두면 의미 없는 빈 아코디언 폴더가 생성되던 문제를 해결했습니다.
  - 하위 항목이 필요 없는 단일 메뉴(예: 설명서 다운로드)의 경우, 중간 단계(Sub, Child)를 비워두면 사이드바에서 메인 타이틀(Category) 자체가 바로 본문으로 이동하는 '직통 링크(버튼)'로 똑똑하게 렌더링되도록 로직을 개선하여 클릭 뎁스(Depth)를 최소화했습니다.

---
## 📅 [2026-09-08] PWA PDF 런타임 캐싱 설정 추가

### ✨ 신규 기능 (Features)
- **PDF 다운로드 페이지 마크다운(Markdown) 기반 전환 (`downloads.md`, `GuideContent.jsx`)**
  - 기존에 독립된 하드코딩 컴포넌트(`Downloads.jsx`)로 존재하던 다운로드 페이지를 완전히 제거하고, 구글 스프레드시트 CMS에서 다른 문서들처럼 자유롭게 순서와 내용을 제어할 수 있도록 순수 마크다운 파일(`downloads.md`) 기반으로 개편했습니다.
  - **마크다운 커스텀 뷰어 업그레이드**: 마크다운 파일 내에서 `.pdf` 파일 확장자를 가진 링크(예: `[설명서 | 기본 조작 가이드](manual1.pdf)`)를 작성하면, 기존 `Downloads.jsx` 컴포넌트처럼 예쁘고 큼직한 '다운로드 버튼' UI(아이콘, 그림자, 호버 효과 포함)로 자동 변환 렌더링되도록 `a` 태그 렌더러를 고도화했습니다.
  - 다운로드 버튼 클릭 시 환경변수에 등록된 외부 스토리지 주소가 자동으로 결합되어 비용 효율적인 다운로드가 즉시 수행됩니다.
- **외부 스토리지 호스팅 환경변수 추가 (`.env`)**
  - 환경변수를 신설하여 스토리지 주소를 쉽게 교체할 수 있도록 확장성을 확보했습니다.

### 🐛 버그 수정 및 안정성 향상 (Bug Fixes & Stability)
- **CMS 스프레드시트 빈 행 쓰레기 데이터 렌더링 버그 수정 (`googleSheetsCMS.jsx`)**
  - 구글 스프레드시트 하단에 실수로 생성된 빈 행(예: 체크박스 값 `FALSE`만 있는 수백 개의 빈 줄)들을 파서가 읽어들여 사이드바 맨 밑에 이름 없는 유령 카테고리(`>`)와 엄청나게 긴 빈 공간을 생성해버리는 버그를 수정했습니다. 이제 ID나 제목이 없는 의미 없는 행은 파서가 자동으로 완전히 무시합니다.
- **탑레벨 아이템(직속 아이템) 렌더링 후 '마법서를 찾을 수 없습니다' 에러 해결 (`GuideContext.jsx`)**
  - 스프레드시트에서 서브카테고리 없이 대분류에 직접 연결된 아이템을 추가했을 때, 사이드바에는 렌더링되나 클릭 시 라우팅 목록(`allGuideItems`)에서 누락되어 오류 페이지로 튕기는 버그를 수정했습니다. 이제 대분류 직속 아이템도 정상적으로 라우팅을 찾아갑니다!
- **CMS 빈 서브카테고리(중분류) 렌더링 버그 수정 (`googleSheetsCMS.jsx`)**
  - 스프레드시트에서 `SubCategoryID`(중분류)를 비워두고 단일 메뉴로 설정할 경우, 시스템이 강제로 이름 없는 빈 중분류 폴더를 생성하여 사이드바에 의미 없는 스크롤과 빈 공간이 발생하는 문제를 해결했습니다.
  - 이제 중분류를 비워두면 자동으로 대분류의 직속 단일 아이템으로 인식되어, 사이드바에서 아코디언 폴더 없이 즉시 클릭 가능한 깔끔한 버튼 형태로 렌더링됩니다.

### ✨ 기능 추가 및 비용 최적화 (Features & Optimization)
- **Vite PWA (Workbox) PDF 런타임 캐싱 적용 (`vite.config.js`)**
  - 서비스 워커를 통해 배포된 PDF 파일(`.pdf`)을 브라우저 로컬 캐시에 저장(`runtimeCaching`)하도록 설정을 추가했습니다. 
  - 사용자가 한 번 다운로드한 PDF 문서를 오프라인 상태에서도 다시 열람할 수 있으며, 불필요한 트래픽 발생을 방지하여 데이터 전송 비용을 최적화했습니다. (최대 10개 파일, 30일 보관)

### 📝 문서화 (Documentation)
- **관리자용 마크다운 가이드 문서 업데이트 (`admin.md`)**
  - 메인 화면 검색창 하단에 노출되는 "자주 찾는 질문" 추천 키워드(태그)를 프론트엔드 코드(`Hero.jsx`)에서 직접 수정하고 관리하는 방법과 주의사항을 7번 항목으로 새롭게 추가했습니다.
---

## 📅 [2026-08-25] 사이드바 아이템 툴팁 추가

### ✨ 기능 추가 및 접근성 향상 (Features & Accessibility)
- **사이드바 메뉴 아이템 툴팁(Title) 추가 (`src/components/Sidebar.jsx`)**
  - 사이드바 메뉴 텍스트가 너무 길어서 말줄임표(`...`)로 잘릴 때, 마우스를 올리면 전체 텍스트 내용이 브라우저 기본 툴팁으로 표시되도록 `<button>` 요소에 `title` 속성을 추가했습니다.

---

## 📅 [2026-08-19] CDN 기본 URL 폴백 및 킥스탠드(타입 A, B) 이미지/로컬 메뉴 보완

### 🐛 버그 수정 및 안정성 향상 (Bug Fixes & Stability)
- **`Ctrl + K` 검색 단축키 한글 입력기(IME) 및 캡스락 호환성 강화 (`src/App.jsx`)**
  - 한글 키보드 입력 상태(IME 조합 중 `e.key === 'ㅏ'`)나 Shift/Caps Lock 조합 시 브라우저 주소창 검색으로 넘어가던 현상을 방지하도록 물리키 `e.code === 'KeyK'` 및 Capture 페이즈 단축키 이벤트를 적용했습니다.
- **클라우드 스토리지 키 경로(`/` 유무 및 프로젝트 경로 포함 여부) 자동 정규화 (`src/components/GuideContent.jsx`)**
  - 스토리지 콘솔에서 키를 복사할 때 맨 앞 슬래시(`/`)가 없거나 프로젝트 폴더 경로가 없는 형태로 복사되더라도 자동으로 올바른 주소를 붙여 CDN에서 정상 로드되도록 정규화 로직을 강화했습니다.
- **CDN 이미지 경로 폴백 추가 (`src/components/GuideContent.jsx`, `Header.jsx`, `Sidebar.jsx`)**
  - 이미지 전용 환경변수가 설정되어 있지 않은 환경에서도 상대 경로 이미지 및 로고가 정상적으로 CDN 주소를 바라보도록 기본값(Fallback) 처리를 구현했습니다.
  - 이로 인해 킥스탠드 타입 A(`kickstand-TypeA.md`) 및 타입 B(`kickstand-TypeB.md`)를 포함한 모든 마크다운 내부 이미지 렌더링 미출력 현상을 해결했습니다.

### 📋 가이드 데이터 및 로컬 메뉴 보완 (`src/data/guides.jsx`)
- **로컬 가이드 메뉴에 킥스탠드(타입 A, B) 항목 추가**
  - CMS(구글 스프레드시트) 외 오프라인/로컬 폴백 메뉴 데이터(`guidesData`)에도 `kickstand-TypeA` 및 `kickstand-TypeB` 항목을 추가하여 연결성을 보장했습니다.
- **썬투어 싯포스트 가이드(`src/data/markdown/parts/suntour-seatpost.md`) 이미지 정보 반영**
  - 기존 `basic/`에서 `parts/`로 이동된 `parts/suntour-seatpost.md` 파일에 사용자의 최신 이미지 마크다운 수정본을 즉시 업데이트 반영했습니다.

---

## 📅 [2026-08-18] 부품 관련 마크다운 파일 parts 디렉토리 정리

### 📁 파일 구조 개편 (Refactoring & Organization)
- **부품 관련 MD 파일 `src/data/markdown/parts/` 디렉토리로 이동 및 경로 분리**
  - 기존 `src/data/markdown/basic/`에 위치하던 부품 관련 마크다운 문서 9종을 새로 생성된 `src/data/markdown/parts/` 디렉토리로 이동하여 체계적으로 분리 정리했습니다.
  - 이동된 파일:
    - `pedal.md`
    - `kickstand-TypeA.md`
    - `kickstand-TypeB.md`
    - `battery-braket.md`
    - `Frontrack-TypeC.md`
    - `suntour-seatpost.md`
    - `brake-pad.md`
    - `lcd-display-replacement.md`
    - `keybox-replacement.md`
- **가이드 데이터 참조 경로 업데이트 (`src/data/guides.jsx`)**
  - 이동된 파일(`pedal.md`, `suntour-seatpost.md` 등)의 `markdownFile` 참조 경로를 `parts/...`로 일치하도록 업데이트했습니다.
  - `lcd/`에서 `lcd-manual/`로 변경된 LCD 가이드 마크다운 파일들의 참조 경로(`lcd-manual/...`)를 업데이트했습니다.

---

## 📅 [2026-07-28] 영문 및 한글 폰트 단일화 (페이퍼로지 전면 적용)

### ✨ 기능 추가 및 문서화 (Features & Documentation)
- **페달 장착 가이드(`pedal.md`) 마크다운 포맷팅 전면 개편 및 가독성 개선**
  - 제목 크기를 키우고(`####` -> `###`) 각 단락 앞에 직관적인 이모지(🛠️, 🔍, 🔧, ⚠️, ✅, 🚑, 📊)를 추가하여 시각적 계층 구조를 명확히 했습니다.
  - "손으로 먼저 가결합", "우측은 시계 방향, 좌측은 반시계 방향" 등 헷갈리기 쉽고 치명적인 안전 정보를 `> [!IMPORTANT]`, `> [!WARNING]` 등의 깃허브 스타일 경고 알림 박스로 분리하여 눈에 잘 띄게 강조했습니다.
  - 고객센터 및 전국 대리점 바로가기 버튼 2종을 '문제 해결' 아코디언 내부 하단에 나란히 배치했습니다.

### 💄 스타일 및 최적화 (Styling & Optimization)
- **페달 장착 가이드(`pedal.md`) 및 마크다운 뷰어 Mermaid 다이어그램 렌더링 개선**
  - 페달 조립 순서도(가로형)의 각 노드 텍스트에 줄바꿈(`<br>`)을 적용하여 다이어그램이 가로로 지나치게 길어지거나 세로로 너무 뚱뚱해지지 않도록 황금비율(Aspect Ratio)을 맞췄습니다.
  - 모바일이나 좁은 화면에서 다이어그램이 억지로 작아져 글씨가 뭉개지는 현상을 방지하기 위해, `GuideContent.jsx`의 렌더러에 `minWidth: '600px'` 제한과 가로 스크롤(`overflowX: 'auto'`)을 도입하여 사용자가 스와이프하여 선명하게 볼 수 있도록 개선했습니다.
- **불필요한 구글 폰트(`Outfit`) 제거 (`index.html`, `index.css`)**
  - 페이퍼로지(`Paperozi`) 폰트가 영문과 한글을 모두 완벽하게 지원하므로, 기존에 영어 폰트로 사용되던 `Outfit` 폰트 링크를 `index.html`에서 삭제하여 초기 로딩 속도를 최적화했습니다.
  - `src/index.css`의 `--font-body` 선언부에서 2순위로 지정되어 있던 `'Outfit'`을 제거하여 페이퍼로지 폰트가 앱 전체에 일관되게 단일 적용되도록 수정했습니다.

---

## 📅 [2026-07-24] 보조 브라켓 장착 방법 시각화 추가 및 CMS 필터링 기능 구현

### ✨ 신규 기능 (Features)
- **CMS (스프레드시트) 배포 상태 제어 시스템 고도화 (`googleSheetsCMS.jsx`)**
  - 라이브(메인) 서버와 테스트(브랜치) 서버를 도메인(`xtron-guide.kr`) 기준으로 분리하여 다른 노출 규칙을 적용했습니다.
  - 매뉴얼 가이드 연동은 물론 자가진단 마법사(Wizard) 연동에도 동일하게 적용되었습니다.
  - **[배포 상태별 노출 규칙 표]**
    
    | `Status` 입력값 | 라이브 서버 (Main) | 테스트 서버 (Branch) | 비고 (설명) |
    | :--- | :---: | :---: | :--- |
    | **Deploy** | 🟢 노출 | 🟢 노출 | 정식 라이브 배포 완료 상태 |
    | **BranchDeploy** | ❌ 숨김 | 🟢 노출 | 신규 작업 중, 브랜치에서만 테스트 노출 |
    | **Hold / Delete** | ❌ 숨김 | ❌ 숨김 | 전체 숨김 처리 및 사용 중단 (삭제) 상태 |

### 📝 문서화 (Documentation)
- **자전거 안장 높이 가이드 시각화 및 UI 개선 (`seat-height.md`)**
  - 마크다운 문법을 리스트 형태로 교정하여 불필요한 줄간격을 통일했습니다.
  - 올바른 안장 높이 찾는 법(1~4단계)과 조절 순서(1~5단계)의 직관성을 위해 각각 Mermaid 다이어그램(순서도)을 추가했습니다.
  - 안전 한계선 경고문에는 `> [!CAUTION]`, 조절 팁에는 `> [!TIP]`, 모델 안내에는 `> [!NOTE]`를 적용하여 가시성을 극대화했습니다.
  - 이해를 돕기 위해 각 핵심 단계(올바른 발 위치, 클램프 여닫기, 안전 한계선 확인, 안장 코 정렬)에 추후 실제 사진을 넣을 수 있도록 임시 이미지(Placeholder) 영역을 지정해 두었습니다.
- **관리자용 마크다운 가이드 문서 업데이트 (`admin.md`)**
  - 마크다운 문서 내 HTML 태그(`<br>`, `<span>` 등) 활용 방법과 렌더링 충돌(Mermaid 에러 등) 방지를 위한 2가지 핵심 주의사항을 5번 항목으로 추가했습니다.
- **모든 마크다운(MD) 문서 내 깨진 이미지 일괄 수정 (글로벌 패치)**
  - `handle-height.md`, `pedal.md`, `error-throttle.md`, `kickstand.md` 등 총 8개의 문서에 존재하던 엑스박스(존재하지 않는 로컬 경로 참조) 이미지를 모두 색출했습니다.
  - 해당 이미지들을 각 사진의 설명(Alt Text)이 적힌 `placehold.co` 회색 임시 박스로 일괄 변환하여, 사용자가 시각적으로 불쾌감을 느끼지 않도록 UI를 깔끔하게 정돈했습니다.

---

## 📅 [2026-07-23] 검색 플레이스홀더 텍스트 변경

### 💄 스타일 및 UI 개선 (Styling)
- **검색 텍스트 변경 (`Sidebar.jsx`)**
  - 사이드바가 열려있을 때 표시되는 검색 텍스트를 `"가이드 검색"` → `"검색 Ctrl + K"`로 변경하여 단축키를 안내합니다.

---

## 📅 [2026-07-22] 사이드바 4단계 계층 구조 개편 및 UI/UX 개선

### ✨ 주요 변경 사항 (Features)
- **UI/UX 개선 (UI/UX Improvements)**
  - **마크다운(MD) 뷰어 엔진 대규모 업그레이드 (`feature/upgrade-md` 브랜치)**
    - `rehype-raw` 플러그인을 도입하여 마크다운 내 `<details>`, `<summary>` 등 HTML 태그 렌더링(아코디언 UI)을 지원합니다.
    - `mermaid` 다이어그램 엔진을 자체 내장하여 마크다운 코드 블록(`graph TD` 등)을 깔끔한 SVG 순서도/흐름도로 자동 렌더링합니다.
    - 깃허브 스타일 알림 박스 지원: `> [!NOTE]`, `> [!CAUTION]` 등의 인용문을 감지하여 Lucide React 아이콘과 함께 색상이 적용된 직관적인 디자인 박스로 커스텀 렌더링합니다.
    - 적용 확인용으로 기존 `basic/pedal.md` 문서 하단에 아코디언 및 Mermaid 다이어그램 예제를 임의로 삽입하여 테스트를 마쳤습니다.
- **사이드바 4단계 구조 확장 (`Sidebar.jsx`, `googleSheetsCMS.jsx`)**
  - 기존 3단계(`대분류` > `중분류` > `소분류` > `본문`)로 유연하게 확장했습니다.
  - 구글 스프레드시트에 `ChildCategoryID`와 `ChildCategoryTitle` 열을 추가하여 소분류 데이터를 파싱하도록 파서를 개선했습니다.
  - 소분류가 필요 없는 항목은 빈칸 처리 시 기존처럼 3단계로 동작하도록 하위 호환성을 완벽하게 보장합니다.
  - 검색 및 마법사 기능 호환성을 위해 로컬 가이드 데이터(`guides.jsx`)의 `allGuideItems` 평탄화 로직을 업데이트했습니다.

- **사이드바 컴포넌트 렌더링 최적화 (`Sidebar.jsx`)**
  - 소분류 항목의 열림/닫힘(Accordion) 상태 관리를 위한 `openChildCategories` 로직을 추가했습니다.
  - 토스페이먼츠 스타일의 시각적 계층 분리를 위해, 4단계 최하위 본문 렌더링 시 여백(padding)을 조절했습니다 (`level = 3`).

### 💄 스타일 및 디자인 개선 (Styling)
- **전역 폰트 강제 적용 확인 (`index.css`)**
  - 전체 시스템에 `Paperozi` 폰트가 최우선으로 적용되어 있도록 폰트 선언부를 재점검하고 확인했습니다.


### 📝 문서화 (Documentation)
- **관리자용 마크다운 작성 가이드 문서 추가 (`markdown-guide.md`)**
  - 사이트 내(좌측 메뉴)에서 일반 관리자나 사용자가 바로 참고할 수 있도록 `src/data/markdown/admin/markdown-guide.md` 파일을 생성하여 알림 박스, 아코디언, 다이어그램 등 다채로운 마크다운 작성법 예시를 추가했습니다.
- **CMS 가이드라인 업데이트 (`README.md`)**
  - 마크다운 문서 및 구글 스프레드시트 관리법 가이드의 작성 예시를 프로젝트 컨텍스트에 맞게 **'자전거 AS 매뉴얼(배터리 가이드)'** 관련 예시로 전면 교체했습니다.
  - 새롭게 추가된 선택적 소분류(ChildCategory) 사용 팁을 추가하여 관리자가 혼동 없이 작성할 수 있도록 문서화했습니다.
  - 마크다운 에디터 역할을 하는 일반 유저가 브랜치나 PR 없이 안전하게 동시 작업할 수 있도록 **작업 영역(폴더) 분리**를 통한 깃허브 충돌(Conflict) 방지 팁을 추가했습니다.

---

## 📅 [2026-07-22] 소분류 아이템 연결 버그 수정 및 UI 개선 (2차)

### 🐛 버그 픽스 (Bug Fixes)
- **소분류(ChildCategory) 아이템 "준비되지 않음" 페이지 연결 버그 수정 (`GuideContext.jsx`)**
  - 원격(구글 시트) 데이터 로딩 시 `allGuideItems` 평탄화 로직이 `subCat.items`만 수집하고 `childCategories` 내부의 아이템을 누락하고 있었습니다. 이로 인해 소분류에 속한 아이템을 클릭하면 마크다운 파일이 연결되지 않고 "준비되지 않았습니다" 페이지로 이동하던 문제를 수정했습니다.

### 💄 스타일 및 UI 개선 (Styling)
- **사이드바 트리 구조 가이드라인 추가 (`Sidebar.jsx`)**
  - IDE(VS Code)의 들여쓰기 가이드 스타일로 계층별 좌측에 얇은 수직선(`1px solid #dde3ea`)을 적용하여 소속 관계를 시각적으로 명확하게 표시합니다.
- **소분류 없는 아이템 정렬 순서 변경 (`Sidebar.jsx`)**
  - 중분류 내에서 소분류(ChildCategory)가 먼저 표시되고, 소분류에 속하지 않는 일반 아이템은 **하단에 배치**되도록 렌더링 순서를 변경했습니다.
- **검색 툴팁 변경 (`Sidebar.jsx`)**
  - 검색 버튼 툴팁을 `"가이드 검색"` → `"검색 Ctrl + K"`로 변경하여 단축키를 안내합니다.
