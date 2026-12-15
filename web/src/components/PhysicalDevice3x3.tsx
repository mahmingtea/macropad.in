import { useState, useId } from 'react';
import { X } from 'lucide-react';
import { RotaryKnob } from './RotaryKnob';
import { PRODUCT_CONFIG } from '../config/product';
import type { DeviceProfile, KnobDirection, OsColors, OsMode } from '../types/macropad';

function formatKeyDisplay(code: string | undefined, osMode = 'win'): string {
  if (!code || typeof code !== 'string') return '';
  const trimmed = code.trim();
  const upper = trimmed.toUpperCase();

  // Volume key aliases
  if (upper === 'VOLD' || upper === 'VOLUME_DOWN') return 'VOL-';
  if (upper === 'VOLU' || upper === 'VOLUME_UP') return 'VOL+';
  if (upper === 'EMOJI_PICKER' || upper === 'EMOJI') return 'EMOJI';
  if (upper === 'WIN+.' || upper === 'CTRL+CMD+SPACE') return 'EMOJI';
  if (upper.startsWith('TEXT(') && upper.endsWith(')')) {
    const t = trimmed.slice(5, -1);
    return `TXT "${t}"`;
  }
  if (upper.startsWith('MACRO(') && upper.endsWith(')')) {
    const inner = trimmed.slice(6, -1);
    const tokens = inner.split(',').filter(Boolean);
    const keyTokens = tokens.filter((t) => !/^\d+$/.test(t.trim()));
    return `MACRO (${keyTokens.length})`;
  }

  if (upper === 'CMD+CMD+Q' || upper === 'CTRL+CMD+Q') return 'CTRL+CMD+Q';

  if (osMode === 'mac') {
    const macMap: Record<string, string> = {
      'CTRL+C': 'CMD+C',
      'CTRL+V': 'CMD+V',
      'CTRL+X': 'CMD+X',
      'CTRL+A': 'CMD+A',
      'CTRL+Z': 'CMD+Z',
      'CTRL+Y': 'CMD+SHIFT+Z',
      'CTRL+S': 'CMD+S',
      'CTRL+F': 'CMD+F',
      'CTRL+P': 'CMD+P',
      'CTRL+W': 'CMD+W',
      'CTRL+/': 'CMD+/',
      'CTRL+B': 'CMD+B',
      'CTRL+SHIFT+P': 'CMD+SHIFT+P',
      'ALT+TAB': 'CMD+TAB',
      'WIN+SHIFT+S': 'CMD+SHIFT+4',
      'WIN+L': 'CTRL+CMD+Q',
      'CTRL+CMD+Q': 'CTRL+CMD+Q',
      'WIN+.': 'CTRL+CMD+SPACE',
      'WIN+;': 'CTRL+CMD+SPACE',
      'CTRL+CMD+SPACE': 'CTRL+CMD+SPACE',
      'CMD+SHIFT+4': 'CMD+SHIFT+4',
    };
    let res = macMap[upper] || (upper.startsWith('MOD+') ? 'CMD+' + trimmed.slice(4) : trimmed);
    return res.replace(/\bALT\b/g, 'OPT').replace(/\bLALT\b/g, 'OPT').replace(/\bRALT\b/g, 'OPT');
  } else if (osMode === 'win') {
    const winMap: Record<string, string> = {
      'CMD+C': 'CTRL+C',
      'CMD+V': 'CTRL+V',
      'CMD+X': 'CTRL+X',
      'CMD+A': 'CTRL+A',
      'CMD+Z': 'CTRL+Z',
      'CMD+SHIFT+Z': 'CTRL+Y',
      'CMD+S': 'CTRL+S',
      'CMD+F': 'CTRL+F',
      'CMD+P': 'CTRL+P',
      'CMD+W': 'CTRL+W',
      'CMD+/': 'CTRL+/',
      'CMD+B': 'CTRL+B',
      'CMD+SHIFT+P': 'CTRL+SHIFT+P',
      'CMD+TAB': 'ALT+TAB',
      'CMD+SHIFT+4': 'WIN+SHIFT+S',
      'WIN+SHIFT+S': 'WIN+SHIFT+S',
      'CTRL+CMD+Q': 'WIN+L',
      'CMD+CMD+Q': 'WIN+L',
      'WIN+L': 'WIN+L',
      'CTRL+CMD+SPACE': 'WIN+.',
      'WIN+.': 'WIN+.',
    };
    let res = winMap[upper] || (upper.startsWith('MOD+') ? 'CTRL+' + trimmed.slice(4) : upper.startsWith('CMD+') ? 'CTRL+' + trimmed.slice(4) : trimmed);
    return res.replace(/\bOPT\b/g, 'ALT').replace(/\bOPTION\b/g, 'ALT').replace(/\bLOPT\b/g, 'ALT').replace(/\bROPT\b/g, 'ALT');
  }
  return trimmed;
}

