import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Eye,
  EyeOff,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  BookOpen,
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
    const hasCurrentPart = view.parts?.some((p) => p.id === selectedPartId);
    if (!hasCurrentPart) {
      setSelectedPartId(view.defaultPartId || view.parts?.[0]?.id || '');
    }
  };

  const handleStepView = (direction) => {
    if (BIKE_VIEWS.length <= 1) return;
    const currentIndex = BIKE_VIEWS.findIndex((v) => v.id === activeView.id);
    const nextIndex = (currentIndex + direction + BIKE_VIEWS.length) % BIKE_VIEWS.length;
    handleSelectView(BIKE_VIEWS[nextIndex]);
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
    <div style={{ maxWidth: '1040px', margin: '0 auto', padding: '0.5rem 0 3rem' }}>
      {/* 상단 설명 및 (다중 뷰 확장 시) 뷰 전환 탭 */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          marginBottom: '1rem',
        }}
      >
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: 0 }}>
          {activeView.description}
        </p>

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

      {/* 상단: 순백색(#FFFFFF) 쇼룸 영역 + 제품 사진 + 핀 */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid var(--surface-border)',
          borderRadius: 'var(--radius-lg, 16px)',
          overflow: 'hidden',
          marginBottom: '1.25rem',
          boxShadow: '0 4px 20px rgba(15, 23, 42, 0.03)',
        }}
      >
        {/* 우측 상단 미니멀 컨트롤 바 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0.65rem 1.15rem',
            background: '#FFFFFF',
            borderBottom: '1px solid #f1f5f9',
          }}
        >
          <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
            {activeView.label}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <button
              onClick={() => setShowHotspots((v) => !v)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                padding: '0.32rem 0.65rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--surface-border)',
                background: '#FFFFFF',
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
                padding: '0.32rem 0.65rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--surface-border)',
                background: '#FFFFFF',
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

        {/* 넓고 깔끔한 #FFFFFF 배경 중앙에 자전거 배치 */}
        <div
          style={{
            position: 'relative',
            background: '#FFFFFF',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '1rem 1.5rem 0.5rem',
          }}
        >
          {BIKE_VIEWS.length > 1 && (
            <>
              <button
                onClick={() => handleStepView(-1)}
                aria-label="이전 각도"
                title="이전 각도"
                style={{
                  position: 'absolute',
                  left: '1rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: '36px',
                  height: '36px',
                  borderRadius: '999px',
                  border: '1px solid var(--surface-border)',
                  background: 'rgba(255, 255, 255, 0.92)',
                  color: 'var(--text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(15, 23, 42, 0.08)',
                  zIndex: 6,
                }}
              >
                <ChevronLeft size={18} />
              </button>
              <button
                onClick={() => handleStepView(1)}
                aria-label="다음 각도"
                title="다음 각도"
                style={{
                  position: 'absolute',
                  right: '1rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: '36px',
                  height: '36px',
                  borderRadius: '999px',
                  border: '1px solid var(--surface-border)',
                  background: 'rgba(255, 255, 255, 0.92)',
                  color: 'var(--text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(15, 23, 42, 0.08)',
                  zIndex: 6,
                }}
              >
                <ChevronRight size={18} />
              </button>
            </>
          )}
          <div
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: '540px',
              background: '#FFFFFF',
            }}
          >
            <img
              src={activeView.image}
              alt={activeView.imageAlt || activeView.label}
              style={{
                width: '100%',
                height: 'auto',
                display: 'block',
                userSelect: 'none',
                background: '#FFFFFF',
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
                        ? '0 0 0 5px rgba(114, 191, 68, 0.35), 0 4px 12px rgba(0,0,0,0.28)'
                        : '0 2px 8px rgba(0,0,0,0.25)',
                      transition: 'all 0.2s ease',
                      zIndex: isSelected ? 5 : 2,
                    }}
                  >
                    {part.number}
                  </button>
                );
              })}
          </div>
        </div>

        {/* 쇼룸 하단: 가로 중앙 정렬 빠른 선택 칩 */}
        <div
          style={{
            padding: '0.85rem 1.25rem 1.1rem',
            background: '#FFFFFF',
            borderTop: '1px solid #f1f5f9',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '0.5rem',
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
                  gap: '0.38rem',
                  padding: '0.4rem 0.8rem',
                  borderRadius: '999px',
                  border: isSelected ? '1px solid var(--ci-primary)' : '1px solid var(--surface-border)',
                  background: isSelected ? 'var(--ci-primary-light)' : '#FFFFFF',
                  color: isSelected ? 'var(--ci-primary)' : 'var(--text-secondary)',
                  fontSize: '0.82rem',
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

      {/* 하단: 선택된 부품 상세 & 관련 매뉴얼 (가로로 넓게 펼쳐지는 카드) */}
      {selectedPart && (
        <AnimatePresence mode="wait">
          <motion.div
            key={`${activeView.id}-${selectedPart.id}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            style={{
              background: '#FFFFFF',
              border: '1px solid var(--surface-border)',
              borderRadius: 'var(--radius-lg, 16px)',
              padding: '1.35rem 1.5rem',
              boxShadow: '0 4px 20px rgba(15, 23, 42, 0.03)',
            }}
          >
            {/* 부품 헤더 (가로 전체) */}
            <div style={{ marginBottom: '1.15rem', paddingBottom: '1rem', borderBottom: '1px solid #f1f5f9' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.45rem' }}>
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
                <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                  {selectedPart.name}
                </h2>
              </div>
              <p style={{ fontSize: '0.9rem', lineHeight: 1.55, color: 'var(--text-secondary)', margin: 0 }}>
                {selectedPart.summary}
              </p>
            </div>

            {/* 하단 본문: 좌(자주 발생하는 문제) / 우(연결된 매뉴얼 목록) 가로 2열 배치 */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '1.25rem',
                alignItems: 'start',
              }}
            >
              {/* 자주 발생하는 문제 (클릭 시 해당 해결 가이드로 즉시 이동) */}
              <div
                style={{
                  background: '#f8fafc',
                  borderRadius: 'var(--radius-md)',
                  padding: '1rem 1.05rem',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                    marginBottom: '0.7rem',
                  }}
                >
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                      color: 'var(--text-primary)',
                    }}
                  >
                    <AlertCircle size={15} color="var(--ci-primary)" />
                    이 부위에서 자주 발생하는 문제
                  </span>
                  <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 500, whiteSpace: 'nowrap' }}>
                    눌러서 바로 해결
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  {selectedPart.symptoms.map((sym, idx) => {
                    const isObj = typeof sym === 'object' && sym !== null;
                    const text = isObj ? sym.text : sym;
                    const targetGuideId = isObj ? sym.guideId : null;
                    const actionLabel = (isObj && sym.actionLabel) ? sym.actionLabel : '해결 보기';

                    const matchedGuide = targetGuideId
                      ? (allGuideItems || []).find((item) => item.id === targetGuideId)
                      : null;
                    const fallbackGuideRef = selectedPart.guides.find((g) =>
                      (allGuideItems || []).some((item) => item.id === g.id)
                    );
                    const finalGuideId = matchedGuide
                      ? matchedGuide.id
                      : fallbackGuideRef
                        ? fallbackGuideRef.id
                        : targetGuideId;
                    const guideTitle = matchedGuide
                      ? matchedGuide.title.replace(/^ㄴ\s*/, '')
                      : null;

                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          if (finalGuideId && (allGuideItems || []).some((item) => item.id === finalGuideId)) {
                            setActivePage(finalGuideId);
                          }
                        }}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.65rem',
                          textAlign: 'left',
                          padding: '0.68rem 0.85rem',
                          borderRadius: '8px',
                          border: '1px solid var(--surface-border)',
                          background: '#ffffff',
                          cursor: 'pointer',
                          fontFamily: 'inherit',
                          transition: 'border-color 0.15s ease, background 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderColor = 'var(--ci-primary)';
                          e.currentTarget.style.background = 'rgba(47, 98, 134, 0.04)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = 'var(--surface-border)';
                          e.currentTarget.style.background = '#ffffff';
                        }}
                      >
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div
                            style={{
                              fontSize: '0.84rem',
                              fontWeight: 600,
                              color: 'var(--text-primary)',
                              lineHeight: 1.4,
                              wordBreak: 'keep-all',
                            }}
                          >
                            {text}
                          </div>
                          {guideTitle && (
                            <div
                              style={{
                                fontSize: '0.74rem',
                                color: '#64748b',
                                marginTop: '0.18rem',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              → {guideTitle}
                            </div>
                          )}
                        </div>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.15rem',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            color: 'var(--ci-primary)',
                            whiteSpace: 'nowrap',
                            flexShrink: 0,
                          }}
                        >
                          {actionLabel}
                          <ChevronRight size={15} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 관련 매뉴얼 및 해결 가이드 */}
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    fontSize: '0.85rem',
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
                          padding: '0.75rem 0.95rem',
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
                                fontSize: '0.78rem',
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
            </div>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}

export default BikePartsViewer;
