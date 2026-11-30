import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search, X, Lock, Flame, Award, LayoutGrid,
  ShieldCheck, CheckCircle2, Send, ArrowUp
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { AppItem, SiteSettings } from './types';
import {
  loadStoredApps, saveStoredApps, loadStoredSettings,
  saveStoredSettings, incrementDownloadCount
} from './data';
import {
  isCloudflareConfigured as isSupabaseConfigured,
  fetchCloudflareApps as fetchSupabaseApps,
  fetchCloudflareSettings as fetchSupabaseSettings,
  incrementCloudflareDownloads as incrementSupabaseDownloads,
  buildCloudflareDownloadUrl as buildDownloadUrl
} from './cloudflareClient';
import { SiteHeader } from './components/SiteHeader';
import { WelcomeBanner } from './components/WelcomeBanner';
import { TopAppsPodium } from './components/TopAppsPodium';
import { AppStoreCard } from './components/AppStoreCard';
import { MobileMenuDrawer } from './components/MobileMenuDrawer';
import { AdminPage } from './components/AdminPage';
import { LegalModals, LegalModalType } from './components/LegalModals';
import './App.css';

type StoreFilterTab = 'all' | 'popular' | 'top_rated';

export function App() {
  // Stale-While-Revalidate: Instant render from localStorage cache (0ms delay)
  const [apps, setAppsState] = useState<AppItem[]>(() => {
    const cached = loadStoredApps();
    return Array.isArray(cached) ? cached : [];
  });
  const [isLoading, setIsLoading] = useState<boolean>(() => {
    const cached = loadStoredApps();
    return !cached || cached.length === 0;
  });
  const [settings, setSettingsState] = useState<SiteSettings>(loadStoredSettings());
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<StoreFilterTab>('all');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => {
    const p = window.location.pathname.toLowerCase();
    const h = window.location.hash.toLowerCase();
    return p === '/admin' || p.startsWith('/admin/') || h === '#admin';
  });

  const [activeLegalModal, setActiveLegalModal] = useState<LegalModalType>(null);
  const [secretClicks, setSecretClicks] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Enforce clean light theme on mount
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'light');
  }, []);

  // Scroll-to-top button visibility
  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Check URL hash for modal opening on load / change
  useEffect(() => {
    const handleHash = () => {
      const h = window.location.hash.toLowerCase();
      if (h === '#privacy') setActiveLegalModal('privacy');
      else if (h === '#terms') setActiveLegalModal('terms');
      else if (h === '#contact') setActiveLegalModal('contact');
      else if (h === '#about') setActiveLegalModal('about');
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  // Initialize data (fetch Cloudflare D1 in parallel with fast timeout guard)
  useEffect(() => {
    let isMounted = true;
    async function initData() {
      if (isSupabaseConfigured()) {
        try {
          const [remoteAppsResult, remoteSettingsResult] = await Promise.allSettled([
            fetchSupabaseApps(),
            fetchSupabaseSettings()
          ]);

          if (!isMounted) return;

          if (remoteAppsResult.status === 'fulfilled' && remoteAppsResult.value !== null) {
            setAppsState(remoteAppsResult.value);
            saveStoredApps(remoteAppsResult.value);
          } else {
            const local = loadStoredApps();
            if (local && local.length > 0) {
              setAppsState(local);
            }
          }

          if (remoteSettingsResult.status === 'fulfilled' && remoteSettingsResult.value) {
            setSettingsState(remoteSettingsResult.value);
            saveStoredSettings(remoteSettingsResult.value);
          }
        } catch (err) {
          console.error('Database connection error:', err);
          if (isMounted) {
            setAppsState(loadStoredApps());
          }
        } finally {
          if (isMounted) {
            setIsLoading(false);
          }
        }
      } else {
        if (isMounted) {
          setAppsState(loadStoredApps());
          setIsLoading(false);
        }
      }
    }
    initData();
    return () => { isMounted = false; };
  }, []);

  const setApps = (newApps: AppItem[]) => {
    setAppsState(newApps);
    saveStoredApps(newApps);
  };

  const setSettings = (newSettings: SiteSettings) => {
    setSettingsState(newSettings);
    saveStoredSettings(newSettings);
  };

  // Route listener
  useEffect(() => {
    const checkRoute = () => {
      const p = window.location.pathname.toLowerCase();
      const h = window.location.hash.toLowerCase();
      const isAdmin = p === '/admin' || p.startsWith('/admin/') || h === '#admin';
      setIsAdminRoute(isAdmin);
    };

    window.addEventListener('popstate', checkRoute);
    window.addEventListener('hashchange', checkRoute);
    return () => {
      window.removeEventListener('popstate', checkRoute);
      window.removeEventListener('hashchange', checkRoute);
    };
  }, []);

  // Dynamic document title update
  useEffect(() => {
    if (isAdminRoute) {
      document.title = `Admin Dashboard - ${settings.siteName}`;
    } else {
      document.title = `${settings.siteName} - ${settings.siteTagline}`;
    }
  }, [settings, isAdminRoute]);

  const navigateToAdmin = () => {
    setIsAdminRoute(true);
    if (window.location.pathname.toLowerCase() !== '/admin') {
      window.history.pushState({}, '', '/admin');
    }
  };

  const navigateToHome = () => {
    setIsAdminRoute(false);
    if (window.location.pathname.toLowerCase().startsWith('/admin') || window.location.hash === '#admin') {
      window.history.pushState({}, '', '/');
    }
  };

  // Keyboard shortcuts: '/' focuses search, 'Ctrl + Shift + A' toggles admin
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
        e.preventDefault();
        if (isAdminRoute) navigateToHome();
        else navigateToAdmin();
      } else if (e.key === '/' && document.activeElement !== searchInputRef.current && !isAdminRoute) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape' && searchQuery) {
        setSearchQuery('');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAdminRoute, searchQuery]);

  // Active apps
  const activeApps = useMemo(() => {
    return apps
      .filter((app) => app.status === 'active')
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [apps]);

  // Top 3 Podium Apps
  const top3Apps = useMemo(() => activeApps.slice(0, 3), [activeApps]);

  // Filtered & sorted catalog apps
  const query = searchQuery.trim().toLowerCase();
  const visibleApps = useMemo(() => {
    let list = activeApps;

    if (query) {
      list = list.filter((app) =>
        app.name.toLowerCase().includes(query) ||
        app.badge.toLowerCase().includes(query) ||
        app.category.toLowerCase().includes(query)
      );
    }

    const sorted = [...list];
    if (activeTab === 'popular') {
      sorted.sort((a, b) => (b.downloads || 0) - (a.downloads || 0));
    } else if (activeTab === 'top_rated') {
      sorted.sort((a, b) => (b.rating - a.rating) || ((b.downloads || 0) - (a.downloads || 0)));
    } else {
      sorted.sort((a, b) => a.sortOrder - b.sortOrder);
    }
    return sorted;
  }, [activeApps, query, activeTab]);

  // Handle Download Click (preserving direct R2 background APK delivery)
  const handleDownloadClick = (e: React.MouseEvent, app: AppItem) => {
    try {
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const x = (rect.left + rect.width / 2) / window.innerWidth;
      const y = (rect.top + rect.height / 2) / window.innerHeight;

      confetti({
        particleCount: 32,
        spread: 60,
        origin: { x, y },
        colors: ['#2563eb', '#0ea5e9', '#10b981', '#f59e0b'],
        disableForReducedMotion: true
      });
    } catch {}

    incrementDownloadCount(app.id);
    setAppsState((prev) =>
      prev.map((a) => (a.id === app.id ? { ...a, downloads: (a.downloads || 0) + 1 } : a))
    );

    if (isSupabaseConfigured()) {
      incrementSupabaseDownloads(app.id);
    }

    if (!app.downloadUrl || !app.downloadUrl.trim() || app.downloadUrl === '#') {
      alert(`The download link for "${app.name}" is currently being updated.`);
      return;
    }

    if (app.downloadUrl.startsWith('blob:')) {
      alert(`The temporary session link for "${app.name}" has expired. Please update it in the Admin Panel with a permanent Cloud Storage or external download link.`);
      return;
    }

    const { url: finalDownloadUrl, fileName, isDirect } = buildDownloadUrl(
      app.downloadUrl,
      app.apkFileName,
      app.name
    );

    const link = document.createElement('a');
    link.href = finalDownloadUrl;
    link.setAttribute('download', fileName);

    if (!isDirect) {
      link.setAttribute('target', '_blank');
      link.setAttribute('rel', 'noopener noreferrer');
    }

    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      if (document.body.contains(link)) {
        document.body.removeChild(link);
      }
    }, 200);
  };

  // Secret footer click to open admin (3 rapid clicks)
  const handleSecretFooterClick = () => {
    setSecretClicks((prev) => {
      const next = prev + 1;
      if (next >= 3) {
        navigateToAdmin();
        return 0;
      }
      return next;
    });
  };

  const focusSearchBar = () => {
    const el = searchInputRef.current;
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => el.focus(), 200);
    }
  };

  const handleSelectSection = (section: 'top' | 'all' | 'popular') => {
    if (section === 'top') {
      const el = document.getElementById('top-podium-section');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    setActiveTab(section === 'popular' ? 'popular' : 'all');
    const dir = document.getElementById('store-catalog-section');
    if (dir) dir.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Render Dedicated Admin Portal when on /admin
  if (isAdminRoute) {
    return (
      <AdminPage
        apps={apps}
        setApps={setApps}
        settings={settings}
        setSettings={setSettings}
        onNavigateHome={navigateToHome}
      />
    );
  }

  const siteName = settings.siteName || 'Appvizo';
  const telegramUrl = settings.telegramLink || 'https://t.me/appvizo_official';

  return (
    <div className="avz-page-root">
      {/* 1. Sticky Brand Navbar */}
      <SiteHeader
        settings={settings}
        onOpenDrawer={() => setIsDrawerOpen(true)}
        onSearchClick={focusSearchBar}
        onSelectSection={handleSelectSection}
        onOpenLegal={(type) => setActiveLegalModal(type)}
      />

      {/* Main Content Container */}
      <main className="avz-main">
        {/* 2. Welcome Banner Highlighting Site Name */}
        <WelcomeBanner settings={settings} appCount={activeApps.length} />

        {/* 3. Top 3 Ranked Podium Showcase */}
        {!isLoading && top3Apps.length >= 3 && (
          <TopAppsPodium apps={top3Apps} onDownload={handleDownloadClick} />
        )}

        {/* 4. Store Notice Bar & Heading */}
        <section className="avz-catalog-header" id="store-catalog-section">
          <div className="avz-notice-strip">
            <span className="avz-notice-badge">VERIFIED</span>
            <span className="avz-notice-copy">
              Direct APK Downloads • Zero Redirects
            </span>
          </div>

          <h1 className="avz-directory-heading">
            Explore {siteName} Directory
          </h1>

          {/* Filter Tabs: All Apps | Most Popular | Top Rated */}
          <div className="avz-filter-tabs" role="tablist" aria-label="App Store Views">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'all'}
              className={`avz-filter-tab ${activeTab === 'all' ? 'active' : ''}`}
              onClick={() => setActiveTab('all')}
            >
              <LayoutGrid size={13} />
              <span>All Apps</span>
              <span className="avz-tab-badge">{activeApps.length}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'popular'}
              className={`avz-filter-tab ${activeTab === 'popular' ? 'active' : ''}`}
              onClick={() => setActiveTab('popular')}
            >
              <Flame size={13} />
              <span>Popular</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'top_rated'}
              className={`avz-filter-tab ${activeTab === 'top_rated' ? 'active' : ''}`}
              onClick={() => setActiveTab('top_rated')}
            >
              <Award size={13} />
              <span>Top Rated</span>
            </button>
          </div>
        </section>

        {/* 5. Clean Search Input */}
        <div className="avz-search-wrap">
          <div className="avz-search-box">
            <Search size={17} className="avz-search-leading" />
            <input
              ref={searchInputRef}
              type="text"
              className="avz-search-input"
              placeholder="Search apps, games, or tags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoComplete="off"
              spellCheck={false}
              aria-label="Search apps"
            />
            <div className="avz-search-actions">
              {query === 'admin' && (
                <button
                  type="button"
                  className="avz-search-clear"
                  onClick={navigateToAdmin}
                  title="Open Admin Portal"
                  style={{ color: '#2563eb' }}
                >
                  <Lock size={15} />
                </button>
              )}
              {searchQuery ? (
                <button
                  type="button"
                  className="avz-search-clear"
                  onClick={() => {
                    setSearchQuery('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              ) : (
                <span className="avz-kbd-hint" title="Press '/' to search">/</span>
              )}
            </div>
          </div>
        </div>

        {/* 6. Applications Store Grid (2-col on desktop, 1-col on mobile) */}
        {isLoading ? (
          <div className="avz-apps-grid">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={`skel-${idx}`} className="avz-card-skeleton">
                <div className="avz-skel-icon" />
                <div className="avz-skel-info">
                  <div className="avz-skel-line-lg" />
                  <div className="avz-skel-line-sm" />
                </div>
                <div className="avz-skel-btn" />
              </div>
            ))}
          </div>
        ) : visibleApps.length === 0 ? (
          <div className="avz-empty-state">
            <div className="avz-empty-icon">
              <Search size={28} />
            </div>
            <h2>{searchQuery.trim() ? 'No matching apps found' : 'Catalog Updating'}</h2>
            <p>
              {searchQuery.trim()
                ? `We couldn't find any app matching "${searchQuery}".`
                : 'Verified apps and games are being prepared. Check back shortly.'}
            </p>
            <button
              type="button"
              className="avz-empty-reset-btn"
              onClick={() => {
                if (searchQuery.trim()) setSearchQuery('');
                else window.location.reload();
              }}
            >
              {searchQuery.trim() ? 'Clear Search' : 'Refresh Store'}
            </button>
          </div>
        ) : (
          <div className="avz-apps-grid">
            {visibleApps.map((app, index) => (
              <AppStoreCard
                key={app.id}
                app={app}
                rankNumber={index + 1}
                onDownload={handleDownloadClick}
              />
            ))}
          </div>
        )}

        {/* 7. Quick 3-Step Safe Install Strip */}
        <section className="avz-install-guide" aria-label="How to Install APK">
          <div className="avz-guide-header">
            <ShieldCheck size={16} className="avz-guide-shield" />
            <span>How to Install Verified APKs Safely</span>
          </div>
          <div className="avz-guide-steps">
            <div className="avz-guide-step">
              <span className="avz-step-num">1</span>
              <div className="avz-step-text">
                <strong>Tap Download</strong>
                <span>Direct CDN APK transfer</span>
              </div>
            </div>
            <div className="avz-guide-step">
              <span className="avz-step-num">2</span>
              <div className="avz-step-text">
                <strong>Allow Install</strong>
                <span>Enable Unknown Apps once</span>
              </div>
            </div>
            <div className="avz-guide-step">
              <span className="avz-step-num">3</span>
              <div className="avz-step-text">
                <strong>Open &amp; Play</strong>
                <span>Verified &amp; malware free</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 8. Footer Preserving Exact Legal Links, Admin Trigger & Meta Disclaimer */}
      <footer className="avz-footer">
        <div className="avz-footer-inner">
          <div className="avz-footer-top">
            <div className="avz-footer-brand">
              <span className="avz-footer-pill">APPVIZO</span>
              <span className="avz-footer-name">{siteName}</span>
            </div>
            <div className="avz-footer-safe">
              <CheckCircle2 size={14} className="avz-safe-check" />
              <span>Malware Checked • Direct Edge CDN</span>
            </div>
          </div>

          <nav className="avz-footer-links" aria-label="Footer Navigation">
            <button
              type="button"
              className="avz-footer-link"
              onClick={() => {
                setSearchQuery('');
                setActiveLegalModal(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              Home
            </button>
            <span className="avz-footer-dot">•</span>
            <button type="button" className="avz-footer-link" onClick={() => setActiveLegalModal('about')}>
              About Us
            </button>
            <span className="avz-footer-dot">•</span>
            <button type="button" className="avz-footer-link" onClick={() => setActiveLegalModal('privacy')}>
              Privacy Policy
            </button>
            <span className="avz-footer-dot">•</span>
            <button type="button" className="avz-footer-link" onClick={() => setActiveLegalModal('terms')}>
              Terms of Service
            </button>
            <span className="avz-footer-dot">•</span>
            <button type="button" className="avz-footer-link" onClick={() => setActiveLegalModal('contact')}>
              Contact Us
            </button>
          </nav>

          {telegramUrl && (
            <div className="avz-footer-tg-row">
              <a
                href={telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="avz-footer-tg-btn"
              >
                <Send size={14} />
                <span>Join Official Telegram Channel for New App Releases</span>
              </a>
            </div>
          )}

          <div className="avz-footer-bottom">
            <p
              className="avz-footer-copy"
              onClick={handleSecretFooterClick}
              title={siteName}
            >
              {settings.footerText || `© 2026 ${siteName}. All rights reserved.`}
            </p>
            <p className="avz-footer-disclaimer">
              Disclaimer: This website is not part of the Facebook website or Meta Platforms, Inc. Additionally, this site is NOT endorsed by Facebook in any way. FACEBOOK is a trademark of META PLATFORMS, INC.
            </p>
          </div>
        </div>
      </footer>

      {/* 9. Compact Floating Quick Actions */}
      <div className="avz-floating-dock" aria-label="Quick Actions">
        {showScrollTop && (
          <button
            type="button"
            className="avz-fab-top"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            title="Scroll to Top"
            aria-label="Scroll to top"
          >
            <ArrowUp size={16} />
          </button>
        )}
        {telegramUrl && (
          <a
            href={telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="avz-fab-telegram"
            title="Official Telegram"
            aria-label="Join official telegram"
          >
            <Send size={19} />
          </a>
        )}
      </div>

      {/* 10. Sliding Mobile Navigation Drawer */}
      <MobileMenuDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        settings={settings}
        onSelectSection={handleSelectSection}
        onOpenLegal={(type) => setActiveLegalModal(type)}
        onNavigateAdmin={navigateToAdmin}
      />

      {/* 11. Functional Legal & Contact Modals */}
      <LegalModals
        activeModal={activeLegalModal}
        onClose={() => {
          setActiveLegalModal(null);
          if (window.location.hash.startsWith('#')) {
            window.history.pushState(null, '', window.location.pathname);
          }
        }}
        settings={settings}
      />
    </div>
  );
}

export default App;
