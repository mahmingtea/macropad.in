import React from 'react';
import {
  Cpu,
  ArrowUpCircle,
  CheckCircle2,
  PowerOff,
  Sparkles,
  Lightbulb,
  BookmarkPlus,
  Radio,
  Download,
} from 'lucide-react';
import { PRODUCT_CONFIG } from '../config/product';

export interface DeviceToolbarProps {
  osMode: 'mac' | 'win';
  onChangeOsMode: (mode: 'mac' | 'win') => void;
  firmwareDiff?: {
    status?: 'checking' | 'update_available' | 'up_to_date' | 'legacy_unknown' | 'error' | null;
    webVersion?: string;
    deviceVersion?: string;
  } | null;
  isCheckingFirmware?: boolean;
  onOpenFirmwareModal: () => void;
  onDisconnect: () => void;
  onOpenAiModal?: () => void;
  onOpenRgbModal?: () => void;
  onSaveCurrentSlotToPc?: () => void;
  onReadFromDevice?: () => void;
  onPing?: () => void;
}

export function DeviceToolbar({
  osMode,
  onChangeOsMode,
  firmwareDiff,
  isCheckingFirmware,
  onOpenFirmwareModal,
  onDisconnect,
  onOpenAiModal,
  onOpenRgbModal,
  onSaveCurrentSlotToPc,
  onReadFromDevice,
  onPing,
}: DeviceToolbarProps) {
  const fwStatus = firmwareDiff?.status;

  const renderFwButton = () => {
    if (fwStatus === 'update_available' && firmwareDiff?.webVersion) {
      return (
        <button
          type="button"
          className="fw-pill update-available"
          onClick={onOpenFirmwareModal}
          title={`Firmware update v${firmwareDiff.webVersion} available (click to update)`}
        >
          <ArrowUpCircle size={14} />
          <span>Update to v{firmwareDiff.webVersion}</span>
        </button>
      );
    }

    if (fwStatus === 'up_to_date' && firmwareDiff?.deviceVersion) {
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
          title="Firmware info & changelog"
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
    <div className="device-toolbar" role="region" aria-label="Device controls">
      {/* Left Group: Device Status, OS Switcher, Firmware Pill, Disconnect */}
      <div className="device-toolbar-left">
        {/* Connection status badge */}
        <div className="device-status-badge" title="Physical device connected via Web Serial">
          <span className="status-dot connected" />
          <span>{PRODUCT_CONFIG.name}</span>
        </div>

        {/* OS Mode Switcher */}
        <div
          className="os-toggle-group"
          role="group"
          aria-label="Target Operating System"
          title="Switches primary modifier bindings (CMD  for macOS, CTRL ⊞ for Windows)"
        >
          <button
            type="button"
            className={`os-pill-btn ${osMode === 'mac' ? 'active' : ''}`}
            onClick={() => onChangeOsMode('mac')}
            aria-pressed={osMode === 'mac'}
          >
             Mac
          </button>
          <button
            type="button"
            className={`os-pill-btn ${osMode === 'win' ? 'active' : ''}`}
            onClick={() => onChangeOsMode('win')}
            aria-pressed={osMode === 'win'}
          >
            ⊞ Win
          </button>
        </div>

        {/* Firmware Version / Update Button */}
        {renderFwButton()}

        {/* Optional Diagnostics (Ping / Read) */}
        {onReadFromDevice && (
          <button
            type="button"
            className="ghost"
            onClick={onReadFromDevice}
            title="Re-read current profiles from device"
            style={{ padding: '5px 9px', fontSize: '0.8rem' }}
          >
            <Download size={13} />
            <span>Read</span>
          </button>
        )}

        {onPing && (
          <button
            type="button"
            className="ghost"
            onClick={onPing}
            title="Ping device over serial"
            style={{ padding: '5px 9px', fontSize: '0.8rem' }}
          >
            <Radio size={13} />
            <span>Ping</span>
          </button>
        )}

        {/* Disconnect Button */}
        <button
          type="button"
          className="ghost device-disconnect-btn"
          onClick={onDisconnect}
          title="Disconnect serial connection"
        >
          <PowerOff size={14} />
          <span>Disconnect</span>
        </button>
      </div>

      {/* Right Group: Preset Creation & Quick Actions */}
      <div className="device-toolbar-right">
        {onOpenAiModal && (
          <button
            type="button"
            className="ghost ai-action-btn"
            onClick={onOpenAiModal}
            title="Create a custom preset with AI (ChatGPT / Claude)"
            style={{
              fontSize: '0.8rem',
              padding: '6px 12px',
              color: '#a855f7',
              borderColor: 'rgba(168, 85, 247, 0.3)',
            }}
          >
            <Sparkles size={14} />
            <span>AI Preset</span>
          </button>
        )}

        {onOpenRgbModal && (
          <button
            type="button"
            className="ghost"
            onClick={onOpenRgbModal}
            title="Configure indicator light colors"
            style={{ fontSize: '0.8rem', padding: '6px 10px', color: 'var(--accent)' }}
          >
            <Lightbulb size={14} />
            <span>Light Colors</span>
          </button>
        )}

        {onSaveCurrentSlotToPc && (
          <button
            type="button"
            className="ghost"
            onClick={onSaveCurrentSlotToPc}
            title="Save active profile as a preset in Local Library"
            style={{ fontSize: '0.8rem', padding: '6px 12px' }}
          >
            <BookmarkPlus size={14} />
            <span>Save to Library</span>
          </button>
        )}
      </div>
    </div>
  );
}
