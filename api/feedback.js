const CONSENT_VERSION = 'v1.0';
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;
const rateLimitStore = new Map();

function getClientIp(req) {
  const forwarded = req.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = req.headers?.['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function checkRateLimit(ip, nowMs = Date.now()) {
  if (rateLimitStore.size > 500) {
    for (const [key, timestamps] of rateLimitStore.entries()) {
      const fresh = timestamps.filter((ts) => nowMs - ts < RATE_LIMIT_WINDOW_MS);
      if (fresh.length === 0) {
        rateLimitStore.delete(key);
      } else {
        rateLimitStore.set(key, fresh);
      }
    }
  }

  const prev = rateLimitStore.get(ip) || [];
  const recent = prev.filter((ts) => nowMs - ts < RATE_LIMIT_WINDOW_MS);

  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((RATE_LIMIT_WINDOW_MS - (nowMs - recent[0])) / 1000)
    );
    rateLimitStore.set(ip, recent);
    return { allowed: false, retryAfterSec };
  }

  recent.push(nowMs);
  rateLimitStore.set(ip, recent);
  return { allowed: true, retryAfterSec: 0 };
}

const ALLOWED_CATEGORIES = [
  '내용 추가 요청',
  '설명 이해 어려움',
  '오류·오타 제보',
  '부품·호환 문의',
  '기타 의견',
];

function formatKstTimestamp(date = new Date()) {
  const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${kst.getUTCFullYear()}-${pad(kst.getUTCMonth() + 1)}-${pad(kst.getUTCDate())} ${pad(kst.getUTCHours())}:${pad(kst.getUTCMinutes())}:${pad(kst.getUTCSeconds())}`;
}

function makeId(prefix, date = new Date()) {
  const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = `${kst.getUTCFullYear()}${pad(kst.getUTCMonth() + 1)}${pad(kst.getUTCDate())}`;
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${ymd}-${rand}`;
}

function safeStr(val, maxLen = 2000) {
  if (val === undefined || val === null) return '';
  return String(val).trim().slice(0, maxLen);
}

