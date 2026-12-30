import React, { useState } from 'react';

const INSPECT_BADGE = (
  <span className="mc-badge mc-badge-inspect">점검</span>
);

const REPLACE_BADGE = (
  <span className="mc-badge mc-badge-replace">교체</span>
);

const TIMELINE_CARDS = [
  {
    km: '1천 km',
    period: '6개월',
    featured: false,
    items: [
      { type: 'inspect', text: '브레이크 패드 · 오일/케이블 · 체인 · 타이어 · 너트/볼트 · 변속 케이블' },
    ],
  },
  {
    km: '5천 km',
    period: '1년',
    featured: false,
    items: [
      { type: 'inspect', text: '브레이크 패드 · 로터 · 오일/케이블 · 타이어 · 시트포스트 · 폴딩부 · 너트/볼트' },
    ],
  },
  {
    km: '1만 km',
    period: '2년 · 주요 교체 시점',
    featured: true,
    items: [
      { type: 'replace', text: '브레이크 패드 · 체인 · 타이어 · 변속 케이블' },
      { type: 'inspect', text: '배터리 · 모터 · 휠 · 서스펜션 · 로터 · 오일 · 폴딩부' },
    ],
  },
  {
    km: '2~3만 km',
    period: '3~4년',
    featured: true,
    items: [
      { type: 'replace', text: '2만: 로터 · 오일/케이블 · 폴딩 핸들 / 3만: 배터리 · 폴딩 프레임' },
      { type: 'inspect', text: '모터 · 시트포스트 · 너트/볼트' },
    ],
  },
];

const GROUP_CARDS = [
  {
    title: '단기 소모품',
    badge: 'replace',
    cycle: '1만 km (2년) 교체',
    highlight: true,
    parts: ['브레이크 패드', '체인', '타이어', '변속 케이블'],
  },
  {
    title: '중·장기 부품',
    badge: 'replace',
    cycle: '2~3만 km 교체',
    highlight: false,
    parts: ['오일 / 케이블 · 로터 (2만)', '폴딩 핸들 포스트 (2만)', '리튬 배터리 (3만)', '폴딩 프레임 (3만)'],
  },
  {
    title: '정기 점검 위주',
    badge: 'inspect',
    cycle: '파손·유격 시 교체',
    highlight: false,
    parts: ['너트와 볼트 (수시)', '휠 · 프론트/리어샥', '시트포스트', '모터'],
  },
];

const MILESTONES = [
  { km: '1천 km', period: '6개월' },
  { km: '5천 km', period: '1년' },
  { km: '1만 km', period: '2년' },
  { km: '2만 km', period: '3년' },
  { km: '3만 km', period: '4년' },
];

const PART_SCHEDULES = [
  { name: '브레이크 패드', actions: ['i', 'i', 'r', '-', '-'] },
  { name: '브레이크 오일 / 케이블', actions: ['i', 'i', 'i', 'r', '-'] },
  { name: '체인', actions: ['i', '-', 'r', '-', '-'] },
  { name: '타이어', actions: ['i', 'i', 'r', '-', '-'] },
  { name: '브레이크 로터', actions: ['-', 'i', 'i', 'r', '-'] },
  { name: '휠', actions: ['-', '-', 'i', '-', '-'] },
  { name: '프론트샥 / 리어샥', actions: ['-', '-', 'i', '-', '-'] },
  { name: '모터', actions: ['-', '-', 'i', 'i', 'i'] },
  { name: '리튬 배터리', actions: ['-', '-', 'i', '-', 'r'] },
  { name: '너트와 볼트', actions: ['i', 'i', 'i', 'i', 'i'] },
  { name: '변속 케이블', actions: ['i', 'i', 'r', '-', '-'] },
  { name: '시트포스트', actions: ['-', 'i', 'i', 'i', 'i'] },
  { name: '폴딩 프레임', actions: ['-', 'i', 'i', 'i', 'r'] },
  { name: '폴딩 핸들 포스트', actions: ['-', 'i', 'i', 'r', '-'] },
];

const TABS = [
  { key: 'timeline', label: '주행거리별' },
  { key: 'groups', label: '부품 그룹별' },
  { key: 'part', label: '부품별 조회' },
];

