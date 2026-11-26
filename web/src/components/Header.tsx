import { useState, useEffect, useRef } from 'react';
import { Sliders, HardDrive, Laptop, Hammer, Wrench, Box, ChevronDown, Sun, Moon } from 'lucide-react';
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
  const [openMenu, setOpenMenu] = useState<'studio' | 'diy' | null>(null);
  const studioDropdownRef = useRef<HTMLDivElement>(null);
  const diyDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (viewMode === 'device' || viewMode === 'pc_library') {
      setLastStudioMode(viewMode);
    } else if (viewMode === 'build' || viewMode === 'case') {
      setLastDiyMode(viewMode);
    }
  }, [viewMode]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      const inStudio = studioDropdownRef.current?.contains(target);
      const inDiy = diyDropdownRef.current?.contains(target);
      if (!inStudio && !inDiy) {
        setOpenMenu(null);
      }
    };
    if (openMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside, { passive: true });
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [openMenu]);

  const handleStudioClick = () => {
    if (!isStudioActive) {
      setOpenMenu(null);
      onChangeViewMode(lastStudioMode);
    } else {
      setOpenMenu((prev) => (prev === 'studio' ? null : 'studio'));
    }
  };

  const handleDiyClick = () => {
    if (!isDiyActive) {
      setOpenMenu(null);
      onChangeViewMode(lastDiyMode);
    } else {
      setOpenMenu((prev) => (prev === 'diy' ? null : 'diy'));
    }
  };

  return (
    <header className="app-header">
      <div className="app-header-main">
        {/* Brand Title / Logo */}
        <div className="brand-area">
          <h1 className="brand-title">{PRODUCT_CONFIG.title}</h1>
        </div>

        {/* Main Top Navigation: Studio & DIY */}
        <div className="view-mode-segmented" role="tablist" aria-label="Main navigation">
          {/* Studio Tab with Device & Local Library Dropdown */}
          <div className={`diy-tab-wrapper ${isStudioActive ? 'active' : ''}`} ref={studioDropdownRef}>
            <button
              type="button"
              role="tab"
              aria-selected={isStudioActive}
              className={`view-mode-btn diy-main-btn ${isStudioActive ? 'active' : ''}`}
              onClick={handleStudioClick}
              title="Hardware Device & Local Library"
            >
              <Sliders size={15} />
              <span>Studio</span>
            </button>
            <button
              type="button"
              className={`diy-dropdown-toggle-btn ${openMenu === 'studio' ? 'open' : ''} ${isStudioActive ? 'active' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                setOpenMenu((prev) => (prev === 'studio' ? null : 'studio'));
              }}
              aria-haspopup="menu"
              aria-expanded={openMenu === 'studio'}
              aria-label="Toggle Studio sub-menu"
              title="Choose Device or Local Library"
            >
              <ChevronDown size={13} className={`diy-chevron ${openMenu === 'studio' ? 'open' : ''}`} />
            </button>

            {openMenu === 'studio' && (
              <div className="diy-dropdown-menu studio-dropdown-menu" role="menu">
                <button
                  type="button"
                  role="menuitem"
                  className={`diy-dropdown-item ${viewMode === 'device' ? 'active' : ''}`}
                  onClick={() => {
                    onChangeViewMode('device');
                    setOpenMenu(null);
                  }}
                >
                  <HardDrive size={14} />
                  <div className="diy-dropdown-item-text">
                    <span className="diy-dropdown-item-title">Device</span>
                    <span className="diy-dropdown-item-desc">
                      {isConnected ? `${deviceSlotCount}/${maxDeviceSlots} Active Slots` : 'Offline • Connect USB'}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className={`diy-dropdown-item ${viewMode === 'pc_library' ? 'active' : ''}`}
                  onClick={() => {
                    onChangeViewMode('pc_library');
                    setOpenMenu(null);
                  }}
                >
                  <Laptop size={14} />
                  <div className="diy-dropdown-item-text">
                    <span className="diy-dropdown-item-title">Local Library</span>
                    <span className="diy-dropdown-item-desc">{pcLibraryCount} Saved Presets</span>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* DIY Tab with Sub-Options Dropdown */}
          <div className={`diy-tab-wrapper ${isDiyActive ? 'active' : ''}`} ref={diyDropdownRef}>
            <button
              type="button"
              role="tab"
              aria-selected={isDiyActive}
              className={`view-mode-btn diy-main-btn ${isDiyActive ? 'active' : ''}`}
              onClick={handleDiyClick}
              title="Hardware Build Guide & 3D Case Showcase"
            >
              <Hammer size={15} />
              <span>DIY</span>
            </button>
            <button
              type="button"
              className={`diy-dropdown-toggle-btn ${openMenu === 'diy' ? 'open' : ''} ${isDiyActive ? 'active' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                setOpenMenu((prev) => (prev === 'diy' ? null : 'diy'));
              }}
              aria-haspopup="menu"
              aria-expanded={openMenu === 'diy'}
              aria-label="Toggle DIY sub-menu"
              title="Choose Build Guide or 3D Case"
            >
              <ChevronDown size={13} className={`diy-chevron ${openMenu === 'diy' ? 'open' : ''}`} />
            </button>

            {openMenu === 'diy' && (
              <div className="diy-dropdown-menu" role="menu">
                <button
                  type="button"
                  role="menuitem"
                  className={`diy-dropdown-item ${viewMode === 'build' ? 'active' : ''}`}
                  onClick={() => {
                    onChangeViewMode('build');
                    setOpenMenu(null);
                  }}
                >
                  <Wrench size={14} />
                  <div className="diy-dropdown-item-text">
                    <span className="diy-dropdown-item-title">Build Guide</span>
                    <span className="diy-dropdown-item-desc">Assembly &amp; Pinout</span>
                  </div>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className={`diy-dropdown-item ${viewMode === 'case' ? 'active' : ''}`}
                  onClick={() => {
                    onChangeViewMode('case');
                    setOpenMenu(null);
                  }}
                >
                  <Box size={14} />
                  <div className="diy-dropdown-item-text">
                    <span className="diy-dropdown-item-title">3D Case</span>
                    <span className="diy-dropdown-item-desc">3D Model &amp; STLs</span>
                  </div>
                </button>
              </div>
            )}
          </div>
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
              onClick={() => {
                setOpenMenu(null);
                onChangeViewMode('device');
              }}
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
              onClick={() => {
                setOpenMenu(null);
                onChangeViewMode('pc_library');
              }}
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
              onClick={() => {
                setOpenMenu(null);
                onChangeViewMode('build');
              }}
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
              onClick={() => {
                setOpenMenu(null);
                onChangeViewMode('case');
              }}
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
