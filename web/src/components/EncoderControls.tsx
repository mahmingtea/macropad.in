import type React from 'react';
import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Volume2,
  Scroll,
  Film,
  ZoomIn,
  Undo2,
  ArrowLeftRight,
  Check,
  RotateCcw,
  RotateCw,
  CircleDot,
  Sun,
  Keyboard,
  Layers,
  type LucideIcon,
} from 'lucide-react';
import { parseKeyboardEventToKMK } from '../utils/keystrokeRecorder';
import type { OsMode } from '../types/macropad';

type EncoderSlot = 'ccw' | 'cw' | 'click';

interface EncoderPresetItem {
  id: string;
  name: string;
  label: string;
  icon: LucideIcon;
  ccw: string;
  cw: string;
  click: string;
  badge: string;
  desc: string;
}

export interface EncoderControlsProps {
  encoder?: string[];
  encoderLabel?: string;
  onChangeEncoder: (encoder: string[]) => void;
  onChangeLabel: (label: string) => void;
  osMode?: OsMode;
}

function formatEncoderKey(key: string | undefined, isMac = false): string {
  if (!key) return '';
  const upper = String(key).toUpperCase();
  if (upper === 'VOLD' || upper === 'VOLUME_DOWN') return 'VOL-';
  if (upper === 'VOLU' || upper === 'VOLUME_UP') return 'VOL+';
  if (isMac) {
    return String(key).replace(/\bALT\b/g, 'OPT').replace(/\bLALT\b/g, 'OPT').replace(/\bRALT\b/g, 'OPT');
  }
  return key;
}

const SLOT_META: Record<EncoderSlot, { title: string; short: string; step: number }> = {
  ccw: { title: 'Turn Left', short: 'CCW', step: 1 },
  cw: { title: 'Turn Right', short: 'CW', step: 2 },
  click: { title: 'Knob Click', short: 'Click', step: 3 },
};

