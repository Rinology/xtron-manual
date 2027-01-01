import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useGuides } from '../context/GuideContext';
import { ChevronLeft, ChevronRight, Link as LinkIcon, Check, Youtube, Camera, MessageSquarePlus } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import mermaid from 'mermaid';
import { sanitizeUrl, sanitizeMediaSrc, rehypeSafeHtml } from '../utils/security';
import VideoPlayer from './VideoPlayer';
import AudioReferencePlayer from './AudioReferencePlayer';
import LcdInteractiveGuide from './LcdInteractiveGuide';
import MaintenanceCycleGuide from './MaintenanceCycleGuide';
import BoltTorqueGuide from './BoltTorqueGuide';
import RelatedTorqueBox from './RelatedTorqueBox';
import { getTorqueItemsForGuide } from '../data/boltTorque';
import ManualDownloadsGuide from './ManualDownloadsGuide';
import WarrantyPolicyGuide from './WarrantyPolicyGuide';
import BatteryChargingVisual from './BatteryChargingVisual';
import ExpandableTable from './ExpandableTable';
import ResolutionFooter from './ResolutionFooter';
import { KAKAO_CHAT_URL } from '../utils/wizardSummary';

mermaid.initialize({
  startOnLoad: false,
  theme: 'default',
  securityLevel: 'strict',
});

// Cache rendered Mermaid SVGs so re-renders or returning to a page never flash blank
const mermaidSvgCache = new Map();

const MermaidChart = React.memo(({ chart }) => {
  const [svg, setSvg] = useState(() => mermaidSvgCache.get(chart) || '');
  useEffect(() => {
    if (mermaidSvgCache.has(chart)) {
      setSvg(mermaidSvgCache.get(chart));
      return;
    }
    let cancelled = false;
    const renderChart = async () => {
      try {
        const id = 'mermaid-' + Math.random().toString(36).substr(2, 9);
        const { svg: renderedSvg } = await mermaid.render(id, chart);
        mermaidSvgCache.set(chart, renderedSvg);
        if (!cancelled) setSvg(renderedSvg);
      } catch (e) {
        console.error('Mermaid render error:', e);
        if (!cancelled) {
          setSvg(`<div style="color: red; padding: 1rem; border: 1px solid red; border-radius: 8px;">Mermaid Syntax Error</div>`);
        }
      }
    };
    renderChart();
    return () => {
      cancelled = true;
    };
  }, [chart]);
  return (
    <div style={{ width: '100%', overflowX: 'auto', margin: '2rem 0', paddingBottom: '1rem' }}>
      <div dangerouslySetInnerHTML={{ __html: svg }} style={{ display: 'flex', justifyContent: 'center', minWidth: '600px' }} />
    </div>
  );
});

// Helper to resolve media URLs (supports full URL or relative CDN path)
const resolveMediaUrl = (src) => {
  if (!src) return '';
  const cdnBase = (import.meta.env.VITE_CDN_URL || 'https://cdn.xtron-guide.kr').replace(/\/+$/, '');
  const trimmed = String(src).trim();
  const isExternal = trimmed.startsWith('http://') || trimmed.startsWith('https://');
  if (isExternal) return sanitizeMediaSrc(trimmed);

  // Explicit unsafe schemes (javascript:, data:, vbscript:, etc.) are blocked
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return '';

  let cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  
  // 1. 기존 AWS S3 시절의 레거시 /project/ 접두사 제거 및 정규화
  if (cleanPath.startsWith('/project/xtron-guide/')) {
    cleanPath = cleanPath.replace(/^\/project\/xtron-guide/, '/xtron-guide');
  } else if (cleanPath.startsWith('/project/')) {
    cleanPath = cleanPath.replace(/^\/project/, '/xtron-guide');
  }

  // 2. R2 버킷 최상위 경로인 /xtron-guide/ 접두사 자동 보정
  if (!cleanPath.startsWith('/xtron-guide/')) {
    cleanPath = `/xtron-guide${cleanPath}`;
  }

  return sanitizeMediaSrc(`${cdnBase}${cleanPath}`);
};