export interface PhysicalDevice3x3Props {
  profile?: Partial<DeviceProfile>;
  activeProfileIdx?: number;
  totalProfiles?: number;
  selectedKeyIdx?: number | null;
  onSelectKey?: (idx: number) => void;
  onHoverKey?: (idx: number, label?: string, rawCode?: string) => void;
  onLeaveKey?: () => void;
  onTurnKnobCcw?: () => void;
  onTurnKnobCw?: () => void;
  onClickKnob?: () => void;
  onSelectKnob?: () => void;
  isKnobSelected?: boolean;
  osMode?: OsMode;
  osColors?: OsColors;
  isConnected?: boolean;
  onConnect?: () => void;
  pressedKeys?: Set<number> | null;
  knobRotationDeg?: number;
  isKnobTwisting?: KnobDirection | null;
  isKnobPressed?: boolean;
  onCycleProfile?: () => void;
  onToggleOsMode?: () => void;
  onChangeOsColor?: (mode: OsMode, color: string) => void;
  onChangeProfileColor?: (color: string) => void;
}

export function PhysicalDevice3x3({
  profile,
  activeProfileIdx,
  totalProfiles,
  selectedKeyIdx,
  onSelectKey,
  onHoverKey,
  onLeaveKey,
  onTurnKnobCcw,
  onTurnKnobCw,
  onClickKnob,
  onSelectKnob,
  isKnobSelected,
  osMode = 'win',
  osColors = { mac: '#FFFFFF', win: '#0078D4' },
  isConnected = false,
  onConnect,
  pressedKeys,
  knobRotationDeg = 0,
  isKnobTwisting = null,
  isKnobPressed = false,
  onCycleProfile,
  onToggleOsMode,
  onChangeOsColor,
  onChangeProfileColor,
}: PhysicalDevice3x3Props) {
  const currentProfile = profile || {};
  const keymap = currentProfile.keymap || new Array(9).fill('NO');
  const labels = currentProfile.key_labels || new Array(9).fill('');
  const profileColor = currentProfile.color || '#FF3366';
  const osColor = osMode === 'mac' ? (osColors?.mac || '#FFFFFF') : (osColors?.win || '#0078D4');
  const validOsSwatch = /^#[0-9A-Fa-f]{6}$/.test(osColor) ? osColor : (osMode === 'mac' ? '#FFFFFF' : '#0078D4');
  const validProfileSwatch = /^#[0-9A-Fa-f]{6}$/.test(profileColor) ? profileColor : '#FF3366';
  const quickColorsPopoverId = useId();

  // Simulated top button state
  const [isTopBtnHeld, setIsTopBtnHeld] = useState(false);

  const handleTopButtonDown = () => {
    setIsTopBtnHeld(true);
  };

  const handleTopButtonUp = () => {
    if (isTopBtnHeld) {
      setIsTopBtnHeld(false);
      if (onCycleProfile) onCycleProfile();
    }
  };

  const handleKnobClickInternal = () => {
    if (isTopBtnHeld) {
      // Combo: Top Button + Knob Push toggles OS!
      if (onToggleOsMode) onToggleOsMode();
    } else {
      if (onClickKnob) onClickKnob();
    }
  };

  return (
    <div className="physical-device-wrapper">
      {/* 3D-Printed Outer Enclosure Case for 3x3 Mini */}
      <div className="physical-device-case mini-3x3">
        {/* Top USB-C Cable Connector */}
        <div className="device-cable-header">
          <div className={`usb-cable-strain ${isConnected ? 'connected' : ''}`} />
          <div
            className={`usb-cable-connector ${isConnected ? 'connected' : ''}`}
            onClick={!isConnected ? onConnect : undefined}
            title={isConnected ? `USB-C Connected — ${PRODUCT_CONFIG.connectedStatus}` : 'USB-C Disconnected — Click to connect'}
            style={{ cursor: !isConnected ? 'pointer' : 'default' }}
          >
            <span className={`usb-status-dot ${isConnected ? 'active' : ''}`} />
            <span className="usb-icon-symbol">
              {isConnected ? '⏚ USB-C CONNECTED' : '⏚ USB-C'}
            </span>
          </div>
        </div>

        {/* Recessed Main Bed (Unified 3-Column Faceplate Grid) */}
        <div className="device-recessed-bed mini-bed">
          {/* Top-Left (Col 1, Row 1): Mode Key (Normal Mechanical Switch) */}
          <div
            className={`tactile-keycap keycap-accent mode-keycap ${isTopBtnHeld ? 'physical-pressed' : ''}`}
            onMouseDown={handleTopButtonDown}
            onMouseUp={handleTopButtonUp}
            onTouchStart={handleTopButtonDown}
            onTouchEnd={handleTopButtonUp}
            title="Mode Key (Normal Switch)&#10;• Tap: Switch Profile&#10;• Hold + Click Knob: Toggle OS Mode (Mac / Windows)"
          >
            <span className="keycap-coord">MODE</span>
            <div className="keycap-dish">
              <span className="keycap-label">MODE</span>
              <span className="keycap-code">PROFILE</span>
            </div>
          </div>

          {/* Col 1, Row 2: 2 Small Indicator Lights Centered Between Mode Key & Key 1 */}
          <button
            type="button"
            popovertarget={quickColorsPopoverId}
            className="ghost mini-lights-under-mode"
            aria-label={`Change active ${osMode === 'mac' ? 'Mac' : 'Windows'} and ${currentProfile.name || 'Profile'} indicator colors`}
          >
            {/* Light 1: OS */}
            <span className="mini-light-item">
              <span className="mini-light-hole">
                <span
                  className="mini-light-glow"
                  style={{
                    backgroundColor: osColor,
                    boxShadow: `0 0 6px ${osColor}, 0 0 12px ${osColor}99`,
                  }}
                />
              </span>
              <span className="mini-light-label">OS</span>
            </span>

            {/* Light 2: Profile */}
            <span className="mini-light-item">
              <span className="mini-light-hole">
                <span
                  className="mini-light-glow"
                  style={{
                    backgroundColor: profileColor,
                    boxShadow: `0 0 6px ${profileColor}, 0 0 12px ${profileColor}99`,
                  }}
                />
              </span>
              <span className="mini-light-label">Profile</span>
            </span>
          </button>

          {/* Top-Right (Col 3, Rows 1-2): Rotary Encoder Knob */}
          <div className="mini-knob-col">
            <RotaryKnob
              encoder={currentProfile.encoder}
              encoderLabel={currentProfile.encoder_label}
              onTurnCcw={onTurnKnobCcw}
              onTurnCw={onTurnKnobCw}
              onClickKnob={handleKnobClickInternal}
              onSelectKnob={onSelectKnob}
              isSelected={isKnobSelected}
              rotationDeg={knobRotationDeg}
              isTwisting={isKnobTwisting}
              isPressed={isKnobPressed || (isTopBtnHeld && isKnobPressed)}
              osMode={osMode}
            />
          </div>

          {/* Lower Cluster (Row 3, All Cols): 3x3 Mechanical Switch Matrix (9 Keys) */}
          <div className="device-matrix-cluster mini-matrix-cluster">
            <div className="matrix-plate">
              <div className="matrix-grid grid-3x3">
                {Array.from({ length: 9 }).map((_, idx) => {
                  const row = Math.floor(idx / 3);
                  const col = idx % 3;
                  const label = labels[idx] || `Key ${idx + 1}`;
                  const rawCode = keymap[idx] || 'NO';
                  const displayCode = formatKeyDisplay(rawCode, osMode);
                  const isSelected = idx === selectedKeyIdx;
                  const isPhysicallyPressed = pressedKeys ? pressedKeys.has(idx) : false;

                  const isAccent = col === 2;

                  return (
                    <div
                      key={idx}
                      className={`tactile-keycap ${isAccent ? 'keycap-accent' : 'keycap-standard'} ${isSelected ? 'selected' : ''} ${isPhysicallyPressed ? 'physical-pressed' : ''}`}
                      onClick={() => onSelectKey(idx)}
                      onMouseEnter={() => onHoverKey && onHoverKey(idx, label, rawCode)}
                      onMouseLeave={() => onLeaveKey && onLeaveKey()}
                      title={`Key #${idx + 1} (Row ${row}, Col ${col})&#10;Label: ${label}&#10;Keycode: ${rawCode}`}
                    >
                      <span className="keycap-coord">K{idx + 1}</span>
                      <div className="keycap-dish">
                        <span className="keycap-label">{label}</span>
                        <span className="keycap-code">{displayCode || '—'}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Case Bottom Footnote Badge */}
        <div className="device-case-footer">
          <span className="device-badge-text">{PRODUCT_CONFIG.brand}</span>
          <span
            className="device-badge-profile"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: profileColor,
                boxShadow: `0 0 6px ${profileColor}`,
                display: 'inline-block',
              }}
            />
            <span>{currentProfile.name || `Profile ${activeProfileIdx + 1}`}</span>
          </span>
        </div>
      </div>

      {/* Quick 2-Color Indicator Popover (Focused OS + Active Profile Color Picker) */}
      <div
        id={quickColorsPopoverId}
        popover="auto"
        className="mini-lights-popover"
        aria-label="Quick indicator colors"
      >
        <div className="mini-popover-header">
          <span className="mini-popover-title">Indicator Colors</span>
          <button
            type="button"
            className="ghost mini-popover-close"
            popovertarget={quickColorsPopoverId}
            popovertargetaction="hide"
            aria-label="Close color picker"
          >
            <X size={14} />
          </button>
        </div>

        <div className="mini-popover-rows">
          {/* Active OS Light Color */}
          <div className="mini-popover-row">
            <div className="mini-popover-label-group">
              <span className="mini-popover-name">OS Light</span>
              <span className="mini-popover-sub">{osMode === 'mac' ? ' macOS' : '⊞ Windows'}</span>
            </div>
            <div className="mini-popover-inputs">
              <input
                type="color"
                aria-label={`${osMode === 'mac' ? 'macOS' : 'Windows'} indicator color`}
                value={validOsSwatch}
                onChange={(e) => onChangeOsColor && onChangeOsColor(osMode, e.target.value.toUpperCase())}
                className="mini-popover-swatch"
              />
              <input
                type="text"
                aria-label={`${osMode === 'mac' ? 'macOS' : 'Windows'} hex color`}
                maxLength={7}
                value={osColor}
                onChange={(e) => onChangeOsColor && onChangeOsColor(osMode, e.target.value)}
                className="mini-popover-hex"
              />
            </div>
          </div>

          {/* Active Profile Light Color */}
          <div className="mini-popover-row">
            <div className="mini-popover-label-group">
              <span className="mini-popover-name">Profile Light</span>
              <span className="mini-popover-sub">
                #{activeProfileIdx + 1} {currentProfile.name || `Profile ${activeProfileIdx + 1}`}
              </span>
            </div>
            <div className="mini-popover-inputs">
              <input
                type="color"
                aria-label="Active profile indicator color"
                value={validProfileSwatch}
                onChange={(e) => onChangeProfileColor && onChangeProfileColor(e.target.value.toUpperCase())}
                className="mini-popover-swatch"
              />
              <input
                type="text"
                aria-label="Active profile hex color"
                maxLength={7}
                value={profileColor}
                onChange={(e) => onChangeProfileColor && onChangeProfileColor(e.target.value)}
                className="mini-popover-hex"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
