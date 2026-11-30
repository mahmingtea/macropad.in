import { useState, useEffect } from 'react';
import { Sliders, HardDrive, Laptop, Hammer, Wrench, Box, Sun, Moon, Languages } from 'lucide-react';
import { PRODUCT_CONFIG } from '../config/product';
import { DIY_LANGUAGES } from '../locales';
import { useDiyTranslation } from '../hooks/useDiyTranslation';

export interface HeaderProps {
  viewMode: 'device' | 'pc_library' | 'case' | 'build';
  onChangeViewMode: (mode: 'device' | 'pc_library' | 'case' | 'build') => void;
  pcLibraryCount: number;
  deviceSlotCount: number;
  maxDeviceSlots?: number;
  isConnected: boolean;
  theme: string;
  onToggleTheme: () => void;
}

export function Header({
  viewMode,
  onChangeViewMode,
  pcLibraryCount,
  deviceSlotCount,
  maxDeviceSlots = 4,
  isConnected,
  theme,
  onToggleTheme,
}: HeaderProps) {
  const isStudioActive = viewMode === 'device' || viewMode === 'pc_library';
  const isDiyActive = viewMode === 'build' || viewMode === 'case';
  const [lastStudioMode, setLastStudioMode] = useState<'device' | 'pc_library'>('device');
  const [lastDiyMode, setLastDiyMode] = useState<'build' | 'case'>('build');
  const { locale, setLocale } = useDiyTranslation();

  useEffect(() => {
    if (viewMode === 'device' || viewMode === 'pc_library') {
      setLastStudioMode(viewMode);
    } else if (viewMode === 'build' || viewMode === 'case') {
      setLastDiyMode(viewMode);
    }
  }, [viewMode]);

  return (
    <header className="app-header">
      <div className="app-header-main">
        {/* Brand Title / Logo */}
        <div className="brand-area">
          <img
            src="/favicon.svg"
            alt=""
            className="brand-mark-icon"
            width={28}
            height={28}
            aria-hidden="true"
          />
          <h1 className="brand-title">{PRODUCT_CONFIG.title}</h1>
        </div>

        {/* Main Top Navigation: Studio & DIY */}
        <div className="view-mode-segmented" role="tablist" aria-label="Main navigation">
          <button
            type="button"
            role="tab"
            aria-selected={isStudioActive}
            className={`view-mode-btn ${isStudioActive ? 'active' : ''}`}
            onClick={() => {
              if (!isStudioActive) {
                onChangeViewMode(lastStudioMode);
              }
            }}
            title="Hardware Device & Local Library"
          >
            <Sliders size={15} />
            <span>Studio</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={isDiyActive}
            className={`view-mode-btn ${isDiyActive ? 'active' : ''}`}
            onClick={() => {
              if (!isDiyActive) {
                onChangeViewMode(lastDiyMode);
              }
            }}
            title="Hardware Build Guide & 3D Case Showcase"
          >
            <Hammer size={15} />
            <span>DIY</span>
          </button>
        </div>

        {/* Header Utilities */}
        <div className="header-controls">
          <a
            href={PRODUCT_CONFIG.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="header-icon-link"
            aria-label="GitHub repository"
            title="GitHub Repository (github.com/mahmingtea/hmehkhep)"
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
            </svg>
          </a>
          <button
            type="button"
            className="ghost"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </div>

      {/* Sub-navigation directly under Studio (Device & Local Library) or DIY (Build Guide & 3D Case) */}
      {isStudioActive ? (
        <div className="diy-subnav-bar">
          <div className="diy-subnav-segmented" role="tablist" aria-label="Studio sections">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'device'}
              className={`diy-subnav-btn ${viewMode === 'device' ? 'active' : ''}`}
              onClick={() => onChangeViewMode('device')}
              title="Hardware Device Workbench"
            >
              <HardDrive size={14} />
              <span>Device</span>
              <span className="view-mode-badge" title={isConnected ? `${deviceSlotCount} of ${maxDeviceSlots} active profiles` : 'Disconnected'}>
                {isConnected ? `${deviceSlotCount}/${maxDeviceSlots}` : 'Offline'}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'pc_library'}
              className={`diy-subnav-btn ${viewMode === 'pc_library' ? 'active' : ''}`}
              onClick={() => onChangeViewMode('pc_library')}
              title="Local Presets Library"
            >
              <Laptop size={14} />
              <span>Local Library</span>
              <span className="view-mode-badge" title={`${pcLibraryCount} presets saved`}>
                {pcLibraryCount}
              </span>
            </button>
          </div>
        </div>
      ) : (
        <div className="diy-subnav-bar">
          <div className="diy-subnav-segmented" role="tablist" aria-label="DIY sections">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'build'}
              className={`diy-subnav-btn ${viewMode === 'build' ? 'active' : ''}`}
              onClick={() => onChangeViewMode('build')}
              title="Step-by-Step Hardware Build Guide & Visual BOM"
            >
              <Wrench size={14} />
              <span>Build Guide</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'case'}
              className={`diy-subnav-btn ${viewMode === 'case' ? 'active' : ''}`}
              onClick={() => onChangeViewMode('case')}
              title="Interactive 3D Case Model, Filament Colors & STL Downloads"
            >
              <Box size={14} />
              <span>3D Case</span>
            </button>
          </div>

          <div className="diy-lang-segmented" role="group" aria-label="DIY Language">
            <Languages size={13} className="diy-lang-icon" aria-hidden="true" />
            {DIY_LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                className={`diy-lang-btn ${locale === lang.code ? 'active' : ''}`}
                onClick={() => setLocale(lang.code)}
                aria-pressed={locale === lang.code}
                title={`Switch DIY guide language to ${lang.label}`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
