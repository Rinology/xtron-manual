/**
 * 엑스트론 가이드 고객 의견함 - 전역(Standalone) Google Apps Script 웹 앱 수신기
 *
 * [개편 구조: 14열 의견목록 + 사진 최대 2장 Google Drive 저장(AppSheet 상대경로)]
 * - 의견목록(Feedbacks): PK 의견ID, 사진1·사진2 포함 (제목 및 개인정보 6열 제거)
 * - 처리이력(ChangeLogs): PK 이력ID, FK 의견ID -> 의견목록.의견ID
 *
 * [설치 및 업데이트 방법]
 * 1. https://script.google.com 의 기존 전역 프로젝트에 이 파일의 내용을 그대로 붙여넣습니다.
 * 2. 아래 SPREADSHEET_URL 상수에 실제 의견함 스프레드시트 전체 주소(또는 시트 ID)를 입력합니다.
 *    (또는 [프로젝트 설정] -> [스크립트 속성]에 FEEDBACK_SPREADSHEET_URL로 등록 가능)
 * 3. IMAGE_PARENT_FOLDER_ID:
 *    - 비워두면 스프레드시트 원본과 같은 부모 폴더 안에 '의견함_첨부사진' 폴더를 자동 생성합니다.
 *    - 특정 폴더 안에 만들고 싶다면 해당 Google Drive 폴더 ID를 입력하세요.
 * 4. 보안 토큰(필수):
 *    - [프로젝트 설정] -> [스크립트 속성]의 FEEDBACK_WEBHOOK_SECRET 과
 *      Vercel/로컬 .env의 FEEDBACK_WEBHOOK_SECRET 값이 동일해야 합니다.
 *    - 토큰이 미설정되거나 16자 미만이면 모든 POST 요청을 자동 차단합니다(Fail-Closed).
 * 5. 시트 헤더 14열 개편 (1회 실행):
 *    - 상단 함수 드롭다운에서 setupKoreanHeadersAndValidation 을 선택해 [실행]합니다.
 *    - 의견목록 1행을 14열 한글 헤더로 갱신하고 15열 이후 구 헤더/유효성 검사를 정리합니다.
 * 6. 새 버전 배포:
 *    - [배포] -> [배포 관리] -> 기존 배포 연필(수정) 아이콘 -> 버전: [새 버전] -> [배포]
 *    - 사진 저장용 Google Drive 권한 승인이 요청되면 허용해 주세요.
 */

// 전역 스크립트용 의견함 스프레드시트 주소 (전체 URL 또는 시트 ID)
const SPREADSHEET_URL = 'https://docs.google.com/spreadsheets/d/여기에_의견함_스프레드시트_ID_입력/edit';

// 사진 저장 상위 폴더 ID (비워두면 스프레드시트 원본과 같은 부모 폴더 자동 사용)
const IMAGE_PARENT_FOLDER_ID = '';

// 사진이 저장될 하위 폴더명 (AppSheet 상대경로: 의견함_첨부사진/{의견ID}_1.jpg)
const IMAGE_SUBFOLDER_NAME = '의견함_첨부사진';

// 보안 토큰 최소 길이 (Fail-Closed 기준)
const MIN_SECRET_LENGTH = 16;

// 최대 첨부 사진 수 및 허용 MIME
const MAX_IMAGES = 2;
const ALLOWED_IMAGE_MIMES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

// 한글/영문 시트명 모두 호환되도록 후보 목록을 순서대로 탐색
const SHEET_CANDIDATES = {
  feedback: ['의견목록', 'Feedbacks'],
  changelog: ['처리이력', 'ChangeLogs'],
  consent: ['동의정책', 'ConsentPolicies'],
};

// AppSheet 관계형 DB 설계 기준: 의견목록 (14열, PK: 의견ID)
const FEEDBACK_COLUMNS = [
  { key: 'FeedbackID', header: '의견ID' },         // 1 (PK)
  { key: 'CreatedAt', header: '접수일시' },        // 2
  { key: 'Category', header: '의견유형' },         // 3
  { key: 'PageContext', header: '접수페이지' },    // 4
  { key: 'WizardPath', header: '자가진단경로' },   // 5
  { key: 'Content', header: '의견내용' },          // 6 (AppSheet Label 권장)
  { key: 'ModelName', header: '모델명' },          // 7
  { key: 'Image1', header: '사진1' },              // 8 (AppSheet Type: Image)
  { key: 'Image2', header: '사진2' },              // 9 (AppSheet Type: Image)
  { key: 'Status', header: '처리상태' },           // 10
  { key: 'TargetSheet', header: '대상시트' },      // 11
  { key: 'TargetID', header: '대상항목ID' },       // 12
  { key: 'Assignee', header: '담당자' },           // 13
  { key: 'UpdatedAt', header: '최종수정일시' },    // 14
];

