import React from 'react';
import { Usb, Laptop, Box, ArrowRight, AlertTriangle, ShieldCheck, Sparkles } from 'lucide-react';
import { PRODUCT_CONFIG } from '../config/product';

export interface DeviceConnectHeroProps {
  onConnect: () => void;
  isSupported?: boolean;
  onSwitchToLibrary: () => void;
  onSwitchToGuide?: () => void;
}

export function DeviceConnectHero({
  onConnect,
  isSupported = true,
  onSwitchToLibrary,
  onSwitchToGuide,
}: DeviceConnectHeroProps) {
  return (
    <div className="device-connect-hero">
      <div className="device-connect-card">
        {/* Glowing Hardware/USB Badge */}
        <div className="device-connect-icon-glow">
          <Usb size={34} />
        </div>

        {/* Title & Context */}
        <h2 className="device-connect-title">Connect Your Device</h2>
        <p className="device-connect-desc">
          Plug in your device via USB-C and connect via Web Serial to customize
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

        {/* Offline Fallback / Local Library & 3D Guide Hints */}
        <div className="device-connect-fallback" style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'center' }}>
          <span className="fallback-text">
            Building your macropad or working offline?
          </span>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              type="button"
              className="ghost fallback-btn"
              onClick={onSwitchToLibrary}
              title="Design and organize presets in the Local Library without hardware"
            >
              <Laptop size={14} />
              <span>Browse Local Library</span>
              <ArrowRight size={13} />
            </button>
            {onSwitchToGuide && (
              <button
                type="button"
                className="ghost fallback-btn"
                onClick={onSwitchToGuide}
                title="Explore the 3D case model and step-by-step assembly guide"
              >
                <Box size={14} />
                <span>3D Case &amp; Assembly Guide</span>
                <ArrowRight size={13} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
