import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, CheckCircle2, AlertCircle, ImagePlus, Loader2 } from 'lucide-react';
import { KAKAO_CHAT_URL } from '../utils/wizardSummary';

const CATEGORIES = [
  '내용 추가 요청',
  '설명 이해 어려움',
  '오류·오타 제보',
  '부품·호환 정보 추가',
  '기타 의견',
];

const MAX_IMAGES = 2;
const MAX_ORIGINAL_BYTES = 3 * 1024 * 1024; // 3MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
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

function compressFeedbackImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const MAX_WIDTH = 800;
      let width = img.width;
      let height = img.height;

      if (width > MAX_WIDTH) {
        height = Math.floor(height * (MAX_WIDTH / width));
        width = MAX_WIDTH;
      }

      canvas.width = width;
      canvas.height = height;

      // 투명 PNG 배경을 흰색으로 채움 (warranty 프로젝트 방식 동일)
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
      const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      resolve({
        previewUrl: dataUrl,
        data: base64Data,
        mimeType: 'image/jpeg',
        name: file.name || 'photo.jpg',
      });
    };
    img.onerror = () => reject(new Error('이미지 처리에 실패했습니다.'));

    const reader = new FileReader();
    reader.onload = (e) => {
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error('파일을 읽지 못했습니다.'));
    reader.readAsDataURL(file);
  });
}

