import { Usb, Box, ArrowRight, AlertTriangle, Wrench, Smartphone } from 'lucide-react';
import { PRODUCT_CONFIG } from '../config/product';

export interface DeviceConnectHeroProps {
  onConnect: () => void;
  isSupported?: boolean;
  connectionError?: string | null;
  onSwitchToGuide?: () => void;
  onSwitchToBuild?: () => void;
}

export function DeviceConnectHero({
  onConnect,
  isSupported = true,
  connectionError = null,
  onSwitchToGuide,
  onSwitchToBuild,
}: DeviceConnectHeroProps) {
  const isMobile =
    typeof navigator !== 'undefined' &&
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  const isLinux =
    typeof navigator !== 'undefined' && /Linux/i.test(navigator.userAgent) && !isMobile;

  if (isMobile) {
    return (
      <div className="device-connect-hero">
        <div className="device-connect-card">
          <div className="device-connect-icon-glow">
            <Smartphone size={32} />
          </div>

          <h2 className="device-connect-title">Explore on Mobile</h2>
          <p className="device-connect-desc">
            Web Serial hardware connection requires a desktop Chromium browser (Chrome, Edge, Brave, Arc) with a USB-C cable.
            While visiting on mobile, you can explore the complete hardware build guide and inspect the 3D case model.
          </p>

          <div className="device-connect-mobile-actions">
            {onSwitchToBuild && (
              <button
                type="button"
                className="primary device-connect-btn mobile-primary"
                onClick={onSwitchToBuild}
                title="Explore the Hardware Build Guide, Pinout Table, and Visual BOM"
              >
                <Wrench size={18} />
                <span>Explore Build Guide &amp; Pinout</span>
              </button>
            )}

            <div className="device-connect-mobile-sub-row">
              {onSwitchToGuide && (
                <button
                  type="button"
                  className="ghost fallback-btn"
                  onClick={onSwitchToGuide}
                  title="Inspect 3D case model and download STLs"
                >
                  <Box size={14} />
                  <span>3D Case &amp; STLs</span>
                  <ArrowRight size={13} />
                </button>
              )}
            </div>
          </div>

          <div className="device-connect-fallback">
            <span className="fallback-text">
              To configure hardware key bindings and flash firmware, open this site on your desktop PC or Mac.
            </span>
          </div>
        </div>
      </div>
    );
  }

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

        {/* Browser Notice (if unsupported) or Connection Error */}
        {!isSupported ? (
          <div className="device-connect-warning">
            <AlertTriangle size={18} />
            <div>
              <strong>Web Serial Not Supported:</strong> This browser doesn't support the Web Serial API.
              Please switch to Google Chrome, Microsoft Edge, Brave, Arc, or Opera to connect your hardware.
            </div>
          </div>
        ) : connectionError ? (
          <div className="device-connect-warning" role="alert">
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Could not open serial port:</strong> {connectionError}
              {isLinux && (
                <div style={{ marginTop: 6, fontSize: '0.8rem', opacity: 0.92 }}>
                  On Linux (Arch/CachyOS), add your user to <code>uucp</code> (<code>dialout</code> on Ubuntu/Debian),
                  wait a moment if <code>ModemManager</code> is probing <code>/dev/ttyACM*</code>, or use a non-Flatpak browser build:
                  {' '}<code>sudo usermod -aG uucp $USER</code> (then log out &amp; back in).
                </div>
              )}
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

        {/* Offline Fallback / Build & 3D Guide Hints */}
        <div className="device-connect-fallback" style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'center' }}>
          <span className="fallback-text">
            Building your macropad or working offline?
          </span>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
            {onSwitchToBuild && (
              <button
                type="button"
                className="ghost fallback-btn"
                onClick={onSwitchToBuild}
                title="Explore the Hardware Build Guide, Pinout Table, and Visual BOM"
              >
                <Wrench size={14} />
                <span>Build Guide &amp; Pinout</span>
                <ArrowRight size={13} />
              </button>
            )}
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
