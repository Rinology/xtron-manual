import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const BATTERY_SPECS = {
  '48v': {
    key: '48v',
    label: '48v · KTX형',
    icon: '/icons/pictograms/battery-ktx.svg',
    hasLedBar: true,
    capacities: [15, 20, 28.5],
    defaultCapacity: 15,
    chargers: [3],
    defaultCharger: 3,
    levels: [
      { key: 'empty', bars: 0, tone: 'empty', label: '완전 방전', percentLabel: '0%', voltage: '41.9v 이하', remainRatio: 1.0 },
      { key: 'l1', bars: 1, tone: 'low', label: 'LED 1칸', percentLabel: '약 25%', voltage: '42.0 ~ 45.0v', remainRatio: 0.85 },
      { key: 'l2', bars: 2, tone: 'mid', label: 'LED 2칸', percentLabel: '약 50%', voltage: '45.1 ~ 48.0v', remainRatio: 0.55 },
      { key: 'l3', bars: 3, tone: 'high', label: 'LED 3칸', percentLabel: '약 75%', voltage: '48.1 ~ 51.0v', remainRatio: 0.3 },
      { key: 'l4', bars: 4, tone: 'full', label: 'LED 4칸', percentLabel: '완충 근접', voltage: '51.1 ~ 54.6v', remainRatio: 0.12 },
    ],
  },
  '36v': {
    key: '36v',
    label: '36v · 싯포스트형',
    icon: '/icons/pictograms/battery-seatpost.svg',
    hasLedBar: false,
    capacities: [7, 10.5, 14, 20],
    defaultCapacity: 10.5,
    chargers: [2, 3],
    defaultCharger: 2,
    levels: [
      { key: 'empty', bars: 0, tone: 'empty', label: '완전 방전', percentLabel: '0%', voltage: '31.9v 이하', remainRatio: 1.0 },
      { key: 'l1', bars: 1, tone: 'low', label: '잔량 적음', percentLabel: '약 25%', voltage: '32.0 ~ 34.5v', remainRatio: 0.85 },
      { key: 'l2', bars: 2, tone: 'mid', label: '절반 정도', percentLabel: '약 50%', voltage: '34.6 ~ 37.0v', remainRatio: 0.55 },
      { key: 'l3', bars: 3, tone: 'high', label: '충분함', percentLabel: '약 75%', voltage: '37.1 ~ 39.5v', remainRatio: 0.3 },
      { key: 'l4', bars: 4, tone: 'full', label: '완충 근접', percentLabel: '약 90%', voltage: '39.6 ~ 42.0v', remainRatio: 0.12 },
    ],
  },
};

function formatChargeTime(hours) {
  if (hours <= 0.6) return '약 30분 이내';
  if (hours <= 1.0) return '약 30분 ~ 1시간';
  const low = Math.floor(hours * 2) / 2;
  const high = Math.ceil((hours + 0.15) * 2) / 2;
  if (Math.abs(high - low) < 0.05) {
    return `약 ${Number.isInteger(low) ? low : low.toFixed(1)}시간`;
  }
  const fmt = (n) => (Number.isInteger(n) ? `${n}` : n.toFixed(1));
  return `약 ${fmt(low)} ~ ${fmt(high)}시간`;
}

