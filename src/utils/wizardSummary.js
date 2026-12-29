export const KAKAO_CHAT_URL = 'https://pf.kakao.com/_xhxhRZxl/chat';
export const WIZARD_SESSION_KEY = 'xtron_wizard_session_v1';
export const WIZARD_DIAGNOSIS_KEY = 'xtron_wizard_last_diagnosis_v1';

/**
 * 진단 결과 문구에서 첫 번째 비어 있지 않은 줄(핵심 원인 제목)을 추출합니다.
 */
export function extractDiagnosisTitle(diagnosisText = '', fallbackTitle = '') {
  if (typeof diagnosisText === 'string' && diagnosisText.trim()) {
    const firstLine = diagnosisText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find(Boolean);
    if (firstLine) return firstLine;
  }
  return typeof fallbackTitle === 'string' ? fallbackTitle.trim() : '';
}

/**
 * 자가진단 decisionPath와 최종 진단 결과를 카카오톡 CS 상담용 메시지로 조합합니다.
 */
export function formatWizardSummary({ decisionPath = [], diagnosisText = '', fallbackTitle = '' } = {}) {
  const pathLines = Array.isArray(decisionPath)
    ? decisionPath
        .map((step) => (step && typeof step.selectedLabel === 'string' ? step.selectedLabel.trim() : ''))
        .filter(Boolean)
        .map((label, idx) => `${idx + 1}) ${label}`)
    : [];

  const diagnosisTitle = extractDiagnosisTitle(diagnosisText, fallbackTitle) || '자가진단 결과 확인 필요';

  return [
    '[엑스트론 자가진단 내역]',
    ...pathLines,
    `▶ 진단 결과: ${diagnosisTitle}`,
    '▶ 모델명 / 구매시기: (입력해 주세요)',
    '※ 계기판 화면 또는 해당 부위 사진을 함께 보내주시면 빠르게 안내해 드립니다.',
  ].join('\n');
}

/**
 * 최근 완료된 자가진단 내역을 sessionStorage에 저장합니다.
 */
export function saveLastDiagnosis({ nodeId = '', decisionPath = [], diagnosisText = '', resultTargetId = '', resultTitle = '' } = {}) {
  try {
    sessionStorage.setItem(
      WIZARD_DIAGNOSIS_KEY,
      JSON.stringify({
        nodeId,
        decisionPath: Array.isArray(decisionPath) ? decisionPath : [],
        diagnosisText,
        resultTargetId,
        resultTitle,
        updatedAt: Date.now(),
      })
    );
  } catch {
    // sessionStorage 용량 초과/차단 무시
  }
}

/**
 * sessionStorage에서 최근 완료된 자가진단 내역을 읽어옵니다.
 */
export function readLastDiagnosis() {
  try {
    const raw = sessionStorage.getItem(WIZARD_DIAGNOSIS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === 'object' &&
      (typeof parsed.nodeId === 'string' || typeof parsed.diagnosisText === 'string') &&
      Array.isArray(parsed.decisionPath)
    ) {
      return parsed;
    }
  } catch {
    // sessionStorage 접근 불가/손상 데이터 무시
  }
  return null;
}

/**
 * sessionStorage에 저장된 최근 자가진단 내역을 제거합니다.
 */
export function clearLastDiagnosis() {
  try {
    sessionStorage.removeItem(WIZARD_DIAGNOSIS_KEY);
  } catch {
    // 무시
  }
}

/**
 * 클립보드 복사 유틸리티 (navigator.clipboard 우선, 미지원/차단 환경 execCommand 폴백).
 */
export async function copyTextToClipboard(text) {
  if (!text) return false;

  if (typeof window !== 'undefined' && window.isSecureContext && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // 폴백으로 진행
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
