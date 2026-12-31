import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  MessageCircle,
  MapPin,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  MessageSquarePlus,
  ArrowUpRight,
} from 'lucide-react';
import {
  KAKAO_CHAT_URL,
  readLastDiagnosis,
  formatWizardSummary,
  copyTextToClipboard,
} from '../utils/wizardSummary';

/**
 * Shared Resolution Footer component for all guides.
 * Styled to match the header QUICK LINKS & feedback pill tone.
 * If a recent wizard diagnosis exists in sessionStorage, displays a compact
 * copy-and-consult banner above the quick action links.
 */
export default function ResolutionFooter({ activePage, onOpenFeedback, onOpenKakaoConsult, guideContext }) {
  const [lastDiagnosis, setLastDiagnosis] = useState(() => readLastDiagnosis());
  const [copyNotice, setCopyNotice] = useState('');
  const [copyFailed, setCopyFailed] = useState(false);
  const [isJustCopied, setIsJustCopied] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  // 페이지 전환 시 최근 자가진단 내역 다시 확인
  useEffect(() => {
    setLastDiagnosis(readLastDiagnosis());
    setCopyNotice('');
    setCopyFailed(false);
    setIsJustCopied(false);
  }, [activePage]);

  const summaryText = useMemo(() => {
    if (!lastDiagnosis) return '';
    return formatWizardSummary({
      decisionPath: lastDiagnosis.decisionPath,
      diagnosisText: lastDiagnosis.diagnosisText,
      fallbackTitle: lastDiagnosis.resultTitle,
    });
  }, [lastDiagnosis]);

  const handleCopyOnly = useCallback(async () => {
    if (!summaryText) return;
    const copied = await copyTextToClipboard(summaryText);
    if (copied) {
      setCopyFailed(false);
      setIsJustCopied(true);
      setCopyNotice('진단 내역이 클립보드에 복사되었습니다.');
      setTimeout(() => setIsJustCopied(false), 2500);
    } else {
      setCopyFailed(true);
      setIsPreviewOpen(true);
      setCopyNotice('자동 복사가 제한된 환경입니다. 아래 미리보기 내용을 직접 복사해 주세요.');
    }
  }, [summaryText]);

  const handleCopyAndOpenKakao = useCallback(async () => {
    if (!summaryText) return;
    const copied = await copyTextToClipboard(summaryText);
    if (copied) {
      setCopyFailed(false);
      setCopyNotice('진단 내역이 복사되었습니다. 카카오톡 채팅창에 바로 붙여넣기 해주세요.');
    } else {
      setCopyFailed(true);
      setIsPreviewOpen(true);
      setCopyNotice('자동 복사가 제한된 환경입니다. 아래 미리보기 내용을 복사해 카카오톡에 붙여넣어 주세요.');
    }
    window.open(KAKAO_CHAT_URL, '_blank', 'noopener,noreferrer');
  }, [summaryText]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="rf-root"
    >
      {/* Divider */}
      <div className="rf-divider">
        <div className="rf-divider-line" />
        <span className="rf-divider-label">스스로 해결이 어렵다면?</span>
        <div className="rf-divider-line" />
      </div>

      {/* 최근 자가진단 내역이 있는 경우: 원클릭 상담 연동 배너 노출 */}
      {lastDiagnosis && summaryText && (
        <div className="rf-diag-banner">
          <div>
            <strong className="rf-diag-title">
              방금 진행한 자가진단 내역으로 바로 상담하기
            </strong>
            <p className="rf-diag-desc">
              진단한 증상을 다시 설명하지 않고 클립보드에 복사해 카카오톡 채팅창에 바로 붙여넣을 수 있습니다.
            </p>
          </div>

          <div className="rf-diag-actions">
            <button
              type="button"
              onClick={handleCopyAndOpenKakao}
              className="rf-diag-kakao-btn"
            >
              <MessageCircle size={15} />
              방금 진단한 내역 복사 후 카카오톡 상담하기
            </button>

            <button
              type="button"
              onClick={handleCopyOnly}
              className={`rf-diag-copy-btn ${isJustCopied ? 'is-copied' : ''}`}
            >
              {isJustCopied ? <Check size={14} /> : <Copy size={14} />}
              {isJustCopied ? '복사됨' : '내역만 복사'}
            </button>

            <button
              type="button"
              onClick={() => setIsPreviewOpen((prev) => !prev)}
              className="rf-diag-preview-btn"
            >
              {isPreviewOpen ? '미리보기 숨기기' : '미리보기 보기'}
              {isPreviewOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>

          {copyNotice && (
            <div
              role="status"
              className={`rf-diag-notice ${copyFailed ? 'is-warn' : ''}`}
            >
              <span>{copyNotice}</span>
              <a
                href={KAKAO_CHAT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="rf-diag-notice-link"
              >
                카카오톡 채널 열기
              </a>
            </div>
          )}

          {isPreviewOpen && (
            <pre className="rf-diag-pre">{summaryText}</pre>
          )}
        </div>
      )}

      {/* QUICK LINKS & 의견 남기기 통일 액션 그룹 */}
      <div className="rf-action-group">
        <a
          href={KAKAO_CHAT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="rf-action-item"
          onClick={onOpenKakaoConsult ? (e) => { e.preventDefault(); onOpenKakaoConsult(); } : undefined}
        >
          <MessageCircle size={16} color="#eab308" className="rf-action-icon" />
          <span>공식 카카오톡 채널 상담</span>
          <ArrowUpRight size={14} className="rf-ext-icon" />
        </a>

        <a
          href="https://xtronmap.kr"
          target="_blank"
          rel="noopener noreferrer"
          className="rf-action-item"
        >
          <MapPin size={16} color="var(--ci-primary)" className="rf-action-icon" />
          <span>전국 대리점 안내</span>
          <ArrowUpRight size={14} className="rf-ext-icon" />
        </a>

        {onOpenFeedback && (
          <button
            type="button"
            onClick={() => onOpenFeedback(guideContext || '')}
            className="rf-action-item"
          >
            <MessageSquarePlus size={16} color="var(--text-secondary)" className="rf-action-icon" />
            <span>가이드 개선 제안</span>
          </button>
        )}
      </div>
    </motion.div>
  );
}
