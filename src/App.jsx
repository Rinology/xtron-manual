import React, { useState, useEffect, useCallback, Suspense, lazy } from 'react';
import Hero from './components/Hero';
import Sidebar from './components/Sidebar';
import Footer from './components/Footer';
import Header from './components/Header';
import GuideContent from './components/GuideContent';
import ProgressBar from './components/ProgressBar';
import BackToTop from './components/BackToTop';
import SearchModal from './components/SearchModal';
import FeedbackModal from './components/FeedbackModal';
import KakaoConsultModal from './components/KakaoConsultModal';
import TroubleshootingWizard from './components/TroubleshootingWizard';
import FaqBoard from './components/FaqBoard';
import useSecurity from './hooks/useSecurity';
import { useGuides } from './context/GuideContext';

const BikePartsViewer = lazy(() => import('./components/BikePartsViewer'));

const isFaqRoute = (hash, faqs) => {
  if (!hash) return false;
  return hash === 'faq' || (Array.isArray(faqs) && faqs.some(f => f.id.toLowerCase() === hash.toLowerCase()));
};

const isValidRoute = (hash, items, faqs) => {
  return (
    hash === 'troubleshooting-wizard' ||
    hash === 'parts-guide' ||
    hash === 'not-found' ||
    isFaqRoute(hash, faqs) ||
    items.some(item => item.id === hash)
  );
};

