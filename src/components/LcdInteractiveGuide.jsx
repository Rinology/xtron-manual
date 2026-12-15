import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Eye,
  EyeOff,
  RotateCcw,
  MousePointerClick,
} from 'lucide-react';
import { useGuides } from '../context/GuideContext';

const CDN_BASE = (import.meta.env.VITE_CDN_URL || 'https://cdn.xtron-guide.kr').replace(/\/+$/, '');

// 추후 실제 R2 사진이 준비되면 imageUrl만 교체하면 바로 실사 이미지로 표시됩니다.
const LCD_MODELS = [
  {
    id: 'color-standard',
    label: '컬러 계기판 (기본)',
    badge: '실물 사진',
    subtitle: '좌측 3버튼(▲ / M / ▼) + 중앙 컬러 화면 모델',
    imageUrl: `${CDN_BASE}/xtron-guide/lcd/lcd_display_position_2.webp`,
    defaultHotspotId: 'btn-power',
    hotspots: [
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
          { id: 'lcd-pas-mode', fallbackTitle: 'PAS(페달 보조) 단계 설정' },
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
          { id: 'lcd-pas-mode', fallbackTitle: 'PAS(페달 보조) 단계 설정' },
          { id: 'lcd-walk-mode', fallbackTitle: '도보 모드 (끌바 기능)' },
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
    ],
  },
  {
    id: 'mono-wide-sample',
    label: '흑백 가로형 (예시 A)',
    badge: '예시 목업',
    subtitle: '좌측 독립 버튼 + 넓은 흑백 액정 (숫자 에러코드 표시형)',
    mockupType: 'mono-wide',
    defaultHotspotId: 'mono-power',
    hotspots: [
      {
        id: 'mono-plus',
        number: 1,
        shortName: '+ 올림 버튼',
        name: '+ 버튼 (단계 올림 · 라이트)',
        category: '버튼 조작',
        pos: { x: 18, y: 34 },
        summary: 'PAS 단계를 1단씩 올리거나, 3초 길게 눌러 전조등과 흑백 백라이트를 켭니다.',
        actions: [
          { type: '짧게 누르기', desc: 'PAS 단계 올리기 (0 → 5단)' },
          { type: '3초 길게 누르기', desc: '전조등 및 야간 백라이트 점등' },
        ],
        guides: [
          { id: 'lcd-pas-mode', fallbackTitle: 'PAS(페달 보조) 단계 설정' },
          { id: 'lcd-light', fallbackTitle: '전조등/후미등 켜기' },
        ],
      },
      {
        id: 'mono-power',
        number: 2,
        shortName: '전원 버튼',
        name: '전원 버튼 (ON/OFF · 모드)',
        category: '전원 · 모드',
        pos: { x: 18, y: 53 },
        summary: '3초 길게 눌러 전원을 켜고, 짧게 눌러 주행거리(TRIP)와 전압(VOL)을 전환합니다.',
        actions: [
          { type: '3초 길게 누르기', desc: '전원 켜기 / 끄기' },
          { type: '짧게 누르기', desc: 'TRIP / ODO / VOL 화면 전환' },
        ],
        guides: [
          { id: 'lcd-power', fallbackTitle: '전원 켜기/끄기' },
          { id: 'lcd-display-mode', fallbackTitle: '화면 모드 변경' },
        ],
      },
      {
        id: 'mono-minus',
        number: 3,
        shortName: '- 내림 버튼',
        name: '- 버튼 (단계 내림 · 끌바)',
        category: '보조 기능',
        pos: { x: 18, y: 72 },
        summary: 'PAS 단계를 내리거나, 정지 상태에서 길게 눌러 도보 모드(6km/h)를 작동합니다.',
        actions: [
          { type: '짧게 누르기', desc: 'PAS 단계 내리기' },
          { type: '정지 중 길게 누르기', desc: '도보 모드(끌바) 작동' },
        ],
        guides: [
          { id: 'lcd-walk-mode', fallbackTitle: '도보 모드 (끌바 기능)' },
          { id: 'lcd-cruise-mode', fallbackTitle: '크루즈 모드' },
        ],
      },
      {
        id: 'mono-screen',
        number: 4,
        shortName: '흑백 액정 화면',
        name: '흑백 LCD 표시 영역 (에러 01/03/06)',
        category: '상태 · 에러 확인',
        pos: { x: 59, y: 52 },
        summary: '이상 발생 시 화면 하단에 01(스로틀), 03(모터 센서), 06(전압·제어기) 숫자가 표시됩니다.',
        actions: [
          { type: '에러 01 / 03 / 06', desc: '전원을 끄고 핸들·뒷바퀴 방수 연결 잭을 먼저 재결합해 보세요.' },
          { type: 'PAS 0단 주의', desc: '좌측 하단이 0이면 동력이 안 나가므로 + 버튼으로 올리세요.' },
        ],
        guides: [
          { id: 'drive-r-err-multi', fallbackTitle: '방수 연결 잭 접촉 불량' },
          { id: 'drive-r-lcd-setting', fallbackTitle: '계기판 속도·휠 설정 확인' },
        ],
      },
    ],
  },
  {
    id: 'compact-vertical-sample',
    label: '컴팩트 세로형 (예시 B)',
    badge: '예시 목업',
    subtitle: '하단 가로 3버튼(- / 전원 / +) + 슬림 세로 액정 모델',
    mockupType: 'compact-vertical',
    defaultHotspotId: 'cmp-power',
    hotspots: [
      {
        id: 'cmp-screen',
        number: 1,
        shortName: '세로 액정 화면',
        name: '컴팩트 세로 디스플레이',
        category: '상태 확인',
        pos: { x: 50, y: 38 },
        summary: '상단 배터리 칸 수, 중앙 현재 속도, 하단 PAS 단수를 세로로 간결하게 보여줍니다.',
        actions: [
          { type: '배터리 1칸 깜빡임', desc: '방전 직전 상태이므로 즉시 실내 상온에서 충전해 주세요.' },
          { type: '속도 0 고정 시', desc: '바퀴를 띄우지 말고 실제 주행하며 속도 표시를 확인하세요.' },
        ],
        guides: [
          { id: 'lcd-display-mode', fallbackTitle: '화면 모드 변경' },
          { id: 'drive-r-noload-test', fallbackTitle: '공회전 상태 속도 미인식' },
        ],
      },
      {
        id: 'cmp-minus',
        number: 2,
        shortName: '- 좌측 버튼',
        name: '좌측 (-) 버튼',
        category: '감소 · 끌바',
        pos: { x: 35, y: 76 },
        summary: '어시스트 단계를 줄이거나 경사로에서 자전거를 끌고 갈 때 도보 모드를 실행합니다.',
        actions: [
          { type: '짧게 누르기', desc: 'PAS 단계 1단 감소' },
          { type: '길게 누르기', desc: '도보 모드(끌바) 작동' },
        ],
        guides: [
          { id: 'lcd-walk-mode', fallbackTitle: '도보 모드 (끌바 기능)' },
          { id: 'lcd-pas-mode', fallbackTitle: 'PAS(페달 보조) 단계 설정' },
        ],
      },
      {
        id: 'cmp-power',
        number: 3,
        shortName: '중앙 전원 버튼',
        name: '중앙 전원 버튼',
        category: '전원 · 라이트',
        pos: { x: 50, y: 76 },
        summary: '전원 켜기/끄기 및 짧은 클릭으로 라이트·정보 모드를 빠르게 전환합니다.',
        actions: [
          { type: '3초 길게 누르기', desc: '전원 켜기 / 끄기' },
          { type: '짧게 1회 클릭', desc: '화면 정보(TRIP/ODO) 전환' },
        ],
        guides: [
          { id: 'lcd-power', fallbackTitle: '전원 켜기/끄기' },
          { id: 'error-power-1', fallbackTitle: '전원 안 켜짐 — 배터리 결합·버튼 점검' },
        ],
      },
      {
        id: 'cmp-plus',
        number: 4,
        shortName: '+ 우측 버튼',
        name: '우측 (+) 버튼',
        category: '증가 · 라이트',
        pos: { x: 65, y: 76 },
        summary: '어시스트 단계를 높이거나 길게 눌러 전조등을 점등합니다.',
        actions: [
          { type: '짧게 누르기', desc: 'PAS 단계 1단 증가' },
          { type: '3초 길게 누르기', desc: '전조등 켜기 / 끄기' },
        ],
        guides: [
          { id: 'lcd-light', fallbackTitle: '전조등/후미등 켜기' },
          { id: 'lcd-pas-mode', fallbackTitle: 'PAS(페달 보조) 단계 설정' },
        ],
      },
    ],
  },
];

