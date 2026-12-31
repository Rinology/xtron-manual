import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, ArrowUpRight, Camera } from 'lucide-react';
import { useGuides } from '../context/GuideContext';
import { TORQUE_GROUPS, BOLT_TORQUE_ITEMS } from '../data/boltTorque';

const GROUP_LABEL_MAP = TORQUE_GROUPS.reduce((acc, g) => {
  acc[g.id] = g.label;
  return acc;
}, {});

function getMarkdownBasename(markdownFile) {
  const cleaned = String(markdownFile || '').trim().toLowerCase();
  if (!cleaned) return '';
  const parts = cleaned.split('/');
  const filename = parts[parts.length - 1] || '';
  return filename.endsWith('.md') ? filename.slice(0, -3) : filename;
}

function resolveTorqueImageUrl(src) {
  if (!src) return '';
  const cdnBase = (import.meta.env.VITE_CDN_URL || 'https://cdn.xtron-guide.kr').replace(/\/+$/, '');
  const isExternal = src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:');
  if (isExternal) return src;

  let cleanPath = src.startsWith('/') ? src : `/${src}`;
  if (cleanPath.startsWith('/project/xtron-guide/')) {
    cleanPath = cleanPath.replace(/^\/project\/xtron-guide/, '/xtron-guide');
  } else if (cleanPath.startsWith('/project/')) {
    cleanPath = cleanPath.replace(/^\/project/, '/xtron-guide');
  }
  if (!cleanPath.startsWith('/xtron-guide/')) {
    cleanPath = `/xtron-guide${cleanPath}`;
  }
  return `${cdnBase}${cleanPath}`;
}

function renderPhotoSlot(item) {
  if (item.image) {
    return (
      <img
        className="bt-photo-img"
        src={resolveTorqueImageUrl(item.image)}
        alt={item.name}
        loading="lazy"
      />
    );
  }
  return (
    <div className="bt-photo-placeholder">
      <div className="bt-photo-placeholder-head">
        <Camera size={14} className="bt-photo-icon" />
        <span>사진 준비 중</span>
      </div>
      <p className="bt-photo-guide">{item.photoGuide}</p>
    </div>
  );
}

