import type React from 'react';
import { useState } from 'react';
import { RotateCcw, RotateCw, CircleDot } from 'lucide-react';
import type { KnobDirection, OsMode } from '../types/macropad';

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

export interface RotaryKnobProps {
  encoder?: string[];
  encoderLabel?: string;
  onTurnCcw?: (code: string) => void;
  onTurnCw?: (code: string) => void;
  onClickKnob?: (code: string) => void;
  onSelectKnob?: () => void;
  isSelected?: boolean;
  rotationDeg?: number;
  isTwisting?: KnobDirection | null;
  isPressed?: boolean;
  osMode?: OsMode | string;
}

export function RotaryKnob({
  encoder,
  encoderLabel,
  onTurnCcw,
  onTurnCw,
  onClickKnob,
  onSelectKnob,
  isSelected,
  rotationDeg = 0,
  isTwisting = null,
  isPressed = false,
  osMode = 'win',
}: RotaryKnobProps) {
  const isMac = osMode === 'mac';
  const [knobRotation, setKnobRotation] = useState(0);
  const effectiveRotation = knobRotation + rotationDeg;

  const rawCcw = (encoder && encoder[0]) || 'VOL-';
  const rawCw = (encoder && encoder[1]) || 'VOL+';
  const rawClick = (encoder && encoder[2]) || 'MUTE';

  const ccwDisplay = formatEncoderKey(rawCcw, isMac);
  const cwDisplay = formatEncoderKey(rawCw, isMac);
  const clickDisplay = formatEncoderKey(rawClick, isMac);

  const handleTurnCcw = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setKnobRotation((prev) => prev - 24);
    if (onTurnCcw) onTurnCcw(rawCcw);
  };

  const handleTurnCw = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setKnobRotation((prev) => prev + 24);
    if (onTurnCw) onTurnCw(rawCw);
  };

  const handleClick = (e: React.MouseEvent<HTMLElement>) => {
    e.stopPropagation();
    if (onClickKnob) onClickKnob(rawClick);
    if (onSelectKnob) onSelectKnob();
  };

  return (
    <div
      className={`rotary-knob-cluster ${isSelected ? 'selected' : ''}`}
      onClick={onSelectKnob}
      title="Click to configure Rotary Encoder settings"
    >
      <div className="knob-label-header">
        <span className="knob-badge">KNOB</span>
        <span className="knob-hud-text">{encoderLabel || 'System Volume'}</span>
      </div>

      <div className="knob-interactive-row">
        {/* Turn CCW Quick Button */}
        <button
          type="button"
          className="knob-quick-btn ccw"
          onClick={handleTurnCcw}
          title={`Rotate Left (CCW) — ${ccwDisplay}`}
        >
          <RotateCcw size={13} />
          <span>{ccwDisplay}</span>
        </button>

        {/* 3D Cylindrical Bronze Knob Body */}
        <div
          className={`knob-cylinder-outer ${isTwisting ? `twisting ${isTwisting}` : ''} ${isPressed ? 'pressed' : ''}`}
          onClick={handleClick}
          title="Click knob to trigger press action / select in Inspector"
        >
          <div
            className="knob-cylinder-cap"
            style={{ transform: `rotate(${effectiveRotation}deg)` }}
          >
            {/* Concentric knurled texture ring */}
            <div className="knob-knurling-ring" />
            {/* Tactile indicator dot / notch */}
            <div className="knob-indicator-dot" />
          </div>
        </div>

        {/* Turn CW Quick Button */}
        <button
          type="button"
          className="knob-quick-btn cw"
          onClick={handleTurnCw}
          title={`Rotate Right (CW) — ${cwDisplay}`}
        >
          <span>{cwDisplay}</span>
          <RotateCw size={13} />
        </button>
      </div>

      {/* Knob Click Action Status */}
      <div className="knob-click-pill" onClick={handleClick}>
        <CircleDot size={11} />
        <span>Press: <strong>{clickDisplay}</strong></span>
      </div>
    </div>
  );
}
