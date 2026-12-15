import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, BookOpen, Eye, EyeOff, RotateCcw, MousePointerClick } from 'lucide-react';
import { useGuides } from '../context/GuideContext';

const CDN_BASE = (import.meta.env.VITE_CDN_URL || 'https://cdn.xtron-guide.kr').replace(/\/+$/, '');
const LCD_IMAGE_URL = `${CDN_BASE}/xtron-guide/lcd/lcd_display_position_2.webp`;

// 계기판 사진 위 버튼/영역 핀 좌표 (%) — 사진에 맞춰 필요 시 x, y 값만 조정하면 됩니다.
const LCD_HOTSPOTS = [
  {
    id: 'btn-up',
    number: 1,
    shortName: '▲ 상단 버튼',
    name: '상단 버튼 (▲ / +)',
    category: '버튼 조작',
    pos: { x: 24, y: 36 },
    summary: '주행 보조(PAS) 단계를 올리거나 야간 전조등·백라이트를 켜고 끌 때 사용합니다.',
    actions: [
      { type: '짧게 누르기', desc: 'PAS 어시스트 단계 1단씩 올리기 (0 → 5단)' },
      { type: '3초 길게 누르기', desc: '전조등 및 계기판 백라이트 켜기 / 끄기' },
    ],
    guides: [
      { id: 'lcd-pas-mode', fallbackTitle: 'PAS 단계 설정' },
      { id: 'lcd-light', fallbackTitle: '전조등/후미등 켜기' },
    ],
  },
  {
    id: 'btn-power',
    number: 2,
    shortName: 'M 전원 버튼',
    name: '가운데 전원 버튼 (M)',
    category: '전원 · 모드',
    pos: { x: 24, y: 54 },
    summary: '계기판 전원을 켜고 끄거나 주행거리·전압 등 화면 정보를 전환하는 핵심 버튼입니다.',
    actions: [
      { type: '3초 길게 누르기', desc: '전기자전거 계기판 전원 켜기 / 끄기' },
      { type: '짧게 누르기', desc: '화면 정보 변경 (주행거리 DST · 누적거리 ODO · 전압 VOL)' },
    ],
    guides: [
      { id: 'lcd-power', fallbackTitle: '전원 켜기/끄기' },
      { id: 'lcd-display-mode', fallbackTitle: '화면 모드 변경' },
    ],
  },
  {
    id: 'btn-down',
    number: 3,
    shortName: '▼ 하단 버튼',
    name: '하단 버튼 (▼ / -)',
    category: '보조 기능',
    pos: { x: 24, y: 72 },
    summary: 'PAS 단계를 내리거나 끌고 갈 때 쓰는 도보 모드, 정속 주행(크루즈)을 작동합니다.',
    actions: [
      { type: '짧게 누르기', desc: 'PAS 어시스트 단계 1단씩 내리기 (5 → 0단)' },
      { type: '정지 중 길게 누르기', desc: '도보 모드(끌바) 작동 — 걷는 속도로 자동 보조' },
      { type: '주행 중 스로틀 유지 + 길게', desc: '크루즈 모드(정속 주행) 활성화' },
    ],
    guides: [
      { id: 'lcd-pas-mode', fallbackTitle: 'PAS 단계 설정' },
      { id: 'lcd-walk-mode', fallbackTitle: '도보 모드 (WALK MODE)' },
      { id: 'lcd-cruise-mode', fallbackTitle: '크루즈 모드' },
    ],
  },
  {
    id: 'screen-area',
    number: 4,
    shortName: '화면 정보 영역',
    name: 'LCD 화면 표시 영역',
    category: '상태 확인',
    pos: { x: 60, y: 48 },
    summary: '현재 속도, 배터리 잔량, PAS 단계, 라이트·브레이크 아이콘 및 에러코드를 한눈에 확인합니다.',
    actions: [
      { type: '숫자 0 표시 확인', desc: 'PAS 0단이면 페달·스로틀이 작동하지 않으니 1단 이상으로 올리세요.' },
      { type: '전압(VOL) 확인', desc: '배터리 칸 수보다 M 버튼으로 보는 전압(VOL)이 가장 정확합니다.' },
    ],
    guides: [
      { id: 'lcd-image', fallbackTitle: 'LCD 계기판 화면 및 버튼 정보' },
      { id: 'lcd-display-mode', fallbackTitle: '화면 모드 변경' },
    ],
  },
];

