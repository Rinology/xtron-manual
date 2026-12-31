import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  BookOpen,
  RotateCcw,
  FileText,
  Power,
} from 'lucide-react';
import { useGuides } from '../context/GuideContext';

const CDN_BASE = (import.meta.env.VITE_CDN_URL || 'https://cdn.xtron-guide.kr').replace(/\/+$/, '');
const HOLD_MS = 700;

const INFO_MODES = [
  { key: 'DST', label: '주행거리', value: '12.4 km' },
  { key: 'ODO', label: '누적거리', value: '348 km' },
  { key: 'TTM', label: '총 시간', value: '19:42' },
  { key: 'VOL', label: '전압', value: '52.4 V' },
];

const WIDE_MODES = [
  { level: 0, name: 'OFF', color: '#94a3b8' },
  { level: 1, name: 'ECO', color: '#10b981' },
  { level: 2, name: 'TOUR', color: '#38bdf8' },
  { level: 3, name: 'SPORT', color: '#f59e0b' },
  { level: 4, name: 'SPORT+', color: '#f97316' },
  { level: 5, name: 'TURBO', color: '#ef4444' },
];

const LCD_MODELS = [
  {
    id: 'color-standard',
    label: '컬러 계기판 (기본)',
    subtitle: '좌측 3버튼(▲ / M / ▼) + 중앙 컬러 화면 모델',
    layout: 'left-vertical',
    manualImageUrl: `${CDN_BASE}/xtron-guide/lcd/lcd_display_position_2.webp`,
    manualLabel: '원본 설명서 전체 표 보기 (1~16번 아이콘)',
    // 추후 실물 계기판 사진을 CDN에 올리면 photoUrl과 indicatorSpots(% 영역)를 채워 점등 오버레이를 활성화합니다.
    photoUrl: null,
    indicatorSpots: {
      // light: { x: 64, y: 20, w: 7, h: 9, color: '#facc15', label: '전조등' },
      // brake: { x: 46, y: 20, w: 7, h: 9, color: '#f87171', label: '브레이크' },
      // cruise: { x: 55, y: 20, w: 7, h: 9, color: '#4ade80', label: '크루즈' },
      // walk: { x: 38, y: 20, w: 7, h: 9, color: '#38bdf8', label: '도보 모드' },
      // info: { x: 52, y: 74, w: 32, h: 12, color: '#38bdf8', label: '화면 정보' },
    },
    quickTips: [
      { key: '▲ 짧게 / 길게', desc: 'PAS 단계 올림 / 전조등·후미등 ON·OFF' },
      { key: 'M 짧게 / 길게', desc: 'DST·ODO·TTM·VOL 전환 / 전원 ON·OFF' },
      { key: '▼ 짧게 / 길게', desc: 'PAS 단계 내림 / 6km/h 도보 모드(끌바)' },
    ],
  },
  {
    id: 'wide-chin',
    label: '신형 와이드형 (좌측 +/- · 하단 전원)',
    subtitle: '좌측 경사 대형 +/- 버튼 + 하단 돌출 전원 버튼(⏻) + 와이드 액정',
    layout: 'wide-chin',
    manualImageUrl: null,
    manualLabel: null,
    photoUrl: null,
    indicatorSpots: {},
    quickTips: [
      { key: '+ 짧게 / 길게', desc: '주행 모드(ECO~TURBO) 올림 / 전조등 ON·OFF' },
      { key: '- 짧게 / 길게', desc: '주행 모드 내림 / 6km/h 도보 모드(끌바)' },
      { key: '⏻ 짧게 / 길게', desc: 'DST·ODO·TTM·VOL 전환 / 전원 ON·OFF' },
    ],
  },
  {
    id: 'compact-vertical',
    label: '컴팩트 세로형 (하단 3버튼)',
    subtitle: '상단 세로 액정 + 하단 가로 3버튼(- / M / +) 모델',
    layout: 'bottom-vertical',
    manualImageUrl: null,
    manualLabel: null,
    photoUrl: null,
    indicatorSpots: {},
    quickTips: [
      { key: '- 짧게 / 길게', desc: 'PAS 단계 내림 / 6km/h 도보 모드(끌바)' },
      { key: 'M 짧게 / 길게', desc: 'DST·ODO·TTM·VOL 전환 / 전원 ON·OFF' },
      { key: '+ 짧게 / 길게', desc: 'PAS 단계 올림 / 전조등·후미등 ON·OFF' },
    ],
  },
];

const GUIDE_CATALOG = {
  'lcd-image': { fallbackTitle: 'LCD 계기판 화면 및 버튼 정보' },
  'lcd-power': { fallbackTitle: '전원 켜기/끄기' },
  'lcd-display-mode': { fallbackTitle: '화면 모드 변경' },
  'lcd-pas-mode': { fallbackTitle: 'PAS(페달 보조) 단계 설정' },
  'lcd-light': { fallbackTitle: '전조등/후미등 켜기' },
  'lcd-walk-mode': { fallbackTitle: '도보 모드 (끌바 기능)' },
  'lcd-cruise-mode': { fallbackTitle: '크루즈 모드' },
  'safety-r-brake-sensor': { fallbackTitle: '앞브레이크 센서등 점검' },
};

