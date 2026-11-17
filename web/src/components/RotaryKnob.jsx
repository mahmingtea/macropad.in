import React, { useState } from 'react';
import { RotateCcw, RotateCw, CircleDot } from 'lucide-react';

function formatEncoderKey(key) {
  if (!key) return '';
  const upper = String(key).trim().toUpperCase();
  const map = {
    'VOLD': 'VOL-',
    'VOLUME_DOWN': 'VOL-',
    'VOLU': 'VOL+',
    'VOLUME_UP': 'VOL+',
    'BACKSPACE': 'BSPC',
    'BKSP': 'BSPC',
    'BSPC': 'BSPC',
    'ENTER': 'ENTER',
    'RETURN': 'ENTER',
    'ENT': 'ENTER',
    'ESCAPE': 'ESC',
    'ESC': 'ESC',
    'DELETE': 'DEL',
    'DEL': 'DEL',
    'SPACE': 'SPACE',
    'SPACEBAR': 'SPACE',
    'CAPSLOCK': 'CAPS',
    'MUTE': 'MUTE',
    'PLAY_PAUSE': 'PLAY',
    'MPLY': 'PLAY',
    'NEXT_TRACK': 'NEXT',
    'MNXT': 'NEXT',
    'PREV_TRACK': 'PREV',
    'MPRV': 'PREV',
  };
  if (map[upper]) return map[upper];
  return key;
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
}) {
  const [knobRotation, setKnobRotation] = useState(0);
  const effectiveRotation = knobRotation + rotationDeg;

  const rawCcw = (encoder && encoder[0]) || 'VOL-';
  const rawCw = (encoder && encoder[1]) || 'VOL+';
  const rawClick = (encoder && encoder[2]) || 'MUTE';

  const ccwDisplay = formatEncoderKey(rawCcw);
  const cwDisplay = formatEncoderKey(rawCw);
  const clickDisplay = formatEncoderKey(rawClick);

  const handleTurnCcw = (e) => {
    e.stopPropagation();
    setKnobRotation((prev) => prev - 24);
    if (onTurnCcw) onTurnCcw(rawCcw);
  };

  const handleTurnCw = (e) => {
    e.stopPropagation();
    setKnobRotation((prev) => prev + 24);
    if (onTurnCw) onTurnCw(rawCw);
  };

  const handleClick = (e) => {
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
          title={`Rotate Left (CCW) — ${rawCcw}`}
        >
          <RotateCcw size={12} className="knob-quick-icon" />
          <span className="knob-quick-text">{ccwDisplay}</span>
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
          title={`Rotate Right (CW) — ${rawCw}`}
        >
          <span className="knob-quick-text">{cwDisplay}</span>
          <RotateCw size={12} className="knob-quick-icon" />
        </button>
      </div>

      {/* Knob Click Action Status (Strict 1-line no-shift pill) */}
      <div
        className="knob-click-pill"
        onClick={handleClick}
        title={`Knob Press Action: ${rawClick}`}
      >
        <CircleDot size={11} className="knob-click-icon" />
        <span className="knob-click-content">
          <span className="knob-click-label">Press:</span>
          <strong className="knob-click-code">{clickDisplay}</strong>
        </span>
      </div>
    </div>
  );
}
