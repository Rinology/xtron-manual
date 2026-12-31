import React, { useState } from 'react';

const INSPECT_BADGE = (
  <span className="mc-badge mc-badge-inspect">점검</span>
);

const REPLACE_BADGE = (
  <span className="mc-badge mc-badge-replace">교체</span>
);

const MILESTONES = [
  { km: '1천 km' },
  { km: '5천 km' },
  { km: '1만 km' },
  { km: '2만 km' },
  { km: '3만 km' },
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
  {
    name: '리튬 배터리',
    mode: 'period',
    summary: '사용 기간 기준 관리 (약 2~4년)',
    guideRows: [
      { label: '권장 점검·교체 기준', text: '사용 기간 약 2~4년 (사용·보관 환경에 따라 차이)' },
      { label: '교체 고려 신호', text: '완충 후 주행거리가 초기 대비 크게 줄거나 충전 이상·외관 변형 발생 시' },
      { label: '수명 관리 팁', text: '장기 미사용 시 50~70% 잔량으로 상온 보관 (완전 방전 방치 금지)' },
    ],
  },
  { name: '너트와 볼트', actions: ['i', 'i', 'i', 'i', 'i'] },
  { name: '변속 케이블', actions: ['i', 'i', 'r', '-', '-'] },
  { name: '시트포스트', actions: ['-', 'i', 'i', 'i', 'i'] },
  {
    name: '폴딩 프레임',
    actions: ['-', 'i', 'i', 'i', 'i'],
    summary: '정기 점검 위주 (프레임 반영구적 · 접이식 경첩 유격·잠금 확인)',
  },
  { name: '폴딩 핸들 포스트', actions: ['-', 'i', 'i', 'r', '-'] },
];

const DISTANCE_PARTS = PART_SCHEDULES.filter((p) => p.mode !== 'period' && Array.isArray(p.actions));

const TABS = [
  { key: 'timeline', label: '주행거리별' },
  { key: 'part', label: '부품별 조회' },
];

export default function MaintenanceCycleGuide() {
  const [activeTab, setActiveTab] = useState('timeline');
  const [activeMilestoneIdx, setActiveMilestoneIdx] = useState(2); // 기본: 1만 km
  const [selectedPartName, setSelectedPartName] = useState(PART_SCHEDULES[0].name);

  const selectedPart = PART_SCHEDULES.find((p) => p.name === selectedPartName) || PART_SCHEDULES[0];
  const isPeriodPart = selectedPart.mode === 'period';
  const replaceIdx = !isPeriodPart && selectedPart.actions ? selectedPart.actions.indexOf('r') : -1;
  const partSummary = selectedPart.summary || (
    replaceIdx >= 0
      ? `${MILESTONES[replaceIdx].km} 교체 권장`
      : '정기 점검 위주 (파손·유격 시 교체)'
  );

  const activeMilestone = MILESTONES[activeMilestoneIdx] || MILESTONES[0];
  const replaceParts = DISTANCE_PARTS.filter((p) => p.actions[activeMilestoneIdx] === 'r');
  const inspectParts = DISTANCE_PARTS.filter((p) => p.actions[activeMilestoneIdx] === 'i');

  const handleJumpToPart = (partName) => {
    setSelectedPartName(partName);
    setActiveTab('part');
  };

  return (
    <div className="mc-guide">
      <p className="mc-intro">
        안전하고 쾌적한 주행을 위해 주행거리에 맞춰 주요 부품을 정기적으로 점검·교체해 주세요.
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
      </div>

      {activeTab === 'timeline' && (
        <div className="mc-timeline-stepper">
          {/* 5단계 주행거리 스텝 바 */}
          <div className="mc-stepper-wrap">
            <div className="mc-stepper-track" aria-hidden="true">
              <div
                className="mc-stepper-fill"
                style={{ width: `${(activeMilestoneIdx / (MILESTONES.length - 1)) * 100}%` }}
              />
            </div>
            <div className="mc-stepper-grid" role="tablist" aria-label="주행거리 구간 선택">
              {MILESTONES.map((m, idx) => {
                const hasReplace = DISTANCE_PARTS.some((p) => p.actions[idx] === 'r');
                const cls = [
                  'mc-step-btn',
                  idx === activeMilestoneIdx ? 'is-active' : '',
                  idx < activeMilestoneIdx ? 'is-passed' : '',
                  hasReplace ? 'has-replace' : '',
                ].filter(Boolean).join(' ');
                return (
                  <button
                    key={m.km}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeMilestoneIdx}
                    className={cls}
                    onClick={() => setActiveMilestoneIdx(idx)}
                  >
                    <span className="mc-step-dot">{idx + 1}</span>
                    <span className="mc-step-km">{m.km}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 선택된 주행거리 상세 카드 (밑줄 인덱스 스타일) */}
          <div className="mc-step-detail">
            <div className="mc-step-detail-head">
              <span className="mc-step-detail-km">{activeMilestone.km}</span>
              <span className={`mc-step-period-badge ${replaceParts.length > 0 ? 'is-replace' : ''}`}>
                {replaceParts.length > 0 ? '교체 구간' : '점검 구간'}
              </span>
            </div>

            {replaceParts.length > 0 && (
              <div className="mc-step-group">
                <div className="mc-step-group-label">
                  {REPLACE_BADGE}
                  <span>대상 부품</span>
                  <span className="mc-step-group-count">{replaceParts.length}개</span>
                </div>
                <div className="mc-uline-list">
                  {replaceParts.map((part) => (
                    <button
                      key={part.name}
                      type="button"
                      className="mc-uline-item is-replace"
                      onClick={() => handleJumpToPart(part.name)}
                    >
                      {part.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mc-step-group">
              <div className="mc-step-group-label">
                {INSPECT_BADGE}
                <span>대상 부품</span>
                <span className="mc-step-group-count">{inspectParts.length}개</span>
              </div>
              <div className="mc-uline-list">
                {inspectParts.map((part) => (
                  <button
                    key={part.name}
                    type="button"
                    className="mc-uline-item is-inspect"
                    onClick={() => handleJumpToPart(part.name)}
                  >
                    {part.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="mc-step-hint">
              부품명을 누르면 해당 부품의 전체 주기를 바로 확인합니다.
            </div>
          </div>

          {/* 별도 기간 기준 안내: 리튬 배터리 */}
          <div className="mc-battery-note">
            <button
              type="button"
              className="mc-battery-note-btn"
              onClick={() => handleJumpToPart('리튬 배터리')}
            >
              리튬 배터리
            </button>
            <span className="mc-battery-note-text">
              주행거리보다 <strong>사용 기간(약 2~4년)</strong>과 보관 상태에 따라 수명이 달라집니다.
            </span>
          </div>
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

          {isPeriodPart ? (
            <div className="mc-milestone-list">
              {(selectedPart.guideRows || []).map((row) => (
                <div key={row.label} className="mc-milestone-row mc-period-row">
                  <div className="mc-period-label">{row.label}</div>
                  <div className="mc-period-text">{row.text}</div>
                </div>
              ))}
            </div>
          ) : (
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
                    </div>
                    <div className="mc-milestone-action">
                      {action === 'r' && (
                        <>
                          {REPLACE_BADGE}
                          <span className="mc-text-strong">교체 권장</span>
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
          )}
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