// AppSheet 관계형 DB 설계 기준: 처리이력 (12열, PK: 이력ID, FK: 의견ID -> 의견목록.의견ID)
const CHANGELOG_COLUMNS = [
  { key: 'LogID', header: '이력ID' },              // 1 (PK)
  { key: 'FeedbackID', header: '의견ID' },         // 2 (FK -> 의견목록.의견ID)
  { key: 'ChangedAt', header: '변경일시' },        // 3
  { key: 'ActorType', header: '처리자구분' },      // 4
  { key: 'ActorName', header: '처리자명' },        // 5
  { key: 'ActionType', header: '작업유형' },       // 6
  { key: 'PrevStatus', header: '이전상태' },       // 7
  { key: 'NewStatus', header: '변경상태' },        // 8
  { key: 'TargetSheet', header: '대상시트' },      // 9
  { key: 'TargetID', header: '대상항목ID' },       // 10
  { key: 'ChangeSummary', header: '변경요약' },    // 11
  { key: 'DiffOrReference', header: '참고자료' },  // 12
];

const DROPDOWN_OPTIONS = {
  category: ['내용 추가 요청', '설명 이해 어려움', '오류·오타 제보', '부품·호환 정보 추가', '기타 의견'],
  status: ['접수됨', '검토중', '반영예정', 'AI초안완료', '반영완료', '보류'],
  targetSheet: ['AS-manual', '자가진단봇', 'FAQ', 'MD문서', 'UI/코드', '해당없음'],
  actorType: ['관리자', 'AI에이전트', '시스템'],
  actionType: ['접수', '상태변경', '기존내용수정', '신규내용추가', '검토메모', '반영완료'],
};

/**
 * 전역 스프레드시트를 엽니다. (스크립트 속성 FEEDBACK_SPREADSHEET_URL 우선, 없으면 SPREADSHEET_URL 사용)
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
 * 첨부 사진이 저장될 Google Drive 하위 폴더(의견함_첨부사진)를 조회/생성합니다.
 * warranty 프로젝트 방식과 동일하게 스프레드시트 원본의 부모 폴더 옆에 비공개로 저장합니다.
 */
