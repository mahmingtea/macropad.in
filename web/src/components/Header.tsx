import { useState, useEffect } from 'react';
import { Sliders, HardDrive, Laptop, Hammer, Wrench, Box, Sun, Moon } from 'lucide-react';
import { PRODUCT_CONFIG } from '../config/product';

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
        </div>
      )}
    </header>
  );
}
