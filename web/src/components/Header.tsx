import React from 'react';
import { HardDrive, Laptop, Box, Wrench, Sun, Moon } from 'lucide-react';
import { PRODUCT_CONFIG } from '../config/product';

export interface HeaderProps {
  viewMode: 'device' | 'pc_library' | 'case' | 'build';
  onChangeViewMode: (mode: 'device' | 'pc_library' | 'case' | 'build') => void;
  pcLibraryCount: number;
  deviceSlotCount: number;
  isConnected: boolean;
  theme: string;
  onToggleTheme: () => void;
}

export function Header({
  viewMode,
  onChangeViewMode,
  pcLibraryCount,
  deviceSlotCount,
  isConnected,
  theme,
  onToggleTheme,
}: HeaderProps) {
  return (
    <header className="app-header">
      {/* Brand Title / Logo */}
      <div className="brand-area">
        <h1 className="brand-title">{PRODUCT_CONFIG.title}</h1>
      </div>

      {/* Main Top Navigation: Device, Build Guide, 3D Case, Local Library */}
      <div className="view-mode-segmented" role="tablist" aria-label="Main navigation">
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'device'}
          className={`view-mode-btn ${viewMode === 'device' ? 'active' : ''}`}
          onClick={() => onChangeViewMode('device')}
          title="Hardware Device Workbench"
        >
          <HardDrive size={15} />
          <span>Device</span>
          <span className="view-mode-badge" title={isConnected ? `${deviceSlotCount} of 3 active profiles` : 'Disconnected'}>
            {isConnected ? `${deviceSlotCount}/3` : 'Offline'}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'build'}
          className={`view-mode-btn ${viewMode === 'build' ? 'active' : ''}`}
          onClick={() => onChangeViewMode('build')}
          title="Step-by-Step Hardware Build Guide & Visual BOM"
        >
          <Wrench size={15} />
          <span>Build Guide</span>
          <span className="view-mode-badge" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981' }}>
            Photos
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'case'}
          className={`view-mode-btn ${viewMode === 'case' ? 'active' : ''}`}
          onClick={() => onChangeViewMode('case')}
          title="Interactive 3D Case Model, Filament Colors & STL Downloads"
        >
          <Box size={15} />
          <span>3D Case</span>
          <span className="view-mode-badge" style={{ background: 'rgba(56, 189, 248, 0.15)', color: 'var(--accent)' }}>
            3D
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'pc_library'}
          className={`view-mode-btn ${viewMode === 'pc_library' ? 'active' : ''}`}
          onClick={() => onChangeViewMode('pc_library')}
          title="Local Presets Library"
        >
          <Laptop size={15} />
          <span>Local Library</span>
          <span className="view-mode-badge" title={`${pcLibraryCount} presets saved`}>
            {pcLibraryCount}
          </span>
        </button>
      </div>

      {/* Header Utilities */}
      <div className="header-controls">
        {/* Light / Dark Mode Toggle */}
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
    </header>
  );
}
