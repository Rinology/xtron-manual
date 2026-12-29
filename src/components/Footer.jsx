import React, { useState, useEffect } from 'react';

function Footer({ activePage, onOpenFeedback }) {
  const [isAtBottom, setIsAtBottom] = useState(false);

  useEffect(() => {
    const handleScroll = (e) => {
      setIsAtBottom(e.detail.isAtBottom);
    };

    window.addEventListener('main-scroll', handleScroll);
    return () => window.removeEventListener('main-scroll', handleScroll);
  }, []);

  return (
    <footer className={`app-footer ${!activePage ? 'hero-active' : ''}`} style={{
      padding: '1rem 2rem',
      textAlign: 'center',
      color: 'var(--text-secondary)',
      fontSize: '0.75rem',
      flexShrink: 0,
      position: 'relative',
      zIndex: 10,
      background: isAtBottom ? 'var(--bg-color)' : 'linear-gradient(to bottom, rgba(255, 255, 255, 0), var(--bg-color) 45%)',
      borderTop: isAtBottom ? '1px solid var(--surface-border)' : '1px solid transparent',
      transition: 'border-color 0.3s ease',
      marginTop: '-60px', // Pull it up over the scrolling content
      pointerEvents: 'none' // Let clicks pass through if it's just fading
    }}>
      <div style={{ pointerEvents: 'auto' }}>
        <p style={{ marginBottom: '0.25rem', fontWeight: 600, color: 'var(--text-primary)' }}>© 2026 XTRON. All rights reserved.</p>
        <p style={{ opacity: 0.8, marginBottom: onOpenFeedback ? '0.45rem' : 0 }}>본 가이드는 엑스트론 공식 고객 지원용으로 가장 최신의 정보를 제공합니다.</p>
        {onOpenFeedback && (
          <button
            type="button"
            onClick={onOpenFeedback}
            style={{
              border: '1px solid var(--surface-border)',
              background: '#ffffff',
              color: 'var(--ci-primary)',
              fontSize: '0.75rem',
              fontWeight: 600,
              padding: '0.32rem 0.75rem',
              borderRadius: '999px',
              cursor: 'pointer',
            }}
          >
            가이드 의견 보내기
          </button>
        )}
      </div>
    </footer>
  );
}

export default React.memo(Footer);