export default function MaintenanceCycleGuide() {
  const [activeTab, setActiveTab] = useState('timeline');
  const [selectedPartName, setSelectedPartName] = useState(PART_SCHEDULES[0].name);

  const selectedPart = PART_SCHEDULES.find((p) => p.name === selectedPartName) || PART_SCHEDULES[0];
  const replaceIdx = selectedPart.actions.indexOf('r');
  const partSummary = replaceIdx >= 0
    ? `${MILESTONES[replaceIdx].km} (${MILESTONES[replaceIdx].period}) 교체 권장`
    : '정기 점검 위주 (파손·유격 시 교체)';

  return (
    <div className="mc-guide">
      <p className="mc-intro">
        안전하고 쾌적한 주행을 위해 주행거리 및 사용 기간에 맞춰 주요 부품을 정기적으로 점검·교체해 주세요.
      </p>

      <div className="mc-toolbar">
        <div className="mc-tabs" role="tablist" aria-label="점검 및 교체 주기 보기 방식">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`mc-tab ${activeTab === tab.key ? 'mc-tab-active' : ''}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mc-legend">
          <span className="mc-legend-item">{INSPECT_BADGE} 정비 확인</span>
          <span className="mc-legend-item">{REPLACE_BADGE} 교체 권장</span>
        </div>
      </div>

      {activeTab === 'timeline' && (
        <div className="mc-grid-2">
          {TIMELINE_CARDS.map((card) => (
            <div key={card.km} className={`mc-card ${card.featured ? 'mc-card-featured' : ''}`}>
              <div className="mc-card-header">
                <span className="mc-card-title">{card.km}</span>
                <span className="mc-card-sub">{card.period}</span>
              </div>
              <div className="mc-card-body">
                {card.items.map((item, idx) => (
                  <div key={idx} className="mc-item-row">
                    {item.type === 'replace' ? REPLACE_BADGE : INSPECT_BADGE}
                    <span className={item.type === 'replace' ? 'mc-text-strong' : 'mc-text-normal'}>
                      {item.text}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'groups' && (
        <div className="mc-grid-3">
          {GROUP_CARDS.map((card) => (
            <div key={card.title} className={`mc-card ${card.highlight ? 'mc-card-featured' : ''}`}>
              <div className="mc-card-header">
                <span className="mc-card-title">{card.title}</span>
                {card.badge === 'replace' ? REPLACE_BADGE : INSPECT_BADGE}
              </div>
              <div className={`mc-group-cycle ${card.highlight ? 'mc-cycle-red' : ''}`}>
                {card.cycle}
              </div>
              <ul className="mc-part-list">
                {card.parts.map((part) => (
                  <li key={part}>{part}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'part' && (
        <div className="mc-part-detail">
          <div className="mc-select-wrap">
            <label htmlFor="mc-part-select" className="mc-select-label">
              부품 선택
            </label>
            <select
              id="mc-part-select"
              className="mc-select"
              value={selectedPart.name}
              onChange={(e) => setSelectedPartName(e.target.value)}
            >
              {PART_SCHEDULES.map((part) => (
                <option key={part.name} value={part.name}>
                  {part.name}
                </option>
              ))}
            </select>
          </div>

          <div className="mc-part-summary">
            <span className="mc-part-summary-name">{selectedPart.name}</span>
            <span className={`mc-part-summary-text ${replaceIdx >= 0 ? 'mc-cycle-red' : ''}`}>
              {partSummary}
            </span>
          </div>

          <div className="mc-milestone-list">
            {MILESTONES.map((m, idx) => {
              const action = selectedPart.actions[idx];
              return (
                <div
                  key={m.km}
                  className={`mc-milestone-row ${action === 'r' ? 'mc-milestone-replace' : ''}`}
                >
                  <div className="mc-milestone-km">
                    <span className="mc-milestone-km-main">{m.km}</span>
                    <span className="mc-milestone-km-sub">{m.period}</span>
                  </div>
                  <div className="mc-milestone-action">
                    {action === 'r' && (
                      <>
                        {REPLACE_BADGE}
                        <span className="mc-text-strong">적극 점검 / 교체 권장</span>
                      </>
                    )}
                    {action === 'i' && (
                      <>
                        {INSPECT_BADGE}
                        <span className="mc-text-normal">점검 및 정비</span>
                      </>
                    )}
                    {action === '-' && (
                      <span className="mc-milestone-none">기본 점검 제외 (이상 시 수시 점검)</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="mc-note">
        <div className="mc-note-label">안내</div>
        <div className="mc-note-text">
          위 주기는 주행 환경 및 습관에 따라 차이가 있을 수 있으며, 정기적인 자가 점검을 권장합니다.
        </div>
      </div>
    </div>
  );
}