function getImageFolder(ss) {
  let parentFolder = null;
  const props = PropertiesService.getScriptProperties();
  const configuredParentId = String(
    props.getProperty('FEEDBACK_IMAGE_PARENT_FOLDER_ID') || IMAGE_PARENT_FOLDER_ID || ''
  ).trim();

  if (configuredParentId) {
    parentFolder = DriveApp.getFolderById(configuredParentId);
  } else {
    const ssFile = DriveApp.getFileById(ss.getId());
    const parents = ssFile.getParents();
    parentFolder = parents.hasNext() ? parents.next() : DriveApp.getRootFolder();
  }

  const subFolders = parentFolder.getFoldersByName(IMAGE_SUBFOLDER_NAME);
  return subFolders.hasNext() ? subFolders.next() : parentFolder.createFolder(IMAGE_SUBFOLDER_NAME);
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
    lock.waitLock(15000);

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

    // 3. 첨부 사진 저장 (최대 2장, 비공개 유지, AppSheet 상대경로 기록)
    const savedImagePaths = ['', ''];
    if (
      payload.feedback &&
      typeof payload.feedback === 'object' &&
      Array.isArray(payload.images) &&
      payload.images.length > 0
    ) {
      const fbIdSafe = String(payload.feedback.FeedbackID || '').replace(/[^0-9A-Za-z_-]/g, '');
      if (!fbIdSafe) {
        return jsonResponse({ ok: false, error: 'Missing required field: FeedbackID' });
      }
      const imageFolder = getImageFolder(ss);
      const count = Math.min(payload.images.length, MAX_IMAGES);

      for (let i = 0; i < count; i++) {
        const img = payload.images[i];
        if (!img || typeof img !== 'object') continue;
        const mimeType = String(img.mimeType || 'image/jpeg').toLowerCase();
        const ext = ALLOWED_IMAGE_MIMES[mimeType];
        const rawData = String(img.data || '').trim();
        if (!ext || !rawData) continue;

        const fileName = fbIdSafe + '_' + (i + 1) + '.' + ext;
        const blob = Utilities.newBlob(Utilities.base64Decode(rawData), mimeType, fileName);
        imageFolder.createFile(blob);
        savedImagePaths[i] = IMAGE_SUBFOLDER_NAME + '/' + fileName;
      }
    }

    // 4. 의견목록 행 추가 (14열, 필수 PK: FeedbackID 확인)
    if (payload.feedback && typeof payload.feedback === 'object') {
      const fbId = String(payload.feedback.FeedbackID || '').trim();
      if (!fbId) {
        return jsonResponse({ ok: false, error: 'Missing required field: FeedbackID' });
      }
      payload.feedback.Image1 = savedImagePaths[0] || payload.feedback.Image1 || '';
      payload.feedback.Image2 = savedImagePaths[1] || payload.feedback.Image2 || '';

      const fbValues = FEEDBACK_COLUMNS.map((col) => sanitizeCellValue(payload.feedback[col.key]));
      feedbackSheet.appendRow(fbValues);
    }

    // 5. 처리이력 행 추가 (12열, 필수 PK: LogID 확인)
    if (payload.changeLog && typeof payload.changeLog === 'object') {
      const logId = String(payload.changeLog.LogID || '').trim();
      if (!logId) {
        return jsonResponse({ ok: false, error: 'Missing required field: LogID' });
      }
      const logValues = CHANGELOG_COLUMNS.map((col) => sanitizeCellValue(payload.changeLog[col.key]));
      logSheet.appendRow(logValues);
    }

    return jsonResponse({ ok: true, images: savedImagePaths });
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
 */
function generateWebhookSecret() {
  const token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 48);
  Logger.log('FEEDBACK_WEBHOOK_SECRET = ' + token);
}

/**
 * [운영자 1회 실행용]
 * - 의견목록 1행을 14열 한글 헤더(사진1·사진2 포함)로 개편하고 15열 이후 구 헤더/드롭다운을 정리합니다.
 * - 처리이력 1행을 12열 한글 헤더로 유지·갱신하고 드롭다운을 설정합니다.
 */
function setupKoreanHeadersAndValidation() {
  const ss = openFeedbackSpreadsheet();
  const feedbackSheet = findSheet(ss, SHEET_CANDIDATES.feedback);
  const logSheet = findSheet(ss, SHEET_CANDIDATES.changelog);

  const applyHeaderStyle = function (sheet, headers) {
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
    // 기존 19열 흔적 정리 (헤더 및 유효성 검사 제거)
    const maxCols = feedbackSheet.getMaxColumns();
    if (maxCols > FEEDBACK_COLUMNS.length) {
      const extraRange = feedbackSheet.getRange(1, FEEDBACK_COLUMNS.length + 1, feedbackSheet.getMaxRows(), maxCols - FEEDBACK_COLUMNS.length);
      extraRange.clearDataValidations();
      const extraHeader = feedbackSheet.getRange(1, FEEDBACK_COLUMNS.length + 1, 1, maxCols - FEEDBACK_COLUMNS.length);
      extraHeader.clearContent();
      extraHeader.setBackground(null);
      extraHeader.setFontWeight('normal');
    }

    // 기존 유효성 검사 초기화 후 새 열 위치 기준으로 재적용
    feedbackSheet.getRange(2, 1, 999, FEEDBACK_COLUMNS.length).clearDataValidations();
    applyHeaderStyle(
      feedbackSheet,
      FEEDBACK_COLUMNS.map((c) => c.header)
    );
    applyDropdown(feedbackSheet, 3, DROPDOWN_OPTIONS.category);     // 의견유형
    applyDropdown(feedbackSheet, 10, DROPDOWN_OPTIONS.status);      // 처리상태
    applyDropdown(feedbackSheet, 11, DROPDOWN_OPTIONS.targetSheet); // 대상시트
  }

  if (logSheet) {
    logSheet.getRange(2, 1, 999, CHANGELOG_COLUMNS.length).clearDataValidations();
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

  Logger.log('의견목록(14열) 및 처리이력(12열) 한글 컬럼 헤더·드롭다운 개편 완료');
}
