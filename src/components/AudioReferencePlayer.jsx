import React, { useEffect, useId, useRef, useState } from 'react';
import { Play, Pause } from 'lucide-react';

const PLAY_EVENT = 'xtron-audio-play';

const formatTime = (sec) => {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};

export default function AudioReferencePlayer({ tracks = [], title = '소음 레퍼런스' }) {
  const playerId = useId();
  const audioRef = useRef(null);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [hasError, setHasError] = useState(false);

  const safeTracks = tracks.length > 0 ? tracks : [];
  const activeTrack = safeTracks[selectedIdx] || safeTracks[0];

  // Stop playback when another AudioReferencePlayer starts
  useEffect(() => {
    const handleOtherPlay = (e) => {
      if (e.detail !== playerId && audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
      }
    };
    window.addEventListener(PLAY_EVENT, handleOtherPlay);
    return () => window.removeEventListener(PLAY_EVENT, handleOtherPlay);
  }, [playerId]);

  // Reset audio element state when switching track
  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setHasError(false);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.load();
    }
  }, [selectedIdx, activeTrack?.src]);

  if (!activeTrack) return null;

  const togglePlay = async () => {
    const el = audioRef.current;
    if (!el) return;
    setHasError(false);
    if (el.paused) {
      window.dispatchEvent(new CustomEvent(PLAY_EVENT, { detail: playerId }));
      try {
        await el.play();
      } catch {
        setHasError(true);
      }
    } else {
      el.pause();
    }
  };

  const handleSeek = (e) => {
    const el = audioRef.current;
    if (!el || !duration) return;
    const next = Number(e.target.value);
    el.currentTime = next;
    setCurrentTime(next);
  };

  const useDropdown = safeTracks.length >= 5;

  return (
    <div className="ar-player">
      <div className="ar-header">
        <span className="ar-badge">소음 음원</span>
        <span className="ar-title">{activeTrack.label || title}</span>
      </div>

      {safeTracks.length > 1 && (
        useDropdown ? (
          <div className="ar-select-wrap">
            <select
              aria-label="소음 레퍼런스 선택"
              className="ar-select"
              value={selectedIdx}
              onChange={(e) => setSelectedIdx(Number(e.target.value))}
            >
              {safeTracks.map((track, idx) => (
                <option key={`${track.src}-${idx}`} value={idx}>
                  {track.label || `버전 ${idx + 1}`}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="ar-versions" role="tablist" aria-label="소음 버전 선택">
            {safeTracks.map((track, idx) => (
              <button
                key={`${track.src}-${idx}`}
                type="button"
                role="tab"
                aria-selected={selectedIdx === idx}
                onClick={() => setSelectedIdx(idx)}
                className={`ar-version-btn ${selectedIdx === idx ? 'ar-version-btn-active' : ''}`}
              >
                {track.label || `버전 ${idx + 1}`}
              </button>
            ))}
          </div>
        )
      )}

      <div className="ar-controls">
        <button
          type="button"
          onClick={togglePlay}
          className="ar-play-btn"
          aria-label={isPlaying ? '일시정지' : '재생'}
        >
          {isPlaying ? <Pause size={14} /> : <Play size={14} />}
        </button>

        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.1}
          value={Math.min(currentTime, duration || 0)}
          onChange={handleSeek}
          disabled={!duration}
          className="ar-progress"
          aria-label="재생 위치"
        />

        <span className="ar-time">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>
      </div>

      {hasError && (
        <div className="ar-error">음원을 불러올 수 없습니다. 파일 경로를 확인해 주세요.</div>
      )}

      <audio
        ref={audioRef}
        src={activeTrack.src}
        preload="none"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onError={() => {
          setIsPlaying(false);
          setHasError(true);
        }}
      />
    </div>
  );
}
