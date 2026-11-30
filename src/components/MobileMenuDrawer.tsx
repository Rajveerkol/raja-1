import React from 'react';
import {
  X, Home, Award, LayoutGrid, TrendingUp, Info,
  Shield, FileText, Mail, Send, Lock, ShieldCheck, Rocket
} from 'lucide-react';
import { SiteSettings } from '../types';
import { LegalModalType } from './LegalModals';

interface MobileMenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  settings: SiteSettings;
  onSelectSection: (section: 'top' | 'all' | 'popular') => void;
  onOpenLegal: (type: LegalModalType) => void;
  onNavigateAdmin: () => void;
}

export const MobileMenuDrawer: React.FC<MobileMenuDrawerProps> = ({
  isOpen,
  onClose,
  settings,
  onSelectSection,
  onOpenLegal,
  onNavigateAdmin
}) => {
  if (!isOpen) return null;

  const siteName = settings.siteName || 'Appvizo';
  const telegramUrl = settings.telegramLink || 'https://t.me/appvizo_official';

  const handleNav = (section: 'top' | 'all' | 'popular') => {
    onClose();
    onSelectSection(section);
  };

  const handleLegal = (type: LegalModalType) => {
    onClose();
    onOpenLegal(type);
  };

  return (
    <div className="avz-drawer-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="avz-drawer-sheet" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="avz-drawer-header">
          <div className="avz-drawer-brand">
            <div className="avz-drawer-logo">
              <Rocket size={18} />
            </div>
            <div className="avz-drawer-brand-text">
              <span className="avz-drawer-title">{siteName}</span>
              <span className="avz-drawer-sub">Verified App Directory</span>
            </div>
          </div>
          <button
            type="button"
            className="avz-drawer-close"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation Links */}
        <div className="avz-drawer-links">
          <button
            type="button"
            className="avz-drawer-btn"
            onClick={() => {
              onClose();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <Home size={17} className="avz-ico-sapphire" />
            <span>Home</span>
          </button>

          <div className="avz-drawer-section">Browse Store</div>

          <button type="button" className="avz-drawer-btn" onClick={() => handleNav('top')}>
            <Award size={17} className="avz-ico-amber" />
            <span>Top 3 Ranked Apps</span>
          </button>

          <button type="button" className="avz-drawer-btn" onClick={() => handleNav('all')}>
            <LayoutGrid size={17} className="avz-ico-sapphire" />
            <span>All Verified Apps</span>
          </button>

          <button type="button" className="avz-drawer-btn" onClick={() => handleNav('popular')}>
            <TrendingUp size={17} className="avz-ico-emerald" />
            <span>Most Downloaded</span>
          </button>

          <div className="avz-drawer-section">Support &amp; Legal</div>

          <button type="button" className="avz-drawer-btn" onClick={() => handleLegal('about')}>
            <Info size={17} className="avz-ico-muted" />
            <span>About {siteName}</span>
          </button>

          <button type="button" className="avz-drawer-btn" onClick={() => handleLegal('contact')}>
            <Mail size={17} className="avz-ico-muted" />
            <span>Contact Us</span>
          </button>

          <button type="button" className="avz-drawer-btn" onClick={() => handleLegal('privacy')}>
            <Shield size={17} className="avz-ico-muted" />
            <span>Privacy Policy</span>
          </button>

          <button type="button" className="avz-drawer-btn" onClick={() => handleLegal('terms')}>
            <FileText size={17} className="avz-ico-muted" />
            <span>Terms of Service</span>
          </button>

          {telegramUrl && (
            <a
              href={telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="avz-drawer-btn avz-drawer-tg"
              onClick={onClose}
            >
              <Send size={17} />
              <span>Join Official Telegram</span>
            </a>
          )}

          <div className="avz-drawer-divider" />

          <button
            type="button"
            className="avz-drawer-btn avz-drawer-admin"
            onClick={() => {
              onClose();
              onNavigateAdmin();
            }}
          >
            <Lock size={16} />
            <span>Admin Portal</span>
          </button>
        </div>

        {/* Footer */}
        <div className="avz-drawer-footer">
          <ShieldCheck size={15} className="avz-ico-emerald" />
          <span>100% Malware Scanned Direct APKs</span>
        </div>
      </div>
    </div>
  );
};
