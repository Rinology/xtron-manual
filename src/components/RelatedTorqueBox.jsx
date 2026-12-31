import React from 'react';
import { Wrench, ArrowUpRight } from 'lucide-react';

export default function RelatedTorqueBox({ items, setActivePage }) {
  if (!items || items.length === 0) return null;

  const handleOpenTorqueGuide = () => {
    if (!setActivePage) return;
    setActivePage('bolt-torque');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <section className="rtb-box" aria-label="관련 나사 권장 토크">
      <div className="rtb-header">
        <div className="rtb-title-wrap">
          <Wrench size={15} className="rtb-icon" />
          <span className="rtb-title">관련 나사 권장 토크</span>
          <span className="rtb-unit">단위: Nm</span>
        </div>
        {setActivePage && (
          <button
            type="button"
            className="rtb-all-btn"
            onClick={handleOpenTorqueGuide}
          >
            전체 토크 표준표
            <ArrowUpRight size={13} />
          </button>
        )}
      </div>

      <div className="rtb-list">
        {items.map((item) => {
          const isHigh = item.maxNm >= 30;
          return (
            <div key={item.id} className="rtb-row">
              <div className="rtb-row-main">
                <span className="rtb-name">{item.name}</span>
                <span className="bt-spec-pill">{item.spec}</span>
                {item.threadlocker && (
                  <span className="bt-badge-lock">풀림방지제</span>
                )}
              </div>
              <span className={`rtb-torque ${isHigh ? 'rtb-torque-high' : ''}`}>
                {item.torque} Nm
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
