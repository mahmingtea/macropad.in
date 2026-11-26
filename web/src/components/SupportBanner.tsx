import React from 'react';
import { Heart } from 'lucide-react';
import { PRODUCT_CONFIG } from '../config/product';

interface SupportBannerProps {
  title?: string;
  description?: string;
}

/**
 * Low-key support callout displayed at the end of DIY build and STL download flows.
 */
export const SupportBanner: React.FC<SupportBannerProps> = ({
  title = 'Support this open-source project',
  description = 'All firmware, STLs, and Web Studio tools are free to use and remix. If this build saved you time, tips help fund prototypes and updates.',
}) => {
  return (
    <div className="support-banner">
      <div className="support-banner-copy">
        <div className="support-banner-title-row">
          <Heart size={15} className="support-banner-heart" />
          <strong>{title}</strong>
        </div>
        <p>{description}</p>
      </div>
      <a
        href={PRODUCT_CONFIG.supportUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="support-banner-btn"
      >
        <Heart size={14} />
        <span>Support via Razorpay</span>
      </a>
    </div>
  );
};
