const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;
const rateLimitStore = new Map();

const MAX_IMAGES = 2;
const MAX_IMAGE_BASE64_LENGTH = 1_600_000; // 약 1.2MB 바이너리 한도 (압축 후 보통 100~300KB)
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const ALLOWED_CATEGORIES = [
  '내용 추가 요청',
  '설명 이해 어려움',
  '오류·오타 제보',
  '부품·호환 정보 추가',
  '부품·호환 문의', // 구버전 클라이언트 호환
  '기타 의견',
];

function getClientIp(req) {
  const realIp = req.headers?.['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  const vercelForwarded = req.headers?.['x-vercel-forwarded-for'];
  if (typeof vercelForwarded === 'string' && vercelForwarded.trim()) {
    return vercelForwarded.split(',')[0].trim();
  }
  const forwarded = req.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function isAllowedOrigin(req) {
  const originHeader = req.headers?.origin;
  if (typeof originHeader !== 'string' || !originHeader.trim()) {
    return false;
  }

  let parsed;
  try {
    parsed = new URL(originHeader.trim());
  } catch {
    return false;
  }

  const reqHost = String(req.headers?.host || '').toLowerCase();
  if (reqHost && parsed.host.toLowerCase() === reqHost) {
    return true;
  }

  const allowedExact = new Set([
    'https://xtron-guide.kr',
    'https://www.xtron-guide.kr',
    'https://xtroncare.kr',
  ]);
  if (allowedExact.has(parsed.origin)) {
    return true;
  }

  if (parsed.protocol === 'https:' && parsed.hostname.endsWith('.xtroncare.kr')) {
    return true;
  }

  if (process.env.VERCEL_ENV !== 'production') {
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    if (parsed.protocol === 'https:' && parsed.hostname.endsWith('.vercel.app')) {
      return true;
    }
  }

  return false;
}

function escapeHtml(val) {
  if (val === undefined || val === null) return '';
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function hasValidImageMagicBytes(base64, mimeType) {
  const header = Buffer.from(base64.slice(0, 24), 'base64');
  if (mimeType === 'image/jpeg') {
    return header.length >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      header.length >= 8 &&
      header[0] === 0x89 &&
      header[1] === 0x50 &&
      header[2] === 0x4e &&
      header[3] === 0x47 &&
      header[4] === 0x0d &&
      header[5] === 0x0a &&
      header[6] === 0x1a &&
      header[7] === 0x0a
    );
  }
  if (mimeType === 'image/webp') {
    return (
      header.length >= 12 &&
      header.subarray(0, 4).toString('ascii') === 'RIFF' &&
      header.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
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

function sanitizeImages(rawImages) {
  if (!Array.isArray(rawImages)) return [];
  const result = [];

  for (const item of rawImages.slice(0, MAX_IMAGES)) {
    let mimeType = 'image/jpeg';
    let base64 = '';

    if (typeof item === 'string') {
      const match = item.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/i);
      if (!match) continue;
      mimeType = match[1].toLowerCase();
      base64 = match[2].replace(/\s+/g, '');
    } else if (item && typeof item === 'object') {
      const candidateMime = String(item.mimeType || 'image/jpeg').toLowerCase();
      const rawData = String(item.data || '').trim();
      const dataUrlMatch = rawData.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/i);
      if (dataUrlMatch) {
        mimeType = dataUrlMatch[1].toLowerCase();
        base64 = dataUrlMatch[2].replace(/\s+/g, '');
      } else {
        mimeType = candidateMime;
        base64 = rawData.replace(/\s+/g, '');
      }
    }

    if (!ALLOWED_IMAGE_MIMES.has(mimeType)) continue;
    if (!base64 || base64.length > MAX_IMAGE_BASE64_LENGTH) continue;
    if (!/^[A-Za-z0-9+/=]+$/.test(base64)) continue;
    if (!hasValidImageMagicBytes(base64, mimeType)) continue;

    result.push({ mimeType, data: base64 });
  }

  return result;
}

function buildGoogleChatCardV2(feedbackRow, imageCount, sheetUrl) {
  const widgets = [
    {
      decoratedText: {
        topLabel: '접수 위치',
        text: escapeHtml(feedbackRow.PageContext || '알 수 없음'),
      },
    },
  ];

  if (feedbackRow.ModelName) {
    widgets.push({
      decoratedText: {
        topLabel: '모델명',
        text: escapeHtml(feedbackRow.ModelName),
      },
    });
  }

  if (feedbackRow.WizardPath) {
    widgets.push({
      decoratedText: {
        topLabel: '자가진단 경로',
        text: escapeHtml(feedbackRow.WizardPath),
        wrapText: true,
      },
    });
  }

  widgets.push({
    textParagraph: {
      text: `<b>의견 내용</b><br>${escapeHtml(feedbackRow.Content).replace(/\n/g, '<br>')}`,
    },
  });

  if (imageCount > 0) {
    widgets.push({
      decoratedText: {
        topLabel: '첨부 사진',
        text: `${imageCount}장 (시트/AppSheet에서 확인)`,
      },
    });
  }

  const sections = [
    {
      header: '접수 내용',
      widgets,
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
        cardId: escapeHtml(feedbackRow.FeedbackID),
        card: {
          header: {
            title: '신규 가이드 의견 접수',
            subtitle: `${escapeHtml(feedbackRow.FeedbackID)} · ${escapeHtml(feedbackRow.Category)}`,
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

  if (!isAllowedOrigin(req)) {
    return res.status(403).json({ ok: false, error: '허용되지 않은 요청 출처입니다.' });
  }

  const contentType = String(req.headers?.['content-type'] || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    return res.status(415).json({ ok: false, error: '지원하지 않는 요청 형식입니다.' });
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

  let category = safeStr(body.category, 50);
  const content = safeStr(body.content, 3000);
  const modelName = safeStr(body.modelName, 100);
  const pageContext = safeStr(body.pageContext, 200);
  const wizardPath = safeStr(body.wizardPath, 500);
  const images = sanitizeImages(body.images);

  if (!ALLOWED_CATEGORIES.includes(category)) {
    return res.status(400).json({ ok: false, error: '올바른 의견 유형을 선택해 주세요.' });
  }
  if (category === '부품·호환 문의') {
    category = '부품·호환 정보 추가';
  }
  if (!content || content.length < 2) {
    return res.status(400).json({ ok: false, error: '의견 내용을 입력해 주세요.' });
  }

  const now = new Date();
  const createdAt = formatKstTimestamp(now);
  const feedbackId = makeId('FB', now);
  const logId = makeId('LOG', now);

  // 의견목록 14열 관계형 스키마
  const feedbackRow = {
    FeedbackID: feedbackId,
    CreatedAt: createdAt,
    Category: category,
    PageContext: pageContext,
    WizardPath: wizardPath,
    Content: content,
    ModelName: modelName,
    Image1: '',
    Image2: '',
    Status: '접수됨',
    TargetSheet: '해당없음',
    TargetID: '',
    Assignee: '',
    UpdatedAt: createdAt,
  };

  // 처리이력 12열 관계형 스키마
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
    ChangeSummary: images.length > 0 ? `고객 웹 의견 접수 (사진 ${images.length}장)` : '고객 웹 의견 접수',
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
        body: JSON.stringify(buildGoogleChatCardV2(feedbackRow, images.length, sheetUrl)),
      })
        .then((r) => {
          delivered.googleChat = r.ok;
        })
        .catch(() => {
          delivered.googleChat = false;
        })
    );
  }

  const webhookSecret = (process.env.FEEDBACK_WEBHOOK_SECRET || '').trim();
  if (appsScriptUrl && webhookSecret.length >= 16) {
    tasks.push(
      fetch(appsScriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify({
          secret: webhookSecret,
          feedback: feedbackRow,
          changeLog: changeLogRow,
          images,
        }),
      })
        .then(async (r) => {
          const data = await r.json().catch(() => null);
          delivered.sheet = Boolean(r.ok && data && data.ok === true);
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
    imageCount: images.length,
    delivered,
  });
}
