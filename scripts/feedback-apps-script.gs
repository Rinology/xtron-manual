/**
 * 엑스트론 가이드 고객 의견함 - 전역(Standalone) Google Apps Script 웹 앱 수신기
 *
 * [최초 설치 방법]
 * 1. https://script.google.com 에서 [새 프로젝트]를 만들어 전역 스크립트로 생성합니다.
 * 2. 기존 코드를 모두 지우고 이 파일의 내용을 그대로 붙여넣습니다.
 * 3. 아래 SPREADSHEET_URL 상수에 실제 의견함 스프레드시트 전체 주소(또는 시트 ID)를 입력합니다.
 *    (또는 [프로젝트 설정] -> [스크립트 속성]에 FEEDBACK_SPREADSHEET_URL로 등록해도 됩니다.)
 * 4. 보안 토큰(필수):
 *    - 상단 함수 드롭다운에서 generateWebhookSecret 을 선택하고 [실행]합니다.
 *    - 실행 로그에 출력된 48자 토큰을 복사합니다.
 *    - [프로젝트 설정] -> [스크립트 속성]에 키: FEEDBACK_WEBHOOK_SECRET, 값: 복사한 토큰 을 등록합니다.
 *    - Vercel 환경변수 및 로컬 .env 의 FEEDBACK_WEBHOOK_SECRET 에도 동일한 토큰을 등록합니다.
 *    - 토큰이 미설정되거나 16자 미만이면 보안상 모든 POST 요청을 차단합니다(Fail-Closed).
 * 5. 한글 헤더/드롭다운 적용(기존 영문 헤더를 한글로 전환할 때 1회만 실행):
 *    - 상단 함수 드롭다운에서 setupKoreanHeadersAndValidation 을 선택하고 [실행]합니다.
 *    - 기존 2행 이후 데이터는 건드리지 않고 1행 컬럼 헤더와 유효성 검사(드롭다운)만 갱신합니다.
 * 6. 배포:
 *    - 우측 상단 [배포] -> [새 배포] -> 유형: [웹 앱]
 *    - 다음 사용자 권한으로 실행: 나
 *    - 액세스 권한이 있는 사용자: 모든 사용자
 *    - 발급된 웹 앱 URL(.../exec)을 Vercel 환경변수 및 로컬 .env 의 FEEDBACK_APPS_SCRIPT_URL 에 입력합니다.
 */

// 전역 스크립트용 의견함 스프레드시트 주소 (전체 URL 또는 시트 ID)
const SPREADSHEET_URL = 'https://docs.google.com/spreadsheets/d/여기에_의견함_스프레드시트_ID_입력/edit';

// 보안 토큰 최소 길이 (Fail-Closed 기준)
const MIN_SECRET_LENGTH = 16;

// 한글/영문 시트명 모두 호환되도록 후보 목록을 순서대로 탐색
const SHEET_CANDIDATES = {
  feedback: ['의견목록', 'Feedbacks'],
  changelog: ['처리이력', 'ChangeLogs'],
  consent: ['동의정책', 'ConsentPolicies'],
};

// AppSheet 관계형 DB 설계 기준: 의견목록 (PK: 의견ID, FK: 동의버전 -> 동의정책.동의버전)
const FEEDBACK_COLUMNS = [
  { key: 'FeedbackID', header: '의견ID' },         // PK
  { key: 'CreatedAt', header: '접수일시' },
  { key: 'Category', header: '의견유형' },
  { key: 'PageContext', header: '접수페이지' },
  { key: 'WizardPath', header: '자가진단경로' },
  { key: 'Title', header: '제목' },                 // AppSheet Label 권장
  { key: 'Content', header: '의견내용' },
  { key: 'ModelName', header: '모델명' },
  { key: 'SubmitterName', header: '작성자명' },
  { key: 'SubmitterEmail', header: '이메일' },
  { key: 'SubmitterPhone', header: '연락처' },
  { key: 'PrivacyConsent', header: '개인정보동의' },
  { key: 'ConsentVersion', header: '동의버전' },    // FK -> 동의정책.동의버전
  { key: 'ConsentAt', header: '동의일시' },
  { key: 'Status', header: '처리상태' },
  { key: 'TargetSheet', header: '대상시트' },
  { key: 'TargetID', header: '대상항목ID' },
  { key: 'Assignee', header: '담당자' },
  { key: 'UpdatedAt', header: '최종수정일시' },
];

