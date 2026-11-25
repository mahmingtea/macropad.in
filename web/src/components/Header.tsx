import { useState, useEffect, useRef } from 'react';
import { HardDrive, Laptop, Hammer, Wrench, Box, ChevronDown, Sun, Moon } from 'lucide-react';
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
  const isDiyActive = viewMode === 'build' || viewMode === 'case';
  const [lastDiyMode, setLastDiyMode] = useState<'build' | 'case'>('build');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (viewMode === 'build' || viewMode === 'case') {
      setLastDiyMode(viewMode);
    }
  }, [viewMode]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside, { passive: true });
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isDropdownOpen]);

  const handleDiyClick = () => {
    if (!isDiyActive) {
      onChangeViewMode(lastDiyMode);
    } else {
      setIsDropdownOpen((prev) => !prev);
    }
  };

  return (
    <header className="app-header">
      <div className="app-header-main">
        {/* Brand Title / Logo */}
        <div className="brand-area">
          <h1 className="brand-title">{PRODUCT_CONFIG.title}</h1>
        </div>

        {/* Main Top Navigation: Device, Local Library, DIY */}
        <div className="view-mode-segmented" role="tablist" aria-label="Main navigation">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'device'}
            className={`view-mode-btn ${viewMode === 'device' ? 'active' : ''}`}
            onClick={() => {
              setIsDropdownOpen(false);
              onChangeViewMode('device');
            }}
            title="Hardware Device Workbench"
          >
            <HardDrive size={15} />
            <span>Device</span>
            <span className="view-mode-badge" title={isConnected ? `${deviceSlotCount} of ${maxDeviceSlots} active profiles` : 'Disconnected'}>
              {isConnected ? `${deviceSlotCount}/${maxDeviceSlots}` : 'Offline'}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'pc_library'}
            className={`view-mode-btn ${viewMode === 'pc_library' ? 'active' : ''}`}
            onClick={() => {
              setIsDropdownOpen(false);
              onChangeViewMode('pc_library');
            }}
            title="Local Presets Library"
          >
            <Laptop size={15} />
            <span className="view-mode-label-desktop">Local Library</span>
            <span className="view-mode-label-mobile">Library</span>
            <span className="view-mode-badge" title={`${pcLibraryCount} presets saved`}>
              {pcLibraryCount}
            </span>
          </button>

          {/* DIY Tab with Sub-Options Dropdown */}
          <div className={`diy-tab-wrapper ${isDiyActive ? 'active' : ''}`} ref={dropdownRef}>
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
              className={`diy-dropdown-toggle-btn ${isDropdownOpen ? 'open' : ''} ${isDiyActive ? 'active' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                setIsDropdownOpen((prev) => !prev);
              }}
              aria-haspopup="menu"
              aria-expanded={isDropdownOpen}
              aria-label="Toggle DIY sub-menu"
              title="Choose Build Guide or 3D Case"
            >
              <ChevronDown size={13} className={`diy-chevron ${isDropdownOpen ? 'open' : ''}`} />
            </button>

            {isDropdownOpen && (
              <div className="diy-dropdown-menu" role="menu">
                <button
                  type="button"
                  role="menuitem"
                  className={`diy-dropdown-item ${viewMode === 'build' ? 'active' : ''}`}
                  onClick={() => {
                    onChangeViewMode('build');
                    setIsDropdownOpen(false);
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
                    setIsDropdownOpen(false);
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

      {/* Sub-navigation directly under DIY: Build Guide and 3D Case */}
      {isDiyActive && (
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
