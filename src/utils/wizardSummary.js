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
 * 스무고개 decisionPath 배열을 Q1 / A1 줄바꿈 형식으로 변환합니다.
 */
export function formatQaLines(decisionPath = []) {
  if (!Array.isArray(decisionPath)) return '';
  return decisionPath
    .filter((step) => step && typeof step.selectedLabel === 'string' && step.selectedLabel.trim())
    .map((step, idx) => {
      const q = typeof step.question === 'string' && step.question.trim() ? step.question.trim() : `단계 ${idx + 1}`;
      const a = step.selectedLabel.trim();
      return `Q${idx + 1}. ${q}\nA${idx + 1}. ${a}`;
    })
    .join('\n\n');
}

/**
 * 자가진단 decisionPath와 최종 진단 결과를 카카오톡 CS 상담용 메시지로 조합합니다.
 */
export function formatWizardSummary({ decisionPath = [], diagnosisText = '', fallbackTitle = '' } = {}) {
  const qaBlock = formatQaLines(decisionPath);
  const diagnosisTitle = extractDiagnosisTitle(diagnosisText, fallbackTitle) || '자가진단 결과 확인 필요';

  return [
    '[엑스트론 자가진단 내역]',
    ...(qaBlock ? [qaBlock] : []),
    '',
    `- 진단 결과: ${diagnosisTitle}`,
    '- 모델명 / 구매시기: (입력해 주세요)',
    '※ 계기판 화면 또는 해당 부위 사진을 함께 보내주시면 빠르게 안내해 드립니다.',
  ].join('\n');
}

/**
 * sessionStorage에서 현재 진행 중인 스무고개 세션을 읽어옵니다.
 */
export function readActiveWizardSession() {
  try {
    const raw = sessionStorage.getItem(WIZARD_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && Array.isArray(parsed.decisionPath)) {
      return {
        currentNode: typeof parsed.currentNode === 'string' ? parsed.currentNode : 'start',
        decisionPath: parsed.decisionPath,
        updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
      };
    }
  } catch {
    // sessionStorage 접근 불가/손상 데이터 무시
  }
  return null;
}

/**
 * 현재 activePage에 해당하는 메뉴 경로(이름만, URL 제외)를 조합합니다.
 */
export function resolveMenuLabel({ activePage, allGuideItems = [], faqItems = [], guidesData = [] } = {}) {
  if (!activePage) return '홈 화면';
  if (activePage === 'troubleshooting-wizard') return 'Xenie 자가진단 마법사';
  if (activePage === 'parts-guide') return '부품별 가이드';
  if (activePage === 'faq') return '빠른 답변 (FAQ)';

  const matchedFaq = (faqItems || []).find(
    (f) => f && f.id && f.id.toLowerCase() === activePage.toLowerCase()
  );
  if (matchedFaq) {
    return `빠른 답변 (FAQ) > ${matchedFaq.question}`;
  }

  const cleanTitle = (t) => (typeof t === 'string' ? t.replace(/^ㄴ\s*/, '').trim() : '');

  const categories = Array.isArray(guidesData)
    ? guidesData
    : Array.isArray(guidesData?.categories)
      ? guidesData.categories
      : [];

  for (const cat of categories) {
    if ((cat.items || []).some((it) => it.id === activePage)) {
      const item = cat.items.find((it) => it.id === activePage);
      const itemTitle = cleanTitle(item?.title);
      return cat.title && itemTitle && cat.title !== itemTitle
        ? `${cat.title} > ${itemTitle}`
        : (itemTitle || cat.title || activePage);
    }
    for (const sub of (cat.subCategories || [])) {
      if ((sub.items || []).some((it) => it.id === activePage)) {
        const item = sub.items.find((it) => it.id === activePage);
        return [cat.title, sub.title, cleanTitle(item?.title)].filter(Boolean).join(' > ');
      }
      for (const child of (sub.childCategories || [])) {
        if ((child.items || []).some((it) => it.id === activePage)) {
          const item = child.items.find((it) => it.id === activePage);
          return [cat.title, sub.title, child.title, cleanTitle(item?.title)].filter(Boolean).join(' > ');
        }
      }
    }
  }

  const matchedGuide = (allGuideItems || []).find((g) => g && g.id === activePage);
  if (matchedGuide) {
    return cleanTitle(matchedGuide.title) || activePage;
  }

  return activePage;
}

/**
 * 공식 카카오톡 채널 상담용 클립보드 문구를 조합합니다. (URL 제외, 메뉴명 + 최근/진행 중 스무고개 Q/A 포함)
 */
export function buildKakaoConsultSummary({ menuLabel = '홈 화면', wizardSession = null, lastDiagnosis = null } = {}) {
  const lines = [
    '[엑스트론 가이드 상담 문의]',
    `- 보던 메뉴: ${menuLabel}`,
  ];

  const hasActive = Array.isArray(wizardSession?.decisionPath) && wizardSession.decisionPath.length > 0;
  const hasCompleted = Array.isArray(lastDiagnosis?.decisionPath) && lastDiagnosis.decisionPath.length > 0;

  let hasWizardHistory = false;

  if (hasCompleted && (!hasActive || (lastDiagnosis.updatedAt || 0) >= (wizardSession.updatedAt || 0))) {
    const qaBlock = formatQaLines(lastDiagnosis.decisionPath);
    if (qaBlock) {
      hasWizardHistory = true;
      const diagnosisTitle = extractDiagnosisTitle(lastDiagnosis.diagnosisText, lastDiagnosis.resultTitle) || '진단 완료';
      lines.push('', '[스무고개 자가진단 내역]', qaBlock, '', `- 진단 결과: ${diagnosisTitle}`);
    }
  } else if (hasActive) {
    const qaBlock = formatQaLines(wizardSession.decisionPath);
    if (qaBlock) {
      hasWizardHistory = true;
      lines.push('', '[스무고개 자가진단 내역]', qaBlock, '', '- 진단 결과: 진단 진행 중');
    }
  }

  return {
    text: lines.join('\n'),
    hasWizardHistory,
  };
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