// AppSheet 관계형 DB 설계 기준: 처리이력 (PK: 이력ID, FK: 의견ID -> 의견목록.의견ID)
const CHANGELOG_COLUMNS = [
  { key: 'LogID', header: '이력ID' },              // PK
  { key: 'FeedbackID', header: '의견ID' },         // FK -> 의견목록.의견ID
  { key: 'ChangedAt', header: '변경일시' },
  { key: 'ActorType', header: '처리자구분' },
  { key: 'ActorName', header: '처리자명' },
  { key: 'ActionType', header: '작업유형' },
  { key: 'PrevStatus', header: '이전상태' },
  { key: 'NewStatus', header: '변경상태' },
  { key: 'TargetSheet', header: '대상시트' },
  { key: 'TargetID', header: '대상항목ID' },
  { key: 'ChangeSummary', header: '변경요약' },
  { key: 'DiffOrReference', header: '참고자료' },
];

// AppSheet 관계형 DB 설계 기준: 동의정책 (PK: 동의버전)
const CONSENT_HEADERS = [
  '동의버전',
  '시행일',
  '수집목적',
  '수집항목',
  '보유기간',
  '동의서전문',
];

const DROPDOWN_OPTIONS = {
  category: ['내용 추가 요청', '설명 이해 어려움', '오류·오타 제보', '부품·호환 문의', '기타 의견'],
  status: ['접수됨', '검토중', '반영예정', 'AI초안완료', '반영완료', '보류'],
  targetSheet: ['AS-manual', '자가진단봇', 'FAQ', 'MD문서', 'UI/코드', '해당없음'],
  actorType: ['관리자', 'AI에이전트', '시스템'],
  actionType: ['접수', '상태변경', '기존내용수정', '신규내용추가', '검토메모', '반영완료'],
};

/**
 * 전역 스프레드시트를 엽니다. (스크립트 속성 FEEDBACK_SPREADSHEET_URL 우선, 없으면 SPREADSHEET_URL 사용)
 * 전체 URL 또는 순수 스프레드시트 ID 모두 지원합니다.
 */
function openFeedbackSpreadsheet() {
  const props = PropertiesService.getScriptProperties();
  const configured = String(props.getProperty('FEEDBACK_SPREADSHEET_URL') || SPREADSHEET_URL || '').trim();

  if (!configured || configured.indexOf('여기에_의견함_스프레드시트_ID_입력') !== -1) {
    throw new Error('SPREADSHEET_URL 또는 스크립트 속성 FEEDBACK_SPREADSHEET_URL이 설정되지 않았습니다.');
  }

  if (configured.indexOf('https://') === 0 || configured.indexOf('http://') === 0) {
    return SpreadsheetApp.openByUrl(configured);
  }
  return SpreadsheetApp.openById(configured);
}

/**
 * 한글/영문 시트명 후보 중 먼저 존재하는 시트를 반환합니다.
 */
function findSheet(ss, names) {
  for (let i = 0; i < names.length; i++) {
    const sheet = ss.getSheetByName(names[i]);
    if (sheet) return sheet;
  }
  return null;
}

/**
 * 타이밍 공격 완화를 위한 상수 시간 문자열 비교 함수입니다.
 */
function constantTimeEquals(a, b) {
  const strA = String(a || '');
  const strB = String(b || '');
  if (strA.length !== strB.length) return false;
  let diff = 0;
  for (let i = 0; i < strA.length; i++) {
    diff |= strA.charCodeAt(i) ^ strB.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Google Sheets 수식 인젝션(=, +, -, @, 탭, CR 시작)을 방어하고 길이를 제한합니다.
 */
function sanitizeCellValue(val, maxLen) {
  const limit = maxLen || 3000;
  if (val === undefined || val === null) return '';
  if (typeof val === 'boolean' || typeof val === 'number') return val;

  let text = String(val).slice(0, limit);
  if (/^[=+\-@\t\r]/.test(text)) {
    text = "'" + text;
  }
  return text;
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function doGet() {
  return jsonResponse({ ok: false, error: 'Method Not Allowed' });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);

    // 1. 보안 토큰 검증 (Fail-Closed: 미설정 또는 16자 미만이면 무조건 거부)
    const expectedSecret = String(
      PropertiesService.getScriptProperties().getProperty('FEEDBACK_WEBHOOK_SECRET') || ''
    ).trim();

    if (expectedSecret.length < MIN_SECRET_LENGTH) {
      return jsonResponse({ ok: false, error: 'Server secret not configured' });
    }

    let payload;
    try {
      payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    } catch (_) {
      return jsonResponse({ ok: false, error: 'Invalid JSON payload' });
    }

    if (!payload || typeof payload !== 'object') {
      return jsonResponse({ ok: false, error: 'Empty payload' });
    }

    if (!constantTimeEquals(payload.secret, expectedSecret)) {
      return jsonResponse({ ok: false, error: 'Unauthorized' });
    }

    // 2. 전역 스프레드시트 및 시트 열기
    const ss = openFeedbackSpreadsheet();
    const feedbackSheet = findSheet(ss, SHEET_CANDIDATES.feedback);
    const logSheet = findSheet(ss, SHEET_CANDIDATES.changelog);

    if (!feedbackSheet || !logSheet) {
      return jsonResponse({ ok: false, error: 'Required sheets not found' });
    }

    // 3. 의견목록 행 추가 (필수 PK: FeedbackID 확인)
    if (payload.feedback && typeof payload.feedback === 'object') {
      const fbId = String(payload.feedback.FeedbackID || '').trim();
      if (!fbId) {
        return jsonResponse({ ok: false, error: 'Missing required field: FeedbackID' });
      }
      const fbValues = FEEDBACK_COLUMNS.map((col) => sanitizeCellValue(payload.feedback[col.key]));
      feedbackSheet.appendRow(fbValues);
    }

    // 4. 처리이력 행 추가 (필수 PK: LogID 확인)
    if (payload.changeLog && typeof payload.changeLog === 'object') {
      const logId = String(payload.changeLog.LogID || '').trim();
      if (!logId) {
        return jsonResponse({ ok: false, error: 'Missing required field: LogID' });
      }
      const logValues = CHANGELOG_COLUMNS.map((col) => sanitizeCellValue(payload.changeLog[col.key]));
      logSheet.appendRow(logValues);
    }

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ ok: false, error: 'Internal server error' });
  } finally {
    try {
      lock.releaseLock();
    } catch (_) {
      // ignore
    }
  }
}