// Helper to detect video file extensions (MP4, WebM, MOV, OGG)
const isVideoUrl = (url) => {
  return /\.(mp4|webm|mov|ogg)(\?.*)?$/i.test(url || '');
};

// Helper to detect audio file extensions (MP3, WAV, M4A, AAC, FLAC, OGG)
const isAudioUrl = (url) => {
  return /\.(mp3|wav|m4a|aac|flac)(\?.*)?$/i.test(url || '');
};

// Load all markdown files synchronously at build time to prevent flash of empty content on menu switch
const markdownModules = import.meta.glob('../data/markdown/**/*.md', { query: '?raw', import: 'default', eager: true });

const REMARK_PLUGINS = [remarkGfm];
const REHYPE_PLUGINS = [rehypeRaw, rehypeSafeHtml];

// Shared status badge renderer for maintenance cycle tables and legend callouts
const renderStatusBadge = (label) => {
  const isReplace = label === '교체';
  return (
    <span style={{
      display: 'inline-block',
      padding: '0.15rem 0.48rem',
      borderRadius: '4px',
      fontSize: '0.75rem',
      fontWeight: 600,
      background: isReplace ? '#dc2626' : '#fff7ed',
      color: isReplace ? '#ffffff' : '#c2410c',
      border: isReplace ? '1px solid #dc2626' : '1px solid #fdba74',
      lineHeight: 1.3,
      fontFamily: 'inherit',
    }}>
      {label}
    </span>
  );
};

