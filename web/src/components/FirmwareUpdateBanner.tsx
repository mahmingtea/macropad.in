import React from 'react';
import { Cpu } from 'lucide-react';

interface FirmwareUpdateBannerProps {
  webVersion: string;
  deviceVersion: string;
  onDismiss: () => void;
  onReview: () => void;
}

/**
 * Dismissible top banner prompting users when newer device firmware is available.
 */
export const FirmwareUpdateBanner: React.FC<FirmwareUpdateBannerProps> = ({
  webVersion,
  deviceVersion,
  onDismiss,
  onReview,
}) => {
  return (
    <div className="fw-update-banner" role="status">
      <div className="fw-update-banner-text">
        <Cpu size={16} />
        <span>
          <strong>Firmware Update Available (v{webVersion}):</strong> Your device is currently on v
          {deviceVersion}. Your profiles stay untouched.
        </span>
      </div>
      <div className="fw-update-banner-actions">
        <button type="button" className="ghost" onClick={onDismiss}>
          Later
        </button>
        <button type="button" className="primary" onClick={onReview}>
          Review &amp; Update
        </button>
      </div>
    </div>
  );
};
