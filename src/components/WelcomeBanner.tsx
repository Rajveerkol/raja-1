import React from 'react';
import { Megaphone, ShieldCheck, Send, Sparkles, Zap } from 'lucide-react';
import { SiteSettings } from '../types';

interface WelcomeBannerProps {
  settings: SiteSettings;
  appCount: number;
}

export const WelcomeBanner: React.FC<WelcomeBannerProps> = ({ settings, appCount }) => {
  const siteName = settings.siteName || 'Appvizo';
  const telegramUrl = settings.telegramLink || 'https://t.me/appvizo_official';

  return (
    <section className="avz-welcome-banner" aria-label={`Welcome to ${siteName}`}>
      <div className="avz-banner-orb avz-orb-left" aria-hidden="true" />
      <div className="avz-banner-orb avz-orb-right" aria-hidden="true" />

      <div className="avz-banner-inner">
        <div className="avz-banner-side" aria-hidden="true">
          <Megaphone size={22} />
        </div>

        <div className="avz-banner-center">
          <div className="avz-banner-pill">
            <Sparkles size={12} className="avz-sparkle" />
            <span>Welcome to</span>
            <strong className="avz-banner-site-name">{siteName}</strong>
          </div>

          <h2 className="avz-banner-headline">
            Verified Android Apps &amp; Direct APK Hub
          </h2>

          <p className="avz-banner-subtext">
            {appCount > 0 ? `${appCount}+ ` : ''}Official apps scanned for malware • Instant direct Cloudflare edge downloads.
          </p>

          <div className="avz-banner-badges">
            <a
              href={telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="avz-banner-tg-btn"
            >
              <Send size={11} />
              <span>Join Telegram</span>
            </a>
            <span className="avz-banner-safe-pill">
              <ShieldCheck size={12} />
              <span>100% Safe &amp; Clean</span>
            </span>
            <span className="avz-banner-speed-pill">
              <Zap size={11} />
              <span>Zero Redirects</span>
            </span>
          </div>
        </div>

        <div className="avz-banner-side" aria-hidden="true">
          <ShieldCheck size={22} />
        </div>
      </div>
    </section>
  );
};