export default function BoltTorqueGuide({ setActivePage }) {
  const { allGuideItems } = useGuides();
  const [activeGroup, setActiveGroup] = useState('all');
  const [expandedGuideIds, setExpandedGuideIds] = useState({});

  // CMS에 실제 등록된 가이드만 매핑하여 죽은 링크를 방지
  const availableGuidesMap = useMemo(() => {
    const byId = new Map();
    const byBase = new Map();
    (allGuideItems || []).forEach((g) => {
      if (!g?.id) return;
      byId.set(String(g.id).trim().toLowerCase(), g);
      const base = getMarkdownBasename(g.markdownFile);
      if (base && !byBase.has(base)) {
        byBase.set(base, g);
      }
    });
    return { byId, byBase };
  }, [allGuideItems]);

  const resolveRelatedGuides = (relatedKeys) => {
    const found = [];
    const seenIds = new Set();
    (relatedKeys || []).forEach((rawKey) => {
      const key = String(rawKey || '').trim().toLowerCase();
      const matched = availableGuidesMap.byId.get(key) || availableGuidesMap.byBase.get(key);
      if (matched && !seenIds.has(matched.id)) {
        seenIds.add(matched.id);
        found.push(matched);
      }
    });
    return found;
  };

  const filteredItems = useMemo(() => {
    if (activeGroup === 'all') return BOLT_TORQUE_ITEMS;
    return BOLT_TORQUE_ITEMS.filter((item) => item.group === activeGroup);
  }, [activeGroup]);

  const handleGoGuide = (guideId) => {
    if (!setActivePage || !guideId) return;
    setActivePage(guideId);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const toggleItemGuides = (itemId) => {
    setExpandedGuideIds((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  const renderItemGuides = (itemId, related) => {
    if (!related || related.length === 0) return null;

    if (related.length === 1) {
      const g = related[0];
      const title = String(g.title || '').replace(/^ㄴ\s*/, '');
      return (
        <div className="bt-item-guide-bar">
          <button
            type="button"
            className="bt-item-guide-single"
            onClick={() => handleGoGuide(g.id)}
          >
            <span className="bt-item-guide-label">관련 가이드:</span>
            <span className="bt-item-guide-title">{title}</span>
            <ArrowUpRight size={12} />
          </button>
        </div>
      );
    }

    const isOpen = Boolean(expandedGuideIds[itemId]);
    return (
      <div className="bt-item-guide-bar">
        <button
          type="button"
          className="bt-item-guide-toggle"
          aria-expanded={isOpen}
          onClick={() => toggleItemGuides(itemId)}
        >
          <span>관련 가이드 ({related.length})</span>
          {isOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </button>
        {isOpen && (
          <div className="bt-item-guide-list">
            {related.map((g) => (
              <button
                key={g.id}
                type="button"
                className="bt-guide-link"
                onClick={() => handleGoGuide(g.id)}
              >
                {String(g.title || '').replace(/^ㄴ\s*/, '')}
                <ArrowUpRight size={12} />
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="bt-guide">
      <p className="bt-intro">
        안전한 주행과 부품 손상 방지를 위해 정비 및 볼트 재체결 시 아래의 권장 조임 토크(<strong>단위: Nm</strong>)를 확인해 주세요.
        가능한 경우 토크 렌치를 사용해 과체결이나 풀림을 예방하시기 바랍니다.
      </p>

      <div className="bt-toolbar">
        <div className="bt-tabs" role="tablist" aria-label="부위별 나사 토크 필터">
          {TORQUE_GROUPS.map((group) => (
            <button
              key={group.id}
              type="button"
              role="tab"
              aria-selected={activeGroup === group.id}
              onClick={() => setActiveGroup(group.id)}
              className={`bt-tab ${activeGroup === group.id ? 'bt-tab-active' : ''}`}
            >
              {group.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bt-legend-row">
        <span className="bt-legend-item">
          <span className="bt-dot bt-dot-normal" /> 저·중토크 (30 Nm 미만)
        </span>
        <span className="bt-legend-item">
          <span className="bt-dot bt-dot-high" /> 고토크 (30 Nm 이상)
        </span>
        <span className="bt-legend-item">
          <span className="bt-badge-lock">풀림방지제</span> 2차 디스펜싱/록타이트 권장
        </span>
        <span className="bt-count">총 {filteredItems.length}건</span>
      </div>

      <div className="bt-table-wrap">
        <table className="bt-table">
          <thead>
            <tr>
              <th style={{ width: '11%' }}>부위</th>
              <th style={{ width: '26%' }}>항목명</th>
              <th style={{ width: '18%' }}>나사 사양</th>
              <th style={{ width: '14%' }}>권장 토크 (Nm)</th>
              <th style={{ width: '31%' }}>사진</th>
            </tr>
          </thead>
          <tbody>
            {filteredItems.map((item) => {
              const isHigh = item.maxNm >= 30;
              const related = resolveRelatedGuides(item.relatedGuides);
              return (
                <tr key={item.id}>
                  <td>
                    <span className="bt-group-pill">{GROUP_LABEL_MAP[item.group]}</span>
                  </td>
                  <td className="bt-cell-name">
                    <div>{item.name}</div>
                    {(item.threadlocker || item.note) && (
                      <div className="bt-name-badges">
                        {item.threadlocker ? (
                          <span className="bt-badge-lock">풀림방지제</span>
                        ) : (
                          <span className="bt-note-pill">{item.note}</span>
                        )}
                      </div>
                    )}
                  </td>
                  <td>
                    <span className="bt-spec-pill">{item.spec}</span>
                  </td>
                  <td>
                    <span className={`bt-torque-value ${isHigh ? 'bt-torque-high' : ''}`}>
                      {item.torque} Nm
                    </span>
                  </td>
                  <td>
                    {renderPhotoSlot(item)}
                    {renderItemGuides(item.id, related)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="bt-card-list">
        {filteredItems.map((item) => {
          const isHigh = item.maxNm >= 30;
          const related = resolveRelatedGuides(item.relatedGuides);
          return (
            <div key={item.id} className="bt-card">
              <div className="bt-card-top">
                <span className="bt-group-pill">{GROUP_LABEL_MAP[item.group]}</span>
                <span className={`bt-torque-value ${isHigh ? 'bt-torque-high' : ''}`}>
                  {item.torque} Nm
                </span>
              </div>
              <div className="bt-card-name">{item.name}</div>
              <div className="bt-card-spec-row">
                <span className="bt-spec-pill">{item.spec}</span>
                {item.threadlocker ? (
                  <span className="bt-badge-lock">풀림방지제</span>
                ) : item.note ? (
                  <span className="bt-note-pill">{item.note}</span>
                ) : null}
              </div>
              {renderPhotoSlot(item)}
              {renderItemGuides(item.id, related)}
            </div>
          );
        })}
      </div>

      <div className="bt-note">
        <div className="bt-note-label">안내</div>
        <div className="bt-note-text">
          <strong>풀림방지제 도포</strong> 표시 항목은 공장 출고 기준 2차 디스펜싱(록타이트 등 나사 풀림방지제 도포)이 적용·권장되는 부위입니다.
          권장 토크 미달 시 주행 진동으로 풀릴 수 있으며, 과체결 시 나사산 마모나 부품 파손이 발생할 수 있으므로 주의해 주세요.
        </div>
      </div>
    </div>
  );
}