function LcdInteractiveGuide({ setActivePage }) {
  const { allGuideItems } = useGuides();
  const [selectedId, setSelectedId] = useState(LCD_HOTSPOTS[1].id); // 기본: 전원(M) 버튼
  const [showPins, setShowPins] = useState(true);

  const selected = LCD_HOTSPOTS.find((h) => h.id === selectedId) || LCD_HOTSPOTS[0];

  const resolveGuide = (ref) => {
    const matched = (allGuideItems || []).find((item) => item.id === ref.id);
    return {
      id: ref.id,
      title: matched ? matched.title.replace(/^ㄴ\s*/, '') : ref.fallbackTitle,
      summary: matched?.summary?.[0] || null,
      exists: Boolean(matched),
    };
  };

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto', padding: '0.5rem 0 2.5rem' }}>
      <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: '0 0 1rem' }}>
        계기판 사진의 번호 핀이나 아래 버튼을 누르면 해당 버튼의 조작법과 관련 매뉴얼이 바로 바뀝니다.
      </p>

      {/* 상단: 계기판 사진 + 버튼 핀 */}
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
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0.65rem 1.1rem',
            borderBottom: '1px solid #f1f5f9',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
            <MousePointerClick size={15} color="var(--ci-primary)" />
            계기판 버튼을 눌러 조작법을 확인하세요
          </span>
          <div style={{ display: 'flex', gap: '0.4rem' }}>
            <button
              onClick={() => setShowPins((v) => !v)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                padding: '0.3rem 0.6rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--surface-border)',
                background: '#FFFFFF',
                color: 'var(--text-secondary)',
                fontSize: '0.76rem',
                cursor: 'pointer',
              }}
            >
              {showPins ? <EyeOff size={13} /> : <Eye size={13} />}
              {showPins ? '핀 숨김' : '핀 표시'}
            </button>
            <button
              onClick={() => {
                setSelectedId(LCD_HOTSPOTS[1].id);
                setShowPins(true);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                padding: '0.3rem 0.6rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--surface-border)',
                background: '#FFFFFF',
                color: 'var(--text-secondary)',
                fontSize: '0.76rem',
                cursor: 'pointer',
              }}
            >
              <RotateCcw size={13} /> 초기화
            </button>
          </div>
        </div>

        {/* 순백색 배경 중앙에 계기판 이미지 + 핀 */}
        <div style={{ display: 'flex', justifyContent: 'center', padding: '1rem 1.25rem', background: '#FFFFFF' }}>
          <div style={{ position: 'relative', width: '100%', maxWidth: '540px' }}>
            <img
              src={LCD_IMAGE_URL}
              alt="LCD 계기판 버튼 및 화면 위치"
              style={{ width: '100%', height: 'auto', display: 'block', borderRadius: '10px', userSelect: 'none' }}
            />
            {showPins &&
              LCD_HOTSPOTS.map((spot) => {
                const isSelected = spot.id === selected.id;
                return (
                  <button
                    key={spot.id}
                    onClick={() => setSelectedId(spot.id)}
                    aria-label={spot.name}
                    title={spot.name}
                    style={{
                      position: 'absolute',
                      left: `${spot.pos.x}%`,
                      top: `${spot.pos.y}%`,
                      transform: `translate(-50%, -50%) scale(${isSelected ? 1.18 : 1})`,
                      width: isSelected ? '34px' : '28px',
                      height: isSelected ? '34px' : '28px',
                      borderRadius: '999px',
                      border: '2.5px solid #ffffff',
                      background: isSelected ? 'var(--ci-secondary)' : 'var(--ci-primary)',
                      color: '#ffffff',
                      fontWeight: 800,
                      fontSize: '0.82rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: isSelected
                        ? '0 0 0 5px rgba(114, 191, 68, 0.35), 0 4px 12px rgba(0,0,0,0.3)'
                        : '0 2px 8px rgba(0,0,0,0.28)',
                      transition: 'all 0.2s ease',
                      zIndex: isSelected ? 5 : 2,
                    }}
                  >
                    {spot.number}
                  </button>
                );
              })}
          </div>
        </div>

        {/* 하단 버튼 선택 칩 */}
        <div
          style={{
            padding: '0.85rem 1.25rem 1.05rem',
            borderTop: '1px solid #f1f5f9',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '0.5rem',
          }}
        >
          {LCD_HOTSPOTS.map((spot) => {
            const isSelected = spot.id === selected.id;
            return (
              <button
                key={spot.id}
                onClick={() => setSelectedId(spot.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.38rem',
                  padding: '0.4rem 0.85rem',
                  borderRadius: '999px',
                  border: isSelected ? '1px solid var(--ci-primary)' : '1px solid var(--surface-border)',
                  background: isSelected ? 'var(--ci-primary-light)' : '#FFFFFF',
                  color: isSelected ? 'var(--ci-primary)' : 'var(--text-secondary)',
                  fontSize: '0.82rem',
                  fontWeight: isSelected ? 700 : 500,
                  cursor: 'pointer',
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
                  {spot.number}
                </span>
                {spot.shortName}
              </button>
            );
          })}
        </div>
      </div>

      {/* 하단: 선택된 버튼 조작법 & 연결 매뉴얼 */}
      <AnimatePresence mode="wait">
        <motion.div
          key={selected.id}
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
          <div style={{ marginBottom: '1.1rem', paddingBottom: '0.9rem', borderBottom: '1px solid #f1f5f9' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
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
                {selected.number}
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
                {selected.category}
              </span>
              <h2 style={{ fontSize: '1.18rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                {selected.name}
              </h2>
            </div>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.55 }}>
              {selected.summary}
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '1.2rem',
              alignItems: 'start',
            }}
          >
            {/* 버튼 동작 요약 */}
            <div style={{ background: '#f8fafc', borderRadius: 'var(--radius-md)', padding: '1rem 1.1rem' }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.65rem' }}>
                조작 방법 요약
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                {selected.actions.map((act, idx) => (
                  <div key={idx} style={{ fontSize: '0.84rem', lineHeight: 1.5 }}>
                    <span
                      style={{
                        display: 'inline-block',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        color: 'var(--ci-primary)',
                        background: 'var(--ci-primary-light)',
                        padding: '0.12rem 0.45rem',
                        borderRadius: '5px',
                        marginRight: '0.45rem',
                      }}
                    >
                      {act.type}
                    </span>
                    <span style={{ color: 'var(--text-secondary)' }}>{act.desc}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* 상세 매뉴얼 바로가기 */}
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
                관련 상세 매뉴얼 ({selected.guides.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {selected.guides.map((g) => {
                  const resolved = resolveGuide(g);
                  return (
                    <button
                      key={g.id}
                      onClick={() => {
                        if (resolved.exists) setActivePage(resolved.id);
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
                        cursor: resolved.exists ? 'pointer' : 'default',
                        opacity: resolved.exists ? 1 : 0.65,
                        transition: 'all 0.15s',
                      }}
                      onMouseEnter={(e) => {
                        if (resolved.exists) {
                          e.currentTarget.style.borderColor = 'var(--ci-primary)';
                          e.currentTarget.style.background = 'rgba(47, 98, 134, 0.03)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = 'var(--surface-border)';
                        e.currentTarget.style.background = '#ffffff';
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                          {resolved.title}
                        </div>
                        {resolved.summary && (
                          <div style={{ fontSize: '0.77rem', color: 'var(--text-secondary)', marginTop: '0.18rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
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
    </div>
  );
}

export default LcdInteractiveGuide;