function buildGoogleChatCardV2(feedbackRow, sheetUrl) {
  const hasContact = Boolean(
    feedbackRow.SubmitterName || feedbackRow.SubmitterEmail || feedbackRow.SubmitterPhone
  );

  const section1Widgets = [];
  if (feedbackRow.Title) {
    section1Widgets.push({
      decoratedText: {
        topLabel: '제목',
        text: feedbackRow.Title,
      },
    });
  }
  section1Widgets.push({
    decoratedText: {
      topLabel: '현재 페이지',
      text: feedbackRow.PageContext || '알 수 없음',
    },
  });
  if (feedbackRow.ModelName) {
    section1Widgets.push({
      decoratedText: {
        topLabel: '모델명',
        text: feedbackRow.ModelName,
      },
    });
  }
  if (feedbackRow.WizardPath) {
    section1Widgets.push({
      decoratedText: {
        topLabel: '자가진단 경로',
        text: feedbackRow.WizardPath,
        wrapText: true,
      },
    });
  }
  section1Widgets.push({
    textParagraph: {
      text: `<b>의견 내용</b><br>${feedbackRow.Content.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')}`,
    },
  });

  const section2Widgets = hasContact
    ? [
        {
          decoratedText: {
            topLabel: '작성자 정보',
            text: [
              feedbackRow.SubmitterName && `이름: ${feedbackRow.SubmitterName}`,
              feedbackRow.SubmitterEmail && `이메일: ${feedbackRow.SubmitterEmail}`,
              feedbackRow.SubmitterPhone && `연락처: ${feedbackRow.SubmitterPhone}`,
            ]
              .filter(Boolean)
              .join(' / '),
            wrapText: true,
          },
        },
        {
          decoratedText: {
            topLabel: '개인정보 수집 동의',
            text: feedbackRow.PrivacyConsent
              ? `동의함 (${feedbackRow.ConsentVersion})`
              : '미동의',
          },
        },
      ]
    : [
        {
          decoratedText: {
            topLabel: '작성자 정보',
            text: '익명 접수',
          },
        },
        {
          decoratedText: {
            topLabel: '개인정보 수집 동의',
            text: '미수집 (익명)',
          },
        },
      ];

  const sections = [
    {
      header: '접수 내용',
      widgets: section1Widgets,
    },
    {
      header: '작성자 및 동의 정보',
      widgets: section2Widgets,
    },
  ];

  if (sheetUrl) {
    sections.push({
      header: '바로가기',
      widgets: [
        {
          buttonList: {
            buttons: [
              {
                text: '의견함 시트 열기',
                onClick: {
                  openLink: {
                    url: sheetUrl,
                  },
                },
              },
            ],
          },
        },
      ],
    });
  }

  return {
    cardsV2: [
      {
        cardId: feedbackRow.FeedbackID,
        card: {
          header: {
            title: '신규 가이드 의견 접수',
            subtitle: `${feedbackRow.FeedbackID} · ${feedbackRow.Category}`,
          },
          sections,
        },
      },
    ],
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  const clientIp = getClientIp(req);
  const rateLimit = checkRateLimit(clientIp);
  if (!rateLimit.allowed) {
    res.setHeader('Retry-After', String(rateLimit.retryAfterSec));
    return res.status(429).json({
      ok: false,
      error: '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.',
    });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ ok: false, error: '잘못된 요청 형식입니다.' });
    }
  }
  if (!body || typeof body !== 'object') {
    return res.status(400).json({ ok: false, error: '요청 데이터가 비어 있습니다.' });
  }

  // 스팸 방지 허니팟
  if (safeStr(body._hp, 100) !== '') {
    return res.status(200).json({ ok: true, ignored: true });
  }

  const category = safeStr(body.category, 50);
  const title = safeStr(body.title, 150);
  const content = safeStr(body.content, 3000);
  const modelName = safeStr(body.modelName, 100);
  const pageContext = safeStr(body.pageContext, 200);
  const wizardPath = safeStr(body.wizardPath, 500);
  const submitterName = safeStr(body.submitterName, 80);
  const submitterEmail = safeStr(body.submitterEmail, 120);
  const submitterPhone = safeStr(body.submitterPhone, 40);
  const privacyConsent = Boolean(body.privacyConsent);

  if (!ALLOWED_CATEGORIES.includes(category)) {
    return res.status(400).json({ ok: false, error: '올바른 의견 유형을 선택해 주세요.' });
  }
  if (!content || content.length < 2) {
    return res.status(400).json({ ok: false, error: '의견 내용을 입력해 주세요.' });
  }

  const hasContactInfo = Boolean(submitterName || submitterEmail || submitterPhone);
  if (hasContactInfo && !privacyConsent) {
    return res.status(400).json({
      ok: false,
      error: '이름·이메일·연락처를 입력한 경우 개인정보 수집·이용 동의가 필요합니다.',
    });
  }

  const now = new Date();
  const createdAt = formatKstTimestamp(now);
  const feedbackId = makeId('FB', now);
  const logId = makeId('LOG', now);

  const feedbackRow = {
    FeedbackID: feedbackId,
    CreatedAt: createdAt,
    Category: category,
    PageContext: pageContext,
    WizardPath: wizardPath,
    Title: title,
    Content: content,
    ModelName: modelName,
    SubmitterName: hasContactInfo ? submitterName : '',
    SubmitterEmail: hasContactInfo ? submitterEmail : '',
    SubmitterPhone: hasContactInfo ? submitterPhone : '',
    PrivacyConsent: hasContactInfo ? privacyConsent : false,
    ConsentVersion: hasContactInfo && privacyConsent ? CONSENT_VERSION : '',
    ConsentAt: hasContactInfo && privacyConsent ? createdAt : '',
    Status: '접수됨',
    TargetSheet: '해당없음',
    TargetID: '',
    Assignee: '',
    UpdatedAt: createdAt,
  };

  const changeLogRow = {
    LogID: logId,
    FeedbackID: feedbackId,
    ChangedAt: createdAt,
    ActorType: '시스템',
    ActorName: 'xtron-manual-web',
    ActionType: '접수',
    PrevStatus: '',
    NewStatus: '접수됨',
    TargetSheet: '해당없음',
    TargetID: '',
    ChangeSummary: '고객 웹 의견함 접수 등록',
    DiffOrReference: pageContext,
  };

  const webhookUrl = process.env.GOOGLE_CHAT_WEBHOOK_URL || '';
  const appsScriptUrl = process.env.FEEDBACK_APPS_SCRIPT_URL || '';
  const sheetUrl = process.env.FEEDBACK_SHEET_URL || '';

  if (!webhookUrl && !appsScriptUrl) {
    return res.status(503).json({
      ok: false,
      error: '의견함 서버 설정 오류가 발생했습니다. 관리자에게 문의해 주세요.',
    });
  }

  const delivered = { googleChat: false, sheet: false };
  const tasks = [];

  if (webhookUrl) {
    tasks.push(
      fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify(buildGoogleChatCardV2(feedbackRow, sheetUrl)),
      })
        .then((r) => {
          delivered.googleChat = r.ok;
        })
        .catch(() => {
          delivered.googleChat = false;
        })
    );
  }

  if (appsScriptUrl) {
    tasks.push(
      fetch(appsScriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify({
          secret: process.env.FEEDBACK_WEBHOOK_SECRET || '',
          feedback: feedbackRow,
          changeLog: changeLogRow,
        }),
      })
        .then((r) => {
          delivered.sheet = r.ok;
        })
        .catch(() => {
          delivered.sheet = false;
        })
    );
  }

  await Promise.all(tasks);

  if (!delivered.googleChat && !delivered.sheet) {
    return res.status(502).json({
      ok: false,
      error: '의견 전송 중 외부 연동 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.',
      delivered,
    });
  }

  return res.status(200).json({
    ok: true,
    feedbackId,
    createdAt,
    delivered,
  });
}