// Markdown renderer components (defined at module scope so references stay stable across renders and media never remounts)
const MarkdownComponents = {
  h1: ({node, ...props}) => <h1 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', marginTop: '1.6rem', marginBottom: '0.75rem', paddingBottom: '0.35rem', borderBottom: '1px solid var(--surface-border)' }} {...props} />,
  h2: ({node, ...props}) => <h2 style={{ fontSize: '1.15rem', color: 'var(--text-primary)', marginTop: '1.4rem', marginBottom: '0.65rem', paddingBottom: '0.35rem', borderBottom: '1px solid var(--surface-border)' }} {...props} />,
  h3: ({node, ...props}) => <h3 style={{ fontSize: '1.05rem', color: 'var(--text-primary)', marginTop: '1.35rem', marginBottom: '0.65rem', paddingBottom: '0.3rem', borderBottom: '1px solid var(--surface-border)' }} {...props} />,
  h4: ({node, ...props}) => <h4 style={{ fontSize: '0.98rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '1.35rem', marginBottom: '0.45rem' }} {...props} />,
  p: ({node, children, ...props}) => {
    let filteredChildren = children;
    if (node.children?.[0]?.type === 'text') {
      const textValue = node.children[0].value;
      const match = textValue.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/i);
      if (match) {
        filteredChildren = React.Children.map(children, (child, idx) => {
          if (idx === 0 && typeof child === 'string') {
            return child.replace(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/i, '');
          }
          return child;
        });
      }
    }
    return <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', lineHeight: 1.65, marginBottom: '0.8rem' }} {...props}>{filteredChildren}</p>;
  },
  ul: ({node, ...props}) => <ul style={{ fontSize: '0.85rem', color: 'var(--text-primary)', lineHeight: 1.65, paddingLeft: '1.35rem', marginBottom: '0.8rem' }} {...props} />,
  ol: ({node, ...props}) => <ol style={{ fontSize: '0.85rem', color: 'var(--text-primary)', lineHeight: 1.65, paddingLeft: '1.35rem', marginBottom: '0.8rem' }} {...props} />,
  li: ({node, ...props}) => <li style={{ marginBottom: '0.2rem' }} {...props} />,
  blockquote: ({node, children, ...props}) => {
    let type = null;
    let title = '';
    let color = 'var(--text-secondary)';
    let bg = 'rgba(0,0,0,0.03)';
    let borderColor = 'var(--surface-border)';

    const getAllText = (n) => {
      if (n.type === 'text') return n.value;
      if (n.children) return n.children.map(getAllText).join('');
      return '';
    };

    const fullText = getAllText(node);
    const match = fullText.trim().match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/i);
    
    if (match) {
      type = match[1].toLowerCase();
      if (type === 'note') {
        title = '안내'; color = '#0969da'; bg = 'rgba(9, 105, 218, 0.04)'; borderColor = '#0969da';
      } else if (type === 'tip') {
        title = '팁'; color = '#15803d'; bg = 'rgba(22, 163, 74, 0.06)'; borderColor = '#16a34a';
      } else if (type === 'important') {
        title = '중요'; color = '#6e40c9'; bg = 'rgba(110, 64, 201, 0.04)'; borderColor = '#6e40c9';
      } else if (type === 'warning') {
        title = '주의'; color = '#9a6700'; bg = 'rgba(154, 103, 0, 0.05)'; borderColor = '#9a6700';
      } else if (type === 'caution') {
        title = '위험'; color = '#d1242f'; bg = 'rgba(209, 36, 47, 0.05)'; borderColor = '#d1242f';
      }
    }

    if (type) {
      return (
        <div className={`markdown-alert markdown-alert-${type}`} style={{
          borderLeft: `2px solid ${borderColor}`,
          padding: '0.65rem 1rem',
          margin: '1.1rem 0',
          backgroundColor: bg,
          borderRadius: '0 4px 4px 0',
        }}>
          <div style={{ color: color, fontWeight: 700, marginBottom: '0.25rem', fontSize: '0.8rem', letterSpacing: '0.02em' }}>
            {title}
          </div>
          <div className="markdown-alert-content" style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            {children}
          </div>
        </div>
      );
    }

    return (
      <blockquote style={{
        background: 'rgba(47, 98, 134, 0.04)',
        borderLeft: '2px solid var(--ci-primary)',
        padding: '0.65rem 1rem',
        margin: '1.1rem 0',
        borderRadius: '0 4px 4px 0',
        fontSize: '0.85rem'
      }} {...props}>
        {children}
      </blockquote>
    );
  },
  code: ({node, inline, className, children, ...props}) => {
    const match = /language-(\w+)/.exec(className || '');
    if (!inline && match && match[1] === 'mermaid') {
      return <MermaidChart chart={String(children).replace(/\n$/, '')} />;
    }
    if (!inline && match && match[1] === 'audio') {
      const tracks = String(children)
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line, idx) => {
          if (line.includes('|')) {
            const parts = line.split('|');
            return { label: parts[0].trim(), src: resolveMediaUrl(parts.slice(1).join('|').trim()) };
          }
          return { label: `버전 ${idx + 1}`, src: resolveMediaUrl(line) };
        });
      return <AudioReferencePlayer tracks={tracks} />;
    }
    const codeText = String(children).trim();
    if (!className && (codeText === '점검' || codeText === '교체')) {
      return renderStatusBadge(codeText);
    }
    return <code className={className} style={inline ? { background: 'rgba(0,0,0,0.05)', padding: '0.2rem 0.4rem', borderRadius: '4px', color: '#d1242f', fontFamily: 'monospace' } : {}} {...props}>{children}</code>;
  },
  table: ({node, children, ...props}) => (
    <ExpandableTable wrapperClassName="markdown-table-wrapper" tableProps={props}>
      {children}
    </ExpandableTable>
  ),
  td: ({node, children, ...props}) => {
    const raw = typeof children === 'string'
      ? children.trim()
      : Array.isArray(children) && children.length === 1 && typeof children[0] === 'string'
        ? children[0].trim()
        : '';
    if (raw === '점검' || raw === '교체') {
      return <td {...props}>{renderStatusBadge(raw)}</td>;
    }
    return <td {...props}>{children}</td>;
  },
  a: ({node, href, children, ...props}) => {
    if (href && href.endsWith('.pdf')) {
      const r2Url = import.meta.env.VITE_CDN_URL || 'https://cdn.xtron-guide.kr';
      const fullHref = sanitizeUrl(href.startsWith('http') ? href : `${r2Url}/${href.replace(/^\//, '')}`);
      
      let title = '';
      let desc = '';
      const text = String(children);
      if (text.includes('|')) {
        const parts = text.split('|');
        title = parts[0].trim();
        desc = parts[1].trim();
      } else {
        title = text;
      }

      return (
        <a
          href={fullHref}
          target="_blank"
          rel="noopener noreferrer"
          download
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            padding: '0.9rem 0.25rem',
            borderBottom: '1px solid var(--surface-border)',
            textDecoration: 'none',
            transition: 'opacity 0.15s ease',
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.opacity = '0.78';
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.opacity = '1';
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span style={{
                fontSize: '0.7rem',
                fontWeight: 700,
                color: '#b91c1c',
                border: '1px solid rgba(185, 28, 28, 0.25)',
                borderRadius: '3px',
                padding: '0.08rem 0.35rem',
                letterSpacing: '0.03em',
                lineHeight: 1.3,
              }}>
                PDF
              </span>
              <span style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                {title}
              </span>
            </div>
            {desc && (
              <div style={{ marginTop: '0.2rem', color: 'var(--text-secondary)', fontSize: '0.8rem', fontFamily: 'monospace' }}>
                {desc}
              </div>
            )}
          </div>
          <span style={{
            flexShrink: 0,
            padding: '0.4rem 0.75rem',
            border: '1px solid var(--surface-border)',
            borderRadius: '6px',
            fontSize: '0.8rem',
            fontWeight: 600,
            color: 'var(--text-primary)',
            background: 'var(--ci-white)',
            whiteSpace: 'nowrap',
          }}>
            다운로드 ↓
          </span>
        </a>
      );
    }
    return <a href={sanitizeUrl(href)} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--ci-primary)', textDecoration: 'underline' }} {...props}>{children}</a>;
  },
  img: ({node, src, alt, ...props}) => {
    if (
      (typeof src === 'string' && src.startsWith('/icons/pictograms/')) ||
      (typeof props.className === 'string' && props.className.includes('picto-icon'))
    ) {
      return <img src={sanitizeMediaSrc(src)} alt={alt || ''} {...props} />;
    }

    const fullSrc = resolveMediaUrl(src);
    const isVideo = isVideoUrl(fullSrc);

    if (isVideo) {
      return (
        <VideoPlayer 
          src={fullSrc}
          title={alt || undefined}
        />
      );
    }

    if (isAudioUrl(fullSrc)) {
      return (
        <AudioReferencePlayer
          tracks={[{ label: alt || '소음 레퍼런스', src: fullSrc }]}
        />
      );
    }

    if (fullSrc.includes('placehold.co')) {
      return (
        <div
          style={{
            width: '100%',
            maxWidth: '600px',
            minHeight: '210px',
            margin: '1.25rem auto',
            padding: '1.5rem 1.25rem',
            borderRadius: '12px',
            border: '1.5px dashed #cbd5e1',
            background: '#f8fafc',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.6rem',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '999px',
              background: 'var(--ci-primary-light)',
              color: 'var(--ci-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Camera size={22} />
          </div>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ci-primary)' }}>
            이미지 준비 중
          </div>
          <div style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.45, maxWidth: '460px' }}>
            {alt || '안내 이미지'}
          </div>
        </div>
      );
    }

    return (
      <img 
        src={fullSrc}
        alt={alt}
        style={{ width: 'auto', maxWidth: 'min(100%, 600px)', maxHeight: '600px', objectFit: 'contain', borderRadius: '8px', border: '1px solid var(--surface-border)', display: 'block', margin: '1.5rem auto' }} 
        {...props} 
      />
    );
  },
  video: ({node, src, children, ...props}) => {
    const fullSrc = resolveMediaUrl(src);
    return (
      <VideoPlayer 
        src={fullSrc}
      />
    );
  }
};

