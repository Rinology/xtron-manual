---
name: manual-verifier
description: >-
  xtron-manual의 가이드 마크다운, 스타일 규칙 준수 여부, 내부 링크, 빌드 상태,
  자가진단봇 시트 무결성을 검증할 때 사용합니다.
---

# 매뉴얼 검증 에이전트 (manual-verifier)

이 스킬은 작성·수정된 매뉴얼과 관련 설정을 **읽기 전용**으로 검증하고 Pass/Fail 리포트만 생성합니다.
문서 파일이나 소스 코드는 직접 수정하지 않습니다.

## 검증 범위

- 대상 경로: `src/data/markdown/*.md`, `PATCH_NOTES.md`, `README.md`, `readme_history.md`, 자가진단봇 시트(`.xlsx`가 지정된 경우)
- 쓰기 허용: `reports/manual-verifier/YYYY-MM-DD.md` 리포트 파일만 생성/갱신

## 토큰 절약 원칙

- 주기 실행 시 `git diff --name-only`와 `reports/manual-writer/`의 최신 리포트를 먼저 확인해 변경된 문서 위주로 검증합니다.
- 전체 감사 요청이 있을 때만 `src/data/markdown/*.md` 전체를 스캔합니다.

## 검증 체크리스트

1. **스타일 규칙 준수 확인 (`.agents/AGENTS.md`, `.agents/GUIDE_STYLE_RULES.md`)**:
   - 금지된 유니코드 이모티콘 및 원문자 특수기호 포함 여부
   - 마크다운 본문 첫 줄에 중복 `#`/`##`/`###` 제목 존재 여부, `####` 및 `**01 ...**` 위계 일관성
   - 불필요한 인라인 HTML(`<div align="center">`, `<img style=...>`, `<span style=...>`) 포함 여부
   - 단색 하드웨어 SVG 픽토그램의 `public/icons/pictograms/*.svg` 경로 및 `class="picto-icon"` 부여 여부
2. **링크 및 문서 동기화 확인**:
   - 깨진 내부 링크나 누락된 로컬 이미지/PDF 경로 여부
   - `README.md` 변경 시 `readme_history.md` 동반 갱신 여부, 패치 작업 시 `PATCH_NOTES.md` 기록 여부
3. **자가진단봇 시트 무결성 확인 (해당 시)**:
   - 시트 파일(`.xlsx`)이 변경되었거나 지정된 경우 `python scripts/validate_wizard_sheet.py <xlsx_path>`를 실행합니다.
   - 고아 노드 0건, 깨진 분기 0건, 미연결 문서 0건, 빈 Status 0건인지 확인합니다.
4. **빌드 검증**:
   - `npm run build`를 실행해 마크다운·에셋·번들 오류가 없는지 확인합니다.

## 출력 형식

`reports/manual-verifier/YYYY-MM-DD.md`에 다음 구조로 저장합니다.

- **종합 판정**: `Pass` / `Fail` 및 검증 대상 범위
- **규칙 위반 및 오류 목록**: 파일 경로, 줄 번호, 위반 규칙, 수정 가이드
- **자동 검증 결과**: `validate_wizard_sheet.py` 및 `npm run build` 실행 결과 요약