function App() {
  useSecurity(); // 보안 로직 적용
  
  const { guidesData, allGuideItems, faqItems, isGuidesLoading, isFaqLoading } = useGuides();

  const [initialHash] = useState(() => window.location.hash.replace('#', ''));

  const [activePage, setActivePage] = useState(() => {
    const hash = window.location.hash.replace('#', '');
    return hash && isValidRoute(hash, allGuideItems, faqItems) ? hash : null;
  }); // null means Hero (Home)
  
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [feedbackContext, setFeedbackContext] = useState('');
  const [isKakaoModalOpen, setIsKakaoModalOpen] = useState(false);
  const [isInitialRouteResolved, setIsInitialRouteResolved] = useState(false);
  const [historyDepth, setHistoryDepth] = useState(0);
  const isPopStateRef = React.useRef(false);
  const prevActivePageRef = React.useRef(activePage);

  const handleOpenSearch = useCallback(() => {
    setIsSearchOpen(true);
  }, []);

  const handleCloseSearch = useCallback(() => {
    setIsSearchOpen(false);
  }, []);

  const handleSelectSearch = useCallback((id) => {
    setActivePage(id);
    setIsSidebarOpen(false);
  }, []);

  const handleOpenFeedback = useCallback((ctx = '') => {
    setFeedbackContext(typeof ctx === 'string' ? ctx : '');
    setIsFeedbackOpen(true);
  }, []);

  const handleCloseFeedback = useCallback(() => {
    setIsFeedbackOpen(false);
    setFeedbackContext('');
  }, []);

  const handleOpenKakaoConsult = useCallback(() => {
    setIsKakaoModalOpen(true);
  }, []);

  const handleCloseKakaoConsult = useCallback(() => {
    setIsKakaoModalOpen(false);
  }, []);

  const handleMainScroll = useCallback((e) => {
    const bottom = e.target.scrollHeight - e.target.scrollTop === e.target.clientHeight;
    window.dispatchEvent(new CustomEvent('main-scroll', { detail: { isAtBottom: bottom, scrollTop: e.target.scrollTop } }));
  }, []);

  // 데이터(시트)가 로드되어 allGuideItems 및 faqItems가 업데이트 되었을 때 URL 해시 다시 검증
  useEffect(() => {
    if (!isGuidesLoading && !isFaqLoading) {
      const currentHash = window.location.hash.replace('#', '');
      // URL에서 해시가 지워졌더라도 최초 접속 시점의 해시(initialHash)를 다시 시도합니다.
      const hashToTest = currentHash || initialHash;
      if (hashToTest && isValidRoute(hashToTest, allGuideItems, faqItems)) {
        setActivePage(hashToTest);
      }
      setIsInitialRouteResolved(true);
    }
  }, [allGuideItems, faqItems, initialHash, isGuidesLoading, isFaqLoading]);

  // 페이지 이동 시 실제 스크롤 컨테이너(.main-content)를 최상단으로 이동
  useEffect(() => {
    const mainEl = document.querySelector('.main-content');
    if (mainEl) {
      mainEl.scrollTo({ top: 0, behavior: 'instant' });
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activePage]);

  // 모바일 환경에서 페이지 이동 시 (본문, 빠른답변, 자가진단마법사) 사이드바 자동 닫힘
  useEffect(() => {
    if (activePage && window.innerWidth <= 768) {
      setIsSidebarOpen(false);
    }
  }, [activePage]);

  // 모바일 좌측 가장자리 스와이프 제스처로 사이드바 열기 / 닫기
  useEffect(() => {
    let startX = 0;
    let startY = 0;
    let tracking = false;

    const handleTouchStart = (e) => {
      if (window.innerWidth > 768) return;
      const touch = e.touches && e.touches[0];
      if (!touch) return;
      if (!isSidebarOpen && touch.clientX > 24) {
        tracking = false;
        return;
      }
      startX = touch.clientX;
      startY = touch.clientY;
      tracking = true;
    };

    const handleTouchEnd = (e) => {
      if (!tracking || window.innerWidth > 768) return;
      tracking = false;
      const touch = e.changedTouches && e.changedTouches[0];
      if (!touch) return;
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      if (Math.abs(dx) <= Math.abs(dy) * 1.3) return;
      if (!isSidebarOpen && dx >= 50) {
        setIsSidebarOpen(true);
      } else if (isSidebarOpen && dx <= -50) {
        setIsSidebarOpen(false);
      }
    };

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isSidebarOpen]);

  // 브라우저 탭(파비콘 우측) 타이틀 동적 동기화
  useEffect(() => {
    if (!activePage) {
      document.title = '엑스트론 가이드';
      return;
    }

    if (activePage === 'troubleshooting-wizard') {
      document.title = 'Xenie (자가진단 마법사) - 엑스트론 가이드';
      return;
    }

    if (activePage === 'parts-guide') {
      document.title = '부품별 가이드 - 엑스트론 가이드';
      return;
    }

    if (isFaqRoute(activePage, faqItems)) {
      if (activePage !== 'faq' && Array.isArray(faqItems)) {
        const matchedFaq = faqItems.find(f => f.id.toLowerCase() === activePage.toLowerCase());
        if (matchedFaq && matchedFaq.question) {
          document.title = `${matchedFaq.question} - 빠른 답변 | 엑스트론 가이드`;
          return;
        }
      }
      document.title = '빠른 답변 (FAQ) - 엑스트론 가이드';
      return;
    }

    const matchedGuide = allGuideItems.find(item => item.id === activePage);
    if (matchedGuide && matchedGuide.title) {
      const cleanTitle = matchedGuide.title.replace(/^ㄴ\s*/, '');
      document.title = `${cleanTitle} - 엑스트론 가이드`;
    } else {
      document.title = '엑스트론 가이드';
    }
  }, [activePage, allGuideItems, faqItems]);

  // Cmd+K / Ctrl+K 단축키 리스너 (한글 IME, Caps Lock, e.code 지원)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && (e.code === 'KeyK' || e.key?.toLowerCase() === 'k' || e.keyCode === 75)) {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, []);

  // URL 해시 동기화 로직
  useEffect(() => {
    // 1. 상태(activePage)가 바뀔 때 브라우저 주소 표시줄 업데이트
    if (isPopStateRef.current) {
      isPopStateRef.current = false;
    } else if (prevActivePageRef.current !== activePage) {
      if (activePage) {
        if (window.location.hash !== `#${activePage}`) {
          window.history.pushState(null, '', `#${activePage}`);
          setHistoryDepth(prev => prev + 1);
        }
      } else if (isInitialRouteResolved) {
        if (window.location.hash) {
          window.history.pushState(null, '', window.location.pathname + window.location.search);
          setHistoryDepth(prev => prev + 1);
        }
      }
    }
    prevActivePageRef.current = activePage;

    // 2. 브라우저 뒤로/앞으로 가기 버튼 리스너
    const handleHashChange = () => {
      isPopStateRef.current = true;
      setHistoryDepth(prev => Math.max(0, prev - 1));
      const currentHash = window.location.hash.replace('#', '');
      if (currentHash && isValidRoute(currentHash, allGuideItems, faqItems)) {
        setActivePage(currentHash);
      } else {
        setActivePage(null);
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('popstate', handleHashChange);
    
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('popstate', handleHashChange);
    };
  }, [activePage, allGuideItems, faqItems, isInitialRouteResolved]);

  const handleGoBack = useCallback(() => {
    if (historyDepth > 0) {
      window.history.back();
    } else {
      setActivePage(null);
    }
  }, [historyDepth]);

  return (
    <div className="app-layout">
      <ProgressBar isVisible={!!activePage} />
      <Sidebar 
        activePage={activePage}
        setActivePage={setActivePage}
        isOpen={isSidebarOpen}
        setIsOpen={setIsSidebarOpen}
        onOpenSearch={handleOpenSearch}
        onOpenKakaoConsult={handleOpenKakaoConsult}
      />
      
      <SearchModal 
        isOpen={isSearchOpen} 
        onClose={handleCloseSearch} 
        onSelect={handleSelectSearch}
        onOpenFeedback={handleOpenFeedback}
      />

      <FeedbackModal
        isOpen={isFeedbackOpen}
        onClose={handleCloseFeedback}
        activePage={activePage}
        initialContext={feedbackContext}
        allGuideItems={allGuideItems}
        faqItems={faqItems}
        onOpenKakaoConsult={handleOpenKakaoConsult}
      />

      <KakaoConsultModal
        isOpen={isKakaoModalOpen}
        onClose={handleCloseKakaoConsult}
        activePage={activePage}
        allGuideItems={allGuideItems}
        faqItems={faqItems}
        guidesData={guidesData}
      />
      
      <div 
        className="main-content"
        onScroll={handleMainScroll}
      >
        <Header activePage={activePage} setActivePage={setActivePage} onGoBack={handleGoBack} isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} onOpenKakaoConsult={handleOpenKakaoConsult} />
        <main className="page-container">
          {isGuidesLoading || isFaqLoading || !isInitialRouteResolved ? (
            <div key="loading" style={{ height: '70vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', color: 'var(--text-secondary)' }}>
              <div style={{ width: '30px', height: '30px', border: '3px solid var(--surface-border)', borderTop: '3px solid var(--ci-primary)', borderRadius: '50%', animation: 'spin 1s linear infinite', marginBottom: '1rem' }}></div>
              <p>가이드를 불러오는 중입니다...</p>
              <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
            </div>
          ) : !activePage ? (
            <Hero key="hero" setActivePage={setActivePage} onOpenSearch={handleOpenSearch} onOpenMenu={() => setIsSidebarOpen(true)} />
          ) : activePage === 'troubleshooting-wizard' ? (
            <TroubleshootingWizard key="wizard" setActivePage={setActivePage} onOpenFeedback={handleOpenFeedback} />
          ) : activePage === 'parts-guide' ? (
            <Suspense fallback={<div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>부품별 가이드를 불러오는 중...</div>}>
              <BikePartsViewer key="parts-guide" setActivePage={setActivePage} />
            </Suspense>
          ) : isFaqRoute(activePage, faqItems) ? (
            <FaqBoard key="faq" activePage={activePage} setActivePage={setActivePage} onOpenFeedback={handleOpenFeedback} />
          ) : (
            <GuideContent activePage={activePage} setActivePage={setActivePage} onOpenFeedback={handleOpenFeedback} onOpenKakaoConsult={handleOpenKakaoConsult} />
          )}
        </main>
        <Footer activePage={activePage} />
        <BackToTop />
      </div>
    </div>
  );
}

export default App;
