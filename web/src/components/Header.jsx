import React from 'react';
import { Usb, PowerOff, Upload, Download, Radio, Sun, Moon, Cpu, ArrowUpCircle, CheckCircle2 } from 'lucide-react';

export function Header({
  isConnected,
  theme,
  osMode,
  onChangeOsMode,
  onToggleTheme,
  onConnect,
  onDisconnect,
  onSync,
  onReadFromDevice,
  onPing,
  firmwareDiff,
  isCheckingFirmware,
  onOpenFirmwareModal,
}) {
  const fwStatus = firmwareDiff?.status;

  const renderFwButton = () => {
    if (!isConnected) {
      return (
        <button
          type="button"
          className="ghost fw-pill"
          onClick={onOpenFirmwareModal}
          title="Firmware Manager & USB Drive Flash"
        >
          <Cpu size={14} />
          <span>Firmware</span>
        </button>
      );
    }

    if (fwStatus === 'update_available') {
      return (
        <button
          type="button"
          className="fw-pill update-available"
          onClick={onOpenFirmwareModal}
          title={`Firmware update v${firmwareDiff.webVersion} available (${firmwareDiff.changedFiles.length} file(s) changed)`}
        >
          <ArrowUpCircle size={14} />
          <span>Update ({firmwareDiff.changedFiles.length})</span>
        </button>
      );
    }

    if (fwStatus === 'up_to_date') {
      return (
        <button
          type="button"
          className="fw-pill up-to-date"
          onClick={onOpenFirmwareModal}
          title={`Firmware v${firmwareDiff.deviceVersion} is up to date`}
        >
          <CheckCircle2 size={14} />
          <span>v{firmwareDiff.deviceVersion}</span>
        </button>
      );
    }

    if (fwStatus === 'legacy_unknown') {
      return (
        <button
          type="button"
          className="ghost fw-pill"
          onClick={onOpenFirmwareModal}
          title="Older firmware without Web Serial OTA — click to install once via CIRCUITPY"
        >
          <Cpu size={14} />
          <span>Enable OTA</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        className="ghost fw-pill"
        onClick={onOpenFirmwareModal}
        title="Check or manage device firmware"
      >
        <Cpu size={14} />
        <span>{isCheckingFirmware ? 'Checking FW...' : 'Firmware'}</span>
      </button>
    );
  };
  return (
    <header className="app-header">
      <div className="brand-area">
        <div className="brand-logo-badge">RP2040 // 3x3 MINI</div>
        <div>
          <h1 className="brand-title">MacroPad 3×3 Studio</h1>
          <p className="brand-subtitle">3×3 Mini Configurator &amp; Serial Control</p>
        </div>
      </div>

      <div className="header-controls">
        {/* OS Mode Switcher Toggle */}
        <div className="os-toggle-group" title="Operating System Mode (automatically adapts primary shortcuts)">
          <button
            type="button"
            className={`os-pill-btn ${osMode === 'mac' ? 'active' : ''}`}
            onClick={() => onChangeOsMode('mac')}
          >
             Mac
          </button>
          <button
            type="button"
            className={`os-pill-btn ${osMode === 'win' ? 'active' : ''}`}
            onClick={() => onChangeOsMode('win')}
          >
            ⊞ Win
          </button>
        </div>

        {/* Device Connection Actions */}
        {!isConnected ? (
          <button className="primary" onClick={onConnect} title="Connect 3×3 Mini via Web Serial">
            <Usb size={15} />
            <span>Connect Device</span>
          </button>
        ) : (
          <>
            <button className="success" onClick={onSync} title="Write profiles to RP2040 flash / NVRAM">
              <Upload size={15} />
              <span>Sync to Device</span>
            </button>

            <button onClick={onReadFromDevice} title="Re-fetch profiles from device">
              <Download size={15} />
              <span>Read</span>
            </button>

            <button onClick={onPing} title="Ping device over serial">
              <Radio size={15} />
              <span>Ping</span>
            </button>

            <button className="ghost" onClick={onDisconnect} title="Disconnect serial port">
              <PowerOff size={15} />
              <span>Disconnect</span>
            </button>
          </>
        )}

        {/* Firmware Version / Update Pill */}
        {renderFwButton()}

        {/* Light / Dark Mode Toggle */}
        <button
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
