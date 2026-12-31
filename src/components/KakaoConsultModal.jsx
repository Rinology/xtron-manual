import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Copy, Check, ExternalLink, MessageCircle } from 'lucide-react';
import {
  KAKAO_CHAT_URL,
  resolveMenuLabel,
  readActiveWizardSession,
  readLastDiagnosis,
  buildKakaoConsultSummary,
  copyTextToClipboard,
} from '../utils/wizardSummary';

function KakaoConsultModal({ isOpen, onClose, activePage, allGuideItems, faqItems, guidesData }) {
  const [copyStatus, setCopyStatus] = useState('idle'); // 'idle' | 'copied' | 'fallback'

  const summary = useMemo(() => {
    if (!isOpen) return { text: '', hasWizardHistory: false };
    const menuLabel = resolveMenuLabel({ activePage, allGuideItems, faqItems, guidesData });
    return buildKakaoConsultSummary({
      menuLabel,
      wizardSession: readActiveWizardSession(),
      lastDiagnosis: readLastDiagnosis(),
    });
  }, [isOpen, activePage, allGuideItems, faqItems, guidesData]);

  useEffect(() => {
    if (isOpen) {
      setCopyStatus('idle');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const handleCopyAndOpen = async () => {
    const ok = await copyTextToClipboard(summary.text);
    setCopyStatus(ok ? 'copied' : 'fallback');
    if (ok) {
      window.open(KAKAO_CHAT_URL, '_blank', 'noopener,noreferrer');
    }
  };

  const handleDirectOpen = () => {
    window.open(KAKAO_CHAT_URL, '_blank', 'noopener,noreferrer');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            backdropFilter: 'blur(3px)',
            zIndex: 2100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '460px',
              maxHeight: '90vh',
              overflowY: 'auto',
              background: '#ffffff',
              border: '1px solid var(--surface-border)',
              borderRadius: 'var(--radius-lg, 14px)',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.2)',
              padding: '1.35rem',
            }}
          >
            {/* Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
                paddingBottom: '0.85rem',
                marginBottom: '0.9rem',
                borderBottom: '1px solid var(--surface-border)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <MessageCircle size={19} color="#eab308" />
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  공식 카카오톡 채널 상담
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="닫기"
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  padding: '0.2rem',
                  display: 'flex',
                }}
              >
                <X size={20} />
              </button>
            </div>

            <p style={{ margin: '0 0 0.85rem', fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              현재 보시던 메뉴 정보를 클립보드에 복사해 상담 채팅창에 바로 붙여넣을 수 있습니다.
              {summary.hasWizardHistory && ' 방금 진행한 스무고개 답변 내역도 함께 포함됩니다.'}
            </p>

            {/* Preview */}
            <div style={{ marginBottom: '0.9rem' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
                복사될 내용 미리보기
              </div>
              <pre
                style={{
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  maxHeight: '220px',
                  overflowY: 'auto',
                  background: 'var(--bg-color)',
                  border: '1px solid var(--surface-border)',
                  borderRadius: '8px',
                  padding: '0.75rem 0.85rem',
                  fontSize: '0.8rem',
                  lineHeight: 1.55,
                  color: 'var(--text-primary)',
                  fontFamily: 'inherit',
                  margin: 0,
                }}
              >
                {summary.text}
              </pre>
            </div>

            {/* Status banner */}
            {copyStatus === 'copied' && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.6rem',
                  flexWrap: 'wrap',
                  padding: '0.58rem 0.78rem',
                  borderRadius: '8px',
                  background: '#ecfdf5',
                  border: '1px solid #a7f3d0',
                  color: '#065f46',
                  fontSize: '0.8rem',
                  marginBottom: '0.9rem',
                  lineHeight: 1.45,
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Check size={14} />
                  클립보드에 복사되었습니다. 열린 카카오톡 채팅창에 붙여넣기 해주세요.
                </span>
                <a
                  href={KAKAO_CHAT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#047857', fontWeight: 600, textDecoration: 'underline', whiteSpace: 'nowrap' }}
                >
                  카카오톡 채널 다시 열기
                </a>
              </div>
            )}

            {copyStatus === 'fallback' && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.6rem',
                  flexWrap: 'wrap',
                  padding: '0.58rem 0.78rem',
                  borderRadius: '8px',
                  background: '#fef3c7',
                  border: '1px solid #fde68a',
                  color: '#92400e',
                  fontSize: '0.8rem',
                  marginBottom: '0.9rem',
                  lineHeight: 1.45,
                }}
              >
                <span>자동 복사가 제한된 환경입니다. 위 내용을 직접 복사한 뒤 카카오톡 채널을 열어주세요.</span>
                <a
                  href={KAKAO_CHAT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#92400e', fontWeight: 600, textDecoration: 'underline', whiteSpace: 'nowrap' }}
                >
                  카카오톡 채널 열기
                </a>
              </div>
            )}

            {/* Action buttons */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handleDirectOpen}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.6rem 1rem',
                  borderRadius: 'var(--radius-sm, 8px)',
                  border: '1px solid var(--surface-border)',
                  background: '#ffffff',
                  color: 'var(--text-secondary)',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <ExternalLink size={14} />
                그냥 바로 상담하기
              </button>
              <button
                type="button"
                onClick={handleCopyAndOpen}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.38rem',
                  padding: '0.6rem 1.15rem',
                  borderRadius: 'var(--radius-sm, 8px)',
                  border: 'none',
                  background: 'var(--ci-primary)',
                  color: '#ffffff',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <Copy size={14} />
                복사 후 상담 열기
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default React.memo(KakaoConsultModal);
