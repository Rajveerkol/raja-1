import React from 'react';
import { Menu, Search, Send, Rocket } from 'lucide-react';
import { SiteSettings } from '../types';
import { LegalModalType } from './LegalModals';

interface SiteHeaderProps {
  settings: SiteSettings;
  onOpenDrawer: () => void;
  onSearchClick: () => void;
  onSelectSection: (section: 'top' | 'all' | 'popular') => void;
  onOpenLegal: (type: LegalModalType) => void;
}

export const SiteHeader: React.FC<SiteHeaderProps> = ({
  settings,
  onOpenDrawer,
  onSearchClick,
  onSelectSection,
  onOpenLegal
}) => {
  const siteName = settings.siteName || 'Appvizo';
  const telegramUrl = settings.telegramLink || 'https://t.me/appvizo_official';

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="avz-header">
      <div className="avz-header-inner">
        {/* Highlighted Brand */}
        <div
          className="avz-brand-wrap"
          onClick={scrollToTop}
          title={siteName}
        >
          <div className="avz-brand-emblem">
            <Rocket size={20} />
          </div>
          <div className="avz-brand-texts">
            <span className="avz-brand-title">
              {siteName.toLowerCase() === 'appvizo' ? (
                <>
                  <span>App</span>
                  <span className="avz-brand-accent">vizo</span>
                </>
              ) : (
                <span className="avz-brand-accent">{siteName}</span>
              )}
            </span>
            <span className="avz-brand-pill">VERIFIED STORE</span>
          </div>
        </div>

        {/* Desktop Nav Links */}
        <nav className="avz-desktop-nav" aria-label="Primary Navigation">
          <button type="button" className="avz-nav-link" onClick={scrollToTop}>
            Home
          </button>
          <button type="button" className="avz-nav-link" onClick={() => onSelectSection('top')}>
            Top Apps
          </button>
          <button type="button" className="avz-nav-link" onClick={() => onSelectSection('all')}>
            All Games
          </button>
          <button type="button" className="avz-nav-link" onClick={() => onOpenLegal('about')}>
            About
          </button>
          <button type="button" className="avz-nav-link" onClick={() => onOpenLegal('contact')}>
            Contact
          </button>
        </nav>

        {/* Right Actions */}
        <div className="avz-header-actions">
          <button
            type="button"
            className="avz-icon-btn"
            onClick={onSearchClick}
            title="Search Apps (/)"
            aria-label="Search apps"
          >
            <Search size={18} />
          </button>

          {telegramUrl && (
            <a
              href={telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="avz-telegram-chip"
              title="Join Official Telegram"
            >
              <Send size={13} />
              <span>Telegram</span>
            </a>
          )}

          <button
            type="button"
            className="avz-menu-btn"
            onClick={onOpenDrawer}
            title="Open Navigation Menu"
            aria-label="Open menu"
          >
            <Menu size={22} />
          </button>
        </div>
      </div>
    </header>
  );
};
