import React, { useState } from 'react';
import { CloudDownload, Check, ShieldCheck, Crown, Star } from 'lucide-react';
import { AppItem } from '../types';

interface TopAppsPodiumProps {
  apps: AppItem[];
  onDownload: (e: React.MouseEvent, app: AppItem) => void;
}

interface PodiumEntry {
  app: AppItem;
  rank: 1 | 2 | 3;
}

export const TopAppsPodium: React.FC<TopAppsPodiumProps> = ({ apps, onDownload }) => {
  const [recentId, setRecentId] = useState<string | null>(null);

  if (!apps || apps.length < 3) return null;

  // Visual podium layout: #2 Left, #1 Crown Center, #3 Right
  const slots: PodiumEntry[] = [
    { app: apps[1], rank: 2 },
    { app: apps[0], rank: 1 },
    { app: apps[2], rank: 3 }
  ];

  const handleTap = (e: React.MouseEvent, app: AppItem) => {
    onDownload(e, app);
    setRecentId(app.id);
    setTimeout(() => setRecentId(null), 1800);
  };

  const formatDownloads = (count: number) => {
    if (!count || count < 1000) return `${count || 120}+ DL`;
    return `${(count / 1000).toFixed(1).replace('.0', '')}K+ DL`;
  };

  return (
    <section className="avz-podium-section" id="top-podium-section" aria-label="Top 3 Ranked Apps">
      <div className="avz-podium-grid">
        {slots.map(({ app, rank }) => {
          const isSuccess = recentId === app.id;
          return (
            <div
              key={app.id}
              className={`avz-podium-card avz-podium-rank-${rank}`}
              onClick={(e) => handleTap(e, app)}
            >
              {/* Bookmark Rank Ribbon */}
              <div className={`avz-podium-ribbon avz-ribbon-${rank}`} title={`Rank #${rank}`}>
                {rank === 1 && <Crown size={10} className="avz-crown-icon" />}
                <span>{rank}</span>
              </div>

              {/* App Icon */}
              <div className="avz-podium-icon-box">
                <img
                  src={app.logo}
                  alt={`${app.name} icon`}
                  className="avz-podium-icon"
                  loading="eager"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='22' fill='%232563eb'/><text x='50' y='58' font-size='32' font-weight='bold' fill='%23ffffff' text-anchor='middle'>${encodeURIComponent(app.name.slice(0, 2).toUpperCase())}</text></svg>`;
                  }}
                />
              </div>

              {/* App Name */}
              <h3 className="avz-podium-name" title={app.name}>{app.name}</h3>

              {/* Downloads / Size Chip */}
              <div className="avz-podium-stat-pill">
                <span>{formatDownloads(app.downloads)}</span>
                <span className="avz-podium-size-seg">
                  <span className="avz-stat-sep">•</span>
                  <span>{app.size || '34 MB'}</span>
                </span>
              </div>

              {/* Solid Gold Stars */}
              <div className="avz-podium-stars" aria-label={`${app.rating.toFixed(1)} rating`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} size={10} className="avz-star-filled" />
                ))}
              </div>

              {/* Verified Safe Row */}
              <div className="avz-podium-safe">
                <ShieldCheck size={11} className="avz-safe-check" />
                <span>{app.badge || 'Verified'}</span>
              </div>

              {/* Download Button */}
              <button
                type="button"
                className={`avz-podium-dl-btn ${isSuccess ? 'downloaded' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  handleTap(e, app);
                }}
                aria-label={`Download ${app.name} APK`}
              >
                {isSuccess ? (
                  <>
                    <Check size={12} />
                    <span>Starting</span>
                  </>
                ) : (
                  <>
                    <CloudDownload size={12} />
                    <span>Download</span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};