export default function BatteryChargingVisual() {
  const [voltageKey, setVoltageKey] = useState('48v');
  const [capacity, setCapacity] = useState(BATTERY_SPECS['48v'].defaultCapacity);
  const [chargerAmp, setChargerAmp] = useState(BATTERY_SPECS['48v'].defaultCharger);
  const [showCalc, setShowCalc] = useState(false);
  const [levelIdx, setLevelIdx] = useState(0);

  const spec = BATTERY_SPECS[voltageKey];
  const activeLevelIdx = showCalc ? levelIdx : 0;
  const level = spec.levels[activeLevelIdx] || spec.levels[0];

  const handleVoltageChange = (nextKey) => {
    const nextSpec = BATTERY_SPECS[nextKey];
    setVoltageKey(nextKey);
    setCapacity(nextSpec.defaultCapacity);
    setChargerAmp(nextSpec.defaultCharger);
  };

  const handleToggleCalc = () => {
    setShowCalc((prev) => {
      if (prev) setLevelIdx(0);
      return !prev;
    });
  };

  const estimatedHours = (capacity * level.remainRatio) / chargerAmp;
  const hourlyPercent = Math.round((chargerAmp / capacity) * 1000) / 10;
  const maxScaleHours = estimatedHours > 10 ? 12 : 10;
  const filledSegments = Math.max(1, Math.min(10, Math.round((estimatedHours / maxScaleHours) * 10)));
  const timeDisplay = formatChargeTime(estimatedHours);

  return (
    <div className="bc-wrap">
      {/* 1단계: 상단 1줄 사양 선택 (타입 탭 2개 + 드롭다운) */}
      <div className="bc-top-bar">
        <div className="mc-tabs" role="tablist" aria-label="배터리 전압 및 형태 선택">
          {Object.values(BATTERY_SPECS).map((s) => {
            const isActive = voltageKey === s.key;
            return (
              <button
                key={s.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`mc-tab ${isActive ? 'mc-tab-active' : ''}`}
                onClick={() => handleVoltageChange(s.key)}
              >
                {s.label}
              </button>
            );
          })}
        </div>

        <div className="bc-selects">
          <label className="bc-select-wrap">
            <span className="bc-select-label">용량</span>
            <select
              className="bc-select"
              value={capacity}
              onChange={(e) => setCapacity(Number(e.target.value))}
            >
              {spec.capacities.map((cap) => (
                <option key={cap} value={cap}>
                  {cap}Ah
                </option>
              ))}
            </select>
          </label>

          {spec.chargers.length > 1 ? (
            <label className="bc-select-wrap">
              <span className="bc-select-label">충전기</span>
              <select
                className="bc-select"
                value={chargerAmp}
                onChange={(e) => setChargerAmp(Number(e.target.value))}
              >
                {spec.chargers.map((amp) => (
                  <option key={amp} value={amp}>
                    {amp}A 충전기
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <span className="bc-fixed-chip">{spec.key} {spec.chargers[0]}A 기본</span>
          )}
        </div>
      </div>

      {/* 중앙 통합 카드 (픽토그램 + 완충 시간 + 시간 게이지 + 펼침 슬라이더) */}
      <div className="bc-main-card">
        <div className="bc-main-top">
          <div className="bc-picto-circle">
            <img src={spec.icon} alt="" className="bc-picto-img" />
          </div>
          <div className="bc-info">
            <div className="bc-label">
              {showCalc
                ? `${spec.hasLedBar ? level.label : `잔량 ${level.percentLabel}`} (${level.voltage}) 기준 예상 완충 시간`
                : '완전 방전 기준 완충 시간'}
            </div>
            <div className="bc-time-val">{timeDisplay}</div>
            <div className="bc-hourly">
              {spec.key} {capacity}Ah · {chargerAmp}A 충전기 (시간당 약 {chargerAmp}Ah / 약 {hourlyPercent}%)
            </div>
          </div>
        </div>

        <div className="bc-gauge-wrap" aria-hidden="true">
          <div className="bc-gauge-segments">
            {Array.from({ length: 10 }).map((_, idx) => (
              <span
                key={idx}
                className={`bc-gauge-seg ${idx < filledSegments ? 'is-filled' : ''}`}
              />
            ))}
          </div>
          <div className="bc-gauge-scale">
            <span>0시간</span>
            <span>{maxScaleHours / 2}시간</span>
            <span>{maxScaleHours}시간</span>
          </div>
        </div>

        {/* 2단계: 안 B — 기본 접힘 + 현재 잔량 계산 슬라이더 */}
        <div className="bc-calc-section">
          <button
            type="button"
            className={`bc-calc-toggle ${showCalc ? 'is-open' : ''}`}
            aria-expanded={showCalc}
            onClick={handleToggleCalc}
          >
            <span>
              {spec.hasLedBar
                ? '현재 잔량(LED · 전압)으로 계산하기'
                : '현재 잔량(LCD 전압)으로 계산하기'}
            </span>
            <ChevronDown size={15} className="bc-calc-chevron" />
          </button>

          {showCalc && (
            <div className="bc-slider-box">
              <div className="bc-slider-status">
                <div className="bc-slider-status-left">
                  {spec.hasLedBar && (
                    <span className="bc-led4-bar" aria-label={`LED ${level.bars}칸`}>
                      {[1, 2, 3, 4].map((cell) => (
                        <span
                          key={cell}
                          className={`bc-led4-cell ${cell <= level.bars ? `is-on-${level.tone}` : ''}`}
                        />
                      ))}
                    </span>
                  )}
                  <span className="bc-slider-label">
                    {spec.hasLedBar ? level.label : `잔량 ${level.percentLabel}`}
                  </span>
                </div>
                <span className="bc-slider-volt">LCD {level.voltage}</span>
              </div>

              <input
                type="range"
                min={0}
                max={4}
                step={1}
                value={levelIdx}
                onChange={(e) => setLevelIdx(Number(e.target.value))}
                className="bc-range-slider"
                aria-label="현재 배터리 잔량 단계"
              />

              <div className="bc-slider-ticks">
                <span>방전</span>
                <span>25%</span>
                <span>50%</span>
                <span>75%</span>
                <span>완충 근접</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 충전기 어댑터 LED 표시등 안내 */}
      <div className="bc-led-grid">
        <div className="bc-led-card">
          <span className="bc-led-housing" aria-hidden="true">
            <span className="bc-led-dot bc-led-dot-red" />
          </span>
          <div className="bc-led-text">
            <div className="bc-led-title">빨간색 불</div>
            <div className="bc-led-desc">충전 진행 중</div>
          </div>
        </div>

        <div className="bc-led-card">
          <span className="bc-led-housing" aria-hidden="true">
            <span className="bc-led-dot bc-led-dot-green" />
          </span>
          <div className="bc-led-text">
            <div className="bc-led-title">초록색 불</div>
            <div className="bc-led-desc">충전 완료 (완충)</div>
          </div>
        </div>
      </div>
    </div>
  );
}
