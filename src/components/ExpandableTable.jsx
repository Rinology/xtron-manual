import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Maximize2, X } from 'lucide-react';

/**
 * Gemini-style expandable table wrapper for Markdown & FAQ tables.
 * Detects horizontal overflow via ResizeObserver and displays a floating
 * circular expand button + right-edge fade hint when content overflows.
 */
export default function ExpandableTable({
  children,
  wrapperClassName = '',
  wrapperStyle,
  tableProps = {},
  modalTitle = '표 상세 보기',
}) {
  const scrollRef = useRef(null);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const [hasRightFade, setHasRightFade] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const overflowing = el.scrollWidth > el.clientWidth + 2;
    const canScrollRight = overflowing && el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setIsOverflowing(overflowing);
    setHasRightFade(canScrollRight);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    updateScrollState();
    el.addEventListener('scroll', updateScrollState, { passive: true });

    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateScrollState);
      ro.observe(el);
      const tableEl = el.querySelector('table');
      if (tableEl) ro.observe(tableEl);
    }
    window.addEventListener('resize', updateScrollState);

    return () => {
      el.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
      if (ro) ro.disconnect();
    };
  }, [updateScrollState, children]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <>
      <div
        className={`et-container ${hasRightFade ? 'et-has-fade' : ''} ${wrapperClassName}`.trim()}
        style={wrapperStyle}
      >
        <button
          type="button"
          className={`et-expand-btn ${isOverflowing ? 'et-expand-btn--visible' : ''}`}
          onClick={() => setIsOpen(true)}
          aria-label="표 확장"
        >
          <Maximize2 size={15} />
          <span className="et-tooltip" role="tooltip">표 확장</span>
        </button>

        <div ref={scrollRef} className="et-scroll-wrap custom-scrollbar">
          <table {...tableProps}>{children}</table>
        </div>
      </div>

      {isOpen && typeof document !== 'undefined' &&
        createPortal(
          <div
            className="et-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label={modalTitle}
            onClick={() => setIsOpen(false)}
          >
            <div className="et-modal-dialog" onClick={(e) => e.stopPropagation()}>
              <div className="et-modal-header">
                <span className="et-modal-title">{modalTitle}</span>
                <button
                  type="button"
                  className="et-modal-close"
                  onClick={() => setIsOpen(false)}
                  aria-label="표 상세 보기 닫기"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="et-modal-body custom-scrollbar">
                <table {...tableProps} className={`et-modal-table ${tableProps.className || ''}`.trim()}>
                  {children}
                </table>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
