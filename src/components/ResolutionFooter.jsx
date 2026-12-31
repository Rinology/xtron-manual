import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { MessageCircle, MapPin, Store, Copy, Check, ChevronDown, ChevronUp, MessageSquarePlus } from 'lucide-react';
import {
  KAKAO_CHAT_URL,
  readLastDiagnosis,
  formatWizardSummary,
  copyTextToClipboard,
} from '../utils/wizardSummary';

/**
 * Shared Resolution Footer component for all guides.
 * If a recent wizard diagnosis exists in sessionStorage, displays a highlighted
 * one-click copy-and-consult banner above the 3 CTA cards.
 */
export default function ResolutionFooter({ activePage, onOpenFeedback, guideContext }) {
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
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      style={{ marginTop: '2.5rem' }}
    >
      {/* Divider */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ flex: 1, height: '1px', background: 'var(--surface-border)' }} />
        <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', whiteSpace: 'nowrap', fontWeight: 600 }}>
          스스로 해결이 어렵다면?
        </span>
        <div style={{ flex: 1, height: '1px', background: 'var(--surface-border)' }} />
      </div>

      {/* 최근 자가진단 내역이 있는 경우: 원클릭 상담 연동 카드 노출 */}
      {lastDiagnosis && summaryText && (
        <div
          style={{
            background: '#fffbeb',
            border: '1.5px solid #fde047',
            borderRadius: 'var(--radius-md)',
            padding: '1.15rem 1.25rem',
            marginBottom: '1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
          }}
        >
          <div>
            <strong style={{ display: 'block', color: '#3b1f00', fontSize: '0.96rem', marginBottom: '0.25rem' }}>
              방금 진행한 자가진단 내역으로 바로 상담하기
            </strong>
            <p style={{ margin: 0, fontSize: '0.83rem', color: '#713f12', lineHeight: 1.5 }}>
              진단한 증상을 다시 설명하지 않고 클립보드에 복사해 카카오톡 채팅창에 바로 붙여넣을 수 있습니다.
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', alignItems: 'center' }}>
            <button
              type="button"
              onClick={handleCopyAndOpenKakao}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                background: '#FEE500',
                color: '#191919',
                border: '1px solid rgba(0,0,0,0.08)',
                padding: '0.65rem 1.05rem',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.88rem',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: 'var(--shadow-sm)',
                transition: 'opacity 0.2s',
              }}
              onMouseEnter={e => { e.currentTarget.style.opacity = '0.9'; }}
              onMouseLeave={e => { e.currentTarget.style.opacity = '1'; }}
            >
              <MessageCircle size={16} />
              방금 진단한 내역 복사 후 카카오톡 상담하기
            </button>

            <button
              type="button"
              onClick={handleCopyOnly}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                background: isJustCopied ? '#ecfdf5' : '#ffffff',
                color: isJustCopied ? '#047857' : 'var(--text-secondary)',
                border: isJustCopied ? '1px solid #6ee7b7' : '1px solid var(--surface-border)',
                padding: '0.63rem 0.9rem',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.83rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
            >
              {isJustCopied ? <Check size={14} /> : <Copy size={14} />}
              {isJustCopied ? '복사됨' : '내역만 복사'}
            </button>

            <button
              type="button"
              onClick={() => setIsPreviewOpen((prev) => !prev)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.25rem',
                background: 'transparent',
                color: '#854d0e',
                border: 'none',
                padding: '0.45rem 0.35rem',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {isPreviewOpen ? '미리보기 숨기기' : '미리보기 보기'}
              {isPreviewOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>

          {copyNotice && (
            <div
              role="status"
              style={{
                padding: '0.6rem 0.85rem',
                borderRadius: 'var(--radius-sm, 8px)',
                background: copyFailed ? '#fef3c7' : '#eff6ff',
                border: copyFailed ? '1px solid #fcd34d' : '1px solid #bfdbfe',
                color: copyFailed ? '#92400e' : '#1e40af',
                fontSize: '0.8rem',
                lineHeight: 1.5,
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
              }}
            >
              <span>{copyNotice}</span>
              <a
                href={KAKAO_CHAT_URL}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  color: copyFailed ? '#92400e' : '#1d4ed8',
                  fontWeight: 700,
                  textDecoration: 'underline',
                  whiteSpace: 'nowrap',
                }}
              >
                카카오톡 채널 열기
              </a>
            </div>
          )}

          {isPreviewOpen && (
            <pre
              style={{
                margin: 0,
                padding: '0.8rem 0.95rem',
                borderRadius: 'var(--radius-sm, 8px)',
                border: '1px solid var(--surface-border)',
                background: '#ffffff',
                color: 'var(--text-primary)',
                fontSize: '0.78rem',
                lineHeight: 1.6,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                fontFamily: 'inherit',
              }}
            >
              {summaryText}
            </pre>
          )}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>

        {/* KakaoTalk */}
        <a
          href={KAKAO_CHAT_URL}
          target="_blank"
          rel="noopener noreferrer"
          style={{ textDecoration: 'none' }}
        >
          <div style={{
            background: '#FEE500',
            border: '1px solid rgba(0,0,0,0.08)',
            borderRadius: 'var(--radius-md)',
            padding: '1.25rem 1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            cursor: 'pointer',
            transition: 'opacity 0.2s',
          }}
          onMouseEnter={e => e.currentTarget.style.opacity = '0.85'}
          onMouseLeave={e => e.currentTarget.style.opacity = '1'}
          >
            <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(0,0,0,0.07)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <MessageCircle size={22} color="#3b1f00" />
            </div>
            <div>
              <strong style={{ display: 'block', color: '#3b1f00', fontSize: '0.95rem' }}>카카오톡 채널 상담</strong>
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'rgba(0,0,0,0.6)' }}>엑스트론 본사 공식 채널</p>
            </div>
          </div>
        </a>

        {/* Dealer Map */}
        <a
          href="https://xtronmap.kr"
          target="_blank"
          rel="noopener noreferrer"
          style={{ textDecoration: 'none' }}
        >
          <div style={{
            background: 'var(--surface-card)',
            border: '1px solid var(--surface-border)',
            borderRadius: 'var(--radius-md)',
            padding: '1.25rem 1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            cursor: 'pointer',
            transition: 'opacity 0.2s',
          }}
          onMouseEnter={e => e.currentTarget.style.opacity = '0.75'}
          onMouseLeave={e => e.currentTarget.style.opacity = '1'}
          >
            <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(59, 130, 246, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <MapPin size={22} color="#2563eb" />
            </div>
            <div>
              <strong style={{ display: 'block', color: 'var(--text-primary)', fontSize: '0.95rem' }}>전국 대리점 안내</strong>
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>지도에서 가까운 매장 찾기</p>
            </div>
          </div>
        </a>

        {/* Local Store */}
        <div style={{
          background: 'var(--surface-card)',
          border: '1px solid var(--surface-border)',
          borderRadius: 'var(--radius-md)',
          padding: '1.25rem 1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
        }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Store size={22} color="#059669" />
          </div>
          <div>
            <strong style={{ display: 'block', color: 'var(--text-primary)', fontSize: '0.95rem' }}>구매 매장 방문 수리</strong>
            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>구매하신 매장에서 점검·수리 권장</p>
          </div>
        </div>

      </div>

      {onOpenFeedback && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1rem' }}>
          <button
            type="button"
            onClick={() => onOpenFeedback(guideContext || '')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              background: '#ffffff',
              color: 'var(--text-secondary)',
              border: '1px solid var(--surface-border)',
              borderRadius: '999px',
              padding: '0.42rem 0.9rem',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.18s ease',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.color = 'var(--ci-primary)';
              e.currentTarget.style.borderColor = 'var(--ci-primary)';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.color = 'var(--text-secondary)';
              e.currentTarget.style.borderColor = 'var(--surface-border)';
            }}
          >
            <MessageSquarePlus size={14} />
            <span>이 가이드에 개선 의견 남기기</span>
          </button>
        </div>
      )}
    </motion.div>
  );
}
