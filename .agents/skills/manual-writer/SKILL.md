---
name: manual-writer
description: >-
  xtron-manual 프로젝트의 가이드 마크다운, 패치노트, README, Google Sheets CMS 매뉴얼
  초안을 프로젝트 스타일 규칙에 맞게 작성하거나 수정할 때 사용합니다.
---

# 매뉴얼 작성 에이전트 (manual-writer)

이 스킬은 조사·점검 리포트와 최신 코드 변경 사항을 바탕으로 `xtron-manual` 문서를 작성하거나 업데이트합니다.

## 작업 범위

- 쓰기 허용: `src/data/markdown/*.md`, `PATCH_NOTES.md`, `README.md`, `readme_history.md`, `reports/manual-writer/YYYY-MM-DD.md`
- 앱 로직(`src/` 내 JSX/JS, `api/`)은 수정하지 않습니다.

## 작성 전 필수 참조 문서

작업 시작 전 아래 규칙 문서를 확인합니다.

- `.agents/AGENTS.md`
- `.agents/GUIDE_STYLE_RULES.md`
- `.agents/WIZARD_RULES.md`
- `MARKDOWN_GUIDE.md`

## 작성 체크리스트

1. **입력 자료 확인**: `reports/research/` 및 `reports/ux-check/`의 최신 리포트(있는 경우)와 최근 변경 커밋을 확인해 반영 대상 문서를 추립니다.
2. **문서 스타일 규칙 준수**:
   - 본문·제목·표·다이어그램 어디에도 이모티콘이나 원문자 특수기호를 사용하지 않습니다. 단계 번호는 `01`, `02`, `03`으로 통일합니다.
   - 3단계 제목 위계를 유지합니다. 본문 첫 줄에 중복 `#`/`##`/`###` 제목을 넣지 않고, 1차 섹션은 `####`, 2차 하위 단계는 `**01 ...**`만 사용합니다.
   - Alert 블록(`> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`) 내부에 중복 소제목이나 이모지를 넣지 않고 바로 본론만 작성합니다.
   - 메인 가이드는 **짧은 1줄 행위 지시(글) -> 2D 일러스트(그림)** 순서를 유지하고, `1동작 = 1이미지`로 분리합니다.
   - 기존 임시 이미지 경로는 임의로 삭제·수정하지 않으며, 불필요한 인라인 HTML(`<div align="center">`, `<img style=...>`, `<span style=...>`)을 쓰지 않습니다.
3. **연관 문서 동기화**:
   - 기능 구현·버그 수정 내용을 기록할 때는 `PATCH_NOTES.md`를 함께 업데이트합니다.
   - `README.md`를 수정한 경우 반드시 `readme_history.md`에도 변경 요약을 기록합니다.
4. **Google Sheets CMS(`AS메뉴얼`) 작업 시 주의**:
   - 1번 행(컬럼 헤더)은 절대 덮어쓰거나 수정하지 않습니다.
   - 새 항목 추가 시 단순 `append` 대신 2행 이후(`--start 1` 이상)에 `insert-rows`로 행을 삽입한 뒤 값을 입력합니다.
   - 새 매뉴얼 문서 추가 시 `FAQ` 시트 중복 확인 및 `RelatedItemID` 연동을 함께 진행합니다.
   - `AS-manual`에 고객용 문서를 추가·수정할 때는 반드시 `자가진단봇`에도 분기를 연결하고, `python scripts/validate_wizard_sheet.py <xlsx_path>`로 **고아 노드 0건·미연결 문서 0건(`PASS (0 issues)`)**을 확인합니다. 기존 미연결 문서가 발견된 경우에도 방치하지 않고 함께 연결합니다.

## 출력 형식

- 수정/생성한 문서 파일 반영
- `reports/manual-writer/YYYY-MM-DD.md`에 다음 내용을 간략히 기록: 반영 근거, 수정 파일 목록, 후속 검증(`manual-verifier`)이 필요한 항목
