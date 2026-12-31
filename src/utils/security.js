/**
 * 입력된 URL이 안전한 프로토콜(http, https, mailto 등)을 사용하는지 검증합니다.
 * 'javascript:' 와 같은 악성 프로토콜을 이용한 XSS 공격을 방지하기 위해 사용됩니다.
 * 
 * @param {string} url - 검증할 URL
 * @param {string} [fallbackUrl='#'] - 안전하지 않은 URL일 경우 반환할 기본 주소
 * @returns {string} 안전한 URL
 */
export function sanitizeUrl(url, fallbackUrl = '#') {
  if (!url) return fallbackUrl;
  
  try {
    // 문자열 공백 제거
    const trimmedUrl = url.trim();
    
    // 상대 경로이거나 슬래시로 시작하는 경우 안전하다고 간주 (프로토콜 상대 URL '//' 제외)
    if ((trimmedUrl.startsWith('/') && !trimmedUrl.startsWith('//')) || trimmedUrl.startsWith('#') || trimmedUrl.startsWith('?')) {
      return trimmedUrl;
    }

    // URL 객체로 변환 시도 (문제가 있는 URL 형식이면 catch로 넘어감)
    const parsedUrl = new URL(trimmedUrl);
    
    // 허용된 프로토콜 목록
    const allowedProtocols = ['http:', 'https:', 'mailto:', 'tel:'];
    
    if (allowedProtocols.includes(parsedUrl.protocol)) {
      return trimmedUrl;
    }
    
    // 허용되지 않은 프로토콜(예: javascript:)이면 fallback 반환
    console.warn(`[Security Warning] Blocked unsafe URL protocol: ${parsedUrl.protocol}`);
    return fallbackUrl;
  } catch (e) {
    // URL 파싱 에러 시 기본적으로 안전하지 않다고 간주
    return fallbackUrl;
  }
}


/**
 * HTML 문자열 보간 시 특수문자를 이스케이프하여 XSS를 방지합니다.
 * @param {string} str
 * @returns {string}
 */
export function escapeHtml(str) {
  if (str === undefined || str === null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * 미디어(img 등)의 src 속성을 검증합니다.
 * 상대 경로 또는 http/https만 허용하고 javascript:, vbscript:, data:text/html 등은 차단합니다.
 * @param {string} src
 * @returns {string}
 */
export function sanitizeMediaSrc(src) {
  if (!src || typeof src !== 'string') return '';
  const trimmed = src.trim();
  if (!trimmed || trimmed.startsWith('//')) return '';
  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  if (!hasScheme) {
    return trimmed;
  }
  return sanitizeUrl(trimmed, '');
}

const ALLOWED_HTML_TAGS = new Set([
  'a', 'b', 'blockquote', 'br', 'code', 'dd', 'del', 'details', 'div', 'dl', 'dt',
  'em', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'i', 'img', 'kbd', 'li', 'mark',
  'ol', 'p', 'pre', 's', 'small', 'span', 'strong', 'sub', 'summary', 'sup',
  'table', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr', 'u', 'ul',
]);

const DROP_WITH_CHILDREN_TAGS = new Set([
  'script', 'style', 'iframe', 'object', 'embed', 'noscript', 'template',
  'svg', 'math', 'form', 'input', 'textarea', 'select', 'button', 'link', 'meta', 'base',
]);

const ALLOWED_HTML_ATTRS = new Set([
  'className', 'class', 'id', 'title', 'alt', 'href', 'src', 'target', 'rel',
  'width', 'height', 'loading', 'decoding', 'colSpan', 'rowSpan', 'align',
  'open', 'start', 'type', 'download',
]);

function sanitizeHastNode(node) {
  if (!node || typeof node !== 'object') return [];
  if (node.type === 'comment' || node.type === 'raw') return [];

  if (node.type === 'root') {
    const nextChildren = [];
    for (const child of node.children || []) {
      nextChildren.push(...sanitizeHastNode(child));
    }
    node.children = nextChildren;
    return [node];
  }

  if (node.type !== 'element') {
    return [node];
  }

  const tag = String(node.tagName || '').toLowerCase();
  if (DROP_WITH_CHILDREN_TAGS.has(tag)) {
    return [];
  }

  const nextChildren = [];
  for (const child of node.children || []) {
    nextChildren.push(...sanitizeHastNode(child));
  }

  if (!ALLOWED_HTML_TAGS.has(tag)) {
    return nextChildren;
  }

  const nextProps = {};
  const rawProps = node.properties || {};
  for (const [key, value] of Object.entries(rawProps)) {
    const lowerKey = key.toLowerCase();
    if (lowerKey.startsWith('on')) continue;
    if (!ALLOWED_HTML_ATTRS.has(key)) continue;

    if (lowerKey === 'href') {
      nextProps[key] = sanitizeUrl(String(value ?? ''), '#');
    } else if (lowerKey === 'src') {
      const safeSrc = sanitizeMediaSrc(String(value ?? ''));
      if (safeSrc) nextProps[key] = safeSrc;
    } else {
      nextProps[key] = value;
    }
  }

  if (tag === 'a' && nextProps.target === '_blank') {
    const relSet = new Set(String(nextProps.rel || '').split(/\s+/).filter(Boolean));
    relSet.add('noopener');
    relSet.add('noreferrer');
    nextProps.rel = Array.from(relSet).join(' ');
  }

  node.properties = nextProps;
  node.children = nextChildren;
  return [node];
}

/**
 * rehype-raw 직후에 실행되는 HAST 기반 XSS 정제 플러그인입니다.
 * 허용 목록에 없는 태그/이벤트 핸들러/위험 URL을 제거합니다.
 */
export function rehypeSafeHtml() {
  return (tree) => {
    sanitizeHastNode(tree);
  };
}