export function EncoderControls({
  encoder,
  encoderLabel,
  onChangeEncoder,
  onChangeLabel,
  osMode = 'win',
}: EncoderControlsProps) {
  const isMac = osMode === 'mac';

  const rawCcw = (encoder && encoder[0]) || 'VOL-';
  const rawCw = (encoder && encoder[1]) || 'VOL+';
  const rawClick = (encoder && encoder[2]) || 'MUTE';

  const ccw = formatEncoderKey(rawCcw, isMac);
  const cw = formatEncoderKey(rawCw, isMac);
  const click = formatEncoderKey(rawClick, isMac);

  const [recordingSlot, setRecordingSlot] = useState<EncoderSlot | null>(null);
  const [isSequenceMode, setIsSequenceMode] = useState(false);
  const [lastRecorded, setLastRecorded] = useState<{ slot: EncoderSlot; code: string } | null>(null);
  const pendingModifierRef = useRef<string | null>(null);
  const latestEncoderRef = useRef<string[]>([ccw, cw, click]);

  useEffect(() => {
    latestEncoderRef.current = [ccw, cw, click];
  }, [ccw, cw, click]);

  // Preset definitions
  const PRESETS: EncoderPresetItem[] = [
    {
      id: 'volume',
      name: 'System Volume',
      label: 'System Volume',
      icon: Volume2,
      ccw: 'VOL-',
      cw: 'VOL+',
      click: 'MUTE',
      badge: 'VOL- / VOL+',
      desc: 'Master audio volume · Click to Mute',
    },
    {
      id: 'scroll',
      name: 'Page Scroll',
      label: 'Page Scroll',
      icon: Scroll,
      ccw: 'PGUP',
      cw: 'PGDN',
      click: 'ENT',
      badge: 'PGUP / PGDN',
      desc: 'Document & web scrolling · Click for Enter',
    },
    {
      id: 'timeline',
      name: 'Timeline Scrub',
      label: 'Timeline Scrub',
      icon: Film,
      ccw: 'LEFT',
      cw: 'RGHT',
      click: 'SPACE',
      badge: 'LEFT / RGHT',
      desc: 'Video / audio timeline scrub · Click for Play/Pause',
    },
    {
      id: 'zoom',
      name: 'Zoom Canvas',
      label: 'Zoom Canvas',
      icon: ZoomIn,
      ccw: isMac ? 'CMD+-' : 'CTRL+-',
      cw: isMac ? 'CMD+=' : 'CTRL+=',
      click: isMac ? 'CMD+0' : 'CTRL+0',
      badge: isMac ? '⌘- / ⌘+' : 'CTRL- / CTRL+',
      desc: 'Figma, IDE & browser zoom · Click for 100% reset',
    },
    {
      id: 'undo',
      name: 'Undo & Redo',
      label: 'Undo & Redo',
      icon: Undo2,
      ccw: isMac ? 'CMD+Z' : 'CTRL+Z',
      cw: isMac ? 'CMD+SHIFT+Z' : 'CTRL+Y',
      click: 'ESC',
      badge: isMac ? '⌘Z / ⇧⌘Z' : 'CTRL+Z / CTRL+Y',
      desc: 'Quick history steps · Click for Escape',
    },
    {
      id: 'tabs',
      name: 'Tab Switcher',
      label: 'Tab Switcher',
      icon: ArrowLeftRight,
      ccw: isMac ? 'CMD+SHIFT+[' : 'CTRL+PGUP',
      cw: isMac ? 'CMD+SHIFT+]' : 'CTRL+PGDN',
      click: isMac ? 'CMD+W' : 'CTRL+W',
      badge: isMac ? '⌘[ / ⌘]' : 'CTRL+PGUP / PGDN',
      desc: 'Cycle browser & IDE tabs · Click to close tab',
    },
    {
      id: 'arrows',
      name: 'Arrow Nav',
      label: 'Arrow Nav',
      icon: ArrowLeftRight,
      ccw: 'LEFT',
      cw: 'RGHT',
      click: 'ENT',
      badge: 'LEFT / RGHT',
      desc: 'Horizontal slider & item nav · Click to Select',
    },
    {
      id: 'brightness',
      name: 'Brightness',
      label: 'Brightness',
      icon: Sun,
      ccw: 'BRIGHTNESS_DOWN',
      cw: 'BRIGHTNESS_UP',
      click: 'NO',
      badge: 'BRIGHTNESS',
      desc: 'Screen backlight level adjustment',
    },
  ];

  // Check if current configuration matches any preset
  const matchedPreset = PRESETS.find(
    (p) =>
      formatEncoderKey(p.ccw) === ccw &&
      formatEncoderKey(p.cw) === cw &&
      p.click.toUpperCase() === click.toUpperCase()
  );

  const commitRecordedKey = useCallback(
    (code: string) => {
      if (!recordingSlot) return;
      const cleanCode = isMac ? code.replace(/\bALT\b/g, 'OPT') : code;
      const [curCcw, curCw, curClick] = latestEncoderRef.current;
      let nextEncoder: string[];

      if (recordingSlot === 'ccw') {
        nextEncoder = [cleanCode, curCw, curClick];
      } else if (recordingSlot === 'cw') {
        nextEncoder = [curCcw, cleanCode, curClick];
      } else {
        nextEncoder = [curCcw, curCw, cleanCode];
      }

      latestEncoderRef.current = nextEncoder;
      onChangeEncoder(nextEncoder);
      setLastRecorded({ slot: recordingSlot, code: cleanCode });

      if (isSequenceMode) {
        if (recordingSlot === 'ccw') {
          setRecordingSlot('cw');
        } else if (recordingSlot === 'cw') {
          setRecordingSlot('click');
        } else {
          setRecordingSlot(null);
          setIsSequenceMode(false);
        }
      } else {
        setRecordingSlot(null);
      }
    },
    [recordingSlot, isSequenceMode, onChangeEncoder]
  );

  // Live Keystroke Recording Listener (supports key combinations + standalone modifiers)
  useEffect(() => {
    if (!recordingSlot) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;

      if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) {
        pendingModifierRef.current = e.key;
        return;
      }

      pendingModifierRef.current = null;
      const result = parseKeyboardEventToKMK(e, osMode);
      if (result && result.code) {
        commitRecordedKey(result.code);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (
        pendingModifierRef.current === e.key &&
        ['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)
      ) {
        e.preventDefault();
        e.stopPropagation();
        pendingModifierRef.current = null;
        const result = parseKeyboardEventToKMK(e, osMode);
        if (result && result.code) {
          commitRecordedKey(result.code);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    window.addEventListener('keyup', handleKeyUp, { capture: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
      window.removeEventListener('keyup', handleKeyUp, { capture: true });
    };
  }, [recordingSlot, osMode, commitRecordedKey]);

  const blurActiveInput = () => {
    if (document.activeElement && 'blur' in document.activeElement) {
      (document.activeElement as HTMLElement).blur();
    }
  };

  const handleToggleSlotRecord = (slot: EncoderSlot) => {
    blurActiveInput();
    pendingModifierRef.current = null;
    setIsSequenceMode(false);
    setRecordingSlot((prev) => (prev === slot ? null : slot));
  };

  const handleToggleSequenceRecord = () => {
    blurActiveInput();
    pendingModifierRef.current = null;
    if (recordingSlot && isSequenceMode) {
      setRecordingSlot(null);
      setIsSequenceMode(false);
    } else {
      setLastRecorded(null);
      setIsSequenceMode(true);
      setRecordingSlot('ccw');
    }
  };

  const handleCancelRecording = (e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.stopPropagation();
    pendingModifierRef.current = null;
    setRecordingSlot(null);
    setIsSequenceMode(false);
  };

  const applyPreset = (preset: EncoderPresetItem) => {
    pendingModifierRef.current = null;
    setRecordingSlot(null);
    setIsSequenceMode(false);
    setLastRecorded(null);
    const cleanCcw = isMac ? preset.ccw.replace(/\bALT\b/g, 'OPT') : preset.ccw;
    const cleanCw = isMac ? preset.cw.replace(/\bALT\b/g, 'OPT') : preset.cw;
    const cleanClick = isMac ? preset.click.replace(/\bALT\b/g, 'OPT') : preset.click;
    onChangeEncoder([cleanCcw, cleanCw, cleanClick]);
    onChangeLabel(preset.label);
  };

  const handleManualKeyChange = (newCcw: string, newCw: string, newClick: string) => {
    const cleanCcw = isMac ? newCcw.replace(/\bALT\b/g, 'OPT') : newCcw;
    const cleanCw = isMac ? newCw.replace(/\bALT\b/g, 'OPT') : newCw;
    const cleanClick = isMac ? newClick.replace(/\bALT\b/g, 'OPT') : newClick;
    const next = [cleanCcw, cleanCw, cleanClick];
    latestEncoderRef.current = next;
    onChangeEncoder(next);
  };

  return (
    <div className="studio-card inspector-card">
      <div className="studio-card-header">
        <div className="card-heading">
          <RotateCw size={15} color="var(--accent)" />
          <span>Rotary Encoder (Knob)</span>
          {!matchedPreset && <span className="custom-active-tag">Custom</span>}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="knob-hud-badge">
            {encoderLabel || (matchedPreset ? matchedPreset.label : 'Custom')}
          </span>
        </div>
      </div>

      {/* Prominent Keystroke Recorder Banner */}
      <div style={{ marginBottom: '12px' }}>
        <button
          type="button"
          className={`record-keystroke-btn ${recordingSlot ? 'recording' : ''}`}
          onClick={recordingSlot ? handleCancelRecording : handleToggleSequenceRecord}
          title="Click to record Turn Left, Turn Right, and Knob Click keystrokes in sequence"
        >
          <div className="record-btn-content">
            <span className={`record-pulse-dot ${recordingSlot ? 'active' : ''}`} />
            <span className="record-btn-text">
              {recordingSlot ? (
                isSequenceMode ? (
                  `Step ${SLOT_META[recordingSlot].step}/3 · Press key for ${SLOT_META[recordingSlot].title} (${SLOT_META[recordingSlot].short})...`
                ) : (
                  `Listening for ${SLOT_META[recordingSlot].title} (${SLOT_META[recordingSlot].short})... Press any key or combo`
                )
              ) : (
                <>
                  <Keyboard size={15} style={{ display: 'inline', verticalAlign: '-2px', marginRight: '6px' }} />
                  Record All Knob Keystrokes (Left → Right → Click)
                </>
              )}
            </span>
          </div>

          {recordingSlot ? (
            <span className="record-cancel-tag">Click to cancel</span>
          ) : lastRecorded ? (
            <span className="record-success-tag">
              <Check size={12} strokeWidth={3} style={{ display: 'inline', verticalAlign: '-1px', marginRight: '3px' }} />
              {SLOT_META[lastRecorded.slot].short}: {lastRecorded.code}
            </span>
          ) : null}
        </button>
      </div>

      {/* Always-Visible 3-Way Action Slots with Individual Record Keystroke Buttons */}
      <div className="encoder-box" style={{ marginBottom: '12px' }}>
        {/* Turn Left (CCW) */}
        <div className={`encoder-slot-card ${recordingSlot === 'ccw' ? 'recording' : ''}`}>
          <div className="encoder-slot-header">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '4px', margin: 0 }}>
              <RotateCcw size={13} />
              <span>Turn Left</span>
            </label>
            <button
              type="button"
              className={`record-inline-btn ${recordingSlot === 'ccw' ? 'recording' : ''}`}
              onClick={() => handleToggleSlotRecord('ccw')}
              title="Record a keystroke for rotating left (CCW)"
            >
              <Keyboard size={11} /> {recordingSlot === 'ccw' ? 'Press key...' : 'Record'}
            </button>
          </div>
          <input
            type="text"
            value={recordingSlot === 'ccw' ? 'Listening...' : ccw}
            onChange={(e) => handleManualKeyChange(e.target.value.toUpperCase(), cw, click)}
            placeholder="e.g. VOL-, LEFT"
          />
        </div>

        {/* Turn Right (CW) */}
        <div className={`encoder-slot-card ${recordingSlot === 'cw' ? 'recording' : ''}`}>
          <div className="encoder-slot-header">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '4px', margin: 0 }}>
              <RotateCw size={13} />
              <span>Turn Right</span>
            </label>
            <button
              type="button"
              className={`record-inline-btn ${recordingSlot === 'cw' ? 'recording' : ''}`}
              onClick={() => handleToggleSlotRecord('cw')}
              title="Record a keystroke for rotating right (CW)"
            >
              <Keyboard size={11} /> {recordingSlot === 'cw' ? 'Press key...' : 'Record'}
            </button>
          </div>
          <input
            type="text"
            value={recordingSlot === 'cw' ? 'Listening...' : cw}
            onChange={(e) => handleManualKeyChange(ccw, e.target.value.toUpperCase(), click)}
            placeholder="e.g. VOL+, RGHT"
          />
        </div>

        {/* Knob Click */}
        <div className={`encoder-slot-card ${recordingSlot === 'click' ? 'recording' : ''}`}>
          <div className="encoder-slot-header">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '4px', margin: 0 }}>
              <CircleDot size={13} />
              <span>Knob Click</span>
            </label>
            <button
              type="button"
              className={`record-inline-btn ${recordingSlot === 'click' ? 'recording' : ''}`}
              onClick={() => handleToggleSlotRecord('click')}
              title="Record a keystroke for pressing the knob"
            >
              <Keyboard size={11} /> {recordingSlot === 'click' ? 'Press key...' : 'Record'}
            </button>
          </div>
          <input
            type="text"
            value={recordingSlot === 'click' ? 'Listening...' : click}
            onChange={(e) => handleManualKeyChange(ccw, cw, e.target.value.toUpperCase())}
            placeholder="e.g. MUTE, ENT"
          />
        </div>
      </div>

      {/* Quick Click Keys + Knob Label Row */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(160px, 1fr) minmax(0, 1.5fr)',
        gap: '12px',
        alignItems: 'end',
        marginBottom: '16px',
        paddingBottom: '14px',
        borderBottom: '1px solid var(--border-color)',
      }}>
        <div className="form-field">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <label className="form-label">Rotary Knob Label</label>
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Max 16</span>
          </div>
          <input
            type="text"
            maxLength={16}
            value={encoderLabel || ''}
            onChange={(e) => onChangeLabel(e.target.value)}
            placeholder="e.g. System Volume, Timeline"
          />
        </div>

        <div>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
            Quick Keys for Knob Click:
          </span>
          <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
            {['MUTE', 'SPACE', 'ENT', 'ESC', 'PLAY', 'TAB', 'NO'].map((k) => (
              <button
                key={k}
                type="button"
                className={`ghost ${click.toUpperCase() === k ? 'active' : ''}`}
                style={{
                  fontSize: '0.68rem',
                  padding: '3px 7px',
                  borderColor: click.toUpperCase() === k ? 'var(--accent)' : undefined,
                  color: click.toUpperCase() === k ? 'var(--accent)' : undefined,
                }}
                onClick={() => handleManualKeyChange(ccw, cw, k)}
              >
                {k === 'NO' ? 'Disabled' : k}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Preset Library Grid */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <Layers size={13} />
            WORKFLOW PRESETS
          </span>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
            OS: {isMac ? 'macOS ' : 'Windows ⊞'}
          </span>
        </div>

        <div className="encoder-preset-grid">
          {PRESETS.map((p) => {
            const Icon = p.icon;
            const isActive = matchedPreset?.id === p.id;
            return (
              <div
                key={p.id}
                className={`encoder-preset-card ${isActive ? 'active' : ''}`}
                onClick={() => applyPreset(p)}
                title={`Apply ${p.name}`}
              >
                <div className="preset-card-top">
                  <div className="preset-card-title">
                    <Icon size={14} className="preset-icon" />
                    <span>{p.name}</span>
                  </div>
                  {isActive && (
                    <span className="preset-active-pill">
                      <Check size={11} strokeWidth={3} /> Active
                    </span>
                  )}
                </div>
                <div className="preset-card-badge">{p.badge}</div>
                <div className="preset-card-desc">{p.desc}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