function StatusIcon({ kind, active, color }) {
  const opacity = active ? 1 : 0.18;
  const stroke = active ? color : '#94a3b8';
  const style = {
    opacity,
    filter: active ? `drop-shadow(0 0 4px ${color})` : 'none',
    transition: 'opacity 0.2s ease, filter 0.2s ease',
  };

  if (kind === 'light') {
    return (
      <svg width="18" height="14" viewBox="0 0 22 16" style={style} fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" aria-label="전조등 아이콘">
        <path d="M12 3 A5 5 0 0 1 12 13 Z" fill={active ? color : 'none'} fillOpacity="0.25" />
        <line x1="2" y1="5" x2="8" y2="5" />
        <line x1="2" y1="8" x2="8" y2="8" />
        <line x1="2" y1="11" x2="8" y2="11" />
      </svg>
    );
  }
  if (kind === 'brake') {
    return (
      <svg width="18" height="14" viewBox="0 0 22 16" style={style} fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" aria-label="브레이크 감지 아이콘">
        <circle cx="11" cy="8" r="5" />
        <path d="M4 4 Q2 8 4 12" />
        <path d="M18 4 Q20 8 18 12" />
      </svg>
    );
  }
  if (kind === 'cruise') {
    return (
      <svg width="18" height="14" viewBox="0 0 22 16" style={style} fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" aria-label="크루즈 모드 아이콘">
        <path d="M4 12 A7 7 0 1 1 18 12" />
        <line x1="11" y1="10" x2="15" y2="6" />
      </svg>
    );
  }
  return (
    <span
      style={{
        fontSize: '0.66rem',
        fontWeight: 700,
        padding: '0.06rem 0.28rem',
        borderRadius: '4px',
        lineHeight: 1.2,
        color: stroke,
        border: active ? `1px solid ${color}` : '1px solid transparent',
        opacity,
        transition: 'opacity 0.2s ease',
      }}
    >
      6km
    </span>
  );
}

function BatteryBar({ level = 4 }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '2px', flexShrink: 0 }} aria-label={`배터리 ${level}/5칸`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          style={{
            display: 'inline-block',
            width: '9px',
            height: '11px',
            borderRadius: '2px',
            background: i <= level ? '#10b981' : '#334155',
          }}
        />
      ))}
    </div>
  );
}

function HardwareButton({
  label,
  subLabel,
  ariaLabel,
  ringColor = '#38bdf8',
  onShort,
  onLong,
  style = {},
  children,
}) {
  const [pressing, setPressing] = useState(false);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef(null);
  const rafRef = useRef(null);
  const startAtRef = useRef(0);
  const longFiredRef = useRef(false);
  const activePressRef = useRef(false);

  const clearTimers = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    activePressRef.current = false;
    setPressing(false);
    setProgress(0);
  };

  useEffect(() => clearTimers, []);

  const handlePointerDown = (e) => {
    e.preventDefault();
    clearTimers();
    activePressRef.current = true;
    longFiredRef.current = false;
    startAtRef.current = performance.now();
    setPressing(true);

    const tick = (now) => {
      if (!activePressRef.current) return;
      const ratio = Math.min(1, (now - startAtRef.current) / HOLD_MS);
      setProgress(ratio);
      if (ratio < 1) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    rafRef.current = requestAnimationFrame(tick);

    timerRef.current = setTimeout(() => {
      longFiredRef.current = true;
      onLong();
      clearTimers();
    }, HOLD_MS);
  };

  const handlePointerUp = () => {
    if (!activePressRef.current) return;
    const fired = longFiredRef.current;
    clearTimers();
    if (!fired) onShort();
  };

  const ringLen = 192;

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerLeave={clearTimers}
      onPointerCancel={clearTimers}
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(180deg, #334155 0%, #1e293b 100%)',
        border: pressing ? `1.5px solid ${ringColor}` : '1.5px solid #475569',
        color: '#f8fafc',
        borderRadius: '12px',
        cursor: 'pointer',
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        transform: pressing ? 'translateY(2px) scale(0.95)' : 'none',
        boxShadow: pressing
          ? '0 1px 0 #0b1118, inset 0 1px 3px rgba(0,0,0,0.45)'
          : '0 4px 0 #0b1118, inset 0 1px 0 rgba(255,255,255,0.18)',
        transition: 'transform 0.08s ease, box-shadow 0.08s ease, border-color 0.15s ease',
        ...style,
      }}
    >
      {pressing && (
        <svg
          viewBox="0 0 56 56"
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            inset: '-3px',
            width: 'calc(100% + 6px)',
            height: 'calc(100% + 6px)',
            pointerEvents: 'none',
          }}
        >
          <rect
            x="2"
            y="2"
            width="52"
            height="52"
            rx="12"
            fill="none"
            stroke={ringColor}
            strokeWidth="2.6"
            strokeDasharray={ringLen}
            strokeDashoffset={ringLen * (1 - progress)}
          />
        </svg>
      )}
      {children || (
        <>
          <span style={{ fontSize: '0.98rem', fontWeight: 800, lineHeight: 1 }}>{label}</span>
          {subLabel && (
            <span style={{ fontSize: '0.6rem', color: '#cbd5e1', marginTop: '3px', lineHeight: 1 }}>
              {subLabel}
            </span>
          )}
        </>
      )}
    </button>
  );
}

