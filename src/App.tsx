import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Search, X, Lock } from 'lucide-react';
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
import { AdminPage } from './components/AdminPage';
import { LegalModals, LegalModalType } from './components/LegalModals';
import './App.css';

export function App() {
  const [apps, setAppsState] = useState<AppItem[]>(() => {
    const cached = loadStoredApps();
    return Array.isArray(cached) ? cached : [];
  });
  const [isLoading, setIsLoading] = useState<boolean>(() => {
    const cached = loadStoredApps();
    return !cached || cached.length === 0;
  });
  const [settings, setSettingsState] = useState<SiteSettings>(loadStoredSettings());
  const [recentId, setRecentId] = useState<string | null>(null);

  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => {
    const p = window.location.pathname.toLowerCase();
    const h = window.location.hash.toLowerCase();
    return p === '/admin' || p.startsWith('/admin/') || h === '#admin';
  });

  const [activeLegalModal, setActiveLegalModal] = useState<LegalModalType>(null);
  const [secretClicks, setSecretClicks] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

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

  // Sync URL hash for optional direct legal modal routes (#privacy, #terms, #contact, #about)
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

  // Load apps and settings from Cloudflare D1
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

  // Route listener for /admin
  useEffect(() => {
    const checkRoute = () => {
      const p = window.location.pathname.toLowerCase();
      const h = window.location.hash.toLowerCase();
      setIsAdminRoute(p === '/admin' || p.startsWith('/admin/') || h === '#admin');
    };

    window.addEventListener('popstate', checkRoute);
    window.addEventListener('hashchange', checkRoute);
    return () => {
      window.removeEventListener('popstate', checkRoute);
      window.removeEventListener('hashchange', checkRoute);
    };
  }, []);

  // Document title sync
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

  // Keyboard shortcuts: Ctrl+Shift+A toggles Admin, '/' focuses search, 'Escape' clears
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

  // Active apps filtered by search and sorted by admin sortOrder
  const query = searchQuery.trim().toLowerCase();
  const visibleApps = useMemo(() => {
    return apps
      .filter((app) => app.status === 'active')
      .filter((app) => {
        if (!query) return true;
        return (
          app.name.toLowerCase().includes(query) ||
          app.badge.toLowerCase().includes(query) ||
          app.category.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [apps, query]);

  const formatDownloads = (count: number) => {
    if (!count || count <= 0) return '1K+ Downloads';
    if (count >= 1000000) return `${(count / 1000000).toFixed(1).replace('.0', '')}M+ Downloads`;
    if (count >= 1000) return `${(count / 1000).toFixed(1).replace('.0', '')}K+ Downloads`;
    return `${count}+ Downloads`;
  };

  // Direct R2 APK download handler
  const handleDownloadClick = (e: React.MouseEvent, app: AppItem) => {
    e.stopPropagation();
    try {
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const x = (rect.left + rect.width / 2) / window.innerWidth;
      const y = (rect.top + rect.height / 2) / window.innerHeight;

      confetti({
        particleCount: 28,
        spread: 55,
        origin: { x, y },
        colors: ['#fbbf24', '#facc15', '#a855f7', '#ffffff'],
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
      alert(`The temporary session link for "${app.name}" has expired. Please update it in the Admin Panel.`);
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

    setRecentId(app.id);
    setTimeout(() => setRecentId(null), 1800);
  };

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

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      searchInputRef.current?.focus();
    } else {
      searchInputRef.current?.blur();
    }
  };

  return (
    <div className="simple-purple-root">
      <main className="simple-list-container">
        {/* Clean Purple & Gold Search Bar with Search Button */}
        <form className="simple-search-bar" onSubmit={handleSearchSubmit} role="search">
          <Search size={16} className="simple-search-icon" />
          <input
            ref={searchInputRef}
            type="text"
            className="simple-search-input"
            placeholder="Search apps or games..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            aria-label="Search apps"
          />
          {query === 'admin' && (
            <button
              type="button"
              className="simple-search-clear"
              onClick={navigateToAdmin}
              title="Open Admin Portal"
            >
              <Lock size={14} />
            </button>
          )}
          {searchQuery && (
            <button
              type="button"
              className="simple-search-clear"
              onClick={() => {
                setSearchQuery('');
                searchInputRef.current?.focus();
              }}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
          <button type="submit" className="simple-search-btn" aria-label="Search">
            <Search size={14} />
            <span>Search</span>
          </button>
        </form>

        {isLoading ? (
          <div className="simple-cards-stack">
            {Array.from({ length: 7 }).map((_, idx) => (
              <div key={`skel-${idx}`} className="simple-card-skeleton">
                <div className="simple-skel-logo" />
                <div className="simple-skel-mid">
                  <div className="simple-skel-line-title" />
                  <div className="simple-skel-line-sub" />
                  <div className="simple-skel-line-gold" />
                </div>
                <div className="simple-skel-btn" />
              </div>
            ))}
          </div>
        ) : visibleApps.length === 0 ? (
          <div className="simple-empty-box">
            <p className="simple-empty-text">
              {searchQuery.trim()
                ? `No apps found matching "${searchQuery}"`
                : 'No apps available right now.'}
            </p>
            {searchQuery.trim() && (
              <button
                type="button"
                className="simple-gold-btn"
                onClick={() => {
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
              >
                Show All Apps
              </button>
            )}
          </div>
        ) : (
          <div className="simple-cards-stack">
            {visibleApps.map((app) => {
              const isStarting = recentId === app.id;
              return (
                <article
                  key={app.id}
                  className="simple-app-card"
                  onClick={(e) => handleDownloadClick(e, app)}
                >
                  {/* Left: Squircle Logo with Subtle Gold Border */}
                  <div className="simple-icon-frame">
                    <img
                      src={app.logo}
                      alt={`${app.name} icon`}
                      className="simple-app-icon"
                      loading="eager"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='20' fill='%234c1d95'/><text x='50' y='58' font-size='32' font-weight='bold' fill='%23ffffff' text-anchor='middle'>${encodeURIComponent(app.name.slice(0, 2).toUpperCase())}</text></svg>`;
                      }}
                    />
                  </div>

                  {/* Middle: App Name, Subline Stats, Gold Highlight */}
                  <div className="simple-card-info">
                    <h2 className="simple-app-name" title={app.name}>
                      {app.name}
                    </h2>
                    <div className="simple-sub-stats">
                      ↓ {formatDownloads(app.downloads)} · {app.size || '34 MB'}
                    </div>
                    <div className="simple-gold-line">
                      ★ {app.rating.toFixed(1)} · {app.badge || 'Verified Safe'}
                    </div>
                  </div>

                  {/* Right: Solid Gold Pill Button */}
                  <div className="simple-action-wrap">
                    <button
                      type="button"
                      className={`simple-gold-btn ${isStarting ? 'starting' : ''}`}
                      onClick={(e) => handleDownloadClick(e, app)}
                      aria-label={`Download ${app.name}`}
                    >
                      {isStarting ? 'Starting...' : 'Download'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Footer matching exact 4-row Appvizo layout */}
      <footer className="site-footer">
        <div className="footer-layout">
          {/* Row 1: Home   Privacy Policy   Terms of Service */}
          <nav className="footer-links-row" aria-label="Footer Primary Navigation">
            <button
              type="button"
              className="footer-nav-link"
              onClick={() => {
                setSearchQuery('');
                setActiveLegalModal(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              Home
            </button>
            <button
              type="button"
              className="footer-nav-link"
              onClick={() => setActiveLegalModal('privacy')}
            >
              Privacy Policy
            </button>
            <button
              type="button"
              className="footer-nav-link"
              onClick={() => setActiveLegalModal('terms')}
            >
              Terms of Service
            </button>
          </nav>

          {/* Row 2: Contact Us */}
          <div className="footer-contact-row">
            <button
              type="button"
              className="footer-nav-link"
              onClick={() => setActiveLegalModal('contact')}
            >
              Contact Us
            </button>
          </div>

          {/* Row 3: © 2026 Appvizo. All rights reserved. */}
          <div className="footer-copy-row">
            <p
              className="footer-copy-text"
              onClick={handleSecretFooterClick}
              title={settings.siteName}
            >
              {settings.footerText || `© 2026 ${settings.siteName}. All rights reserved.`}
            </p>
          </div>

          {/* Row 4: Meta / Facebook Disclaimer */}
          <div className="footer-disclaimer-row">
            <p className="footer-disclaimer-text">
              Disclaimer: This website is not part of the Facebook website or Meta Platforms, Inc. Additionally, this site is NOT endorsed by Facebook in any way. FACEBOOK is a trademark of META PLATFORMS, INC.
            </p>
          </div>
        </div>
      </footer>

      {/* Functional Legal & Contact Modals */}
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
