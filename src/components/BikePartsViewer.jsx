import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Eye,
  EyeOff,
  RotateCcw,
  ChevronRight,
  AlertCircle,
  BookOpen,
  ArrowLeft,
} from 'lucide-react';
import { BIKE_VIEWS } from '../data/bikeParts';
import { useGuides } from '../context/GuideContext';

function BikePartsViewer({ setActivePage }) {
  const { allGuideItems } = useGuides();
  const [activeViewId, setActiveViewId] = useState(BIKE_VIEWS[0].id);
  const [selectedPartId, setSelectedPartId] = useState(BIKE_VIEWS[0].defaultPartId);
  const [showHotspots, setShowHotspots] = useState(true);

  const activeView = BIKE_VIEWS.find((v) => v.id === activeViewId) || BIKE_VIEWS[0];
  const parts = activeView.parts || [];
  const selectedPart = parts.find((p) => p.id === selectedPartId) || parts[0];

  const handleSelectView = (view) => {
    setActiveViewId(view.id);
    setSelectedPartId(view.defaultPartId || view.parts?.[0]?.id || '');
  };

  const handleResetView = () => {
    setSelectedPartId(activeView.defaultPartId || parts[0]?.id || '');
    setShowHotspots(true);
  };

  const resolveGuideItem = (guideRef) => {
    const matched = (allGuideItems || []).find((item) => item.id === guideRef.id);
    return {
      id: guideRef.id,
      title: matched ? matched.title.replace(/^ㄴ\s*/, '') : guideRef.fallbackTitle,
      summary: matched?.summary?.[0] || null,
      exists: Boolean(matched),
    };
  };

  return (
    <div style={{ maxWidth: '1120px', margin: '0 auto', padding: '1rem 0 3rem' }}>
      {/* 상단 헤더 */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          marginBottom: '1.25rem',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
            <button
              onClick={() => setActivePage(null)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.25rem',
                padding: '0.3rem 0.6rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--surface-border)',
                background: 'var(--surface-color)',
                color: 'var(--text-secondary)',
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              <ArrowLeft size={14} /> 홈
            </button>
          </div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
            부품별 가이드
          </h1>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0' }}>
            {activeView.description}
          </p>
        </div>

        {/* 상세 뷰가 2개 이상 등록되면 자동으로 전환 탭 표시 */}
        {BIKE_VIEWS.length > 1 && (
          <div
            style={{
              display: 'inline-flex',
              background: '#f1f5f9',
              padding: '0.25rem',
              borderRadius: 'var(--radius-md)',
              gap: '0.25rem',
            }}
          >
            {BIKE_VIEWS.map((view) => {
              const isActive = view.id === activeView.id;
              return (
                <button
                  key={view.id}
                  onClick={() => handleSelectView(view)}
                  style={{
                    padding: '0.45rem 0.85rem',
                    borderRadius: 'var(--radius-sm)',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    background: isActive ? '#ffffff' : 'transparent',
                    color: isActive ? 'var(--ci-primary)' : 'var(--text-secondary)',
                    boxShadow: isActive ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                    transition: 'all 0.15s',
                  }}
                >
                  {view.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 메인 2단 레이아웃: 좌측 제품 사진 + 핀 / 우측 부품 상세 매뉴얼 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '1.25rem',
          alignItems: 'start',
        }}
      >
        {/* 좌측: 제품 사진 및 핫스팟 */}
        <div
          style={{
            background: '#ffffff',
            border: '1px solid var(--surface-border)',
            borderRadius: 'var(--radius-lg, 16px)',
            overflow: 'hidden',
            boxShadow: '0 4px 20px rgba(15, 23, 42, 0.04)',
          }}
        >
          {/* 상단 툴바 */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0.65rem 1rem',
              borderBottom: '1px solid var(--surface-border)',
              background: '#f8fafc',
              fontSize: '0.8rem',
              color: 'var(--text-secondary)',
            }}
          >
            <span style={{ fontWeight: 600 }}>{activeView.label}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <button
                onClick={() => setShowHotspots((v) => !v)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  padding: '0.3rem 0.6rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--surface-border)',
                  background: '#ffffff',
                  color: 'var(--text-secondary)',
                  fontSize: '0.76rem',
                  cursor: 'pointer',
                }}
              >
                {showHotspots ? <EyeOff size={13} /> : <Eye size={13} />}
                {showHotspots ? '핀 숨김' : '핀 표시'}
              </button>
              <button
                onClick={handleResetView}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  padding: '0.3rem 0.6rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--surface-border)',
                  background: '#ffffff',
                  color: 'var(--text-secondary)',
                  fontSize: '0.76rem',
                  cursor: 'pointer',
                }}
              >
                <RotateCcw size={13} />
                초기화
              </button>
            </div>
          </div>

          {/* 제품 이미지 + 핀 */}
          <div style={{ position: 'relative', width: '100%', background: '#e5e7eb', overflow: 'hidden' }}>
            <img
              src={activeView.image}
              alt={activeView.imageAlt || activeView.label}
              style={{
                width: '100%',
                height: 'auto',
                display: 'block',
                userSelect: 'none',
              }}
            />
            {showHotspots &&
              parts.map((part) => {
                const isSelected = part.id === selectedPart?.id;
                return (
                  <button
                    key={part.id}
                    onClick={() => setSelectedPartId(part.id)}
                    aria-label={part.name}
                    title={part.name}
                    style={{
                      position: 'absolute',
                      left: `${part.pos.x}%`,
                      top: `${part.pos.y}%`,
                      transform: `translate(-50%, -50%) scale(${isSelected ? 1.18 : 1})`,
                      width: isSelected ? '34px' : '28px',
                      height: isSelected ? '34px' : '28px',
                      borderRadius: '999px',
                      border: '2.5px solid #ffffff',
                      background: isSelected ? 'var(--ci-secondary)' : 'var(--ci-primary)',
                      color: '#ffffff',
                      fontWeight: 800,
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: isSelected
                        ? '0 0 0 5px rgba(114, 191, 68, 0.35), 0 4px 12px rgba(0,0,0,0.3)'
                        : '0 2px 8px rgba(0,0,0,0.3)',
                      transition: 'all 0.2s ease',
                      zIndex: isSelected ? 5 : 2,
                    }}
                  >
                    {part.number}
                  </button>
                );
              })}
          </div>

          {/* 하단 빠른 부품 선택 칩 (모바일 보조) */}
          <div
            style={{
              padding: '0.75rem 1rem',
              borderTop: '1px solid var(--surface-border)',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.45rem',
            }}
          >
            {parts.map((part) => {
              const isSelected = part.id === selectedPart?.id;
              return (
                <button
                  key={part.id}
                  onClick={() => setSelectedPartId(part.id)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    padding: '0.38rem 0.7rem',
                    borderRadius: '999px',
                    border: isSelected ? '1px solid var(--ci-primary)' : '1px solid var(--surface-border)',
                    background: isSelected ? 'var(--ci-primary-light)' : '#ffffff',
                    color: isSelected ? 'var(--ci-primary)' : 'var(--text-secondary)',
                    fontSize: '0.8rem',
                    fontWeight: isSelected ? 700 : 500,
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                  }}
                >
                  <span
                    style={{
                      width: '18px',
                      height: '18px',
                      borderRadius: '999px',
                      background: isSelected ? 'var(--ci-primary)' : '#cbd5e1',
                      color: '#ffffff',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {part.number}
                  </span>
                  {part.shortName}
                </button>
              );
            })}
          </div>
        </div>

        {/* 우측: 선택된 부품 상세 & 관련 매뉴얼 패널 */}
        {selectedPart && (
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeView.id}-${selectedPart.id}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              style={{
                background: '#ffffff',
                border: '1px solid var(--surface-border)',
                borderRadius: 'var(--radius-lg, 16px)',
                padding: '1.25rem',
                boxShadow: '0 4px 20px rgba(15, 23, 42, 0.04)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <span
                  style={{
                    width: '26px',
                    height: '26px',
                    borderRadius: '999px',
                    background: 'var(--ci-primary)',
                    color: '#ffffff',
                    fontSize: '0.82rem',
                    fontWeight: 800,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {selectedPart.number}
                </span>
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: 'var(--ci-primary)',
                    background: 'var(--ci-primary-light)',
                    padding: '0.2rem 0.55rem',
                    borderRadius: '6px',
                  }}
                >
                  {selectedPart.category}
                </span>
              </div>

              <h2 style={{ fontSize: '1.22rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 0.45rem' }}>
                {selectedPart.name}
              </h2>
              <p style={{ fontSize: '0.88rem', lineHeight: 1.55, color: 'var(--text-secondary)', margin: '0 0 1.15rem' }}>
                {selectedPart.summary}
              </p>

              {/* 자주 발생하는 문제 */}
              <div
                style={{
                  background: '#f8fafc',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.9rem 1rem',
                  marginBottom: '1.15rem',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                    marginBottom: '0.5rem',
                  }}
                >
                  <AlertCircle size={15} color="var(--ci-primary)" />
                  이 부위에서 자주 발생하는 문제
                </div>
                <ul
                  style={{
                    margin: 0,
                    paddingLeft: '1.15rem',
                    fontSize: '0.83rem',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.6,
                  }}
                >
                  {selectedPart.symptoms.map((sym, idx) => (
                    <li key={idx}>{sym}</li>
                  ))}
                </ul>
              </div>

              {/* 연결된 매뉴얼 목록 */}
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                    marginBottom: '0.6rem',
                  }}
                >
                  <BookOpen size={15} color="var(--ci-secondary)" />
                  관련 매뉴얼 및 해결 가이드 ({selectedPart.guides.length})
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {selectedPart.guides.map((g) => {
                    const resolved = resolveGuideItem(g);
                    return (
                      <button
                        key={g.id}
                        onClick={() => {
                          if (resolved.exists) {
                            setActivePage(resolved.id);
                          } else {
                            alert(`'${resolved.title}' 문서는 현재 준비 중입니다.`);
                          }
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.75rem',
                          width: '100%',
                          textAlign: 'left',
                          padding: '0.75rem 0.9rem',
                          borderRadius: 'var(--radius-md)',
                          border: '1px solid var(--surface-border)',
                          background: '#ffffff',
                          cursor: 'pointer',
                          transition: 'all 0.15s',
                          opacity: resolved.exists ? 1 : 0.65,
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderColor = 'var(--ci-primary)';
                          e.currentTarget.style.background = 'rgba(47, 98, 134, 0.03)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = 'var(--surface-border)';
                          e.currentTarget.style.background = '#ffffff';
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                              {resolved.title}
                            </span>
                            {!resolved.exists && (
                              <span
                                style={{
                                  fontSize: '0.68rem',
                                  padding: '0.1rem 0.4rem',
                                  borderRadius: '4px',
                                  background: '#f1f5f9',
                                  color: '#64748b',
                                }}
                              >
                                준비 중
                              </span>
                            )}
                          </div>
                          {resolved.summary && (
                            <div
                              style={{
                                fontSize: '0.77rem',
                                color: 'var(--text-secondary)',
                                marginTop: '0.2rem',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {resolved.summary}
                            </div>
                          )}
                        </div>
                        <ChevronRight size={16} color="var(--ci-primary)" style={{ flexShrink: 0 }} />
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}

export default BikePartsViewer;
