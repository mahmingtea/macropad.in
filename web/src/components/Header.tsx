import React from 'react';
import { HardDrive, Laptop, Sun, Moon } from 'lucide-react';
import { PRODUCT_CONFIG } from '../config/product';

export interface HeaderProps {
  viewMode: 'device' | 'pc_library';
  onChangeViewMode: (mode: 'device' | 'pc_library') => void;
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

      {/* Main Top Navigation: Device vs Local Library */}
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