function FeedbackModal({ isOpen, onClose, activePage, initialContext, allGuideItems, faqItems, onOpenKakaoConsult }) {
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [content, setContent] = useState('');
  const [modelName, setModelName] = useState('');
  const [images, setImages] = useState([]);
  const [honeypot, setHoneypot] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isProcessingImages, setIsProcessingImages] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedResult, setSubmittedResult] = useState(null);
  const fileInputRef = useRef(null);

  const pageContext = useMemo(() => {
    if (initialContext && initialContext.trim()) {
      return initialContext.trim();
    }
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
  }, [initialContext, activePage, allGuideItems, faqItems]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  });

  useEffect(() => {
    if (!isSubmitting) return;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isSubmitting]);

  const resetForm = () => {
    setCategory(CATEGORIES[0]);
    setContent('');
    setModelName('');
    setImages([]);
    setHoneypot('');
    setErrorMsg('');
    setSubmittedResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClose = () => {
    if (isSubmitting) return;
    if (submittedResult) {
      resetForm();
    } else {
      setErrorMsg('');
    }
    onClose();
  };

  const handleAddImages = async (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length === 0) return;

    setErrorMsg('');
    const remaining = MAX_IMAGES - images.length;
    if (remaining <= 0) {
      setErrorMsg(`사진은 최대 ${MAX_IMAGES}장까지 첨부할 수 있습니다.`);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const targetFiles = selectedFiles.slice(0, remaining);
    setIsProcessingImages(true);

    try {
      const processed = [];
      for (const file of targetFiles) {
        if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
          setErrorMsg('JPG, PNG, WEBP 이미지 파일만 첨부할 수 있습니다.');
          continue;
        }
        if (file.size > MAX_ORIGINAL_BYTES) {
          setErrorMsg('사진 용량은 장당 3MB 이하만 첨부할 수 있습니다.');
          continue;
        }
        const compressed = await compressFeedbackImage(file);
        processed.push(compressed);
      }

      if (processed.length > 0) {
        setImages((prev) => [...prev, ...processed].slice(0, MAX_IMAGES));
      }
      if (selectedFiles.length > remaining) {
        setErrorMsg(`사진은 최대 ${MAX_IMAGES}장까지만 첨부됩니다.`);
      }
    } catch {
      setErrorMsg('사진을 처리하는 중 오류가 발생했습니다. 다시 시도해 주세요.');
    } finally {
      setIsProcessingImages(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveImage = (index) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!content.trim() || content.trim().length < 2) {
      setErrorMsg('의견 내용을 입력해 주세요.');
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
          content: content.trim(),
          modelName: modelName.trim(),
          pageContext,
          wizardPath,
          images: images.map((img) => ({
            mimeType: img.mimeType,
            data: img.data,
          })),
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
              position: 'relative',
              width: '100%',
              maxWidth: '500px',
              maxHeight: '90vh',
              overflowY: 'auto',
              background: '#ffffff',
              border: '1px solid var(--surface-border)',
              borderRadius: 'var(--radius-lg, 14px)',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.2)',
              padding: '1.4rem',
            }}
          >
            {/* 전송 중 오버레이 */}
            <AnimatePresence>
              {isSubmitting && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 20,
                    background: 'rgba(255, 255, 255, 0.94)',
                    backdropFilter: 'blur(2px)',
                    borderRadius: 'inherit',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '2rem 1.5rem',
                    textAlign: 'center',
                  }}
                >
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 0.9, ease: 'linear' }}
                    style={{ display: 'flex', marginBottom: '0.85rem' }}
                  >
                    <Loader2 size={34} color="var(--ci-primary)" />
                  </motion.div>
                  <div style={{ fontSize: '0.98rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {images.length > 0
                      ? '사진과 함께 의견을 전송하고 있습니다...'
                      : '의견을 전송하고 있습니다...'}
                  </div>
                  <div
                    style={{
                      width: '200px',
                      height: '5px',
                      borderRadius: '999px',
                      background: 'var(--surface-border)',
                      overflow: 'hidden',
                      position: 'relative',
                      margin: '0.85rem 0',
                    }}
                  >
                    <motion.div
                      initial={{ x: '-100%' }}
                      animate={{ x: '250%' }}
                      transition={{ repeat: Infinity, duration: 1.25, ease: 'easeInOut' }}
                      style={{
                        width: '42%',
                        height: '100%',
                        borderRadius: '999px',
                        background: 'var(--ci-primary)',
                      }}
                    />
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    <div>
                      {images.length > 0 ? '약 2~5초 정도 소요됩니다.' : '약 2~3초 정도 소요됩니다.'}
                    </div>
                    <div>완료될 때까지 창을 닫지 마세요.</div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: '1rem',
                paddingBottom: '0.9rem',
                marginBottom: '1rem',
                borderBottom: '1px solid var(--surface-border)',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  가이드 개선 제안
                </h3>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  추가되면 좋을 내용, 이해하기 어려운 설명, 오타·오류를 자유롭게 남겨주세요.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                disabled={isSubmitting}
                aria-label="닫기"
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--text-secondary)',
                  cursor: isSubmitting ? 'not-allowed' : 'pointer',
                  opacity: isSubmitting ? 0.35 : 1,
                  padding: '0.2rem',
                  display: 'flex',
                }}
              >
                <X size={20} />
              </button>
            </div>

            {submittedResult ? (
              <div style={{ textAlign: 'center', padding: '1.5rem 0.5rem' }}>
                <CheckCircle2 size={40} color="var(--ci-secondary, #059669)" style={{ marginBottom: '0.75rem' }} />
                <h4 style={{ margin: '0 0 0.4rem', fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  의견이 접수되었습니다
                </h4>
                <p style={{ margin: '0 0 1.25rem', fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  소중한 의견 감사합니다. 매뉴얼 개선에 참고하겠습니다.
                </p>
                <div>
                  <button
                    type="button"
                    onClick={handleClose}
                    style={{
                      padding: '0.62rem 1.4rem',
                      borderRadius: 'var(--radius-sm, 8px)',
                      border: 'none',
                      background: 'var(--ci-primary)',
                      color: '#ffffff',
                      fontSize: '0.88rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    닫기
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                {/* 스팸 방지 허니팟 */}
                <input
                  type="text"
                  name="_hp"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  style={{ display: 'none' }}
                />

                {/* 접수 위치 배지 */}
                <div
                  style={{
                    fontSize: '0.78rem',
                    color: 'var(--text-secondary)',
                    background: 'var(--bg-color)',
                    border: '1px solid var(--surface-border)',
                    borderRadius: '6px',
                    padding: '0.42rem 0.7rem',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  <strong style={{ color: 'var(--text-primary)', marginRight: '0.35rem' }}>접수 위치</strong>
                  {pageContext}
                </div>

                {/* 의견 유형 */}
                <div>
                  <label style={labelStyle}>의견 유형 *</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                    {CATEGORIES.map((item) => {
                      const active = category === item;
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setCategory(item)}
                          style={{
                            padding: '0.4rem 0.72rem',
                            borderRadius: '999px',
                            border: active ? '1px solid var(--ci-primary)' : '1px solid var(--surface-border)',
                            background: active ? 'var(--ci-primary)' : '#ffffff',
                            color: active ? '#ffffff' : 'var(--text-secondary)',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          {item}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 모델명 */}
                <div>
                  <label htmlFor="fb-model" style={labelStyle}>모델명 (선택)</label>
                  <input
                    id="fb-model"
                    type="text"
                    value={modelName}
                    onChange={(e) => setModelName(e.target.value)}
                    placeholder="예: XTRON PRO"
                    maxLength={100}
                    style={inputStyle}
                  />
                </div>

                {/* 의견 내용 */}
                <div>
                  <label htmlFor="fb-content" style={labelStyle}>의견 내용 *</label>
                  <textarea
                    id="fb-content"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="불편했거나 보완이 필요한 내용을 간단히 적어주세요."
                    rows={4}
                    maxLength={3000}
                    style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.55 }}
                    required
                  />
                </div>

                {/* 참고 사진 (선택, 최대 2장) */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                    <label style={{ ...labelStyle, marginBottom: 0 }}>
                      참고 사진 (선택, 최대 {MAX_IMAGES}장)
                    </label>
                    <button
                      type="button"
                      disabled={images.length >= MAX_IMAGES || isProcessingImages}
                      onClick={() => fileInputRef.current?.click()}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        padding: '0.32rem 0.65rem',
                        borderRadius: '6px',
                        border: '1px solid var(--surface-border)',
                        background: '#ffffff',
                        color: images.length >= MAX_IMAGES ? 'var(--text-secondary)' : 'var(--ci-primary)',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        cursor: images.length >= MAX_IMAGES || isProcessingImages ? 'not-allowed' : 'pointer',
                        opacity: images.length >= MAX_IMAGES ? 0.55 : 1,
                      }}
                    >
                      <ImagePlus size={14} />
                      <span>{isProcessingImages ? '압축 중...' : `사진 추가 (${images.length}/${MAX_IMAGES})`}</span>
                    </button>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handleAddImages}
                    style={{ display: 'none' }}
                  />

                  {images.length > 0 && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.5rem', marginBottom: '0.35rem' }}>
                      {images.map((img, idx) => (
                        <div
                          key={`${img.name}-${idx}`}
                          style={{
                            position: 'relative',
                            borderRadius: '8px',
                            overflow: 'hidden',
                            border: '1px solid var(--surface-border)',
                            background: 'var(--bg-color)',
                            aspectRatio: '4 / 3',
                          }}
                        >
                          <img
                            src={img.previewUrl}
                            alt={`첨부 사진 ${idx + 1}`}
                            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(idx)}
                            aria-label={`첨부 사진 ${idx + 1} 삭제`}
                            style={{
                              position: 'absolute',
                              top: '0.35rem',
                              right: '0.35rem',
                              width: '24px',
                              height: '24px',
                              borderRadius: '999px',
                              border: 'none',
                              background: 'rgba(15, 23, 42, 0.72)',
                              color: '#ffffff',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                            }}
                          >
                            <X size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <p style={{ margin: 0, fontSize: '0.73rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                    JPG, PNG, WEBP (장당 3MB 이하, 자동 압축) · 개인정보가 노출되지 않게 촬영해 주세요.
                  </p>
                </div>

                {/* 하단 1줄 안내 */}
                <div
                  style={{
                    fontSize: '0.76rem',
                    color: 'var(--text-secondary)',
                    background: 'var(--bg-color)',
                    borderLeft: '2px solid var(--ci-primary)',
                    padding: '0.48rem 0.75rem',
                    borderRadius: '0 4px 4px 0',
                    lineHeight: 1.45,
                  }}
                >
                  개별 회신은 제공되지 않습니다. 1:1 답변·A/S 상담은{' '}
                  <a
                    href={KAKAO_CHAT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={onOpenKakaoConsult ? (e) => { e.preventDefault(); handleClose(); onOpenKakaoConsult(); } : undefined}
                    style={{ color: 'var(--ci-primary)', fontWeight: 600, textDecoration: 'underline' }}
                  >
                    공식 카카오톡 채널 상담
                  </a>
                  을 이용해 주세요.
                </div>

                {errorMsg && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      padding: '0.6rem 0.78rem',
                      borderRadius: '8px',
                      background: '#fef2f2',
                      border: '1px solid #fecaca',
                      color: '#b91c1c',
                      fontSize: '0.82rem',
                    }}
                  >
                    <AlertCircle size={15} style={{ flexShrink: 0 }} />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.55rem', marginTop: '0.15rem' }}>
                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={isSubmitting}
                    style={{
                      padding: '0.62rem 1.05rem',
                      borderRadius: 'var(--radius-sm, 8px)',
                      border: '1px solid var(--surface-border)',
                      background: '#ffffff',
                      color: 'var(--text-secondary)',
                      fontSize: '0.86rem',
                      fontWeight: 600,
                      cursor: isSubmitting ? 'not-allowed' : 'pointer',
                      opacity: isSubmitting ? 0.5 : 1,
                    }}
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || isProcessingImages}
                    style={{
                      padding: '0.62rem 1.2rem',
                      borderRadius: 'var(--radius-sm, 8px)',
                      border: 'none',
                      background: 'var(--ci-primary)',
                      color: '#ffffff',
                      fontSize: '0.86rem',
                      fontWeight: 600,
                      cursor: isSubmitting || isProcessingImages ? 'not-allowed' : 'pointer',
                      opacity: isSubmitting || isProcessingImages ? 0.7 : 1,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.38rem',
                    }}
                  >
                    <Send size={14} />
                    <span>{isSubmitting ? '전송 중...' : '개선 제안'}</span>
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
