import type React from 'react';
import { useEffect, useRef } from 'react';
import { X, Lightbulb, Check, RotateCcw, Sun, Moon, Clock } from 'lucide-react';
import { DEVICE_SHORTCUTS } from '../config/deviceShortcuts';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import type { LedSleepConfig, OsColors, OsMode } from '../types/macropad';

const COLOR_PALETTE = [
  '#FF0000', // Red (General default)
  '#00FF00', // Green (Numpad default)
  '#0000FF', // Pure Blue (Media default)
  '#FF3366', // Coral
  '#00E676', // Mint
  '#38BDF8', // Cyan
  '#0078D4', // Azure
  '#9D4EDD', // Purple
  '#8B5CF6', // Violet
  '#FF9E00', // Amber (Timeline default)
  '#F59E0B', // Golden
  '#EF4444', // Red
  '#EC4899', // Fuchsia
  '#FFFFFF', // White (Mac OS default)
  '#14B8A6', // Teal
];

export interface RgbSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  isConnected: boolean;
  activeProfileName?: string;
  activeProfileColor?: string;
  onChangeProfileColor: (hex: string) => void;
  osMode?: OsMode;
  osColors?: OsColors;
  onChangeOsColor: (modeKey: OsMode, hex: string) => void;
  brightness?: number;
  onChangeBrightness: (brightness: number) => void;
  onResetColors: () => void;
  ledSleep?: LedSleepConfig;
  onChangeLedSleep: (mode: string, timeoutSec?: number) => void;
}