function GuideContent({ activePage, setActivePage, onOpenFeedback, onOpenKakaoConsult }) {
  const { allGuideItems } = useGuides();
  const guideIndex = allGuideItems.findIndex(item => item.id === activePage);
  const guide = allGuideItems[guideIndex];
  const [copied, setCopied] = useState(false);

  const cleanFile = guide?.markdownFile ? String(guide.markdownFile).trim() : '';
  const matchedModuleKey = cleanFile
    ? Object.keys(markdownModules).find(key =>
        key === `../data/markdown/${cleanFile}` ||
        key.endsWith(`/${cleanFile}`)
      )
    : null;

  const markdownContent = matchedModuleKey ? (markdownModules[matchedModuleKey] || '') : '';
  const isInteractiveLcd = guide?.id === 'lcd-interactive-test';
  const isMaintenanceCycle = guide?.id === 'maintenance-cycle' || cleanFile.endsWith('maintenance-cycle.md');
  const isBoltTorque = guide?.id === 'bolt-torque' || cleanFile.endsWith('bolt-torque.md');
  const isDownloadsGuide = guide?.id === 'downloads' || cleanFile.endsWith('downloads.md');
  const isWarrantyPolicy = guide?.id === 'warranty-policy' || cleanFile.endsWith('warranty-policy.md');
  const isBatteryChargingGuide = guide?.id === 'charging' || cleanFile.endsWith('battery-guide.md');
  const isMarkdownMissing = cleanFile
    ? !matchedModuleKey
    : Boolean(guide && !guide.customComponent && !guide.jsonData && !isInteractiveLcd && !isMaintenanceCycle && !isBoltTorque && !isDownloadsGuide && !isWarrantyPolicy);

  const relatedTorqueItems = useMemo(
    () => (isBoltTorque || !guide ? [] : getTorqueItemsForGuide(guide.id, cleanFile)),
    [isBoltTorque, guide, cleanFile]
  );

  const renderedMarkdown = useMemo(() => {
    if (!markdownContent) return null;
    return (
      <ReactMarkdown 
        remarkPlugins={REMARK_PLUGINS} 
        rehypePlugins={REHYPE_PLUGINS}
        components={MarkdownComponents}
      >
        {markdownContent}
      </ReactMarkdown>
    );
  }, [markdownContent]);

  if (!guide || isMarkdownMissing) {
    return (
      <div className="guide-error-container">
        <h2 className="guide-error-title">해당 가이드를 찾을 수 없습니다</h2>
        <p className="guide-error-desc">요청하신 가이드가 존재하지 않거나 준비 중입니다.<br/>문제가 지속되면 카카오톡 채널로 문의해 주세요.</p>
        <div className="guide-error-actions">
          <button onClick={() => setActivePage(null)} className="btn-error-action btn-error-home">
            홈으로 돌아가기
          </button>
          <a
            href={KAKAO_CHAT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-error-action btn-error-kakao"
            onClick={onOpenKakaoConsult ? (e) => { e.preventDefault(); onOpenKakaoConsult(); } : undefined}
          >
            공식 카카오톡 채널 상담
          </a>
        </div>
      </div>
    );
  }

  const CustomComponent = guide.customComponent;
  const prevGuide = guideIndex > 0 ? allGuideItems[guideIndex - 1] : null;
  const nextGuide = guideIndex < allGuideItems.length - 1 ? allGuideItems[guideIndex + 1] : null;

  const handleCopyLink = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(err => {
      console.error('Failed to copy link: ', err);
    });
  };

  const actionBtnStyle = {
    display: 'flex', alignItems: 'center', gap: '0.4rem',
    background: 'var(--ci-white)', color: 'var(--text-secondary)',
    border: '1px solid var(--surface-border)',
    padding: '0.4rem 0.8rem', borderRadius: 'var(--radius-full)',
    fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s ease',
    boxShadow: 'var(--shadow-sm)'
  };

  const topActionsElement = (
    <div className="top-actions-container" style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.8rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
      {guide.youtubeLink && (
        <a
          href={sanitizeUrl(guide.youtubeLink)}
          target="_blank"
          rel="noopener noreferrer"
          title="유튜브 영상으로 가기"
          style={{ ...actionBtnStyle, textDecoration: 'none' }}
          onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-color)'; e.currentTarget.style.color = 'var(--text-primary)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'var(--ci-white)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
        >
          <Youtube size={14} color="#dc2626" /> 유튜브 영상으로 가기
        </a>
      )}

      <button
        onClick={handleCopyLink}
        title="현재 가이드 링크 복사"
        style={{
          ...actionBtnStyle,
          background: copied ? 'var(--ci-secondary)' : 'var(--ci-white)',
          color: copied ? 'var(--ci-white)' : 'var(--text-secondary)',
          border: copied ? '1px solid var(--ci-secondary)' : '1px solid var(--surface-border)'
        }}
        onMouseEnter={e => {
          if (!copied) { e.currentTarget.style.background = 'var(--bg-color)'; e.currentTarget.style.color = 'var(--text-primary)'; }
        }}
        onMouseLeave={e => {
          if (!copied) { e.currentTarget.style.background = 'var(--ci-white)'; e.currentTarget.style.color = 'var(--text-secondary)'; }
        }}
      >
        {copied ? <Check size={14} color="var(--ci-secondary)" /> : <LinkIcon size={14} color="var(--ci-primary)" />}
        {copied ? '링크 복사됨' : '가이드 링크 복사'}
      </button>

      {onOpenFeedback && (
        <button
          type="button"
          onClick={() => onOpenFeedback(`${guide.id} (${guide.title.replace(/^ㄴ\s*/, '')})`)}
          title="이 가이드 개선 제안"
          style={{ ...actionBtnStyle, whiteSpace: 'nowrap' }}
          onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-color)'; e.currentTarget.style.color = 'var(--text-primary)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'var(--ci-white)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
        >
          <MessageSquarePlus size={14} color="var(--ci-primary)" /> 개선 제안
        </button>
      )}
    </div>
  );

  const navigationButtonsElement = (
    <div className="nav-buttons-container" style={{ display: 'flex', gap: '0.5rem', alignItems: 'stretch' }}>
      {prevGuide ? (
        <button 
          onClick={() => {
            setActivePage(prevGuide.id);
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
          className="nav-btn nav-btn-left"
          style={{ flex: 1 }}
        >
          <ChevronLeft size={20} />
          {prevGuide.title}
        </button>
      ) : <div style={{ flex: 1 }}></div>}

      {nextGuide ? (
        <button 
          onClick={() => {
            setActivePage(nextGuide.id);
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
          className="nav-btn nav-btn-right"
          style={{ flex: 1 }}
        >
          {nextGuide.title}
          <ChevronRight size={20} />
        </button>
      ) : <div style={{ flex: 1 }}></div>}
    </div>
  );

  if (isInteractiveLcd) {
    return (
      <div style={{ paddingBottom: '4rem', paddingTop: '1rem' }}>
        {topActionsElement}
        <LcdInteractiveGuide setActivePage={setActivePage} />
        {navigationButtonsElement}
      </div>
    );
  }

  // Legacy rendering for non-migrated components
  if (CustomComponent && !guide.markdownFile) {
    return (
      <div style={{ paddingBottom: '4rem', paddingTop: '1rem' }}>
        {topActionsElement}
        <CustomComponent />
        {navigationButtonsElement}
      </div>
    );
  }

  return (
    <div style={{ paddingBottom: '4rem', paddingTop: '1rem' }}>
      {topActionsElement}
      <div className="glass-panel guide-panel">
        <div style={{ paddingBottom: '0.9rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--surface-border)' }}>
          {(guide.categoryTitle || guide.subCategoryTitle) && (
            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', letterSpacing: '0.02em', marginBottom: '0.25rem' }}>
              {[guide.categoryTitle, guide.subCategoryTitle].filter(Boolean).join(' · ')}
            </div>
          )}
          <h2 style={{ fontSize: '1.35rem', color: 'var(--text-primary)', margin: 0, fontWeight: 700, letterSpacing: '-0.01em' }}>{guide.title}</h2>
        </div>

        {isMaintenanceCycle ? (
          <MaintenanceCycleGuide setActivePage={setActivePage} />
        ) : isBoltTorque ? (
          <BoltTorqueGuide setActivePage={setActivePage} />
        ) : isDownloadsGuide ? (
          <ManualDownloadsGuide markdown={markdownContent} />
        ) : isWarrantyPolicy ? (
          <WarrantyPolicyGuide />
        ) : guide.markdownFile ? (
          <div className="markdown-body">
            {relatedTorqueItems.length > 0 && (
              <RelatedTorqueBox items={relatedTorqueItems} setActivePage={setActivePage} />
            )}
            {renderedMarkdown}
            {isBatteryChargingGuide && (
              <>
                <hr style={{ border: 'none', borderTop: '1px solid var(--surface-border)', margin: '1.75rem 0 1.25rem' }} />
                <h4 style={{ fontSize: '0.98rem', fontWeight: 700, margin: '0 0 0.85rem' }}>
                  용량 · 잔량별 예상 완충 시간
                </h4>
                <BatteryChargingVisual />
              </>
            )}
          </div>
        ) : guide.jsonData ? (
          <div className="json-data-body">
            {/* Intro */}
            {guide.jsonData.intro && (
              <div style={{ background: 'var(--ci-primary-light)', border: '1px solid rgba(47, 98, 134, 0.3)', borderRadius: 'var(--radius-md)', padding: '1.5rem', marginBottom: '2rem' }}>
                <ReactMarkdown remarkPlugins={REMARK_PLUGINS} rehypePlugins={REHYPE_PLUGINS} components={MarkdownComponents}>
                  {guide.jsonData.intro}
                </ReactMarkdown>
              </div>
            )}
            
            {/* Steps */}
            {guide.jsonData.steps && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '2rem' }}>
                {guide.jsonData.steps.map((step, idx) => (
                  <motion.div 
                    key={idx}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-50px' }}
                    className="glass-panel guide-step-panel" 
                    style={{ position: 'relative' }}
                  >
                    <div style={{ position: 'absolute', top: '-1.5rem', left: '2rem', width: '2px', height: '1.5rem', background: 'var(--surface-border)' }}></div>
                    <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--ci-primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', color: 'var(--ci-primary)', flexShrink: 0 }}>
                      {idx + 1}
                    </div>
                    <div style={{ flex: 1 }}>
                      <h4 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '0.8rem', marginTop: 0 }}>{step.title}</h4>
                      {step.text && (
                        <div style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: '1rem', lineHeight: 1.6 }}>
                          <ReactMarkdown remarkPlugins={REMARK_PLUGINS} rehypePlugins={REHYPE_PLUGINS} components={MarkdownComponents}>
                            {step.text}
                          </ReactMarkdown>
                        </div>
                      )}
                      {step.image && (
                        isVideoUrl(step.image) ? (
                          <VideoPlayer
                            src={resolveMediaUrl(step.image)}
                            title={step.title}
                            maxWidth="500px"
                          />
                        ) : (
                          <img src={resolveMediaUrl(step.image)} alt={step.title} style={{ width: '100%', borderRadius: '8px', border: '1px solid var(--surface-border)', maxWidth: '500px', display: 'block', margin: '1rem auto' }} />
                        )
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        ) : null}

        {guide.id !== 'admin' && (
          <ResolutionFooter
            activePage={activePage}
            onOpenFeedback={onOpenFeedback}
            onOpenKakaoConsult={onOpenKakaoConsult}
            guideContext={`${guide.id} (${guide.title.replace(/^ㄴ\s*/, '')})`}
          />
        )}

        {navigationButtonsElement}
      </div>
    </div>
  );
}

export default React.memo(GuideContent);
