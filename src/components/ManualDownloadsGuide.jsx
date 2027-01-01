import React, { useMemo, useState } from 'react';
import { sanitizeUrl } from '../utils/security';

const resolvePdfUrl = (href) => {
  const r2Url = import.meta.env.VITE_CDN_URL || 'https://cdn.xtron-guide.kr';
  const trimmed = String(href || '').trim();
  const full = trimmed.startsWith('http') ? trimmed : `${r2Url}/${trimmed.replace(/^\//, '')}`;
  return sanitizeUrl(full);
};

const parseDownloadsMarkdown = (md) => {
  const lines = (md || '').replace(/\r\n/g, '\n').split('\n');
  const introLines = [];
  const groups = [];
  let currentGroup = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('<!--')) continue;

    const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      currentGroup = { label: headingMatch[1].trim(), items: [] };
      groups.push(currentGroup);
      continue;
    }

    const linkMatch = line.match(/^\[([^\]]+)\]\(([^)]+\.pdf)\)$/i);
    if (linkMatch) {
      const text = linkMatch[1].trim();
      const href = linkMatch[2].trim();
      let title = text;
      let desc = '';
      if (text.includes('|')) {
        const parts = text.split('|');
        title = parts[0].trim();
        desc = parts.slice(1).join('|').trim();
      }
      if (!currentGroup) {
        currentGroup = { label: '최신 설명서', items: [] };
        groups.push(currentGroup);
      }
      currentGroup.items.push({ title, desc, href: resolvePdfUrl(href) });
      continue;
    }

    if (!currentGroup) {
      introLines.push(line.replace(/<br\s*\/?>/gi, '').trim());
    }
  }

  return {
    intro: introLines.join(' ').trim(),
    groups: groups.filter((g) => g.items.length > 0),
  };
};

export default function ManualDownloadsGuide({ markdown }) {
  const { intro, groups } = useMemo(() => parseDownloadsMarkdown(markdown), [markdown]);
  const latestGroup = groups[0] || null;
  const archiveItems = useMemo(
    () =>
      groups.slice(1).flatMap((g) =>
        g.items.map((item) => ({
          ...item,
          groupLabel: g.label,
          key: `${g.label}::${item.href}`,
        }))
      ),
    [groups]
  );

  const [selectedArchiveKey, setSelectedArchiveKey] = useState(archiveItems[0]?.key || '');
  const selectedArchive =
    archiveItems.find((item) => item.key === selectedArchiveKey) || archiveItems[0] || null;

  return (
    <div className="dl-guide">
      {intro && <p className="dl-intro">{intro}</p>}

      {latestGroup && (
        <section className="dl-section">
          <div className="dl-section-header">
            <span className="dl-section-title">{latestGroup.label}</span>
            <span className="dl-badge-latest">최신</span>
          </div>
          <div className="dl-list">
            {latestGroup.items.map((item) => (
              <a
                key={item.href}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                download
                className="dl-row"
              >
                <div className="dl-row-info">
                  <div className="dl-row-title-wrap">
                    <span className="dl-badge-pdf">PDF</span>
                    <span className="dl-row-title">{item.title}</span>
                  </div>
                  {item.desc && <div className="dl-row-desc">{item.desc}</div>}
                </div>
                <span className="dl-btn-download">다운로드 ↓</span>
              </a>
            ))}
          </div>
        </section>
      )}

      {archiveItems.length > 0 && (
        <section className="dl-archive">
          <div className="dl-archive-header">
            <span className="dl-archive-title">과거 설명서 다운로드</span>
            <span className="dl-archive-count">{archiveItems.length}개</span>
          </div>
          <div className="dl-archive-controls">
            <select
              aria-label="과거 설명서 선택"
              className="dl-select"
              value={selectedArchive?.key || ''}
              onChange={(e) => setSelectedArchiveKey(e.target.value)}
            >
              {archiveItems.map((item) => (
                <option key={item.key} value={item.key}>
                  [{item.groupLabel}] {item.title}
                </option>
              ))}
            </select>
            {selectedArchive && (
              <a
                href={selectedArchive.href}
                target="_blank"
                rel="noopener noreferrer"
                download
                className="dl-btn-download"
              >
                다운로드 ↓
              </a>
            )}
          </div>
          {selectedArchive?.desc && (
            <div className="dl-archive-meta">{selectedArchive.desc}</div>
          )}
        </section>
      )}
    </div>
  );
}