export function RgbSettingsModal({
  isOpen,
  onClose,
  isConnected,
  activeProfileName = 'Profile',
  activeProfileColor = '#FF3366',
  onChangeProfileColor,
  osMode = 'win',
  osColors = { mac: '#FFFFFF', win: '#0078D4' },
  onChangeOsColor,
  brightness = 50,
  onChangeBrightness,
  onResetColors,
  ledSleep = { mode: 'timeout', timeoutSec: 300 },
  onChangeLedSleep,
}: RgbSettingsModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  useBodyScrollLock(Boolean(isOpen));

  // Automatically close dialog if the device disconnects
  useEffect(() => {
    if (isConnected === false && isOpen) {
      onClose();
    }
  }, [isConnected, isOpen, onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else {
      if (dialog.open) {
        dialog.close();
      }
    }
  }, [isOpen]);

  const handleClickBackdrop = (event: React.MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog || event.target !== dialog) return;

    const rect = dialog.getBoundingClientRect();
    const isInsideContent = (
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width
    );

    if (!isInsideContent) {
      onClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="rgb-modal-dialog"
      aria-labelledby="rgb-dialog-title"
      closedby="any"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={handleClickBackdrop}
    >
      <div className="rgb-dialog-content">
        {/* Header */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Lightbulb size={18} style={{ color: 'var(--accent)' }} />
            <h2 id="rgb-dialog-title" className="modal-title">Indicator Light Colors</h2>
          </div>
          <button className="ghost icon-btn" onClick={onClose} aria-label="Close dialog" type="button">
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="modal-body">
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.4 }}>
            Two small indicator lights directly under the Mode button show the active OS and Profile.
            Customize their colors below.
          </p>

          {/* Visual Indicator Preview */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '28px',
              padding: '16px',
              background: 'light-dark(#161b22, #0d1117)',
              borderRadius: '12px',
              border: '1px solid var(--border-color)',
            }}
          >
            {/* OS Light Preview */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
              <div
                style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '50%',
                  background: osMode === 'mac' ? osColors.mac : osColors.win,
                  opacity: 0.2 + (brightness / 100) * 0.8,
                  boxShadow: `0 0 ${Math.round(8 + (brightness / 100) * 12)}px ${osMode === 'mac' ? osColors.mac : osColors.win}, 0 0 ${Math.round(16 + (brightness / 100) * 20)}px ${osMode === 'mac' ? osColors.mac : osColors.win}88`,
                  border: '2px solid rgba(255, 255, 255, 0.4)',
                  transition: 'all 0.15s ease',
                }}
              />
              <span style={{ fontSize: '0.72rem', color: '#8b949e', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                OS ({osMode.toUpperCase()})
              </span>
            </div>

            <div style={{ width: '1px', height: '44px', background: '#30363d' }} />

            {/* Profile Light Preview */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
              <div
                style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '50%',
                  background: activeProfileColor,
                  opacity: 0.2 + (brightness / 100) * 0.8,
                  boxShadow: `0 0 ${Math.round(8 + (brightness / 100) * 12)}px ${activeProfileColor}, 0 0 ${Math.round(16 + (brightness / 100) * 20)}px ${activeProfileColor}88`,
                  border: '2px solid rgba(255, 255, 255, 0.4)',
                  transition: 'all 0.15s ease',
                }}
              />
              <span style={{ fontSize: '0.72rem', color: '#8b949e', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                Profile ({activeProfileName})
              </span>
            </div>
          </div>

          {/* Section 1: Active Profile Indicator Color */}
          <div className="rgb-section">
            <label className="form-label" style={{ marginBottom: '8px', display: 'flex', justifyContent: 'space-between' }}>
              <span>Profile Light Color ({activeProfileName})</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>{activeProfileColor}</span>
            </label>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              {COLOR_PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => onChangeProfileColor(c)}
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    backgroundColor: c,
                    border: c === activeProfileColor ? '2px solid #ffffff' : '1px solid rgba(0,0,0,0.2)',
                    boxShadow: c === activeProfileColor ? `0 0 8px ${c}` : 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'transform 0.1s ease',
                  }}
                  title={c}
                >
                  {c === activeProfileColor && <Check size={14} color={c === '#FFFFFF' ? '#000' : '#fff'} />}
                </button>
              ))}

              <input
                type="color"
                value={activeProfileColor}
                onChange={(e) => onChangeProfileColor(e.target.value)}
                style={{
                  width: '34px',
                  height: '34px',
                  padding: '2px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-color)',
                  background: 'none',
                  cursor: 'pointer',
                }}
                title="Custom Color Picker"
              />
            </div>
          </div>

          {/* Section 2: Operating System Mode Colors */}
          <div className="rgb-section">
            <label className="form-label" style={{ marginBottom: '8px' }}>
              OS Indicator Color
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              {/* macOS Color */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>macOS  Mode</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="color"
                    value={osColors.mac || '#FFFFFF'}
                    onChange={(e) => onChangeOsColor('mac', e.target.value)}
                    style={{
                      width: '32px',
                      height: '32px',
                      padding: '2px',
                      borderRadius: '6px',
                      border: '1px solid var(--border-color)',
                      cursor: 'pointer',
                    }}
                  />
                  <input
                    type="text"
                    value={osColors.mac || '#FFFFFF'}
                    onChange={(e) => onChangeOsColor('mac', e.target.value)}
                    maxLength={7}
                    style={{
                      fontSize: '0.8rem',
                      fontFamily: 'var(--font-mono)',
                      padding: '4px 8px',
                      width: '90px',
                    }}
                  />
                </div>
              </div>

              {/* Windows Color */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Windows ⊞ Mode</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="color"
                    value={osColors.win || '#0078D4'}
                    onChange={(e) => onChangeOsColor('win', e.target.value)}
                    style={{
                      width: '32px',
                      height: '32px',
                      padding: '2px',
                      borderRadius: '6px',
                      border: '1px solid var(--border-color)',
                      cursor: 'pointer',
                    }}
                  />
                  <input
                    type="text"
                    value={osColors.win || '#0078D4'}
                    onChange={(e) => onChangeOsColor('win', e.target.value)}
                    maxLength={7}
                    style={{
                      fontSize: '0.8rem',
                      fontFamily: 'var(--font-mono)',
                      padding: '4px 8px',
                      width: '90px',
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Indicator LED Brightness */}
          <div className="rgb-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Sun size={16} style={{ color: 'var(--accent)' }} />
                <label htmlFor="modal-brightness-slider" className="form-label" style={{ margin: 0 }}>
                  Indicator LED Brightness
                </label>
              </div>
              <span className="brightness-pill">{brightness}%</span>
            </div>

            <div className="brightness-slider-wrap">
              <input
                id="modal-brightness-slider"
                type="range"
                className="brightness-slider"
                min="5"
                max="100"
                step="5"
                value={brightness}
                aria-label="Indicator LED Brightness"
                aria-valuetext={`${brightness}%`}
                onChange={(e) => onChangeBrightness && onChangeBrightness(Number(e.target.value))}
              />
            </div>

            <div className="brightness-presets">
              {[10, 25, 50, 75, 100].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`brightness-preset-btn ${brightness === preset ? 'active' : ''}`}
                  onClick={() => onChangeBrightness && onChangeBrightness(preset)}
                >
                  {preset}%
                </button>
              ))}
            </div>
          </div>

          {/* Section 4: LED Sleep & Power Saving */}
          <div className="rgb-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Moon size={16} style={{ color: 'var(--accent)' }} />
                <label className="form-label" style={{ margin: 0 }}>
                  LED Sleep & Power Saving
                </label>
              </div>
              <span className="brightness-pill">
                {ledSleep.mode === 'timeout'
                  ? `${Math.round(ledSleep.timeoutSec / 60)}m Timeout`
                  : ledSleep.mode === 'always_on'
                  ? 'Always On'
                  : 'Always Off'}
              </span>
            </div>

            {/* Mode Selection Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '12px' }}>
              <button
                type="button"
                className={`sleep-mode-btn ${ledSleep.mode === 'timeout' ? 'active' : ''}`}
                onClick={() => onChangeLedSleep && onChangeLedSleep('timeout', ledSleep.timeoutSec || 300)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '10px 8px',
                  borderRadius: '8px',
                  border: ledSleep.mode === 'timeout' ? '2px solid var(--accent)' : '1px solid var(--border-color)',
                  background: ledSleep.mode === 'timeout' ? 'rgba(56, 189, 248, 0.12)' : 'var(--bg-subtle, rgba(125, 125, 125, 0.05))',
                  color: ledSleep.mode === 'timeout' ? 'var(--accent)' : 'var(--text-main)',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.8rem',
                }}
              >
                <Clock size={18} />
                <span>Idle Timeout</span>
              </button>

              <button
                type="button"
                className={`sleep-mode-btn ${ledSleep.mode === 'always_on' ? 'active' : ''}`}
                onClick={() => onChangeLedSleep && onChangeLedSleep('always_on', ledSleep.timeoutSec || 300)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '10px 8px',
                  borderRadius: '8px',
                  border: ledSleep.mode === 'always_on' ? '2px solid var(--accent)' : '1px solid var(--border-color)',
                  background: ledSleep.mode === 'always_on' ? 'rgba(56, 189, 248, 0.12)' : 'var(--bg-subtle, rgba(125, 125, 125, 0.05))',
                  color: ledSleep.mode === 'always_on' ? 'var(--accent)' : 'var(--text-main)',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.8rem',
                }}
              >
                <Sun size={18} />
                <span>Always On</span>
              </button>

              <button
                type="button"
                className={`sleep-mode-btn ${ledSleep.mode === 'always_off' ? 'active' : ''}`}
                onClick={() => onChangeLedSleep && onChangeLedSleep('always_off', ledSleep.timeoutSec || 300)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '10px 8px',
                  borderRadius: '8px',
                  border: ledSleep.mode === 'always_off' ? '2px solid var(--accent)' : '1px solid var(--border-color)',
                  background: ledSleep.mode === 'always_off' ? 'rgba(56, 189, 248, 0.12)' : 'var(--bg-subtle, rgba(125, 125, 125, 0.05))',
                  color: ledSleep.mode === 'always_off' ? 'var(--accent)' : 'var(--text-main)',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.8rem',
                }}
              >
                <Moon size={18} />
                <span>Always Off</span>
              </button>
            </div>

            {/* Mode Description */}
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '0 0 10px 0', lineHeight: 1.4 }}>
              {ledSleep.mode === 'timeout' &&
                'LEDs automatically shut off after the selected idle duration (default 5 min). Pressing any key, rotating the knob, or pressing mode wakes them immediately.'}
              {ledSleep.mode === 'always_on' &&
                'LEDs remain illuminated continuously without sleeping.'}
              {ledSleep.mode === 'always_off' &&
                'LEDs remain completely OFF. When mode or OS is switched, LEDs illuminate for 2.5 seconds to show the new state, then turn off.'}
            </p>

            {/* Idle Timeout duration selector (only visible when in timeout mode) */}
            {ledSleep.mode === 'timeout' && (
              <div style={{ marginTop: '8px', marginBottom: '12px' }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                  Idle Sleep Delay:
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {[
                    { label: '1 min', sec: 60 },
                    { label: '2 min', sec: 120 },
                    { label: '5 min', sec: 300 },
                    { label: '10 min', sec: 600 },
                    { label: '15 min', sec: 900 },
                    { label: '30 min', sec: 1800 },
                  ].map((preset) => (
                    <button
                      key={preset.sec}
                      type="button"
                      className={`brightness-preset-btn ${ledSleep.timeoutSec === preset.sec ? 'active' : ''}`}
                      onClick={() => onChangeLedSleep && onChangeLedSleep('timeout', preset.sec)}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Hardware Combos Info Card */}
            <div
              style={{
                marginTop: '10px',
                padding: '10px 12px',
                background: 'var(--bg-subtle, rgba(125, 125, 125, 0.08))',
                borderRadius: '8px',
                border: '1px solid var(--border-color)',
                fontSize: '0.76rem',
                color: 'var(--text-main)',
              }}
            >
              <div style={{ fontWeight: 700, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <span>💡 Hardware Quick Shortcuts (on the pad):</span>
              </div>
              <ul style={{ margin: 0, paddingLeft: '18px', lineHeight: 1.6, color: 'var(--text-muted)' }}>
                {DEVICE_SHORTCUTS.filter((s) => s.category === 'lighting').map((s) => (
                  <li key={s.id}>
                    <strong style={{ color: 'var(--accent)' }}>{s.combo}</strong>: {s.action}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="modal-footer">
          <button
            type="button"
            className="ghost"
            onClick={onResetColors}
            style={{ fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '5px' }}
          >
            <RotateCcw size={13} />
            <span>Reset Defaults</span>
          </button>

          <button type="button" className="primary" onClick={onClose} autoFocus>
            <span>Done</span>
          </button>
        </div>
      </div>
    </dialog>
  );
}
