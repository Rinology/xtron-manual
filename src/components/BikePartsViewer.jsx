import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Box,
  Image as ImageIcon,
  Eye,
  EyeOff,
  RotateCcw,
  ChevronRight,
  AlertCircle,
  BookOpen,
  Upload,
  Sparkles,
  ArrowLeft,
} from 'lucide-react';
import { BIKE_PARTS, SAMPLE_3D_MODELS } from '../data/bikeParts';
import { useGuides } from '../context/GuideContext';

function BikePartsViewer({ setActivePage }) {
  const { allGuideItems } = useGuides();
  const [viewMode, setViewMode] = useState('photo'); // 'photo' | '3d'
  const [selectedPartId, setSelectedPartId] = useState('battery');
  const [showHotspots, setShowHotspots] = useState(true);
  const [customGlbUrl, setCustomGlbUrl] = useState(null);
  const [customGlbName, setCustomGlbName] = useState('');
  const [isModelViewerReady, setIsModelViewerReady] = useState(false);
  const fileInputRef = useRef(null);
  const modelViewerRef = useRef(null);

  const selectedPart = BIKE_PARTS.find((p) => p.id === selectedPartId) || BIKE_PARTS[0];
  const activeSampleModel = SAMPLE_3D_MODELS[0];

  // 3D 탭 진입 시에만 @google/model-viewer 웹 컴포넌트 지연 로드 (초기 번들 최적화)
  useEffect(() => {
    if (viewMode !== '3d' || isModelViewerReady) return;
    let mounted = true;
    import('@google/model-viewer')
      .then(() => {
        if (mounted) setIsModelViewerReady(true);
      })
      .catch((err) => {
        console.error('model-viewer load failed:', err);
      });
    return () => {
      mounted = false;
    };
  }, [viewMode, isModelViewerReady]);

  // 로컬 .glb ObjectURL 메모리 정리
  useEffect(() => {
    return () => {
      if (customGlbUrl) {
        URL.revokeObjectURL(customGlbUrl);
      }
    };
  }, [customGlbUrl]);

  const handleUploadGlb = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (customGlbUrl) URL.revokeObjectURL(customGlbUrl);
    const url = URL.createObjectURL(file);
    setCustomGlbUrl(url);
    setCustomGlbName(file.name);
    setViewMode('3d');
  };

  const handleResetView = () => {
    if (viewMode === '3d' && modelViewerRef.current) {
      modelViewerRef.current.cameraOrbit = 'auto auto auto';
      modelViewerRef.current.cameraTarget = 'auto auto auto';
      modelViewerRef.current.fieldOfView = 'auto';
    } else {
      setSelectedPartId('battery');
    }
  };

  // 가이드 ID로 실제 로드된 문서 정보 매칭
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
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                padding: '0.2rem 0.55rem',
                borderRadius: '999px',
                background: 'var(--ci-primary-light)',
                color: 'var(--ci-primary)',
              }}
            >
              PROTOTYPE
            </span>
          </div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
            제품 부품별 인터랙티브 가이드
          </h1>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0' }}>
            제품의 부품 번호를 누르면 예상되는 AS 증상과 해결 매뉴얼로 바로 연결됩니다.
          </p>
        </div>

        {/* 모드 전환 탭 */}
        <div
          style={{
            display: 'inline-flex',
            background: '#f1f5f9',
            padding: '0.25rem',
            borderRadius: 'var(--radius-md)',
            gap: '0.25rem',
          }}
        >
          <button
            onClick={() => setViewMode('photo')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.5rem 0.85rem',
              borderRadius: 'var(--radius-sm)',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.84rem',
              fontWeight: 600,
              background: viewMode === 'photo' ? '#ffffff' : 'transparent',
              color: viewMode === 'photo' ? 'var(--ci-primary)' : 'var(--text-secondary)',
              boxShadow: viewMode === 'photo' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              transition: 'all 0.15s',
            }}
          >
            <ImageIcon size={16} />
            내 제품 사진 (핫스팟)
          </button>
          <button
            onClick={() => setViewMode('3d')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.5rem 0.85rem',
              borderRadius: 'var(--radius-sm)',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.84rem',
              fontWeight: 600,
              background: viewMode === '3d' ? '#ffffff' : 'transparent',
              color: viewMode === '3d' ? 'var(--ci-primary)' : 'var(--text-secondary)',
              boxShadow: viewMode === '3d' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              transition: 'all 0.15s',
            }}
          >
            <Box size={16} />
            3D 뷰어 체험 (GLB)
          </button>
        </div>
      </div>

      {/* 메인 2단 레이아웃 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '1.25rem',
          alignItems: 'start',
        }}
      >
        {/* 좌측: 뷰어 영역 */}
        <div
          style={{
            background: '#ffffff',
            border: '1px solid var(--surface-border)',
            borderRadius: 'var(--radius-lg, 16px)',
            overflow: 'hidden',
            boxShadow: '0 4px 20px rgba(15, 23, 42, 0.04)',
          }}
        >
          {/* 뷰어 툴바 */}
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
            <span style={{ fontWeight: 600 }}>
              {viewMode === 'photo'
                ? 'XTRON CITY (실제 사진 핫스팟)'
                : customGlbName
                ? `업로드된 3D: ${customGlbName}`
                : activeSampleModel.label}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              {viewMode === '3d' && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".glb,.gltf"
                    onChange={handleUploadGlb}
                    style={{ display: 'none' }}
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    title="AI로 만든 .glb 파일을 바로 올려서 회전 테스트할 수 있습니다"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      padding: '0.3rem 0.6rem',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--ci-primary)',
                      background: 'var(--ci-primary-light)',
                      color: 'var(--ci-primary)',
                      fontSize: '0.76rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <Upload size={13} />내 .glb 미리보기
                  </button>
                </>
              )}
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

          {/* 캔버스 본문 */}
          {viewMode === 'photo' ? (
            <div style={{ position: 'relative', width: '100%', background: '#e5e7eb', overflow: 'hidden' }}>
              <img
                src="/images/xtron-city-sample.jpg"
                alt="XTRON 전기자전거"
                style={{
                  width: '100%',
                  height: 'auto',
                  display: 'block',
                  userSelect: 'none',
                }}
              />
              {showHotspots &&
                BIKE_PARTS.map((part) => {
                  const isSelected = part.id === selectedPartId;
                  return (
                    <button
                      key={part.id}
                      onClick={() => setSelectedPartId(part.id)}
                      aria-label={part.name}
                      style={{
                        position: 'absolute',
                        left: `${part.photoPos.x}%`,
                        top: `${part.photoPos.y}%`,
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
          ) : (
            <div style={{ position: 'relative', width: '100%', height: '420px', background: '#f8fafc' }}>
              {!isModelViewerReady ? (
                <div
                  style={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--text-secondary)',
                    fontSize: '0.9rem',
                  }}
                >
                  3D 뷰어 엔진을 불러오는 중입니다...
                </div>
              ) : (
                <model-viewer
                  ref={modelViewerRef}
                  src={customGlbUrl || activeSampleModel.src}
                  camera-controls
                  auto-rotate
                  shadow-intensity="1"
                  interaction-prompt="auto"
                  style={{ width: '100%', height: '100%', backgroundColor: '#f1f5f9' }}
                >
                  {showHotspots &&
                    !customGlbUrl &&
                    activeSampleModel.hotspots.map((spot) => {
                      const isSelected = spot.partId === selectedPartId;
                      return (
                        <button
                          key={spot.id}
                          slot={`hotspot-${spot.id}`}
                          data-position={spot.position}
                          data-normal={spot.normal}
                          onClick={() => setSelectedPartId(spot.partId)}
                          style={{
                            padding: '0.3rem 0.6rem',
                            borderRadius: '999px',
                            border: '2px solid #ffffff',
                            background: isSelected ? 'var(--ci-secondary)' : 'rgba(47, 98, 134, 0.92)',
                            color: '#ffffff',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {spot.label}
                        </button>
                      );
                    })}
                </model-viewer>
              )}
              <div
                style={{
                  position: 'absolute',
                  bottom: '0.65rem',
                  left: '0.75rem',
                  right: '0.75rem',
                  pointerEvents: 'none',
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '0.74rem',
                  color: '#475569',
                }}
              >
                <span style={{ background: 'rgba(255,255,255,0.85)', padding: '0.2rem 0.5rem', borderRadius: '6px' }}>
                  드래그: 360° 회전 · 휠/핀치: 확대·축소
                </span>
                {!customGlbUrl && (
                  <span style={{ background: 'rgba(255,255,255,0.85)', padding: '0.2rem 0.5rem', borderRadius: '6px' }}>
                    추후 XTRON .glb로 교체 가능
                  </span>
                )}
              </div>
            </div>
          )}

          {/* 하단 빠른 부품 선택 칩 (모바일 보조 UX) */}
          <div
            style={{
              padding: '0.75rem 1rem',
              borderTop: '1px solid var(--surface-border)',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.45rem',
            }}
          >
            {BIKE_PARTS.map((part) => {
              const isSelected = part.id === selectedPartId;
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

        {/* 우측: 선택된 부품 상세 & AS 문서 연결 패널 */}
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedPart.id}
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

            {/* 자주 묻는 AS 증상 */}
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
                이 부위에서 자주 발생하는 AS 사례
              </div>
              <ul style={{ margin: 0, paddingLeft: '1.15rem', fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {selectedPart.symptoms.map((sym, idx) => (
                  <li key={idx}>{sym}</li>
                ))}
              </ul>
            </div>

            {/* 연결된 가이드 문서 목록 */}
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
                연결된 매뉴얼 및 해결 가이드 ({selectedPart.guides.length})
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
                          alert(`'${resolved.title}' 문서는 현재 가이드 목록(guides.jsx 또는 시트)에서 비활성 상태입니다.`);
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
                              비활성 문서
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

            <div
              style={{
                marginTop: '1.15rem',
                paddingTop: '0.85rem',
                borderTop: '1px dashed var(--surface-border)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.76rem',
                color: '#64748b',
              }}
            >
              <Sparkles size={14} color="var(--ci-primary)" />
              <span>추후 나노바나나3 + 3D 변환(.glb) 후 R2 URL만 교체하면 3D 모델에도 동일하게 연결됩니다.</span>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

export default BikePartsViewer;