/**
 * [운영자 1회 실행용] 보안 토큰(48자)을 생성해 실행 로그에 출력합니다.
 * 출력된 값을 Apps Script [스크립트 속성]과 Vercel/로컬 .env의 FEEDBACK_WEBHOOK_SECRET에 동일하게 등록하세요.
 */
function generateWebhookSecret() {
  const token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 48);
  Logger.log('FEEDBACK_WEBHOOK_SECRET = ' + token);
}

/**
 * [운영자 1회 실행용] 기존 데이터(2행 이후)는 유지한 채
 * 1행 컬럼 헤더를 한글로 갱신하고 배경색/틀고정/드롭다운 유효성 검사를 설정합니다.
 */
function setupKoreanHeadersAndValidation() {
  const ss = openFeedbackSpreadsheet();
  const feedbackSheet = findSheet(ss, SHEET_CANDIDATES.feedback);
  const logSheet = findSheet(ss, SHEET_CANDIDATES.changelog);
  const consentSheet = findSheet(ss, SHEET_CANDIDATES.consent);

  const applyHeaderStyle = function (sheet, headers) {
    if (!sheet) return;
    const range = sheet.getRange(1, 1, 1, headers.length);
    range.setValues([headers]);
    range.setBackground('#E2E8F0');
    range.setFontWeight('bold');
    sheet.setFrozenRows(1);
  };

  const applyDropdown = function (sheet, colIndex, values) {
    const rule = SpreadsheetApp.newDataValidation()
      .requireValueInList(values, true)
      .setAllowInvalid(false)
      .build();
    sheet.getRange(2, colIndex, 999, 1).setDataValidation(rule);
  };

  if (feedbackSheet) {
    applyHeaderStyle(
      feedbackSheet,
      FEEDBACK_COLUMNS.map((c) => c.header)
    );
    applyDropdown(feedbackSheet, 3, DROPDOWN_OPTIONS.category);     // 의견유형
    applyDropdown(feedbackSheet, 15, DROPDOWN_OPTIONS.status);      // 처리상태
    applyDropdown(feedbackSheet, 16, DROPDOWN_OPTIONS.targetSheet); // 대상시트
  }

  if (logSheet) {
    applyHeaderStyle(
      logSheet,
      CHANGELOG_COLUMNS.map((c) => c.header)
    );
    applyDropdown(logSheet, 4, DROPDOWN_OPTIONS.actorType);   // 처리자구분
    applyDropdown(logSheet, 6, DROPDOWN_OPTIONS.actionType);  // 작업유형
    applyDropdown(logSheet, 7, DROPDOWN_OPTIONS.status);      // 이전상태
    applyDropdown(logSheet, 8, DROPDOWN_OPTIONS.status);      // 변경상태
    applyDropdown(logSheet, 9, DROPDOWN_OPTIONS.targetSheet); // 대상시트
  }

  if (consentSheet) {
    applyHeaderStyle(consentSheet, CONSENT_HEADERS);
  }

  Logger.log('한글 컬럼 헤더 및 드롭다운 설정 완료');
}
