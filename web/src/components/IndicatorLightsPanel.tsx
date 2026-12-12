import React from 'react';
import { Lightbulb, Sun, Moon } from 'lucide-react';
import { LedSleepConfig } from '../utils/profileUtils';

interface IndicatorLightsPanelProps {
  osMode: 'mac' | 'win';
  osColors: { mac?: string; win?: string };
  profileColor: string;
  brightness: number;
  ledSleep: LedSleepConfig;
  onOpenPaletteModal: () => void;
  onChangeOsColor: (modeKey: 'mac' | 'win', hex: string) => void;
  onToggleOsMode: () => void;
  onChangeProfileColor: (hex: string) => void;
  onChangeBrightness: (brightness: number) => void;
  onChangeLedSleep: (mode: string, timeoutSec?: number) => void;
}

const BRIGHTNESS_PRESETS = [10, 25, 50, 75, 100];
const SLEEP_MODES = [
  { id: 'timeout', label: '⏱ Idle Timeout' },
  { id: 'always_on', label: '☀️ Always On' },
  { id: 'always_off', label: '🌙 Always Off' },
];
const TIMEOUT_PRESETS = [
  { label: '1m', sec: 60 },
  { label: '2m', sec: 120 },
  { label: '5m', sec: 300 },
  { label: '10m', sec: 600 },
  { label: '15m', sec: 900 },
  { label: '30m', sec: 1800 },
];

/**
 * Studio Inspector panel for customizing OS LED, Profile LED, brightness, and idle sleep behavior.
 */
export const IndicatorLightsPanel: React.FC<IndicatorLightsPanelProps> = ({
  osMode,
  osColors,
  profileColor,
  brightness,
  ledSleep,
  onOpenPaletteModal,
  onChangeOsColor,
  onToggleOsMode,
  onChangeProfileColor,
  onChangeBrightness,
  onChangeLedSleep,
}) => {
  const activeOsHex =
    osMode === 'mac' ? osColors?.mac || '#FFFFFF' : osColors?.win || '#0078D4';
  const pickerOsHex = /^#[0-9A-Fa-f]{6}$/.test(activeOsHex)
    ? activeOsHex
    : osMode === 'mac'
    ? '#FFFFFF'
    : '#0078D4';

  const activeProfileHex = profileColor || '#FF3366';

  return (
    <div className="studio-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Lightbulb size={18} color="var(--accent)" />
          <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700 }}>Indicator Lights Settings</h3>
        </div>
        <button
          type="button"
          className="primary"
          onClick={onOpenPaletteModal}
          style={{ fontSize: '0.78rem', padding: '5px 10px' }}
        >
          Palette Dialog
        </button>
      </div>

      <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.4 }}>
        The device indicates active states through two small lights directly under the Mode button:
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
        {/* OS Indicator */}
        <div className="studio-card" style={{ padding: '14px', background: 'var(--bg-subtle)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <div
              style={{
                width: '14px',
                height: '14px',
                borderRadius: '50%',
                backgroundColor: activeOsHex,
                boxShadow: `0 0 8px ${activeOsHex}`,
                border: '1px solid var(--border-color)',
              }}
            />
            <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>OS Indicator</span>
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
            Active: <strong>{osMode === 'mac' ? ' macOS' : '⊞ Windows'}</strong>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
            <input
              type="color"
              aria-label={`${osMode === 'mac' ? 'macOS' : 'Windows'} indicator color`}
              value={pickerOsHex}
              onChange={(e) => onChangeOsColor(osMode, e.target.value.toUpperCase())}
              style={{ width: '28px', height: '28px', padding: '1px', borderRadius: '4px', cursor: 'pointer' }}
            />
            <span style={{ fontSize: '0.74rem', fontFamily: 'var(--font-mono)' }}>{activeOsHex}</span>
          </div>
          <button
            type="button"
            className="ghost"
            onClick={onToggleOsMode}
            style={{ fontSize: '0.76rem', padding: '4px 8px', width: '100%', justifyContent: 'center' }}
          >
            Toggle OS Mode (Combo Test)
          </button>
        </div>

        {/* Profile Indicator */}
        <div className="studio-card" style={{ padding: '14px', background: 'var(--bg-subtle)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <div
              style={{
                width: '14px',
                height: '14px',
                borderRadius: '50%',
                backgroundColor: activeProfileHex,
                boxShadow: `0 0 8px ${activeProfileHex}`,
              }}
            />
            <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>Profile Indicator</span>
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
            Color: <strong>{activeProfileHex}</strong>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <input
              type="color"
              value={activeProfileHex}
              onChange={(e) => onChangeProfileColor(e.target.value)}
              style={{ width: '28px', height: '28px', padding: '1px', borderRadius: '4px', cursor: 'pointer' }}
            />
            <span style={{ fontSize: '0.74rem', fontFamily: 'var(--font-mono)' }}>{activeProfileHex}</span>
          </div>
        </div>

        {/* Indicator LED Brightness Control */}
        <div className="brightness-card" style={{ gridColumn: 'span 2' }}>
          <div className="brightness-header">
            <div className="brightness-title-row">
              <Sun size={15} style={{ color: 'var(--accent)' }} />
              <label htmlFor="workbench-brightness-slider" style={{ fontSize: '0.82rem', fontWeight: 700, margin: 0, cursor: 'pointer' }}>
                LED Brightness
              </label>
            </div>
            <span className="brightness-pill">{brightness}%</span>
          </div>

          <div className="brightness-slider-wrap">
            <input
              id="workbench-brightness-slider"
              type="range"
              className="brightness-slider"
              min="10"
              max="100"
              step="5"
              value={brightness}
              aria-label="Indicator LED Brightness"
              aria-valuetext={`${brightness}%`}
              onChange={(e) => onChangeBrightness(Number(e.target.value))}
            />
          </div>

          <div className="brightness-presets">
            {BRIGHTNESS_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                className={`brightness-preset-btn ${brightness === preset ? 'active' : ''}`}
                onClick={() => onChangeBrightness(preset)}
              >
                {preset}%
              </button>
            ))}
          </div>
        </div>

        {/* LED Sleep & Power Saving Card */}
        <div className="brightness-card" style={{ gridColumn: 'span 2' }}>
          <div className="brightness-header">
            <div className="brightness-title-row">
              <Moon size={15} style={{ color: 'var(--accent)' }} />
              <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                LED Sleep &amp; Power Saving
              </span>
            </div>
            <span className="brightness-pill">
              {ledSleep.mode === 'timeout'
                ? `${Math.round(ledSleep.timeoutSec / 60)}m Timeout`
                : ledSleep.mode === 'always_on'
                ? 'Always On'
                : 'Always Off'}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', marginTop: '4px', marginBottom: '8px' }}>
            {SLEEP_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`brightness-preset-btn ${ledSleep.mode === m.id ? 'active' : ''}`}
                onClick={() => onChangeLedSleep(m.id, ledSleep.timeoutSec || 300)}
                style={{ padding: '6px 4px', fontSize: '0.74rem' }}
              >
                {m.label}
              </button>
            ))}
          </div>

          {ledSleep.mode === 'timeout' && (
            <div className="brightness-presets" style={{ marginTop: '4px' }}>
              {TIMEOUT_PRESETS.map((p) => (
                <button
                  key={p.sec}
                  type="button"
                  className={`brightness-preset-btn ${ledSleep.timeoutSec === p.sec ? 'active' : ''}`}
                  onClick={() => onChangeLedSleep('timeout', p.sec)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
