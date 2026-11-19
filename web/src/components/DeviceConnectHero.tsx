import React from 'react';
import { Usb, Laptop, ArrowRight, AlertTriangle, ShieldCheck, Sparkles } from 'lucide-react';
import { PRODUCT_CONFIG } from '../config/product';

export interface DeviceConnectHeroProps {
  onConnect: () => void;
  isSupported?: boolean;
  onSwitchToLibrary: () => void;
}

export function DeviceConnectHero({
  onConnect,
  isSupported = true,
  onSwitchToLibrary,
}: DeviceConnectHeroProps) {
  return (
    <div className="device-connect-hero">
      <div className="device-connect-card">
        {/* Glowing Hardware/USB Badge */}
        <div className="device-connect-icon-glow">
          <Usb size={34} />
        </div>

        {/* Title & Context */}
        <h2 className="device-connect-title">Connect {PRODUCT_CONFIG.name}</h2>
        <p className="device-connect-desc">
          Plug in your 3x3 Macro Pad via USB-C and connect via Web Serial to customize
          your key bindings, rotary knob controls, indicator colors, and firmware.
        </p>

        {/* Browser Notice (if unsupported) */}
        {!isSupported ? (
          <div className="device-connect-warning">
            <AlertTriangle size={18} />
            <div>
              <strong>Web Serial Not Supported:</strong> This browser doesn't support the Web Serial API.
              Please switch to Google Chrome, Microsoft Edge, Brave, Arc, or Opera to connect your hardware.
            </div>
          </div>
        ) : null}

        {/* Big Prominent Connect Button */}
        <div className="device-connect-cta-row">
          <button
            type="button"
            className="primary device-connect-btn"
            onClick={onConnect}
            disabled={!isSupported}
            title={PRODUCT_CONFIG.connectTitle}
          >
            <Usb size={20} />
            <span>Connect Device</span>
          </button>
        </div>

        {/* Offline Fallback / Local Library Hint */}
        <div className="device-connect-fallback">
          <span className="fallback-text">
            No hardware plugged in right now?
          </span>
          <button
            type="button"
            className="ghost fallback-btn"
            onClick={onSwitchToLibrary}
            title="Design and organize presets in the Local Library without hardware"
          >
            <Laptop size={14} />
            <span>Browse Local Library Offline</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
