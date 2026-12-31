import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';

const WARRANTY_PLANS = {
  after2026: {
    key: 'after2026',
    tabLabel: '2026.01.01 이후 구매',
    badge: '현행 · 정품 등록 시',
    featured: true,
    items: [
      {
        part: '프레임',
        icon: '/icons/pictograms/frame-xtron.svg',
        period: '2년 / 15,000km',
        sub: '선도래 기준',
        highlight: true,
      },
      {
        part: '배터리 · 모터',
        icon: '/icons/pictograms/battery-motor-ktx.svg',
        period: '1년 / 10,000km',
        sub: '선도래 기준',
        highlight: true,
      },
      {
        part: '컨트롤러 · 전기 계통',
        icon: '/icons/pictograms/controller-xtron.svg',
        period: '6개월',
        sub: '',
        highlight: false,
      },
      {
        part: '소모품 · 분실 부품',
        icon: '/icons/pictograms/consumables-bolt.svg',
        period: '보증 제외',
        sub: '유상 처리',
        highlight: false,
      },
    ],
  },
  before2026: {
    key: 'before2026',
    tabLabel: '2026.01.01 이전 구매',
    badge: null,
    featured: false,
    items: [
      {
        part: '프레임',
        icon: '/icons/pictograms/frame-xtron.svg',
        period: '1년 / 10,000km',
        sub: '선도래 기준',
        highlight: false,
      },
      {
        part: '배터리 · 모터',
        icon: '/icons/pictograms/battery-motor-ktx.svg',
        period: '6개월',
        sub: '',
        highlight: false,
      },
      {
        part: '컨트롤러 · 전기 계통',
        icon: '/icons/pictograms/controller-xtron.svg',
        period: '6개월',
        sub: '',
        highlight: false,
      },
      {
        part: '소모품 · 분실 부품',
        icon: '/icons/pictograms/consumables-bolt.svg',
        period: '보증 제외',
        sub: '유상 처리',
        highlight: false,
      },
    ],
  },
};

const TAB_ORDER = ['after2026', 'before2026'];

export function WarrantyCardsTabs({ compact = false }) {
  const [activeKey, setActiveKey] = useState('after2026');
  const plan = WARRANTY_PLANS[activeKey];

  return (
    <div className={`wp-tabs-wrap ${compact ? 'wp-compact' : ''}`}>
      <div className="wp-toolbar">
        <div className="mc-tabs wp-tabs" role="tablist" aria-label="구매 시기별 보증 기간">
          {TAB_ORDER.map((key) => {
            const p = WARRANTY_PLANS[key];
            const isActive = activeKey === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`mc-tab wp-tab-btn ${isActive ? 'mc-tab-active' : ''}`}
                onClick={() => setActiveKey(key)}
              >
                <span>{p.tabLabel}</span>
                {p.badge && (
                  <span className="warranty-badge-current wp-tab-badge">{p.badge}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="wp-grid">
        {plan.items.map((item) => (
          <div
            key={`${plan.key}-${item.part}`}
            className={`wp-card ${plan.featured ? 'wp-card-featured' : ''}`}
          >
            <div className="wp-picto-circle">
              <img src={item.icon} alt="" className="wp-picto-img" />
            </div>
            <div className="wp-part-name">{item.part}</div>
            <div className={`wp-period-val ${item.highlight ? 'wp-period-highlight' : ''}`}>
              {item.period}
            </div>
            {item.sub && <div className="wp-period-sub">{item.sub}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function WarrantyPolicyGuide() {
  return (
    <div className="wp-guide markdown-body">
      <p>
        <strong>투명하게 약속드립니다.</strong>
      </p>
      <ul>
        <li>
          품질 보증은 정상적인 사용 중 발생한 문제에 한해 적용되며, 보증일 기준은{' '}
          <strong>영수증의 구입일</strong>입니다.
        </li>
        <li>교환 및 환불 정책은 별도 문의 바랍니다.</li>
      </ul>

      <div
        className="alert-with-action"
        style={{
          margin: '1.25rem 0',
          padding: '0.9rem 1.1rem',
          borderLeft: '2px solid #7c3aed',
          background: '#f5f3ff',
          borderRadius: '0 6px 6px 0',
        }}
      >
        <div className="alert-with-action-body">
          <div
            style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              color: '#6d28d9',
              marginBottom: '0.35rem',
            }}
          >
            중요
          </div>
          <div style={{ fontSize: '0.88rem', lineHeight: 1.6, color: 'var(--text-primary)' }}>
            <strong>2026년 1월 1일 이후 구매 및 정품 등록 시</strong> 확대된 무상 보증 기간이 적용됩니다.
            <br />
            반드시 영수증의 구입일을 확인해 주시기 바랍니다.
          </div>
        </div>
        <a
          href="https://xtroncare.kr"
          target="_blank"
          rel="noopener noreferrer"
          className="alert-action-btn alert-action-btn--important"
        >
          정품등록 바로가기
          <ArrowUpRight size={13} />
        </a>
      </div>

      <hr style={{ border: 'none', borderTop: '1px solid var(--surface-border)', margin: '1.5rem 0' }} />

      <h4 style={{ fontSize: '0.98rem', fontWeight: 700, margin: '0 0 0.85rem' }}>
        구매 시기별 무상 보증 기간
      </h4>

      <WarrantyCardsTabs />

      <div
        style={{
          margin: '1.5rem 0 0.25rem',
          padding: '0.9rem 1.1rem',
          borderLeft: '2px solid #2563eb',
          background: '#eff6ff',
          borderRadius: '0 6px 6px 0',
        }}
      >
        <div
          style={{
            fontSize: '0.72rem',
            fontWeight: 700,
            color: '#1d4ed8',
            marginBottom: '0.35rem',
          }}
        >
          안내
        </div>
        <div style={{ fontSize: '0.86rem', lineHeight: 1.6, color: 'var(--text-primary)' }}>
          보증 기간이 경과되었거나 소모품·분실 부품 교체가 필요한 경우 고객센터 또는 공식 대리점을 통해 유상 A/S 및 부품 구매를 진행하실 수 있습니다.
        </div>
      </div>
    </div>
  );
}
