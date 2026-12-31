import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGuides } from '../context/GuideContext';
import FirstVisitHintPopup from './FirstVisitHintPopup';
import { ChevronDown, ChevronRight, ChevronLeft, FileText, Search, MessageCircle, ShoppingBag, MapPin, Tag, Youtube, Sparkles, LayoutGrid, PanelLeftClose, HelpCircle, Wrench } from 'lucide-react';

function SidebarTooltip({ text, visible }) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, x: -5, y: '-50%' }}
          animate={{ opacity: 1, x: 0, y: '-50%' }}
          exit={{ opacity: 0, x: -5, y: '-50%' }}
          transition={{ duration: 0.15 }}
          className="gemini-tooltip"
        >
          <div className="gemini-tooltip-arrow" />
          <span style={{ position: 'relative', zIndex: 2 }}>{text}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Sidebar({ activePage, setActivePage, isOpen, setIsOpen, onOpenSearch, onOpenKakaoConsult }) {
  const { guidesData, wizardFlow, faqItems } = useGuides();
  const hasWizard = Boolean(
    wizardFlow &&
    wizardFlow.start &&
    wizardFlow.start.options &&
    wizardFlow.start.options.length > 0
  );
  const hasFaq = Boolean(faqItems && faqItems.length > 0);
  const isFaqActive = activePage === 'faq' || Boolean(activePage && faqItems && faqItems.some(f => f.id.toLowerCase() === activePage.toLowerCase()));
  const isManualDocActive = Boolean(
    activePage && !isFaqActive && !['troubleshooting-wizard', 'parts-guide'].includes(activePage)
  );
  const [navStack, setNavStack] = useState([]); // [] | [catId] | [catId, subId]
  const [navDirection, setNavDirection] = useState(1); // 1: 진입, -1: 뒤로
  const [collapsedChildGroups, setCollapsedChildGroups] = useState({}); // 분류3 접기 상태 (기본 펼침)
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' ? window.innerWidth <= 768 : false);
  
  // 퀵링크 팝업 상태
  const [isQuickLinksOpen, setIsQuickLinksOpen] = useState(false);
  const quickLinksRef = useRef(null);
  
  // 툴팁 상태
  const [hoveredButton, setHoveredButton] = useState(null);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth <= 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // 사이드바 열림/닫힘 상태 변경 시 잔여 호버 툴팁 즉시 초기화
  useEffect(() => {
    setHoveredButton(null);
  }, [isOpen]);

  // 외부 클릭 시 퀵링크 팝업 닫기
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (quickLinksRef.current && !quickLinksRef.current.contains(event.target)) {
        setIsQuickLinksOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const countSubItems = (sub) => {
    if (!sub) return 0;
    const direct = (sub.items || []).length;
    const nested = (sub.childCategories || []).reduce((acc, cc) => acc + ((cc.items || []).length), 0);
    return direct + nested;
  };

  const countCategoryItems = (cat) => {
    if (!cat) return 0;
    const direct = (cat.items || []).length;
    const nested = (cat.subCategories || []).reduce((acc, sub) => acc + countSubItems(sub), 0);
    return direct + nested;
  };

  // 특정 activePage가 속한 드릴다운 경로([catId] 또는 [catId, subId]) 탐색 (폴더 통일형)
  const findPageNavStack = (categories, pageId) => {
    if (!pageId || !categories) return [];
    for (const cat of categories) {
      const items = cat.items || [];
      const subs = cat.subCategories || [];
      const isSingleDirect = subs.length === 0 && items.length === 1;
      if (items.some(it => it.id === pageId)) {
        return isSingleDirect ? [] : [cat.id];
      }
      for (const sub of subs) {
        if ((sub.items || []).some(it => it.id === pageId)) {
          return [cat.id, sub.id];
        }
        for (const child of (sub.childCategories || [])) {
          if ((child.items || []).some(it => it.id === pageId)) {
            return [cat.id, sub.id];
          }
        }
      }
    }
    return [];
  };

  const categoryContainsPage = (cat, pageId) => {
    if (!pageId || !cat) return false;
    if ((cat.items || []).some(it => it.id === pageId)) return true;
    return (cat.subCategories || []).some(sub => subCategoryContainsPage(sub, pageId));
  };

  const subCategoryContainsPage = (sub, pageId) => {
    if (!pageId || !sub) return false;
    if ((sub.items || []).some(it => it.id === pageId)) return true;
    return (sub.childCategories || []).some(cc => (cc.items || []).some(it => it.id === pageId));
  };

  // 검색 / 자가진단봇 / URL 해시 등으로 문서가 변경될 때 드릴다운 패널 자동 동기화
  useEffect(() => {
    if (!activePage || ['troubleshooting-wizard', 'parts-guide', 'faq'].includes(activePage)) return;
    const targetStack = findPageNavStack(guidesData?.categories, activePage);
    setNavStack(prev => {
      if (prev.length === targetStack.length && prev.every((v, i) => v === targetStack[i])) {
        return prev;
      }
      setNavDirection(targetStack.length >= prev.length ? 1 : -1);
      return targetStack;
    });
  }, [activePage, guidesData]);

  const enterCategory = (catId) => {
    setNavDirection(1);
    setNavStack([catId]);
  };

  const enterSubCategory = (catId, subId) => {
    setNavDirection(1);
    setNavStack([catId, subId]);
  };

  const goBackNav = () => {
    setNavDirection(-1);
    setNavStack(prev => prev.slice(0, -1));
  };

  const renderGuideItem = (item) => {
    const isItemActive = activePage === item.id;
    return (
      <button
        key={item.id}
        title={item.title}
        className={`sidebar-guide-item sidebar-doc-row ${isItemActive ? 'sidebar-item-active is-active' : ''}`}
        onClick={() => {
          setActivePage(item.id);
          window.scrollTo({ top: 0, behavior: 'instant' });
          if (isMobile) setIsOpen(false);
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.title}</span>
      </button>
    );
  };

  const cdnUrl = import.meta.env.VITE_CDN_URL || 'https://cdn.xtron-guide.kr';

  return (
    <>
      {isMobile && isOpen && (
        <div 
          onClick={() => setIsOpen(false)}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 90
          }}
        />
      )}

      <aside 
        style={{
          width: isMobile ? '280px' : (isOpen ? '260px' : '68px'),
          transform: isMobile ? (isOpen ? 'translateX(0)' : 'translateX(-280px)') : 'none',
          transition: 'width 0.28s cubic-bezier(0.2, 0, 0, 1), transform 0.28s cubic-bezier(0.2, 0, 0, 1)',
          height: '100dvh',
          position: isMobile ? 'fixed' : 'relative',
          top: 0,
          left: 0,
          background: 'var(--bg-color)',
          borderRight: '1px solid var(--surface-border)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'visible', // 팝업 메뉴를 위해 visible 유지
          flexShrink: 0,
          zIndex: 100,
          cursor: (!isMobile && !isOpen) ? 'ew-resize' : 'default'
        }}
        onClick={() => {
          if (!isMobile && !isOpen) {
            setIsOpen(true);
          }
        }}
      >
        {/* 사이드바 열려있을 때만 노출되는 슬림 미니멀 "I |" 닫기 핸들 (닫혀있을 땐 미노출) */}
        {isOpen && (
          <div style={{ position: 'absolute', top: '50%', right: '-5px', transform: 'translateY(-50%)', zIndex: 120 }}>
            <button
              type="button"
              className="sidebar-border-handle"
              onClick={(e) => {
                e.stopPropagation();
                setHoveredButton(null);
                setIsOpen(false);
              }}
              aria-label="사이드바 닫기"
              onMouseEnter={() => setHoveredButton('close-handle')}
              onMouseLeave={() => setHoveredButton(null)}
            >
              <div className="sidebar-border-handle-bar" />
            </button>
            <SidebarTooltip text="사이드바 닫기" visible={hoveredButton === 'close-handle'} />
          </div>
        )}
        <div style={{ padding: '1rem 0 0.5rem 0', display: 'flex', flexDirection: 'column', gap: '1.25rem', flex: 1, minHeight: 0, overflow: 'visible' }}>
          
          {/* Hamburger / Brand Area - 두 로고 이미지를 DOM에 상시 유지하여 열림/닫힘 시 이미지 재디코딩 깜빡임 방지 */}
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: isOpen ? 'space-between' : 'center', 
            height: '40px', 
            padding: '0 1rem',
            width: '100%',
            boxSizing: 'border-box',
            flexShrink: 0
          }}>
            <div style={{ display: isOpen ? 'flex' : 'none', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
              {/* Full Brand Logo */}
              <img 
                src={`${cdnUrl}/Common-logo/Xtron_x_Qualisports_Logo_Black.webp`} 
                alt="Qualisports Logo" 
                style={{ height: '20px', objectFit: 'contain', cursor: 'pointer' }} 
                onClick={(e) => {
                  e.stopPropagation();
                  setNavDirection(-1);
                  setNavStack([]);
                  setActivePage(null);
                  if (isMobile) setIsOpen(false);
                }}
              />
              {/* Sidebar Collapse/Close Button */}
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                }}
                style={{ 
                   background: 'transparent', border: 'none', cursor: 'pointer', 
                   display: 'flex', alignItems: 'center', justifyContent: 'center',
                   color: 'var(--text-primary)', padding: '0.4rem', borderRadius: '50%',
                   transition: 'background 0.2s', flexShrink: 0
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-border)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <PanelLeftClose size={20} />
              </button>
            </div>

            {/* Sidebar Expand Button (X Logo) when collapsed */}
            <div style={{ position: 'relative', display: isOpen ? 'none' : 'block' }}>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setHoveredButton(null);
                  setIsOpen(true);
                }}
                style={{ 
                   background: 'transparent', border: 'none', cursor: 'pointer', 
                   display: 'flex', alignItems: 'center', justifyContent: 'center',
                   padding: '0.4rem', borderRadius: '50%',
                   transition: 'background 0.2s', flexShrink: 0
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.background = 'var(--surface-border)';
                  setHoveredButton('expand');
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background = 'transparent';
                  setHoveredButton(null);
                }}
              >
                <img 
                  src={`${cdnUrl}/Common-logo/X_logo_black_v2.webp`} 
                  alt="Menu" 
                  style={{ width: '24px', height: '24px', objectFit: 'contain' }}
                />
              </button>
              <SidebarTooltip text="사이드바 열기" visible={!isOpen && !activePage && hoveredButton === 'expand'} />
              {!isOpen && !isMobile && !activePage && (
                <FirstVisitHintPopup 
                  isOpen={isOpen} 
                  onOpen={() => setIsOpen(true)} 
                  position="desktop" 
                />
              )}
            </div>
          </div>

          {/* Top Actions: Wizard & Search */}
          <div style={{ padding: '0 1rem', display: 'flex', flexDirection: 'column', gap: '0.2rem', flexShrink: 0 }}>
            <div style={{ display: isOpen ? 'flex' : 'none', flexDirection: 'column', gap: '0.2rem' }}>
              {hasWizard && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setActivePage('troubleshooting-wizard');
                    if (isMobile) setIsOpen(false);
                  }}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', gap: '0.75rem',
                    padding: '0.65rem 1rem', borderRadius: 'var(--radius-full)',
                    background: activePage === 'troubleshooting-wizard' ? 'var(--ci-primary-light)' : 'transparent',
                    color: activePage === 'troubleshooting-wizard' ? 'var(--ci-primary)' : 'var(--text-primary)',
                    fontSize: '0.9rem', border: 'none', cursor: 'pointer',
                    transition: 'all 0.2s', marginBottom: '0.25rem', whiteSpace: 'nowrap'
                  }}
                  onMouseEnter={e => {
                    if (activePage !== 'troubleshooting-wizard') e.currentTarget.style.background = 'var(--surface-border)';
                  }}
                  onMouseLeave={e => {
                    if (activePage !== 'troubleshooting-wizard') e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <Sparkles size={18} color={activePage === 'troubleshooting-wizard' ? 'var(--ci-primary)' : 'var(--text-secondary)'} style={{ flexShrink: 0 }} />
                  <span><strong style={{ fontWeight: 700 }}><span className="xenie-gradient-text">Xenie</span></strong> (자가진단 마법사)</span>
                </button>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setActivePage('parts-guide');
                  if (isMobile) setIsOpen(false);
                }}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', gap: '0.75rem',
                  padding: '0.65rem 1rem', borderRadius: 'var(--radius-full)',
                  background: activePage === 'parts-guide' ? 'var(--ci-primary-light)' : 'transparent',
                  color: activePage === 'parts-guide' ? 'var(--ci-primary)' : 'var(--text-primary)',
                  fontSize: '0.9rem', border: 'none', cursor: 'pointer',
                  transition: 'all 0.2s', marginBottom: '0.25rem', whiteSpace: 'nowrap'
                }}
                onMouseEnter={e => {
                  if (activePage !== 'parts-guide') e.currentTarget.style.background = 'var(--surface-border)';
                }}
                onMouseLeave={e => {
                  if (activePage !== 'parts-guide') e.currentTarget.style.background = 'transparent';
                }}
              >
                <Wrench size={18} color={activePage === 'parts-guide' ? 'var(--ci-primary)' : 'var(--text-secondary)'} style={{ flexShrink: 0 }} />
                <span>부품별 가이드</span>
              </button>
              {hasFaq && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setActivePage('faq');
                    if (isMobile) setIsOpen(false);
                  }}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', gap: '0.75rem',
                    padding: '0.65rem 1rem', borderRadius: 'var(--radius-full)',
                    background: isFaqActive ? 'var(--ci-primary-light)' : 'transparent',
                    color: isFaqActive ? 'var(--ci-primary)' : 'var(--text-primary)',
                    fontSize: '0.9rem', border: 'none', cursor: 'pointer',
                    transition: 'all 0.2s', marginBottom: '0.25rem', whiteSpace: 'nowrap'
                  }}
                  onMouseEnter={e => {
                    if (!isFaqActive) e.currentTarget.style.background = 'var(--surface-border)';
                  }}
                  onMouseLeave={e => {
                    if (!isFaqActive) e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <HelpCircle size={18} color={isFaqActive ? 'var(--ci-primary)' : 'var(--text-secondary)'} style={{ flexShrink: 0 }} />
                  <span>빠른 답변 <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', opacity: 0.65, fontWeight: 400 }}>(FAQ)</span></span>
                </button>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenSearch();
                }}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', gap: '0.75rem',
                  padding: '0.65rem 1rem', borderRadius: 'var(--radius-full)',
                  background: 'transparent', color: 'var(--text-primary)',
                  fontSize: '0.9rem', border: 'none', cursor: 'pointer',
                  transition: 'background 0.2s', whiteSpace: 'nowrap'
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-border)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <Search size={18} color="var(--text-secondary)" style={{ flexShrink: 0 }} />
                <span>검색 <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', opacity: 0.65, fontWeight: 400 }}>(Ctrl + K)</span></span>
              </button>
            </div>

            <div style={{ display: isOpen ? 'none' : 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
              {hasWizard && (
                <div style={{ position: 'relative' }}>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setHoveredButton(null);
                      setActivePage('troubleshooting-wizard');
                      if (isMobile) setIsOpen(false);
                    }}
                    style={{
                      width: '40px', height: '40px', borderRadius: '50%', border: 'none',
                      background: activePage === 'troubleshooting-wizard' ? 'var(--ci-primary-light)' : 'transparent',
                      color: activePage === 'troubleshooting-wizard' ? 'var(--ci-primary)' : 'var(--text-secondary)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      cursor: 'pointer', transition: 'all 0.2s'
                    }}
                    onMouseEnter={e => {
                      if (activePage !== 'troubleshooting-wizard') e.currentTarget.style.background = 'var(--surface-border)';
                      setHoveredButton('wizard');
                    }}
                    onMouseLeave={e => {
                      if (activePage !== 'troubleshooting-wizard') e.currentTarget.style.background = 'transparent';
                      setHoveredButton(null);
                    }}
                  >
                    <Sparkles size={18} />
                  </button>
                  <SidebarTooltip text="Xenie (자가진단 마법사)" visible={!isOpen && hoveredButton === 'wizard'} />
                </div>
              )}

              <div style={{ position: 'relative' }}>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setHoveredButton(null);
                    setActivePage('parts-guide');
                    if (isMobile) setIsOpen(false);
                  }}
                  style={{
                    width: '40px', height: '40px', borderRadius: '50%', border: 'none',
                    background: activePage === 'parts-guide' ? 'var(--ci-primary-light)' : 'transparent',
                    color: activePage === 'parts-guide' ? 'var(--ci-primary)' : 'var(--text-secondary)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer', transition: 'all 0.2s'
                  }}
                  onMouseEnter={e => {
                    if (activePage !== 'parts-guide') e.currentTarget.style.background = 'var(--surface-border)';
                    setHoveredButton('parts-guide');
                  }}
                  onMouseLeave={e => {
                    if (activePage !== 'parts-guide') e.currentTarget.style.background = 'transparent';
                    setHoveredButton(null);
                  }}
                >
                  <Wrench size={18} />
                </button>
                <SidebarTooltip text="부품별 가이드" visible={!isOpen && hoveredButton === 'parts-guide'} />
              </div>

              {hasFaq && (
                <div style={{ position: 'relative' }}>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setHoveredButton(null);
                      setActivePage('faq');
                      if (isMobile) setIsOpen(false);
                    }}
                    style={{
                      width: '40px', height: '40px', borderRadius: '50%', border: 'none',
                      background: isFaqActive ? 'var(--ci-primary-light)' : 'transparent',
                      color: isFaqActive ? 'var(--ci-primary)' : 'var(--text-secondary)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      cursor: 'pointer', transition: 'all 0.2s'
                    }}
                    onMouseEnter={e => {
                      if (!isFaqActive) e.currentTarget.style.background = 'var(--surface-border)';
                      setHoveredButton('faq');
                    }}
                    onMouseLeave={e => {
                      if (!isFaqActive) e.currentTarget.style.background = 'transparent';
                      setHoveredButton(null);
                    }}
                  >
                    <HelpCircle size={18} />
                  </button>
                  <SidebarTooltip text="빠른 답변 (FAQ)" visible={!isOpen && hoveredButton === 'faq'} />
                </div>
              )}

              <div style={{ position: 'relative' }}>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setHoveredButton(null);
                    onOpenSearch();
                  }}
                  style={{
                    width: '40px', height: '40px', borderRadius: '50%', border: 'none',
                    background: 'transparent', color: 'var(--text-secondary)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer', transition: 'background 0.2s'
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background = 'var(--surface-border)';
                    setHoveredButton('search');
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background = 'transparent';
                    setHoveredButton(null);
                  }}
                >
                  <Search size={18} />
                </button>
                <SidebarTooltip text="검색 Ctrl + K" visible={!isOpen && hoveredButton === 'search'} />
              </div>

              <div style={{ width: '24px', height: '1px', background: 'var(--surface-border)', margin: '0.1rem 0' }} />

              <div style={{ position: 'relative' }}>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setHoveredButton(null);
                    setIsOpen(true);
                  }}
                  aria-label="매뉴얼 목차"
                  style={{
                    width: '40px', height: '40px', borderRadius: '50%', border: 'none',
                    background: isManualDocActive ? 'var(--ci-primary-light)' : 'transparent',
                    color: isManualDocActive ? 'var(--ci-primary)' : 'var(--text-secondary)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer', transition: 'all 0.2s'
                  }}
                  onMouseEnter={e => {
                    if (!isManualDocActive) e.currentTarget.style.background = 'var(--surface-border)';
                    setHoveredButton('manual-toc');
                  }}
                  onMouseLeave={e => {
                    if (!isManualDocActive) e.currentTarget.style.background = 'transparent';
                    setHoveredButton(null);
                  }}
                >
                  <FileText size={18} />
                </button>
                <SidebarTooltip text="매뉴얼 목차" visible={!isOpen && hoveredButton === 'manual-toc'} />
              </div>
            </div>
          </div>

          {/* Navigation Categories — Vercel 스타일 3단 드릴다운 사이드바 (폴더 통일형) */}
          <nav className="custom-scrollbar" style={{ display: isOpen ? 'flex' : 'none', flexDirection: 'column', flex: 1, padding: '0 0.85rem', overflowY: 'auto', overflowX: 'hidden', position: 'relative' }}>
            {(() => {
              const categories = guidesData?.categories || [];
              const activeCatId = navStack[0] || null;
              const activeSubId = navStack[1] || null;
              const activeCategory = activeCatId ? categories.find(c => c.id === activeCatId) : null;
              const activeSubCategory = (activeCategory && activeSubId)
                ? (activeCategory.subCategories || []).find(s => s.id === activeSubId)
                : null;

              const currentPanelKey = activeSubCategory
                ? `sub-${activeCategory.id}-${activeSubCategory.id}`
                : activeCategory
                  ? `cat-${activeCategory.id}`
                  : 'root';

              return (
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={currentPanelKey}
                    initial={{ opacity: 0, x: navDirection * 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: navDirection * -20 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    style={{ display: 'flex', flexDirection: 'column', gap: '0.18rem', paddingBottom: '0.85rem' }}
                  >
                    {/* 루트 패널 (1단: 대분류 목록) */}
                    {!activeCategory && categories.map(category => {
                      const displayItems = category.items || [];
                      const displaySubCats = category.subCategories || [];

                      // 서브카테고리가 없고 직속 아이템이 1개뿐인 단일 가이드 메뉴는 즉시 이동
                      if (displaySubCats.length === 0 && displayItems.length === 1) {
                        const item = displayItems[0];
                        const isItemActive = activePage === item.id;
                        return (
                          <button
                            key={category.id}
                            type="button"
                            onClick={() => {
                              setActivePage(item.id);
                              window.scrollTo({ top: 0, behavior: 'instant' });
                              if (isMobile) setIsOpen(false);
                            }}
                            className={`sidebar-guide-item sidebar-doc-row sidebar-root-doc ${isItemActive ? 'sidebar-item-active is-active' : ''}`}
                          >
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {category.title}
                            </span>
                          </button>
                        );
                      }

                      const hasActive = categoryContainsPage(category, activePage);
                      const docCount = countCategoryItems(category);
                      return (
                        <button
                          key={category.id}
                          type="button"
                          className={`sidebar-drill-row ${hasActive ? 'is-parent-active' : ''}`}
                          onClick={() => enterCategory(category.id)}
                        >
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {category.title}
                          </span>
                          <span className="sidebar-drill-meta">
                            <span className="sidebar-doc-count" title={`문서 ${docCount}개`}>
                              <FileText size={11} strokeWidth={2} />
                              <span>{docCount}</span>
                            </span>
                            <ChevronRight size={14} className="sidebar-drill-chevron" />
                          </span>
                        </button>
                      );
                    })}

                    {/* 2단 패널 (폴더 통일형: 모든 중분류를 > 폴더 행으로 통일) */}
                    {activeCategory && !activeSubCategory && (
                      <>
                        <div className="sidebar-drill-header-wrap">
                          <div className="sidebar-drill-breadcrumb" aria-label="메뉴 경로">
                            <button
                              type="button"
                              className="sidebar-crumb-btn"
                              onClick={() => { setNavDirection(-1); setNavStack([]); }}
                            >
                              전체 메뉴
                            </button>
                            <span className="sidebar-crumb-sep">&gt;</span>
                            <span className="sidebar-crumb-current">{activeCategory.title}</span>
                          </div>
                          <button
                            type="button"
                            className="sidebar-drill-header"
                            onClick={goBackNav}
                            title="전체 메뉴로 돌아가기"
                          >
                            <ChevronLeft size={16} style={{ flexShrink: 0 }} />
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {activeCategory.title}
                            </span>
                          </button>
                        </div>

                        {(activeCategory.items || []).length > 0 && (
                          <div className="sidebar-section-items sidebar-direct-items">
                            {(activeCategory.items || []).map(item => renderGuideItem(item))}
                          </div>
                        )}

                        {(activeCategory.subCategories || []).map(subCat => {
                          const hasActive = subCategoryContainsPage(subCat, activePage);
                          const subCount = countSubItems(subCat);
                          return (
                            <button
                              key={subCat.id}
                              type="button"
                              className={`sidebar-drill-row ${hasActive ? 'is-parent-active' : ''}`}
                              onClick={() => enterSubCategory(activeCategory.id, subCat.id)}
                            >
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {subCat.title}
                              </span>
                              <span className="sidebar-drill-meta">
                                <span className="sidebar-doc-count" title={`문서 ${subCount}개`}>
                                  <FileText size={11} strokeWidth={2} />
                                  <span>{subCount}</span>
                                </span>
                                <ChevronRight size={14} className="sidebar-drill-chevron" />
                              </span>
                            </button>
                          );
                        })}
                      </>
                    )}

                    {/* 3단 패널 (중분류 내부: Sticky 헤더 + 브레드크럼 + 굵은 분류3 섹션 헤더) */}
                    {activeCategory && activeSubCategory && (
                      <>
                        <div className="sidebar-drill-header-wrap">
                          <div className="sidebar-drill-breadcrumb" aria-label="메뉴 경로">
                            <button
                              type="button"
                              className="sidebar-crumb-btn"
                              onClick={() => { setNavDirection(-1); setNavStack([]); }}
                            >
                              전체 메뉴
                            </button>
                            <span className="sidebar-crumb-sep">&gt;</span>
                            <button
                              type="button"
                              className="sidebar-crumb-btn"
                              onClick={() => { setNavDirection(-1); setNavStack([activeCategory.id]); }}
                            >
                              {activeCategory.title}
                            </button>
                            <span className="sidebar-crumb-sep">&gt;</span>
                            <span className="sidebar-crumb-current">{activeSubCategory.title}</span>
                          </div>
                          <button
                            type="button"
                            className="sidebar-drill-header"
                            onClick={goBackNav}
                            title={`${activeCategory.title}(으)로 돌아가기`}
                          >
                            <ChevronLeft size={16} style={{ flexShrink: 0 }} />
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {activeSubCategory.title}
                            </span>
                          </button>
                        </div>

                        {(activeSubCategory.items || []).length > 0 && (
                          <div className="sidebar-direct-items">
                            {(activeSubCategory.items || []).map(item => renderGuideItem(item))}
                          </div>
                        )}

                        {(activeSubCategory.childCategories || []).map((childCat, idx) => {
                          const childCount = (childCat.items || []).length;
                          const isFirstGroup = idx === 0 && (activeSubCategory.items || []).length === 0;
                          const isCollapsed = Boolean(collapsedChildGroups[childCat.id]);
                          return (
                            <div
                              key={childCat.id}
                              className={`sidebar-section-group ${isFirstGroup ? 'is-first' : ''} ${isCollapsed ? 'is-collapsed' : ''}`}
                            >
                              <button
                                type="button"
                                className="sidebar-section-btn"
                                aria-expanded={!isCollapsed}
                                onClick={() => setCollapsedChildGroups(prev => ({
                                  ...prev,
                                  [childCat.id]: !prev[childCat.id]
                                }))}
                              >
                                <span className="sidebar-section-btn-left">
                                  <ChevronDown size={13} className="sidebar-section-chevron" />
                                  <span className="sidebar-section-title">{childCat.title}</span>
                                </span>
                                <span className="sidebar-doc-count" title={`문서 ${childCount}개`}>
                                  <FileText size={11} strokeWidth={2} />
                                  <span>{childCount}</span>
                                </span>
                              </button>
                              {!isCollapsed && (
                                <div className="sidebar-section-items">
                                  {(childCat.items || []).map(item => renderGuideItem(item))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </>
                    )}
                  </motion.div>
                </AnimatePresence>
              );
            })()}
          </nav>
        </div>

        {/* Footer Quick Links (Gemini Profile/Settings Icon Popup Style) */}
        <div style={{ position: 'relative', padding: '1rem', display: 'flex', justifyContent: isOpen ? 'flex-start' : 'center' }} ref={quickLinksRef}>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setHoveredButton(null);
              setIsQuickLinksOpen(!isQuickLinksOpen);
            }}
            style={{
              width: '40px', height: '40px', borderRadius: '50%',
              background: isQuickLinksOpen ? 'var(--surface-border)' : 'transparent',
              border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--text-secondary)', transition: 'background 0.2s'
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = 'var(--surface-border)';
              if (!isOpen) setHoveredButton('quicklinks');
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = isQuickLinksOpen ? 'var(--surface-border)' : 'transparent';
              setHoveredButton(null);
            }}
          >
            <LayoutGrid size={22} />
          </button>
          {!isOpen && <SidebarTooltip text="QUICK LINKS" visible={hoveredButton === 'quicklinks'} />}

          <AnimatePresence>
            {isQuickLinksOpen && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                style={{
                  position: 'absolute',
                  bottom: 'calc(100% + 10px)',
                  left: isOpen ? '1rem' : '10px',
                  background: 'var(--ci-white)',
                  padding: '0.5rem',
                  borderRadius: '16px',
                  boxShadow: 'var(--shadow-lg)',
                  display: 'flex', flexDirection: 'column', gap: '0.2rem',
                  width: '260px',
                  zIndex: 1000,
                  border: '1px solid var(--surface-border)'
                }}
              >
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', padding: '0.5rem 1rem', fontWeight: 600 }}>QUICK LINKS</span>
                <PopupLinkButton
                  icon={<MessageCircle size={16} color="#eab308" />}
                  text="공식 카카오톡 채널 상담"
                  url="https://pf.kakao.com/_xhxhRZxl/chat"
                  onClick={onOpenKakaoConsult ? () => { setIsQuickLinksOpen(false); onOpenKakaoConsult(); } : undefined}
                />
                <PopupLinkButton icon={<ShoppingBag size={16} color="#03C75A" />} text="브랜드스토어" url="https://brand.naver.com/qualisports" />
                <PopupLinkButton icon={<MapPin size={16} color="var(--ci-primary)" />} text="전국 대리점안내" url="https://xtronmap.kr" />
                <PopupLinkButton icon={<Tag size={16} color="var(--ci-primary)" />} text="제품등록센터" url="https://xtroncare.kr" />
                <PopupLinkButton icon={<Youtube size={16} color="#dc2626" />} text="엑스트론 공식 유튜브" url="https://www.youtube.com/@xtron.official" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </aside>
    </>
  );
}

function PopupLinkButton({ icon, text, url, onClick }) {
   const sharedStyle = {
      display: 'flex', alignItems: 'center', gap: '0.75rem',
      padding: '0.75rem 1rem', borderRadius: '12px',
      background: 'transparent', color: 'var(--text-primary)',
      textDecoration: 'none', fontSize: '0.85rem', fontWeight: 500,
      transition: 'background 0.2s'
   };

   if (onClick) {
      return (
         <button
            type="button"
            onClick={onClick}
            style={{ ...sharedStyle, width: '100%', border: 'none', textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit' }}
            onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-border)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
         >
            {icon}
            <span>{text}</span>
         </button>
      );
   }

   return (
      <a 
         href={url} 
         target="_blank" 
         rel="noreferrer" 
         style={sharedStyle}
         onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-border)'}
         onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
      >
         {icon}
         <span>{text}</span>
      </a>
   );
}

export default React.memo(Sidebar);
