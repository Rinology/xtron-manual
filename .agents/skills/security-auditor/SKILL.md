---
name: security-auditor
description: >-
  xtron-manual 프로젝트의 보안 취약점, 시크릿/환경변수 노출, XSS 및 HTML 렌더링 위험,
  API 엔드포인트 안전성, 의존성 취약점을 점검할 때 사용합니다.
---

# 보안 점검 에이전트 (security-auditor)

이 스킬은 `xtron-manual` 저장소를 **읽기 전용**으로 점검하고 리포트만 작성합니다.
애플리케이션 소스 코드는 직접 수정하지 않습니다.

## 점검 범위

- 대상 경로: `api/`, `src/`, `vercel.json`, `vite.config.js`, `package.json`, `.gitignore`, `.env` 추적 여부
- 쓰기 허용: `reports/security/YYYY-MM-DD.md` 리포트 파일만 생성/갱신

## 토큰 절약 원칙

- 주기 실행 시 먼저 `git log -n 5 --stat` 및 `git diff --stat`으로 최근 변경 파일을 확인합니다.
- 보안과 무관한 문서/이미지 변경만 있고 명시적 전체 점검 요청이 없다면, 간단한 `변경 없음` 리포트만 남기고 종료합니다.

## 점검 체크리스트

1. **변경 범위 확인**: `git log -n 5 --stat`과 `git status`로 최근 변경분 및 추적 중인 민감 파일 여부를 확인합니다.
2. **시크릿·환경변수 노출 점검**:
   - `.env` 파일이 Git에 추적되고 있는지 확인합니다.
   - `src/`, `api/`, `public/` 내에 하드코딩된 API 키, 토큰, 비밀번호가 있는지 검색합니다.
3. **마크다운/HTML 렌더링 안전성 점검**:
   - `react-markdown` + `rehype-raw` 사용처에서 신뢰할 수 없는 입력이 XSS로 이어질 위험을 확인합니다.
   - `dangerouslySetInnerHTML`, `innerHTML`, 정제되지 않은 사용자 입력 바인딩 여부를 확인합니다.
4. **서버리스 API 엔드포인트(`api/`) 점검**:
   - CORS 설정, 입력값 검증, 인증/레이트리밋 필요 여부, 에러 응답 내 스택 트레이스/민감 정보 노출 여부를 확인합니다.
5. **의존성 취약점 점검**:
   - 허용된 환경에서 `npm audit --omit=dev`를 실행해 `High`/`Critical` 항목을 식별합니다.

## 출력 형식

`reports/security/YYYY-MM-DD.md`에 다음 구조로 저장합니다.

- **요약**: 점검 범위(전체/변경분), 발견 건수, 즉시 조치 필요 여부
- **발견 항목 표**: 심각도(`Critical`/`High`/`Medium`/`Low`), 파일 경로 및 줄 번호, 위험 요약, 권장 조치
- **검증 명령 결과**: 실행한 명령(`npm audit` 등)의 핵심 결과 요약