function LcdGlassScreen({ state, isWide = false, compact = false, info }) {
  const glassStyle = {
    background: !state.power
      ? '#070d14'
      : state.light
        ? 'linear-gradient(180deg, #0d2338 0%, #0a1826 100%)'
        : 'linear-gradient(180deg, #0b1623 0%, #09121d 100%)',
    border: '2px solid #243244',
    borderRadius: '12px',
    padding: compact ? '0.7rem 0.75rem' : '0.85rem 1rem',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    flex: 1,
    minWidth: 0,
    boxShadow:
      state.power && state.light
        ? '0 0 18px rgba(250, 204, 21, 0.16), inset 0 0 24px rgba(56, 189, 248, 0.18)'
        : state.power
          ? 'inset 0 0 18px rgba(56, 189, 248, 0.08)'
          : 'none',
    transition: 'box-shadow 0.25s ease, background 0.25s ease',
  };

  if (!state.power) {
    return (
      <div style={glassStyle}>
        <div style={{ fontSize: '0.68rem', color: '#475569', fontFamily: 'monospace' }}>SYSTEM OFF</div>
        <div style={{ textAlign: 'center', fontSize: '0.76rem', color: '#64748b', padding: compact ? '1.8rem 0' : '1.4rem 0' }}>
          전원 버튼을 길게 눌러 켜세요
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: '#334155', fontFamily: 'monospace' }}>
          <span>---</span>
          <span>---</span>
        </div>
      </div>
    );
  }

  const wideMode = WIDE_MODES[state.pas] || WIDE_MODES[0];
  const powerBarPct = state.walk ? 30 : state.cruise ? 65 : state.pas === 0 ? 0 : Math.min(100, state.pas * 18);

  return (
    <div style={glassStyle}>
      {/* 상단 상태 아이콘 + 배터리 */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.4rem',
          paddingBottom: '0.45rem',
          borderBottom: '1px solid rgba(51, 65, 85, 0.7)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
          <StatusIcon kind="light" active={state.light} color="#facc15" />
          <StatusIcon kind="brake" active={state.brake} color="#f87171" />
          <StatusIcon kind="cruise" active={state.cruise} color="#4ade80" />
          <StatusIcon kind="walk" active={state.walk} color="#38bdf8" />
        </div>
        <BatteryBar level={4} />
      </div>

      {/* 중앙 속도 + PAS/모드/기어 */}
      {isWide ? (
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '0.6rem', padding: '0.85rem 0 0.65rem' }}>
          <div>
            <div style={{ fontSize: '2.45rem', fontWeight: 800, color: '#ffffff', lineHeight: 1, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>
              {state.speed.toFixed(1)}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.32rem' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#94a3b8' }}>km/h</span>
              <span
                style={{
                  fontSize: '0.66rem',
                  fontWeight: 800,
                  color: wideMode.color,
                  border: `1px solid ${wideMode.color}`,
                  padding: '0.06rem 0.35rem',
                  borderRadius: '4px',
                  lineHeight: 1.2,
                }}
              >
                {wideMode.name}
              </span>
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#f8fafc', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
              {state.gear}
            </div>
            <div style={{ display: 'inline-flex', gap: '2px', marginTop: '0.28rem' }}>
              <span style={{ fontSize: '0.6rem', fontWeight: 700, padding: '0.05rem 0.24rem', borderRadius: '3px', border: '1px solid #475569', color: '#94a3b8' }}>A</span>
              <span style={{ fontSize: '0.6rem', fontWeight: 700, padding: '0.05rem 0.24rem', borderRadius: '3px', border: '1px solid #38bdf8', color: '#38bdf8' }}>M</span>
            </div>
            <div style={{ fontSize: '0.62rem', color: '#94a3b8', fontWeight: 700, marginTop: '2px' }}>GEAR</div>
          </div>
        </div>
      ) : (
        <div
          style={{
            display: 'flex',
            flexDirection: compact ? 'column' : 'row',
            alignItems: compact ? 'center' : 'flex-end',
            justifyContent: 'space-between',
            gap: '0.5rem',
            padding: compact ? '0.9rem 0 0.7rem' : '0.8rem 0 0.55rem',
            textAlign: compact ? 'center' : 'left',
          }}
        >
          <div>
            <div style={{ fontSize: compact ? '2.15rem' : '2.35rem', fontWeight: 800, color: '#ffffff', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
              {state.speed.toFixed(1)}
            </div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#4ade80', marginTop: '0.2rem' }}>km/h</div>
          </div>

          <div style={{ textAlign: compact ? 'center' : 'right' }}>
            <div style={{ fontSize: '0.66rem', fontWeight: 700, color: '#94a3b8' }}>PAS</div>
            <div style={{ fontSize: compact ? '1.35rem' : '1.55rem', fontWeight: 800, color: state.pas === 0 ? '#fbbf24' : '#38bdf8', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
              {state.pas}
            </div>
            <div style={{ fontSize: '0.64rem', color: state.pas === 0 ? '#fbbf24' : '#94a3b8', marginTop: '0.18rem' }}>
              {state.pas === 0 ? '동력 대기' : '보조 ON'}
            </div>
          </div>
        </div>
      )}

      {/* 출력 게이지 바 */}
      <div style={{ height: '4px', background: '#1e293b', borderRadius: '999px', overflow: 'hidden', marginBottom: '0.45rem' }}>
        <div
          style={{
            height: '100%',
            width: `${powerBarPct}%`,
            background: isWide ? wideMode.color : '#4ade80',
            transition: 'width 0.2s ease, background 0.2s ease',
          }}
        />
      </div>

      {/* 하단 DST / ODO / TTM / VOL */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: '0.4rem',
          borderTop: '1px solid rgba(51, 65, 85, 0.7)',
          fontSize: '0.74rem',
        }}
      >
        <span style={{ fontWeight: 700, color: '#38bdf8' }}>
          {info.key} <span style={{ color: '#94a3b8', fontWeight: 500 }}>· {info.label}</span>
        </span>
        <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#ffffff' }}>{info.value}</span>
      </div>
    </div>
  );
}

function LcdInteractiveGuide({ setActivePage }) {
  const { allGuideItems } = useGuides();
  const [modelIndex, setModelIndex] = useState(0);
  const [showManual, setShowManual] = useState(false);
  const [state, setState] = useState({
    power: true,
    light: false,
    brake: false,
    cruise: false,
    walk: false,
    pas: 2,
    gear: 6,
    infoIdx: 0,
    speed: 0.0,
    feedback: '버튼을 짧게 클릭하거나 0.7초 길게 눌러 화면 변화를 체험하세요.',
    primaryGuideId: 'lcd-image',
  });

  const activeModel = LCD_MODELS[modelIndex] || LCD_MODELS[0];
  const info = INFO_MODES[state.infoIdx];

  const handleSelectModel = (nextIdx) => {
    const normalized = (nextIdx + LCD_MODELS.length) % LCD_MODELS.length;
    setModelIndex(normalized);
    setShowManual(false);
  };

  const resetState = () => {
    setState({
      power: true,
      light: false,
      brake: false,
      cruise: false,
      walk: false,
      pas: 2,
      gear: 6,
      infoIdx: 0,
      speed: 0.0,
      feedback: '초기 상태로 되돌렸습니다. 버튼을 직접 눌러보세요.',
      primaryGuideId: 'lcd-image',
    });
  };

  const handleShort = (btn) => {
    setState((prev) => {
      if (!prev.power) {
        return {
          ...prev,
          feedback: '전원이 꺼져 있습니다. 전원 버튼을 0.7초 길게 눌러 켜세요.',
          primaryGuideId: 'lcd-power',
        };
      }
      if (btn === 'up') {
        const nextPas = Math.min(5, prev.pas + 1);
        return {
          ...prev,
          pas: nextPas,
          feedback: activeModel.layout === 'wide-chin'
            ? `+ 짧게 클릭 -> 주행 모드 ${WIDE_MODES[nextPas].name}`
            : `상단 버튼 짧게 클릭 -> PAS ${nextPas}단으로 올림`,
          primaryGuideId: 'lcd-pas-mode',
        };
      }
      if (btn === 'down') {
        const nextPas = Math.max(0, prev.pas - 1);
        return {
          ...prev,
          pas: nextPas,
          feedback: nextPas === 0
            ? '하단 버튼 짧게 클릭 -> PAS 0단 (페달·스로틀 동력 대기)'
            : activeModel.layout === 'wide-chin'
              ? `- 짧게 클릭 -> 주행 모드 ${WIDE_MODES[nextPas].name}`
              : `하단 버튼 짧게 클릭 -> PAS ${nextPas}단으로 내림`,
          primaryGuideId: 'lcd-pas-mode',
        };
      }
      if (btn === 'power') {
        const nextInfoIdx = (prev.infoIdx + 1) % INFO_MODES.length;
        const nextInfo = INFO_MODES[nextInfoIdx];
        return {
          ...prev,
          infoIdx: nextInfoIdx,
          feedback: `전원/모드 버튼 짧게 클릭 -> ${nextInfo.key}(${nextInfo.label}) 화면 전환`,
          primaryGuideId: 'lcd-display-mode',
        };
      }
      return prev;
    });
  };

  const handleLong = (btn) => {
    setState((prev) => {
      if (btn === 'power') {
        const nextPower = !prev.power;
        return {
          ...prev,
          power: nextPower,
          walk: nextPower ? prev.walk : false,
          cruise: nextPower ? prev.cruise : false,
          brake: nextPower ? prev.brake : false,
          speed: nextPower ? prev.speed : 0.0,
          feedback: nextPower ? '전원 버튼 길게 누름 -> 계기판 전원 켜짐' : '전원 버튼 길게 누름 -> 계기판 전원 꺼짐',
          primaryGuideId: 'lcd-power',
        };
      }
      if (!prev.power) {
        return {
          ...prev,
          feedback: '전원이 꺼져 있습니다. 먼저 전원 버튼을 0.7초 길게 눌러 켜세요.',
          primaryGuideId: 'lcd-power',
        };
      }
      if (btn === 'up') {
        const nextLight = !prev.light;
        return {
          ...prev,
          light: nextLight,
          feedback: nextLight
            ? '상단 버튼 길게 누름 -> 전조등·후미등 및 계기판 백라이트 켜짐'
            : '상단 버튼 길게 누름 -> 전조등·후미등 꺼짐',
          primaryGuideId: 'lcd-light',
        };
      }
      if (btn === 'down') {
        const nextWalk = !prev.walk;
        return {
          ...prev,
          walk: nextWalk,
          cruise: false,
          brake: false,
          speed: nextWalk ? 6.0 : 0.0,
          feedback: nextWalk
            ? '하단 버튼 길게 누름 -> 6km/h 도보 모드(끌바) 작동'
            : '하단 버튼 길게 누름 -> 도보 모드 해제',
          primaryGuideId: 'lcd-walk-mode',
        };
      }
      return prev;
    });
  };

  const toggleBrake = () => {
    setState((prev) => {
      if (!prev.power) return prev;
      const next = !prev.brake;
      return {
        ...prev,
        brake: next,
        walk: next ? false : prev.walk,
        cruise: next ? false : prev.cruise,
        speed: next ? 0.0 : prev.speed,
        feedback: next
          ? '브레이크 감지 아이콘 점등 — 레버를 안 잡았는데 켜져 있으면 센서 점검 필요'
          : '브레이크 감지 아이콘 해제',
        primaryGuideId: 'safety-r-brake-sensor',
      };
    });
  };

  const toggleCruise = () => {
    setState((prev) => {
      if (!prev.power) return prev;
      const next = !prev.cruise;
      return {
        ...prev,
        cruise: next,
        walk: false,
        brake: false,
        speed: next ? 24.5 : 0.0,
        feedback: next
          ? '크루즈 모드 아이콘 점등 — 브레이크 레버를 잡으면 즉시 해제'
          : '크루즈 모드 해제',
        primaryGuideId: 'lcd-cruise-mode',
      };
    });
  };

  const resolveGuide = (id) => {
    const matched = (allGuideItems || []).find((item) => item.id === id);
    return {
      id,
      title: matched ? matched.title.replace(/^ㄴ\s*/, '') : GUIDE_CATALOG[id]?.fallbackTitle || id,
      summary: matched?.summary?.[0] || null,
      exists: Boolean(matched),
    };
  };

  const relatedGuideIds = [
    state.primaryGuideId,
    ...['lcd-light', 'lcd-display-mode', 'lcd-pas-mode', 'lcd-power'].filter((id) => id !== state.primaryGuideId),
  ].slice(0, 3);

  const housingBaseStyle = {
    position: 'relative',
    width: '100%',
    maxWidth: activeModel.layout === 'bottom-vertical' ? '290px' : '540px',
    margin: '0 auto',
    background: 'linear-gradient(155deg, #273241 0%, #141b24 100%)',
    border: '2px solid #39485d',
    borderRadius: '22px',
    padding: '14px',
    boxShadow: '0 12px 28px rgba(15, 23, 42, 0.24), inset 0 1px 0 rgba(255,255,255,0.12)',
    overflow: 'hidden',
  };

  const renderPhotoWithHighlights = () => {
    const spots = activeModel.indicatorSpots || {};
    const activeFlags = {
      light: state.power && state.light,
      brake: state.power && state.brake,
      cruise: state.power && state.cruise,
      walk: state.power && state.walk,
      info: state.power && state.infoIdx > 0,
    };

    return (
      <div style={{ position: 'relative', width: '100%', maxWidth: '540px', margin: '0 auto', borderRadius: '14px', overflow: 'hidden', boxShadow: '0 10px 24px rgba(15, 23, 42, 0.16)' }}>
        <img
          src={activeModel.photoUrl}
          alt={activeModel.label}
          style={{
            width: '100%',
            height: 'auto',
            display: 'block',
            filter: state.power ? (state.light ? 'brightness(1.08)' : 'none') : 'brightness(0.45) grayscale(0.35)',
            transition: 'filter 0.25s ease',
          }}
        />
        {Object.entries(spots).map(([key, spot]) => {
          if (!spot || !activeFlags[key]) return null;
          const color = spot.color || '#38bdf8';
          return (
            <div
              key={key}
              aria-label={spot.label || key}
              style={{
                position: 'absolute',
                left: `${spot.x}%`,
                top: `${spot.y}%`,
                width: `${spot.w}%`,
                height: `${spot.h}%`,
                borderRadius: '8px',
                border: `2px solid ${color}`,
                background: `${color}2b`,
                boxShadow: `0 0 14px ${color}, inset 0 0 10px ${color}66`,
                pointerEvents: 'none',
                transition: 'opacity 0.2s ease',
              }}
            />
          );
        })}
      </div>
    );
  };

  const renderHardware = () => {
    if (activeModel.photoUrl) {
      return renderPhotoWithHighlights();
    }

    const beamGlow = (
      <div
        style={{
          position: 'absolute',
          top: '-22px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '240px',
          height: '46px',
          borderRadius: '999px',
          pointerEvents: 'none',
          background: 'radial-gradient(ellipse, rgba(250,204,21,0.45) 0%, rgba(250,204,21,0) 72%)',
          opacity: state.power && state.light ? 1 : 0,
          transition: 'opacity 0.25s ease',
        }}
      />
    );

    if (activeModel.layout === 'wide-chin') {
      return (
        <div style={{ width: '100%', maxWidth: '540px', margin: '0 auto', position: 'relative' }}>
          {/* 좌측 대형 +/- + 우측 와이드 LCD 본체 + 하단 돌출 전원 버튼(턱) */}
          <div style={{ ...housingBaseStyle, padding: '14px 14px 12px', borderRadius: '22px 18px 18px 22px' }}>
            {beamGlow}
            <div style={{ display: 'flex', alignItems: 'stretch', gap: '12px', position: 'relative', zIndex: 2 }}>
              {/* 좌측 대형 +/- 2버튼 패드 */}
              <div
                style={{
                  background: '#0d131b',
                  border: '1px solid #2b384a',
                  borderRadius: '14px',
                  padding: '8px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '8px',
                  flexShrink: 0,
                  boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.55)',
                }}
              >
                <HardwareButton
                  label="+"
                  subLabel="라이트"
                  ariaLabel="상단 플러스 버튼 (짧게 모드 올림, 길게 전조등)"
                  ringColor="#facc15"
                  onShort={() => handleShort('up')}
                  onLong={() => handleLong('up')}
                  style={{ width: '64px', height: '64px', borderRadius: '12px' }}
                />
                <HardwareButton
                  label="-"
                  subLabel="끌바"
                  ariaLabel="하단 마이너스 버튼 (짧게 모드 내림, 길게 도보 모드)"
                  ringColor="#38bdf8"
                  onShort={() => handleShort('down')}
                  onLong={() => handleLong('down')}
                  style={{ width: '64px', height: '64px', borderRadius: '12px' }}
                />
              </div>

              <LcdGlassScreen state={state} isWide info={info} />
            </div>
          </div>

          {/* 하단 돌출 턱 전원 버튼 (실물 사진의 고유 형태 재현) */}
          <div style={{ display: 'flex', justifyContent: 'flex-start', paddingLeft: '72px', marginTop: '-10px', position: 'relative', zIndex: 3 }}>
            <div
              style={{
                background: 'linear-gradient(180deg, #1b2430 0%, #111821 100%)',
                border: '2px solid #39485d',
                borderTop: 'none',
                borderRadius: '0 0 18px 18px',
                padding: '8px 10px 10px',
                boxShadow: '0 10px 18px rgba(15, 23, 42, 0.25)',
              }}
            >
              <HardwareButton
                ariaLabel="하단 전원 버튼 (짧게 화면 전환, 길게 전원)"
                ringColor="#72bf44"
                onShort={() => handleShort('power')}
                onLong={() => handleLong('power')}
                style={{ width: '54px', height: '42px', borderRadius: '10px' }}
              >
                <Power size={18} strokeWidth={2.4} />
              </HardwareButton>
            </div>
          </div>
        </div>
      );
    }

    if (activeModel.layout === 'bottom-vertical') {
      return (
        <div style={housingBaseStyle}>
          {beamGlow}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', position: 'relative', zIndex: 2 }}>
            <LcdGlassScreen state={state} compact info={info} />
            <div
              style={{
                background: '#0d131b',
                border: '1px solid #2b384a',
                borderRadius: '14px',
                padding: '8px',
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '8px',
                boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.55)',
              }}
            >
              <HardwareButton
                label="-"
                subLabel="끌바"
                ariaLabel="좌측 마이너스 버튼"
                ringColor="#38bdf8"
                onShort={() => handleShort('down')}
                onLong={() => handleLong('down')}
                style={{ width: '100%', height: '50px' }}
              />
              <HardwareButton
                label="M"
                subLabel="전원"
                ariaLabel="중앙 전원 버튼"
                ringColor="#72bf44"
                onShort={() => handleShort('power')}
                onLong={() => handleLong('power')}
                style={{ width: '100%', height: '50px' }}
              />
              <HardwareButton
                label="+"
                subLabel="라이트"
                ariaLabel="우측 플러스 버튼"
                ringColor="#facc15"
                onShort={() => handleShort('up')}
                onLong={() => handleLong('up')}
                style={{ width: '100%', height: '50px' }}
              />
            </div>
          </div>
        </div>
      );
    }

    return (
      <div style={housingBaseStyle}>
        {beamGlow}
        <div style={{ display: 'flex', alignItems: 'stretch', gap: '12px', position: 'relative', zIndex: 2 }}>
          <div
            style={{
              background: '#0d131b',
              border: '1px solid #2b384a',
              borderRadius: '14px',
              padding: '8px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '8px',
              flexShrink: 0,
              boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.55)',
            }}
          >
            <HardwareButton
              label="▲"
              subLabel="라이트"
              ariaLabel="상단 버튼 (짧게 PAS 올림, 길게 전조등)"
              ringColor="#facc15"
              onShort={() => handleShort('up')}
              onLong={() => handleLong('up')}
              style={{ width: '50px', height: '50px' }}
            />
            <HardwareButton
              label="M"
              subLabel="전원"
              ariaLabel="가운데 전원 버튼 (짧게 화면 전환, 길게 전원)"
              ringColor="#72bf44"
              onShort={() => handleShort('power')}
              onLong={() => handleLong('power')}
              style={{ width: '50px', height: '50px' }}
            />
            <HardwareButton
              label="▼"
              subLabel="끌바"
              ariaLabel="하단 버튼 (짧게 PAS 내림, 길게 도보 모드)"
              ringColor="#38bdf8"
              onShort={() => handleShort('down')}
              onLong={() => handleLong('down')}
              style={{ width: '50px', height: '50px' }}
            />
          </div>
          <LcdGlassScreen state={state} info={info} />
        </div>
      </div>
    );
  };

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto', padding: '0.5rem 0 2.5rem' }}>
      <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: '0 0 0.85rem' }}>
        내 자전거 계기판 모양을 고른 뒤, 화면 속 물리 버튼을 <strong>짧게 클릭</strong>하거나 <strong>0.7초 길게 눌러</strong> 실제 조작법을 체험하세요.
      </p>

      {/* 계기판 외형 선택 칩 */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '1rem' }}>
        {LCD_MODELS.map((model, idx) => {
          const isActive = idx === modelIndex;
          return (
            <button
              key={model.id}
              type="button"
              onClick={() => handleSelectModel(idx)}
              style={{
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
              {model.label}
            </button>
          );
        })}
      </div>

      {/* 메인 시뮬레이터 카드 */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid var(--surface-border)',
          borderRadius: 'var(--radius-lg, 16px)',
          overflow: 'hidden',
          marginBottom: '1rem',
          boxShadow: '0 4px 20px rgba(15, 23, 42, 0.03)',
        }}
      >
        {/* 상단 바: 보조 아이콘 토글 + 초기화 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.5rem',
            padding: '0.7rem 1.1rem',
            borderBottom: '1px solid #f1f5f9',
          }}
        >
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            {activeModel.subtitle}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem' }}>
            <button
              type="button"
              onClick={toggleBrake}
              style={{
                padding: '0.28rem 0.65rem',
                borderRadius: '999px',
                border: state.brake ? '1px solid #ef4444' : '1px solid var(--surface-border)',
                background: state.brake ? '#fef2f2' : '#FFFFFF',
                color: state.brake ? '#dc2626' : 'var(--text-secondary)',
                fontSize: '0.74rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              브레이크 표시
            </button>
            <button
              type="button"
              onClick={toggleCruise}
              style={{
                padding: '0.28rem 0.65rem',
                borderRadius: '999px',
                border: state.cruise ? '1px solid #16a34a' : '1px solid var(--surface-border)',
                background: state.cruise ? '#f0fdf4' : '#FFFFFF',
                color: state.cruise ? '#15803d' : 'var(--text-secondary)',
                fontSize: '0.74rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              크루즈 표시
            </button>
            <button
              type="button"
              onClick={resetState}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.28rem',
                padding: '0.28rem 0.6rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--surface-border)',
                background: '#FFFFFF',
                color: 'var(--text-secondary)',
                fontSize: '0.74rem',
                cursor: 'pointer',
              }}
            >
              <RotateCcw size={12} /> 초기화
            </button>
          </div>
        </div>

        {/* 시뮬레이터 무대 */}
        <div
          style={{
            position: 'relative',
            padding: '1.5rem 2.5rem 1.25rem',
            background: '#f8fafc',
          }}
        >
          <button
            type="button"
            onClick={() => handleSelectModel(modelIndex - 1)}
            aria-label="이전 계기판 모델"
            style={{
              position: 'absolute',
              left: '0.65rem',
              top: '170px',
              transform: 'translateY(-50%)',
              width: '34px',
              height: '34px',
              borderRadius: '999px',
              border: '1px solid var(--surface-border)',
              background: '#FFFFFF',
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(15, 23, 42, 0.08)',
              zIndex: 5,
            }}
          >
            <ChevronLeft size={17} />
          </button>

          <button
            type="button"
            onClick={() => handleSelectModel(modelIndex + 1)}
            aria-label="다음 계기판 모델"
            style={{
              position: 'absolute',
              right: '0.65rem',
              top: '170px',
              transform: 'translateY(-50%)',
              width: '34px',
              height: '34px',
              borderRadius: '999px',
              border: '1px solid var(--surface-border)',
              background: '#FFFFFF',
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(15, 23, 42, 0.08)',
              zIndex: 5,
            }}
          >
            <ChevronRight size={17} />
          </button>

          <div
            style={{
              minHeight: '300px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={activeModel.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                style={{ width: '100%' }}
              >
                {renderHardware()}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* 도트 인디케이터 */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.4rem', marginTop: '1rem' }}>
            {LCD_MODELS.map((m, idx) => (
              <button
                key={m.id}
                type="button"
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

        {/* 실시간 조작 피드백 바 */}
        <div
          style={{
            padding: '0.8rem 1.2rem',
            borderTop: '1px solid #f1f5f9',
            background: '#FFFFFF',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.5rem',
            fontSize: '0.84rem',
          }}
        >
          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{state.feedback}</span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            체험 편의를 위해 길게 누르기는 0.7초로 단축 (실제 기기는 3초)
          </span>
        </div>
      </div>

      {/* 하단: 버튼 요약 + 동적 연관 매뉴얼 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '1rem',
          alignItems: 'start',
          marginBottom: activeModel.manualImageUrl ? '1rem' : 0,
        }}
      >
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid var(--surface-border)',
            borderRadius: 'var(--radius-lg, 16px)',
            padding: '1.1rem 1.25rem',
          }}
        >
          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.7rem' }}>
            이 계기판 버튼 요약
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
            {activeModel.quickTips.map((tip) => (
              <div key={tip.key} style={{ fontSize: '0.82rem', lineHeight: 1.5 }}>
                <span
                  style={{
                    display: 'inline-block',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    color: 'var(--ci-primary)',
                    background: 'var(--ci-primary-light)',
                    padding: '0.12rem 0.45rem',
                    borderRadius: '5px',
                    marginRight: '0.45rem',
                  }}
                >
                  {tip.key}
                </span>
                <span style={{ color: 'var(--text-secondary)' }}>{tip.desc}</span>
              </div>
            ))}
          </div>
        </div>

        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid var(--surface-border)',
            borderRadius: 'var(--radius-lg, 16px)',
            padding: '1.1rem 1.25rem',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.85rem',
              fontWeight: 700,
              color: 'var(--text-primary)',
              marginBottom: '0.65rem',
            }}
          >
            <BookOpen size={15} color="var(--ci-secondary)" />
            방금 조작한 관련 매뉴얼
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {relatedGuideIds.map((gid, idx) => {
              const resolved = resolveGuide(gid);
              return (
                <button
                  key={gid}
                  type="button"
                  onClick={() => {
                    if (resolved.exists) setActivePage(resolved.id);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.65rem',
                    width: '100%',
                    textAlign: 'left',
                    padding: '0.65rem 0.85rem',
                    borderRadius: 'var(--radius-md)',
                    border: idx === 0 ? '1px solid var(--ci-primary)' : '1px solid var(--surface-border)',
                    background: idx === 0 ? 'rgba(47, 98, 134, 0.04)' : '#FFFFFF',
                    cursor: resolved.exists ? 'pointer' : 'default',
                    opacity: resolved.exists ? 1 : 0.65,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {resolved.title}
                    </div>
                    {resolved.summary && (
                      <div
                        style={{
                          fontSize: '0.74rem',
                          color: 'var(--text-secondary)',
                          marginTop: '0.15rem',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {resolved.summary}
                      </div>
                    )}
                  </div>
                  <ChevronRight size={15} color="var(--ci-primary)" style={{ flexShrink: 0 }} />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 원본 설명서 표 접기/펼치기 */}
      {activeModel.manualImageUrl && (
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid var(--surface-border)',
            borderRadius: 'var(--radius-lg, 16px)',
            overflow: 'hidden',
          }}
        >
          <button
            type="button"
            onClick={() => setShowManual((v) => !v)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0.85rem 1.2rem',
              background: '#FFFFFF',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.84rem',
              fontWeight: 700,
              color: 'var(--text-primary)',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <FileText size={15} color="var(--ci-primary)" />
              {activeModel.manualLabel}
            </span>
            {showManual ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          {showManual && (
            <div style={{ padding: '0 1.2rem 1.2rem', borderTop: '1px solid #f1f5f9' }}>
              <img
                src={activeModel.manualImageUrl}
                alt={activeModel.manualLabel}
                style={{ width: '100%', maxWidth: '640px', height: 'auto', display: 'block', margin: '1rem auto 0', borderRadius: '10px' }}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default LcdInteractiveGuide;