function LcdMockupCanvas({ type }) {
  if (type === 'mono-wide') {
    return (
      <svg viewBox="0 0 540 320" style={{ width: '100%', height: 'auto', display: 'block', borderRadius: '12px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
        {/* 본체 외곽 */}
        <rect x="42" y="42" width="456" height="236" rx="28" fill="#1e293b" />
        {/* 좌측 버튼 패드 */}
        <rect x="64" y="76" width="66" height="168" rx="16" fill="#0f172a" stroke="#334155" strokeWidth="2" />
        <circle cx="97" cy="109" r="18" fill="#334155" />
        <text x="97" y="115" textAnchor="middle" fill="#f8fafc" fontSize="18" fontWeight="700">+</text>
        <circle cx="97" cy="160" r="18" fill="#334155" />
        <text x="97" y="165" textAnchor="middle" fill="#f8fafc" fontSize="13" fontWeight="700">M</text>
        <circle cx="97" cy="211" r="18" fill="#334155" />
        <text x="97" y="217" textAnchor="middle" fill="#f8fafc" fontSize="20" fontWeight="700">-</text>
        {/* 우측 흑백 액정 */}
        <rect x="150" y="66" width="322" height="188" rx="14" fill="#cbd5e1" stroke="#475569" strokeWidth="3" />
        <text x="172" y="100" fill="#1e293b" fontSize="14" fontWeight="700">BATTERY █████</text>
        <text x="452" y="100" textAnchor="end" fill="#1e293b" fontSize="14" fontWeight="700">48.2V</text>
        <text x="311" y="176" textAnchor="middle" fill="#0f172a" fontSize="64" fontWeight="800">24.5</text>
        <text x="415" y="176" fill="#334155" fontSize="16" fontWeight="700">km/h</text>
        <text x="172" y="232" fill="#0f172a" fontSize="18" fontWeight="800">PAS 3</text>
        <text x="452" y="232" textAnchor="end" fill="#334155" fontSize="15" fontWeight="700">TRIP 12.4 km</text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 540 320" style={{ width: '100%', height: 'auto', display: 'block', borderRadius: '12px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
      {/* 슬림 세로형 본체 */}
      <rect x="155" y="22" width="230" height="276" rx="28" fill="#1e293b" />
      {/* 상단 세로 액정 */}
      <rect x="175" y="42" width="190" height="164" rx="14" fill="#0f172a" stroke="#334155" strokeWidth="2" />
      <text x="192" y="68" fill="#72bf44" fontSize="12" fontWeight="700">BAT 85%</text>
      <text x="348" y="68" textAnchor="end" fill="#38bdf8" fontSize="12" fontWeight="700">LIGHT</text>
      <text x="270" y="138" textAnchor="middle" fill="#ffffff" fontSize="52" fontWeight="800">18.0</text>
      <text x="270" y="160" textAnchor="middle" fill="#94a3b8" fontSize="12" fontWeight="600">km/h</text>
      <text x="270" y="192" textAnchor="middle" fill="#72bf44" fontSize="16" fontWeight="800">ASSIST 2</text>
      {/* 하단 가로 3버튼 */}
      <circle cx="192" cy="246" r="20" fill="#334155" />
      <text x="192" y="253" textAnchor="middle" fill="#f8fafc" fontSize="22" fontWeight="700">-</text>
      <circle cx="270" cy="246" r="22" fill="#2f6286" />
      <text x="270" y="251" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="800">PWR</text>
      <circle cx="348" cy="246" r="20" fill="#334155" />
      <text x="348" y="252" textAnchor="middle" fill="#f8fafc" fontSize="20" fontWeight="700">+</text>
    </svg>
  );
}

function LcdInteractiveGuide({ setActivePage }) {
  const { allGuideItems } = useGuides();
  const [modelIndex, setModelIndex] = useState(0);
  const [selectedId, setSelectedId] = useState(LCD_MODELS[0].defaultHotspotId);
  const [showPins, setShowPins] = useState(true);
  const touchStartXRef = useRef(null);

  const activeModel = LCD_MODELS[modelIndex] || LCD_MODELS[0];
  const selected = activeModel.hotspots.find((h) => h.id === selectedId) || activeModel.hotspots[0];

  const handleSelectModel = (nextIndex) => {
    const normalized = (nextIndex + LCD_MODELS.length) % LCD_MODELS.length;
    setModelIndex(normalized);
    setSelectedId(LCD_MODELS[normalized].defaultHotspotId);
  };

  const handleTouchStart = (e) => {
    touchStartXRef.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches?.[0]?.clientX ?? touchStartXRef.current;
    const deltaX = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(deltaX) >= 45) {
      handleSelectModel(deltaX < 0 ? modelIndex + 1 : modelIndex - 1);
    }
  };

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
      <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: '0 0 0.85rem' }}>
        내 자전거에 달린 계기판 모양을 좌우로 넘겨 찾은 뒤, 사진의 번호 핀을 눌러 조작법을 확인하세요.
      </p>

      {/* 상단: 계기판 종류 선택 칩 */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '1rem' }}>
        {LCD_MODELS.map((model, idx) => {
          const isActive = idx === modelIndex;
          return (
            <button
              key={model.id}
              onClick={() => handleSelectModel(idx)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.45rem 0.9rem',
                borderRadius: '999px',
                border: isActive ? '1.5px solid var(--ci-primary)' : '1px solid var(--surface-border)',
                background: isActive ? 'var(--ci-primary)' : '#FFFFFF',
                color: isActive ? '#FFFFFF' : 'var(--text-secondary)',
                fontSize: '0.83rem',
                fontWeight: isActive ? 700 : 500,
                cursor: 'pointer',
                transition: 'all 0.15s',
              }}
            >
              <span>{model.label}</span>
            </button>
          );
        })}
      </div>

      {/* 상단 쇼룸: 스와이프 가능한 계기판 사진 + 버튼 핀 */}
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
            flexWrap: 'wrap',
            gap: '0.5rem',
            padding: '0.65rem 1.1rem',
            borderBottom: '1px solid #f1f5f9',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <MousePointerClick size={15} color="var(--ci-primary)" />
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              {activeModel.label}
            </span>
            <span
              style={{
                fontSize: '0.7rem',
                fontWeight: 600,
                padding: '0.12rem 0.45rem',
                borderRadius: '999px',
                background: '#f1f5f9',
                color: '#475569',
              }}
            >
              {activeModel.badge}
            </span>
          </div>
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
                setSelectedId(activeModel.defaultHotspotId);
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

        {/* 스와이프 영역 + 좌우 전환 화살표 */}
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '1rem 2.75rem 0.75rem',
            background: '#FFFFFF',
            touchAction: 'pan-y',
          }}
        >
          <button
            onClick={() => handleSelectModel(modelIndex - 1)}
            aria-label="이전 계기판 모델"
            title="이전 계기판 모델"
            style={{
              position: 'absolute',
              left: '0.75rem',
              top: '50%',
              transform: 'translateY(-50%)',
              width: '36px',
              height: '36px',
              borderRadius: '999px',
              border: '1px solid var(--surface-border)',
              background: 'rgba(255, 255, 255, 0.94)',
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
            onClick={() => handleSelectModel(modelIndex + 1)}
            aria-label="다음 계기판 모델"
            title="다음 계기판 모델"
            style={{
              position: 'absolute',
              right: '0.75rem',
              top: '50%',
              transform: 'translateY(-50%)',
              width: '36px',
              height: '36px',
              borderRadius: '999px',
              border: '1px solid var(--surface-border)',
              background: 'rgba(255, 255, 255, 0.94)',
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

          <AnimatePresence mode="wait">
            <motion.div
              key={activeModel.id}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.2 }}
              style={{ position: 'relative', width: '100%', maxWidth: '540px' }}
            >
              {activeModel.imageUrl ? (
                <img
                  src={activeModel.imageUrl}
                  alt={activeModel.label}
                  style={{ width: '100%', height: 'auto', display: 'block', borderRadius: '10px', userSelect: 'none' }}
                />
              ) : (
                <LcdMockupCanvas type={activeModel.mockupType} />
              )}

              {showPins &&
                activeModel.hotspots.map((spot) => {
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
            </motion.div>
          </AnimatePresence>

          {/* 모델 설명 + 도트 인디케이터 */}
          <div style={{ marginTop: '0.65rem', textAlign: 'center' }}>
            <div style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '0.45rem' }}>
              {activeModel.subtitle} · 좌우 스와이프 또는 화살표로 다른 계기판 보기
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              {LCD_MODELS.map((m, idx) => (
                <button
                  key={m.id}
                  onClick={() => handleSelectModel(idx)}
                  aria-label={m.label}
                  style={{
                    width: idx === modelIndex ? '20px' : '8px',
                    height: '8px',
                    borderRadius: '999px',
                    border: 'none',
                    padding: 0,
                    background: idx === modelIndex ? 'var(--ci-primary)' : '#cbd5e1',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                />
              ))}
            </div>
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
          {activeModel.hotspots.map((spot) => {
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
          key={`${activeModel.id}-${selected.id}`}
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
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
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
