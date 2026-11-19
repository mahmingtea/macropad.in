import React from 'react';
import { Usb, PowerOff, Upload, Download, Radio, Sun, Moon, Cpu, ArrowUpCircle, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';
import { PRODUCT_CONFIG } from '../config/product';

export function Header({
  isConnected,
  isDirty = false,
  isSaving = false,
  onSave,
  syncStatus = 'idle',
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
          title="Firmware info & changelog"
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
          title={`Firmware update v${firmwareDiff.webVersion} available`}
        >
          <ArrowUpCircle size={14} />
          <span>Update</span>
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
          title="Device firmware does not support web updates yet"
        >
          <Cpu size={14} />
          <span>Firmware</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        className="ghost fw-pill"
        onClick={onOpenFirmwareModal}
        title="Check device firmware updates"
      >
        <Cpu size={14} />
        <span>{isCheckingFirmware ? 'Checking FW...' : 'Firmware'}</span>
      </button>
    );
  };
  return (
    <header className="app-header">
      <div className="brand-area">
        <div>
          <h1 className="brand-title">{PRODUCT_CONFIG.title}</h1>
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
          <button className="primary" onClick={onConnect} title={PRODUCT_CONFIG.connectTitle}>
            <Usb size={15} />
            <span>Connect Device</span>
          </button>
        ) : (
          <>
            {/* Hardware Save Status Badge */}
            <div
              className={`sync-status-pill ${isSaving ? 'syncing' : isDirty ? 'pending' : 'synced'}`}
              title={
                isSaving
                  ? 'Saving changes to device...'
                  : isDirty
                  ? 'You have unsaved changes'
                  : 'All profiles saved on device'
              }
            >
              {isSaving ? (
                <>
                  <Loader2 size={13} className="spin" />
                  <span>Saving...</span>
                </>
              ) : isDirty ? (
                <>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#f59e0b', display: 'inline-block' }} />
                  <span>Unsaved</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={13} />
                  <span>Saved</span>
                </>
              )}
            </div>

            {isDirty && (
              <button
                type="button"
                className="primary sync-btn"
                onClick={onSave}
                title="Save changes to device"
                disabled={isSaving}
                style={{ padding: '6px 14px', fontSize: '0.82rem', fontWeight: 600 }}
              >
                {isSaving ? (
                  <>
                    <Loader2 size={14} className="spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Upload size={14} />
                    <span>Save</span>
                  </>
                )}
              </button>
            )}

            <button onClick={onReadFromDevice} title="Re-fetch profiles from device">
              <Download size={15} />
              <span>Read</span>
            </button>

            <button onClick={onPing} title="Ping device over serial">
              <Radio size={15} />
              <span>Ping</span>
            </button>

            <button className="ghost" onClick={() => onDisconnect(true)} title="Disconnect serial port">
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
