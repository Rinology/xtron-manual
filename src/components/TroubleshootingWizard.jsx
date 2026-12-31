import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronRight,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Sparkles,
  Lightbulb,
  Search,
  CheckCircle2,
  BookOpen,
  ExternalLink,
  MessageCircle,
  ListChecks,
  Copy,
  Check,
  MessageSquarePlus,
} from 'lucide-react';
import { useGuides } from '../context/GuideContext';
import {
  KAKAO_CHAT_URL,
  WIZARD_SESSION_KEY,
  formatWizardSummary,
  saveLastDiagnosis,
  clearLastDiagnosis,
  copyTextToClipboard,
} from '../utils/wizardSummary';

function readWizardSession() {
  try {
    const raw = sessionStorage.getItem(WIZARD_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.currentNode === 'string' && Array.isArray(parsed.decisionPath)) {
      return parsed;
    }
  } catch {
    // sessionStorage 접근 불가 환경 무시
  }
  return null;
}

function TroubleshootingWizard({ setActivePage, onOpenFeedback }) {
  const { wizardFlow, isWizardLoading, allGuideItems, faqItems } = useGuides();
  const initialSession = useMemo(() => readWizardSession(), []);

  const [currentNode, setCurrentNode] = useState(() => initialSession?.currentNode || 'start');
  const [decisionPath, setDecisionPath] = useState(() => initialSession?.decisionPath || []);
  const [searchQuery, setSearchQuery] = useState('');
  const [tickerIndex, setTickerIndex] = useState(0);
  const [isTickerHovered, setIsTickerHovered] = useState(false);
  const [isMobilePathOpen, setIsMobilePathOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() => (typeof window !== 'undefined' ? window.innerWidth >= 960 : true));
  const [copyNotice, setCopyNotice] = useState('');
  const [copyFailed, setCopyFailed] = useState(false);
  const [isJustCopied, setIsJustCopied] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  useEffect(() => {
    const handleResize = () => setIsDesktop(window.innerWidth >= 960);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // 시트 데이터 로드 후 캐시된 노드가 유효하지 않으면 start로 안전 복귀
  useEffect(() => {
    if (wizardFlow && currentNode && !wizardFlow[currentNode]) {
      setCurrentNode('start');
      setDecisionPath([]);
    }
  }, [wizardFlow, currentNode]);

  // 진행 상태 sessionStorage 임시 저장
  useEffect(() => {
    try {
      sessionStorage.setItem(
        WIZARD_SESSION_KEY,
        JSON.stringify({
          currentNode,
          decisionPath,
          updatedAt: Date.now(),
        })
      );
    } catch {
      // sessionStorage 용량 초과/차단 무시
    }
  }, [currentNode, decisionPath]);

  const resetWizard = useCallback(() => {
    setCurrentNode('start');
    setDecisionPath([]);
    setSearchQuery('');
    setTickerIndex(0);
    setCopyNotice('');
    setCopyFailed(false);
    setIsJustCopied(false);
    setIsPreviewOpen(false);
    try {
      sessionStorage.removeItem(WIZARD_SESSION_KEY);
    } catch {
      // 무시
    }
    clearLastDiagnosis();
  }, []);

  const currentData = wizardFlow ? wizardFlow[currentNode] : null;

  const handleOptionClick = (option) => {
    if (!option) return;
    if (option.result) {
      setActivePage(option.result);
    } else if (option.next) {
      const stepRecord = {
        nodeId: currentNode,
        question: currentNode === 'start' ? '차량 유형 선택' : (currentData?.question || currentNode),
        selectedLabel: option.displayLabel || option.label,
        nextNodeId: option.next,
      };
      setDecisionPath((prev) => [...prev, stepRecord]);
      setCurrentNode(option.next);
      setSearchQuery('');
    } else {
      setActivePage('not-found');
    }
  };

  const handleBack = () => {
    if (decisionPath.length > 0) {
      const prevStep = decisionPath[decisionPath.length - 1];
      setCurrentNode(prevStep.nodeId);
      setDecisionPath((prev) => prev.slice(0, -1));
      setSearchQuery('');
    }
  };

  const handleJumpToStep = (stepIndex) => {
    if (stepIndex < 0 || stepIndex >= decisionPath.length) return;
    const targetStep = decisionPath[stepIndex];
    setCurrentNode(targetStep.nodeId);
    setDecisionPath((prev) => prev.slice(0, stepIndex));
    setSearchQuery('');
  };

  // 롤링 티커용 중간 분기 증상 예시 추출 (start 및 cat_* 게이트가 아닌 실제 세부 질문으로 직통 진입)
  const rollingOptions = useMemo(() => {
    if (!wizardFlow) return [];
    const midCategoryIds = Object.keys(wizardFlow).filter(
      (id) => id.startsWith('cat_') && id !== 'cat_noise_check' && id !== 'cat_mechanical' && id !== 'cat_2w'
    );
    const buckets = midCategoryIds
      .map(id =>
        (wizardFlow[id]?.options || [])
          .filter(opt => opt.label && opt.label.trim() !== '' && opt.next && !opt.next.startsWith('cat_'))
          .map(opt => ({
            ...opt,
            displayLabel: opt.label.replace(/^(네|아니요)[,.]?\s*/i, '').trim()
          }))
      )
      .filter(list => list.length > 0);

    const interleaved = [];
    const maxLen = buckets.reduce((max, b) => Math.max(max, b.length), 0);
    for (let i = 0; i < maxLen; i++) {
      for (const bucket of buckets) {
        if (bucket[i]) interleaved.push(bucket[i]);
      }
    }

    if (interleaved.length > 0) return interleaved;
    return (wizardFlow.start?.options || []).filter(opt => opt.label && opt.label.trim() !== '');
  }, [wizardFlow]);

  // start 단계에서 자주 찾는 증상 롤링 타이머 (3.5초 주기)
  useEffect(() => {
    if (currentNode !== 'start' || rollingOptions.length <= 1 || isTickerHovered) {
      return;
    }
    const interval = setInterval(() => {
      setTickerIndex((prev) => (prev + 1) % rollingOptions.length);
    }, 3500);
    return () => clearInterval(interval);
  }, [currentNode, rollingOptions.length, isTickerHovered]);

  // OptionLabel이 비어 있고 NextNodeID도 없는 최종 진단 결과 노드 판별
  const rawOptions = currentData?.options || [];
  const validButtonOptions = rawOptions.filter(opt => opt.label && opt.label.trim() !== '');
  const resultOnlyOption = rawOptions.find(opt => (!opt.label || opt.label.trim() === '') && !opt.next);
  const isResultNode = currentNode !== 'start' && validButtonOptions.length === 0 && Boolean(resultOnlyOption);

  // 최종 결과 노드의 연결 문서 확인 (실제 가이드 또는 FAQ에 존재하는 ID인지 검증)
  const resultTargetId = isResultNode && resultOnlyOption?.result ? resultOnlyOption.result.trim() : '';
  const matchedGuide = resultTargetId && resultTargetId !== '결과생성대기중'
    ? (allGuideItems || []).find(g => g.id === resultTargetId)
    : null;
  const matchedFaq = resultTargetId && resultTargetId !== '결과생성대기중'
    ? (faqItems || []).find(f => f.id.toLowerCase() === resultTargetId.toLowerCase())
    : null;
  const hasValidResultLink = Boolean(matchedGuide || matchedFaq);
  const resultTitle = matchedGuide
    ? matchedGuide.title.replace(/^ㄴ\s*/, '')
    : (matchedFaq ? matchedFaq.question : '');

  // 노드가 바뀌면 복사 안내 상태 초기화
  useEffect(() => {
    setCopyNotice('');
    setCopyFailed(false);
    setIsJustCopied(false);
  }, [currentNode]);

  // 최종 진단 결과 도달 시 sessionStorage에 최근 진단 내역 저장 (상세 매뉴얼 하단 연동용)
  useEffect(() => {
    if (isResultNode && currentData?.question) {
      saveLastDiagnosis({
        nodeId: currentNode,
        decisionPath,
        diagnosisText: currentData.question,
        resultTargetId,
        resultTitle,
      });
    }
  }, [isResultNode, currentNode, decisionPath, currentData, resultTargetId, resultTitle]);

  // 카카오톡 CS 전달용 진단 요약 텍스트
  const wizardSummaryText = useMemo(() => {
    if (!isResultNode || !currentData?.question) return '';
    return formatWizardSummary({
      decisionPath,
      diagnosisText: currentData.question,
      fallbackTitle: resultTitle,
    });
  }, [isResultNode, decisionPath, currentData, resultTitle]);

  const handleCopyOnly = useCallback(async () => {
    if (!wizardSummaryText) return;
    const copied = await copyTextToClipboard(wizardSummaryText);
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
  }, [wizardSummaryText]);

  const handleCopyAndOpenKakao = useCallback(async () => {
    if (!wizardSummaryText) return;
    const copied = await copyTextToClipboard(wizardSummaryText);
    if (copied) {
      setCopyFailed(false);
      setCopyNotice('진단 내역이 복사되었습니다. 카카오톡 채팅창에 바로 붙여넣기 해주세요.');
    } else {
      setCopyFailed(true);
      setIsPreviewOpen(true);
      setCopyNotice('자동 복사가 제한된 환경입니다. 아래 미리보기 내용을 복사해 카카오톡에 붙여넣어 주세요.');
    }
    window.open(KAKAO_CHAT_URL, '_blank', 'noopener,noreferrer');
  }, [wizardSummaryText]);

  if (!wizardFlow || !currentData) {
    return (
      <div style={{ padding: '6rem 2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
        {isWizardLoading ? (
          <>
            <div style={{
              display: 'inline-block', width: '30px', height: '30px',
              border: '3px solid var(--surface-border)', borderTop: '3px solid var(--ci-primary)',
              borderRadius: '50%', animation: 'spin 1s linear infinite', marginBottom: '1rem'
            }} />
            <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
            <p>Xenie(자가진단 마법사)를 불러오고 있습니다...</p>
          </>
        ) : (
          <p>데이터를 불러올 수 없습니다...</p>
        )}
      </div>
    );
  }

  let displayOptions = validButtonOptions;
  if (currentNode === 'start' && searchQuery.trim() !== '') {
    const query = searchQuery.toLowerCase();
    displayOptions = displayOptions.filter(opt => 
      opt.label.toLowerCase().includes(query) || 
      (opt.keywords && opt.keywords.toLowerCase().includes(query))
    );
  }

  const currentRollingOption = rollingOptions.length > 0 
    ? rollingOptions[tickerIndex % rollingOptions.length] 
    : null;

  // 우측(모바일은 접이식) 실시간 진단 경로 패널 렌더링
  const renderPathPanel = () => (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid var(--surface-border)',
        borderRadius: 'var(--radius-lg, 14px)',
        padding: '1.1rem',
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          marginBottom: '0.85rem',
          paddingBottom: '0.75rem',
          borderBottom: '1px solid #f1f5f9',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <ListChecks size={16} color="var(--ci-primary)" />
          <span style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            내 진단 선택 내역
          </span>
          <span
            style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              padding: '0.15rem 0.5rem',
              borderRadius: '999px',
              background: 'var(--ci-primary-light)',
              color: 'var(--ci-primary)',
            }}
          >
            {decisionPath.length}단계 선택
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {/* 지나간 분기: 작고 컴팩트하게 표시 */}
          {decisionPath.map((step, idx) => (
            <button
              key={`${step.nodeId}-${idx}`}
              onClick={() => handleJumpToStep(idx)}
              title="클릭하면 이 질문 단계로 되돌아갑니다"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.18rem',
                width: '100%',
                textAlign: 'left',
                padding: '0.5rem 0.75rem',
                borderRadius: 'var(--radius-sm, 8px)',
                border: '1px solid #e2e8f0',
                background: '#f8fafc',
                opacity: 0.86,
                cursor: 'pointer',
                transition: 'all 0.15s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.opacity = '1';
                e.currentTarget.style.borderColor = 'var(--ci-primary)';
                e.currentTarget.style.background = 'var(--ci-primary-light)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.opacity = '0.86';
                e.currentTarget.style.borderColor = '#e2e8f0';
                e.currentTarget.style.background = '#f8fafc';
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.7rem', fontWeight: 600, color: '#64748b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {idx + 1}단계 · {step.question}
                </span>
                <span style={{ fontSize: '0.68rem', color: 'var(--ci-primary)', flexShrink: 0 }}>수정</span>
              </div>
              <div style={{ fontSize: '0.79rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                ↳ {step.selectedLabel}
              </div>
            </button>
          ))}

          {/* 현재 위치 분기: 볼록렌즈처럼 크고 또렷하게 강조 + 답변 미선택 시 빈 대기 박스 */}
          <div
            style={{
              padding: '0.95rem 1.05rem',
              borderRadius: 'var(--radius-md, 12px)',
              border: isResultNode ? '2px solid var(--ci-primary)' : '2px solid var(--ci-secondary)',
              background: '#ffffff',
              boxShadow: isResultNode
                ? '0 8px 20px rgba(47, 98, 134, 0.14)'
                : '0 8px 20px rgba(114, 191, 68, 0.15)',
              transform: 'scale(1.015)',
              transition: 'all 0.2s ease',
              marginTop: decisionPath.length > 0 ? '0.2rem' : 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.4rem' }}>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  padding: '0.15rem 0.5rem',
                  borderRadius: '999px',
                  background: isResultNode ? 'var(--ci-primary-light)' : 'rgba(114, 191, 68, 0.16)',
                  color: isResultNode ? 'var(--ci-primary)' : '#3f7d1a',
                }}
              >
                {isResultNode ? '최종 결과' : `현재 ${decisionPath.length + 1}단계`}
              </span>
            </div>

            <div style={{ fontSize: '0.94rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.45, marginBottom: '0.55rem' }}>
              {isResultNode
                ? '진단 결과가 표시되었습니다.'
                : (currentNode === 'start' ? '어떤 증상이 있으신가요?' : currentData.question)}
            </div>

            {!isResultNode && (
              <div
                style={{
                  padding: '0.5rem 0.7rem',
                  borderRadius: '8px',
                  border: '1.5px dashed #cbd5e1',
                  background: '#f8fafc',
                  fontSize: '0.78rem',
                  color: '#94a3b8',
                  fontWeight: 500,
                }}
              >
                답변 선택 대기 중... (좌측에서 선택해 주세요)
              </div>
            )}
          </div>
        </div>
    </div>
  );

  return (
    <div style={{ paddingBottom: '4rem', paddingTop: '1rem' }}>
      <div className="glass-panel guide-panel" style={{ maxWidth: isDesktop ? '1160px' : undefined }}>
        
        {/* 상단 타이틀 헤더 */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--surface-border)', paddingBottom: '1.5rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ background: 'var(--ci-primary-light)', color: 'var(--ci-primary)', padding: '0.75rem', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Sparkles size={24} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.8rem', margin: 0, fontWeight: 700, display: 'flex', alignItems: 'baseline', gap: '0.45rem', flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 800 }}>
                  <span className="xenie-gradient-text">Xenie</span>
                </span>
                <span style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--ci-primary)' }}>(자가진단 마법사)</span>
              </h2>
              <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                어떤 키워드로 검색할지 고민될 때, Xenie의 간단한 단계별 문답으로 증상에 꼭 맞는 해결책을 찾아보세요.
              </p>
            </div>
          </div>
        </div>

        {/* 모바일 환경: 접이식 내 진단 경로 바 */}
        {!isDesktop && decisionPath.length > 0 && (
          <div style={{ marginBottom: '1.25rem' }}>
            <button
              onClick={() => setIsMobilePathOpen((v) => !v)}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.75rem 1rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--surface-border)',
                background: '#f8fafc',
                color: 'var(--text-primary)',
                fontSize: '0.86rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                <ListChecks size={15} color="var(--ci-primary)" />
                내 진단 선택 내역 ({decisionPath.length}단계 선택됨)
              </span>
              {isMobilePathOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
            {isMobilePathOpen && (
              <div style={{ marginTop: '0.6rem' }}>
                {renderPathPanel()}
              </div>
            )}
          </div>
        )}

        {/* 본문 2단 레이아웃 (PC: 좌 질문 / 우 실시간 경로 패널) */}
        <div
          style={{
            display: isDesktop ? 'grid' : 'block',
            gridTemplateColumns: isDesktop ? 'minmax(0, 1.15fr) minmax(360px, 1fr)' : undefined,
            gap: '1.75rem',
            alignItems: 'start',
          }}
        >
          {/* 좌측: 질문 및 선택지 */}
          <div>
            <div style={{ padding: '0.5rem 0 1rem', minHeight: '40vh', display: 'flex', flexDirection: 'column' }}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentNode}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
                >
                  {currentNode !== 'start' && !isResultNode && (
                    <h3 style={{ fontSize: '1.5rem', color: 'var(--text-primary)', marginBottom: currentData.imageUrl ? '0.9rem' : '1.35rem', lineHeight: 1.4 }}>
                      {currentData.question}
                    </h3>
                  )}

                  {/* 질문 참고 이미지 (자가진단봇 I열 ImageURL) */}
                  {currentNode !== 'start' && !isResultNode && currentData.imageUrl && (
                    <div
                      style={{
                        marginBottom: '1.25rem',
                        background: '#ffffff',
                        border: '1px solid var(--surface-border)',
                        borderRadius: 'var(--radius-md)',
                        padding: '0.6rem',
                        display: 'flex',
                        justifyContent: 'center',
                        overflow: 'hidden',
                      }}
                    >
                      <img
                        src={currentData.imageUrl}
                        alt={currentData.question || '진단 참고 이미지'}
                        style={{
                          maxWidth: '100%',
                          maxHeight: '260px',
                          objectFit: 'contain',
                          borderRadius: '8px',
                          display: 'block',
                        }}
                        onError={(e) => {
                          e.currentTarget.parentElement.style.display = 'none';
                        }}
                      />
                    </div>
                  )}

                  {/* 최종 진단 결과 노드 */}
                  {isResultNode && (
                    <div style={{
                      background: 'var(--bg-color)',
                      border: '1.5px solid var(--ci-primary)',
                      borderRadius: 'var(--radius-lg)',
                      padding: '1.75rem',
                      boxShadow: 'var(--shadow-md)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '1.25rem'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--ci-primary)' }}>
                        <div style={{
                          background: 'var(--ci-primary-light)',
                          padding: '0.45rem',
                          borderRadius: '10px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          <CheckCircle2 size={20} />
                        </div>
                        <span style={{ fontSize: '0.95rem', fontWeight: 700, letterSpacing: '0.02em' }}>
                          진단 결과
                        </span>
                      </div>

                      <p style={{
                        fontSize: '1.12rem',
                        lineHeight: 1.7,
                        color: 'var(--text-primary)',
                        margin: 0,
                        fontWeight: 500,
                        whiteSpace: 'pre-line'
                      }}>
                        {currentData.question}
                      </p>

                      <div style={{
                        paddingTop: '1rem',
                        borderTop: '1px dashed var(--surface-border)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '0.75rem'
                      }}>
                        {hasValidResultLink ? (
                          <button
                            onClick={() => {
                              setActivePage(matchedFaq ? matchedFaq.id : matchedGuide.id);
                              window.scrollTo({ top: 0, behavior: 'instant' });
                            }}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.5rem',
                              background: 'var(--ci-primary)',
                              color: 'var(--ci-white)',
                              border: 'none',
                              padding: '0.75rem 1.25rem',
                              borderRadius: 'var(--radius-md)',
                              fontSize: '0.95rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              boxShadow: 'var(--shadow-sm)',
                              transition: 'opacity 0.2s'
                            }}
                            onMouseEnter={e => { e.currentTarget.style.opacity = '0.9'; }}
                            onMouseLeave={e => { e.currentTarget.style.opacity = '1'; }}
                          >
                            <BookOpen size={17} />
                            <span>
                              {matchedGuide
                                ? `상세 매뉴얼 보기: ${matchedGuide.title.replace(/^ㄴ\s*/, '')}`
                                : `관련 FAQ 보기: ${matchedFaq.question}`}
                            </span>
                            <ExternalLink size={15} />
                          </button>
                        ) : (
                          <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                            상세 안내 매뉴얼이 준비 중입니다. 아래 버튼으로 진단 내역을 보내주시면 빠르게 안내해 드립니다.
                          </span>
                        )}
                      </div>

                      {/* 모든 최종 진단 결과 카드 공통: 진단 내역 복사 후 카카오톡 CS 상담 연동 */}
                      <div style={{
                        paddingTop: '1rem',
                        borderTop: '1px solid var(--surface-border)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.75rem'
                      }}>
                        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                          여분 부품이 없거나 해결이 어려우신가요? 선택한 증상을 그대로 전달해 상담받을 수 있습니다.
                        </p>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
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
                              padding: '0.68rem 1.15rem',
                              borderRadius: 'var(--radius-md)',
                              fontSize: '0.9rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              boxShadow: 'var(--shadow-sm)',
                              transition: 'opacity 0.2s'
                            }}
                            onMouseEnter={e => { e.currentTarget.style.opacity = '0.9'; }}
                            onMouseLeave={e => { e.currentTarget.style.opacity = '1'; }}
                          >
                            <MessageCircle size={17} />
                            진단 내역 복사 후 카카오톡 상담하기
                          </button>

                          <button
                            type="button"
                            onClick={handleCopyOnly}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              background: isJustCopied ? '#ecfdf5' : '#ffffff',
                              color: isJustCopied ? '#047857' : 'var(--text-secondary)',
                              border: isJustCopied ? '1px solid #6ee7b7' : '1px solid var(--surface-border)',
                              padding: '0.66rem 0.95rem',
                              borderRadius: 'var(--radius-md)',
                              fontSize: '0.85rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              transition: 'all 0.2s'
                            }}
                          >
                            {isJustCopied ? <Check size={15} /> : <Copy size={15} />}
                            {isJustCopied ? '복사됨' : '내역만 복사'}
                          </button>

                          <button
                            type="button"
                            onClick={() => setIsPreviewOpen((prev) => !prev)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                              background: 'transparent',
                              color: 'var(--ci-primary)',
                              border: 'none',
                              padding: '0.5rem 0.35rem',
                              fontSize: '0.82rem',
                              fontWeight: 600,
                              cursor: 'pointer'
                            }}
                          >
                            {isPreviewOpen ? '미리보기 숨기기' : '복사될 내용 미리보기'}
                            {isPreviewOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                          </button>
                        </div>

                        {copyNotice && (
                          <div
                            role="status"
                            style={{
                              padding: '0.65rem 0.9rem',
                              borderRadius: 'var(--radius-sm, 8px)',
                              background: copyFailed ? '#fef3c7' : '#eff6ff',
                              border: copyFailed ? '1px solid #fcd34d' : '1px solid #bfdbfe',
                              color: copyFailed ? '#92400e' : '#1e40af',
                              fontSize: '0.82rem',
                              lineHeight: 1.5,
                              display: 'flex',
                              flexWrap: 'wrap',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '0.5rem'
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
                                whiteSpace: 'nowrap'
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
                              padding: '0.85rem 1rem',
                              borderRadius: 'var(--radius-sm, 8px)',
                              border: '1px solid var(--surface-border)',
                              background: '#f8fafc',
                              color: 'var(--text-primary)',
                              fontSize: '0.8rem',
                              lineHeight: 1.6,
                              whiteSpace: 'pre-wrap',
                              wordBreak: 'break-word',
                              fontFamily: 'inherit'
                            }}
                          >
                            {wizardSummaryText}
                          </pre>
                        )}
                      </div>
                    </div>
                  )}
                  
                  {currentNode === 'start' && (
                    <div style={{ marginBottom: '1.75rem' }}>
                      {/* 검색창 */}
                      <div style={{ position: 'relative', marginBottom: '1.25rem' }}>
                        <Search size={18} color="#94a3b8" style={{ position: 'absolute', left: '1.15rem', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                        <input 
                          type="text"
                          placeholder="증상이나 키워드를 입력하세요."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          style={{ 
                            width: '100%', 
                            padding: '0.95rem 1.15rem 0.95rem 2.85rem', 
                            borderRadius: 'var(--radius-md)', 
                            border: '1px solid #cbd5e1', 
                            fontSize: '0.96rem', 
                            outline: 'none',
                            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
                            background: 'var(--bg-color)',
                            transition: 'all 0.2s',
                            color: 'var(--text-primary)'
                          }}
                          onFocus={(e) => {
                            e.target.style.borderColor = 'rgba(47, 98, 134, 0.5)';
                            e.target.style.boxShadow = '0 0 0 3px rgba(47, 98, 134, 0.08), 0 4px 12px rgba(0, 0, 0, 0.05)';
                          }}
                          onBlur={(e) => {
                            e.target.style.borderColor = '#cbd5e1';
                            e.target.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.04)';
                          }}
                        />
                      </div>

                      {/* 자주 찾는 증상 타이틀 */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                        <div style={{ width: '4px', height: '15px', background: 'var(--ci-secondary)', borderRadius: '2px' }}></div>
                        <span style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                          자주 찾는 증상 예시
                        </span>
                      </div>

                      {/* 검색어 없을 때: 1줄 롤링 증상 티커 */}
                      {!searchQuery.trim() && currentRollingOption && (
                        <div>
                          <div
                            onMouseEnter={() => setIsTickerHovered(true)}
                            onMouseLeave={() => setIsTickerHovered(false)}
                            onClick={() => handleOptionClick(currentRollingOption)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.75rem',
                              padding: '1rem 1.25rem',
                              borderRadius: 'var(--radius-md)',
                              background: 'var(--surface-color)',
                              border: '1px solid var(--surface-border)',
                              cursor: 'pointer',
                              transition: 'all 0.2s',
                              boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                              userSelect: 'none'
                            }}
                            onMouseEnterCapture={(e) => {
                              e.currentTarget.style.background = 'var(--ci-primary-light)';
                              e.currentTarget.style.borderColor = 'rgba(47, 98, 134, 0.3)';
                              e.currentTarget.style.transform = 'translateY(-1px)';
                              e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                            }}
                            onMouseLeaveCapture={(e) => {
                              e.currentTarget.style.background = 'var(--surface-color)';
                              e.currentTarget.style.borderColor = 'var(--surface-border)';
                              e.currentTarget.style.transform = 'translateY(0)';
                              e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.03)';
                            }}
                          >
                            <Lightbulb size={18} color="var(--ci-secondary)" style={{ flexShrink: 0 }} />
                            
                            <div style={{ flex: 1, minWidth: 0, height: '1.5rem', position: 'relative', overflow: 'hidden' }}>
                              <AnimatePresence mode="wait">
                                <motion.div
                                  key={`${currentRollingOption.label}-${tickerIndex}`}
                                  initial={{ opacity: 0, y: 12 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, y: -12 }}
                                  transition={{ duration: 0.28, ease: 'easeOut' }}
                                  style={{
                                    position: 'absolute',
                                    inset: 0,
                                    display: 'flex',
                                    alignItems: 'center'
                                  }}
                                >
                                  <span style={{
                                    fontSize: '0.98rem',
                                    fontWeight: 600,
                                    color: 'var(--text-primary)',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    width: '100%'
                                  }}>
                                    {currentRollingOption.displayLabel || currentRollingOption.label}
                                  </span>
                                </motion.div>
                              </AnimatePresence>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--ci-primary)', fontSize: '0.85rem', fontWeight: 600, flexShrink: 0 }}>
                              <span>진단 시작</span>
                              <ChevronRight size={16} />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  
                  {/* 일반 선택지 리스트 표시 */}
                  {!isResultNode && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                      {displayOptions.length > 0 ? displayOptions.map((option, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleOptionClick(option)}
                          style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            padding: '1.1rem 1.35rem', borderRadius: 'var(--radius-md)',
                            border: '1px solid var(--surface-border)',
                            background: 'var(--bg-color)', cursor: 'pointer',
                            textAlign: 'left', fontSize: '0.98rem', color: 'var(--text-secondary)',
                            transition: 'all 0.2s', boxShadow: 'var(--shadow-sm)'
                          }}
                          onMouseEnter={e => {
                            e.currentTarget.style.borderColor = 'var(--ci-primary)';
                            e.currentTarget.style.color = 'var(--ci-primary)';
                            e.currentTarget.style.transform = 'translateY(-2px)';
                            e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                            e.currentTarget.style.background = 'var(--ci-primary-light)';
                          }}
                          onMouseLeave={e => {
                            e.currentTarget.style.borderColor = 'var(--surface-border)';
                            e.currentTarget.style.color = 'var(--text-secondary)';
                            e.currentTarget.style.transform = 'translateY(0)';
                            e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                            e.currentTarget.style.background = 'var(--bg-color)';
                          }}
                        >
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontWeight: 500 }}>
                            {option.imageUrl && option.imageUrl !== currentData.imageUrl && (
                              <img
                                src={option.imageUrl}
                                alt={option.label}
                                style={{
                                  width: '48px',
                                  height: '48px',
                                  objectFit: 'cover',
                                  borderRadius: '8px',
                                  border: '1px solid var(--surface-border)',
                                  flexShrink: 0,
                                }}
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                            )}
                            <span>{option.label}</span>
                          </span>
                          <ChevronRight size={18} style={{ flexShrink: 0, marginLeft: '0.5rem' }} />
                        </button>
                      )) : (
                        <div style={{ padding: '3.5rem 2rem', textAlign: 'center', color: 'var(--text-secondary)', background: 'var(--bg-color)', borderRadius: 'var(--radius-md)', border: '1px dashed var(--surface-border)' }}>
                          <p style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>일치하는 증상이 없습니다 😢</p>
                          <p style={{ fontSize: '0.88rem' }}>다른 키워드로 검색하시거나 상단 또는 사이드바 하단의 퀵메뉴를 통해 문의해 주세요.</p>
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Footer Navigation */}
            {decisionPath.length > 0 ? (
              <div className="nav-buttons-container" style={{ display: 'flex', gap: '0.75rem', alignItems: 'stretch', justifyContent: 'flex-start', flexWrap: 'wrap' }}>
                <button 
                  onClick={handleBack}
                  className="nav-btn nav-btn-left"
                  style={{ flex: 1, maxWidth: '180px', background: 'var(--bg-color)', border: '1px solid var(--surface-border)', padding: '0.8rem', borderRadius: 'var(--radius-md)', justifyContent: 'center' }}
                >
                  <RotateCcw size={18} /> 이전
                </button>
                <button 
                  onClick={resetWizard}
                  className="nav-btn nav-btn-left"
                  style={{ flex: 1, maxWidth: '180px', background: 'var(--ci-primary-light)', border: '1px solid var(--ci-primary-light)', color: 'var(--ci-primary)', padding: '0.8rem', borderRadius: 'var(--radius-md)', justifyContent: 'center' }}
                >
                  다시 시작
                </button>
                {onOpenFeedback && (
                  <button
                    type="button"
                    onClick={() => onOpenFeedback('Xenie 자가진단 마법사')}
                    className="nav-btn nav-btn-left"
                    style={{ flex: 1, maxWidth: '180px', background: '#ffffff', border: '1px solid var(--surface-border)', color: 'var(--text-secondary)', padding: '0.8rem', borderRadius: 'var(--radius-md)', justifyContent: 'center', gap: '0.4rem', whiteSpace: 'nowrap' }}
                  >
                    <MessageSquarePlus size={16} /> 개선 제안
                  </button>
                )}
              </div>
            ) : (
              onOpenFeedback && (
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => onOpenFeedback('Xenie 자가진단 마법사')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      background: '#ffffff',
                      border: '1px solid var(--surface-border)',
                      color: 'var(--text-secondary)',
                      padding: '0.42rem 0.85rem',
                      borderRadius: '999px',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <MessageSquarePlus size={14} /> 개선 제안
                  </button>
                </div>
              )
            )}
          </div>

          {/* 우측: 실시간 진단 경로 패널 (PC 고정 노출) */}
          {isDesktop && (
            <div style={{ position: 'sticky', top: '84px' }}>
              {renderPathPanel()}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default React.memo(TroubleshootingWizard);
