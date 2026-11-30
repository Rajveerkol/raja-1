import React, { useState } from 'react';
import { CloudDownload, Check, Star, ShieldCheck, Flame, HardDrive } from 'lucide-react';
import { AppItem } from '../types';

interface AppStoreCardProps {
  app: AppItem;
  rankNumber: number;
  onDownload: (e: React.MouseEvent, app: AppItem) => void;
}

export const AppStoreCard: React.FC<AppStoreCardProps> = ({ app, rankNumber, onDownload }) => {
  const [downloaded, setDownloaded] = useState(false);

  const rawText = (app.buttonText || 'Download').trim();
  const buttonLabel = rawText.replace(/\s*APK$/i, '').trim() || 'Download';

  const formatDownloads = (count: number) => {
    if (!count || count <= 0) return '500+';
    if (count >= 1000) return `${(count / 1000).toFixed(1).replace('.0', '')}K+`;
    return `${count}+`;
  };

  const handleAction = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDownload(e, app);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2000);
  };

  return (
    <article className="avz-card" onClick={handleAction}>
      {/* Top-Left Rank Circle Badge */}
      <div className="avz-card-rank" title={`Rank #${rankNumber}`}>
        {rankNumber}
      </div>

      {/* Left: Squircle Logo */}
      <div className="avz-card-icon-wrap">
        <img
          src={app.logo}
          alt={`${app.name} icon`}
          className="avz-card-icon"
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={(e) => {
            (e.target as HTMLImageElement).src = `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='22' fill='%232563eb'/><text x='50' y='58' font-size='32' font-weight='bold' fill='%23ffffff' text-anchor='middle'>${encodeURIComponent(app.name.slice(0, 2).toUpperCase())}</text></svg>`;
          }}
        />
      </div>

      {/* Middle: App Name & Compact Metadata (Strictly bounded to prevent overflow) */}
      <div className="avz-card-info">
        <h3 className="avz-card-title" title={app.name}>
          {app.name}
        </h3>

        <div className="avz-card-meta-row avz-meta-primary">
          <span className="avz-meta-star">
            <Star size={11} className="avz-star-filled" />
            <span>{app.rating.toFixed(1)}</span>
          </span>
          <span className="avz-meta-dot">•</span>
          <span className="avz-meta-verified">
            <ShieldCheck size={11} className="avz-verified-ico" />
            <span>{app.badge || 'Verified'}</span>
          </span>
        </div>

        <div className="avz-card-meta-row avz-meta-secondary">
          <span className="avz-meta-dl">
            <Flame size={11} className="avz-flame-ico" />
            <span>{formatDownloads(app.downloads)}</span>
          </span>
          <span className="avz-meta-dot">•</span>
          <span className="avz-meta-size">
            <HardDrive size={10} />
            <span>{app.size || '34 MB'}</span>
          </span>
        </div>
      </div>

      {/* Right: Crisp Action Button */}
      <div className="avz-card-action">
        <button
          type="button"
          className={`avz-btn-download ${downloaded ? 'downloaded' : ''}`}
          onClick={handleAction}
          aria-label={`Download ${app.name} APK`}
          title={`Download ${app.name} APK`}
        >
          {downloaded ? (
            <>
              <Check size={13} strokeWidth={2.5} />
              <span>Starting</span>
            </>
          ) : (
            <>
              <CloudDownload size={13} strokeWidth={2.4} />
              <span>{buttonLabel}</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
};
