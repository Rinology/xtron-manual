import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, CheckCircle2, ChevronDown, ChevronUp, AlertCircle } from 'lucide-react';

const CATEGORIES = [
  '내용 추가 요청',
  '설명 이해 어려움',
  '오류·오타 제보',
  '부품·호환 문의',
  '기타 의견',
];

const WIZARD_SESSION_KEY = 'xtron_wizard_session_v1';

function readWizardPathSummary() {
  try {
    const raw = sessionStorage.getItem(WIZARD_SESSION_KEY);
    if (!raw) return '';
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.decisionPath) && parsed.decisionPath.length > 0) {
      return parsed.decisionPath
        .map((step, idx) => `${idx + 1}) ${step.selectedLabel || step.nodeId}`)
        .join(' > ');
    }
  } catch {
    // sessionStorage 접근 불가 무시
  }
  return '';
}

function FeedbackModal({ isOpen, onClose, activePage, allGuideItems, faqItems }) {
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [modelName, setModelName] = useState('');
  const [submitterName, setSubmitterName] = useState('');
  const [submitterEmail, setSubmitterEmail] = useState('');
  const [submitterPhone, setSubmitterPhone] = useState('');
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [isConsentOpen, setIsConsentOpen] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedResult, setSubmittedResult] = useState(null);

  const pageContext = useMemo(() => {
    if (!activePage) return '홈 화면';
    if (activePage === 'troubleshooting-wizard') return 'Xenie 자가진단 마법사';
    if (activePage === 'parts-guide') return '부품별 가이드';
    if (activePage === 'faq') return '빠른 답변 (FAQ)';

    const matchedFaq = (faqItems || []).find(
      (f) => f.id && f.id.toLowerCase() === activePage.toLowerCase()
    );
    if (matchedFaq) {
      return `${matchedFaq.id} (${matchedFaq.question})`;
    }

    const matchedGuide = (allGuideItems || []).find((g) => g.id === activePage);
    if (matchedGuide) {
      return `${matchedGuide.id} (${matchedGuide.title.replace(/^ㄴ\s*/, '')})`;
    }

    return activePage;
  }, [activePage, allGuideItems, faqItems]);

  const hasContactInfo = Boolean(
    submitterName.trim() || submitterEmail.trim() || submitterPhone.trim()
  );

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const resetForm = () => {
    setCategory(CATEGORIES[0]);
    setTitle('');
    setContent('');
    setModelName('');
    setSubmitterName('');
    setSubmitterEmail('');
    setSubmitterPhone('');
    setPrivacyConsent(false);
    setIsConsentOpen(false);
    setHoneypot('');
    setErrorMsg('');
    setSubmittedResult(null);
  };

  const handleClose = () => {
    if (submittedResult) {
      resetForm();
    } else {
      setErrorMsg('');
    }
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!content.trim() || content.trim().length < 2) {
      setErrorMsg('의견 내용을 입력해 주세요.');
      return;
    }

    if (hasContactInfo && !privacyConsent) {
      setErrorMsg('이름·이메일·연락처를 입력하신 경우 개인정보 수집·이용 동의가 필요합니다.');
      setIsConsentOpen(true);
      return;
    }

    setIsSubmitting(true);
    try {
      const wizardPath = readWizardPathSummary();
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          title: title.trim(),
          content: content.trim(),
          modelName: modelName.trim(),
          pageContext,
          wizardPath,
          submitterName: submitterName.trim(),
          submitterEmail: submitterEmail.trim(),
          submitterPhone: submitterPhone.trim(),
          privacyConsent,
          _hp: honeypot,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) {
        setErrorMsg(data.error || '의견 접수에 실패했습니다. 잠시 후 다시 시도해 주세요.');
        return;
      }

      setSubmittedResult(data);
    } catch {
      setErrorMsg('네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputStyle = {
    width: '100%',
    padding: '0.68rem 0.85rem',
    borderRadius: 'var(--radius-sm, 8px)',
    border: '1px solid var(--surface-border)',
    background: 'var(--bg-color)',
    color: 'var(--text-primary)',
    fontSize: '0.9rem',
    outline: 'none',
    fontFamily: 'inherit',
  };

  const labelStyle = {
    display: 'block',
    fontSize: '0.82rem',
    fontWeight: 600,
    color: 'var(--text-primary)',
    marginBottom: '0.35rem',
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            backdropFilter: 'blur(3px)',
            zIndex: 2000,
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
              maxWidth: '540px',
              maxHeight: '90vh',
              overflowY: 'auto',
              background: '#ffffff',
              border: '1px solid var(--surface-border)',
              borderRadius: 'var(--radius-lg, 14px)',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.2)',
              padding: '1.5rem',
            }}
          >
            {/* Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: '1rem',
                paddingBottom: '1rem',
                marginBottom: '1.1rem',
                borderBottom: '1px solid var(--surface-border)',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  가이드 의견 보내기
                </h3>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  추가되면 좋을 내용, 이해하기 어려운 설명, 오타·오류를 자유롭게 남겨주세요.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="닫기"
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  padding: '0.25rem',
                  display: 'flex',
                }}
              >
                <X size={20} />
              </button>
            </div>

            {submittedResult ? (
              <div style={{ textAlign: 'center', padding: '1.5rem 0.5rem' }}>
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    margin: '0 auto 0.85rem',
                    borderRadius: '50%',
                    background: 'rgba(114, 191, 68, 0.14)',
                    color: '#3f7d1a',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <CheckCircle2 size={26} />
                </div>
                <h4 style={{ margin: '0 0 0.45rem', fontSize: '1.08rem', color: 'var(--text-primary)' }}>
                  의견이 정상적으로 접수되었습니다.
                </h4>
                <p style={{ margin: '0 0 1.25rem', fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                  소중한 의견 감사합니다. 담당자가 확인 후 가이드 업데이트에 반영하겠습니다.
                  <br />
                  접수 번호: <strong style={{ color: 'var(--ci-primary)' }}>{submittedResult.feedbackId}</strong>
                </p>
                <button
                  type="button"
                  onClick={handleClose}
                  style={{
                    padding: '0.68rem 1.5rem',
                    borderRadius: 'var(--radius-sm, 8px)',
                    border: 'none',
                    background: 'var(--ci-primary)',
                    color: '#ffffff',
                    fontSize: '0.9rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  닫기
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
                {/* Honeypot */}
                <input
                  type="text"
                  name="_hp"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  style={{ display: 'none' }}
                />

                {/* Current page context */}
                <div
                  style={{
                    padding: '0.55rem 0.75rem',
                    borderRadius: 'var(--radius-sm, 8px)',
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    fontSize: '0.78rem',
                    color: 'var(--text-secondary)',
                  }}
                >
                  현재 페이지 자동 첨부: <strong style={{ color: 'var(--text-primary)' }}>{pageContext}</strong>
                </div>

                {/* Category */}
                <div>
                  <label style={labelStyle} htmlFor="fb-category">
                    의견 유형 <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <select
                    id="fb-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    style={inputStyle}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Title */}
                <div>
                  <label style={labelStyle} htmlFor="fb-title">
                    제목 (선택)
                  </label>
                  <input
                    id="fb-title"
                    type="text"
                    placeholder="예: 브레이크 패드 교체 사진이 더 필요해요"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={150}
                    style={inputStyle}
                  />
                </div>

                {/* Content */}
                <div>
                  <label style={labelStyle} htmlFor="fb-content">
                    의견 내용 <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <textarea
                    id="fb-content"
                    required
                    rows={4}
                    placeholder="어떤 부분이 헷갈리거나 추가되었으면 하는지 편하게 적어주세요."
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    maxLength={3000}
                    style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.5 }}
                  />
                </div>

                {/* Model name */}
                <div>
                  <label style={labelStyle} htmlFor="fb-model">
                    보유 모델명 (선택)
                  </label>
                  <input
                    id="fb-model"
                    type="text"
                    placeholder="예: 엑스트론 프로 25년식"
                    value={modelName}
                    onChange={(e) => setModelName(e.target.value)}
                    maxLength={100}
                    style={inputStyle}
                  />
                </div>

                {/* Contact section */}
                <div
                  style={{
                    padding: '0.85rem',
                    borderRadius: 'var(--radius-sm, 8px)',
                    border: '1px solid #e2e8f0',
                    background: '#f8fafc',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.65rem',
                  }}
                >
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    회신 받을 연락처 (모두 선택 · 미입력 시 익명 접수)
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.6rem' }}>
                    <input
                      type="text"
                      placeholder="이름"
                      value={submitterName}
                      onChange={(e) => setSubmitterName(e.target.value)}
                      maxLength={80}
                      style={{ ...inputStyle, background: '#ffffff' }}
                    />
                    <input
                      type="email"
                      placeholder="이메일"
                      value={submitterEmail}
                      onChange={(e) => setSubmitterEmail(e.target.value)}
                      maxLength={120}
                      style={{ ...inputStyle, background: '#ffffff' }}
                    />
                    <input
                      type="tel"
                      placeholder="연락처"
                      value={submitterPhone}
                      onChange={(e) => setSubmitterPhone(e.target.value)}
                      maxLength={40}
                      style={{ ...inputStyle, background: '#ffffff' }}
                    />
                  </div>

                  {/* Privacy Consent */}
                  <div style={{ marginTop: '0.25rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.45rem',
                          fontSize: '0.8rem',
                          color: 'var(--text-primary)',
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={privacyConsent}
                          onChange={(e) => setPrivacyConsent(e.target.checked)}
                        />
                        <span>
                          개인정보 수집·이용 동의 (v1.0)
                          {hasContactInfo ? (
                            <strong style={{ color: '#dc2626', marginLeft: '0.25rem' }}>[필수]</strong>
                          ) : (
                            <span style={{ color: 'var(--text-secondary)', marginLeft: '0.25rem' }}>[선택]</span>
                          )}
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setIsConsentOpen((v) => !v)}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          color: 'var(--ci-primary)',
                          fontSize: '0.76rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.15rem',
                        }}
                      >
                        내용 보기
                        {isConsentOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>
                    </div>

                    {isConsentOpen && (
                      <div
                        style={{
                          marginTop: '0.5rem',
                          padding: '0.65rem 0.75rem',
                          borderRadius: '6px',
                          background: '#ffffff',
                          border: '1px solid #e2e8f0',
                          fontSize: '0.76rem',
                          color: 'var(--text-secondary)',
                          lineHeight: 1.55,
                        }}
                      >
                        <div><strong>수집 목적:</strong> 가이드 개선 의견 접수, 내용 확인 및 반영 결과 회신</div>
                        <div><strong>수집 항목:</strong> 이름, 이메일, 연락처(선택 입력 시)</div>
                        <div><strong>보유 기간:</strong> 의견 처리 완료 후 1년 또는 동의 철회 요청 시 즉시 파기</div>
                        <div style={{ marginTop: '0.25rem' }}>
                          동의를 거부할 수 있으며, 미동의 시에도 연락처 없이 익명으로 의견을 제출할 수 있습니다.
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {errorMsg && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      padding: '0.65rem 0.8rem',
                      borderRadius: '8px',
                      background: '#fef2f2',
                      border: '1px solid #fecaca',
                      color: '#b91c1c',
                      fontSize: '0.82rem',
                    }}
                  >
                    <AlertCircle size={16} style={{ flexShrink: 0 }} />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.25rem' }}>
                  <button
                    type="button"
                    onClick={handleClose}
                    style={{
                      padding: '0.65rem 1.1rem',
                      borderRadius: 'var(--radius-sm, 8px)',
                      border: '1px solid var(--surface-border)',
                      background: '#ffffff',
                      color: 'var(--text-secondary)',
                      fontSize: '0.88rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    style={{
                      padding: '0.65rem 1.25rem',
                      borderRadius: 'var(--radius-sm, 8px)',
                      border: 'none',
                      background: 'var(--ci-primary)',
                      color: '#ffffff',
                      fontSize: '0.88rem',
                      fontWeight: 600,
                      cursor: isSubmitting ? 'not-allowed' : 'pointer',
                      opacity: isSubmitting ? 0.7 : 1,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                    }}
                  >
                    <Send size={15} />
                    <span>{isSubmitting ? '전송 중...' : '의견 보내기'}</span>
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default React.memo(FeedbackModal);
