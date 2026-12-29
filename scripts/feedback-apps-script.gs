/**
 * 엑스트론 가이드 고객 의견함 - Google Apps Script 웹 앱 수신기
 *
 * [설치 방법]
 * 1. 의견함 스프레드시트(AS메뉴얼 의견) 상단 메뉴에서 [확장 프로그램] → [Apps Script]를 엽니다.
 * 2. 기존 코드를 모두 지우고 이 파일의 내용을 그대로 붙여넣습니다.
 * 3. (선택 권장) 왼쪽 톱니바퀴 [프로젝트 설정] → [스크립트 속성]에
 *    FEEDBACK_WEBHOOK_SECRET 키와 임의의 비밀번호 값을 등록합니다.
 *    (Vercel 및 로컬 .env의 FEEDBACK_WEBHOOK_SECRET과 동일하게 설정)
 * 4. 우측 상단 [배포] → [새 배포] → 유형: [웹 앱]
 *    - 다음 사용자 권한으로 실행: 나
 *    - 액세스 권한이 있는 사용자: 모든 사용자
 * 5. 발급된 웹 앱 URL(.../exec)을 Vercel 환경변수 및 로컬 .env의
 *    FEEDBACK_APPS_SCRIPT_URL에 입력합니다.
 */

const FEEDBACK_HEADERS = [
  'FeedbackID',
  'CreatedAt',
  'Category',
  'PageContext',
  'WizardPath',
  'Title',
  'Content',
  'ModelName',
  'SubmitterName',
  'SubmitterEmail',
  'SubmitterPhone',
  'PrivacyConsent',
  'ConsentVersion',
  'ConsentAt',
  'Status',
  'TargetSheet',
  'TargetID',
  'Assignee',
  'UpdatedAt',
];

const CHANGELOG_HEADERS = [
  'LogID',
  'FeedbackID',
  'ChangedAt',
  'ActorType',
  'ActorName',
  'ActionType',
  'PrevStatus',
  'NewStatus',
  'TargetSheet',
  'TargetID',
  'ChangeSummary',
  'DiffOrReference',
];

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);

    const payload = JSON.parse((e.postData && e.postData.contents) || '{}');
    const expectedSecret =
      PropertiesService.getScriptProperties().getProperty('FEEDBACK_WEBHOOK_SECRET') || '';

    if (expectedSecret && payload.secret !== expectedSecret) {
      return jsonResponse({ ok: false, error: 'Unauthorized' });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const feedbackSheet = ss.getSheetByName('Feedbacks');
    const logSheet = ss.getSheetByName('ChangeLogs');

    if (!feedbackSheet || !logSheet) {
      return jsonResponse({ ok: false, error: 'Required sheets (Feedbacks, ChangeLogs) not found' });
    }

    if (payload.feedback && typeof payload.feedback === 'object') {
      const fbValues = FEEDBACK_HEADERS.map((key) => {
        const val = payload.feedback[key];
        return val === undefined || val === null ? '' : val;
      });
      feedbackSheet.appendRow(fbValues);
    }

    if (payload.changeLog && typeof payload.changeLog === 'object') {
      const logValues = CHANGELOG_HEADERS.map((key) => {
        const val = payload.changeLog[key];
        return val === undefined || val === null ? '' : val;
      });
      logSheet.appendRow(logValues);
    }

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    try {
      lock.releaseLock();
    } catch (_) {
      // ignore
    }
  }
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
