import React from 'react';
import { ExternalLink, Heart } from 'lucide-react';
import { PRODUCT_CONFIG } from '../config/product';

/**
 * Sticky global footer displaying project brand, GitHub link, and support link.
 */
export const AppFooter: React.FC = () => {
  return (
    <footer className="app-footer">
      <div className="app-footer-inner">
        <span className="app-footer-brand">
          <strong>{PRODUCT_CONFIG.title}</strong> · Open-Source Macro Pad
        </span>
        <div className="app-footer-links">
          <a
            href={PRODUCT_CONFIG.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="app-footer-link"
          >
            <span>GitHub</span>
            <ExternalLink size={12} />
          </a>
          <span className="app-footer-sep" aria-hidden="true">·</span>
          <a
            href={PRODUCT_CONFIG.supportUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="app-footer-link app-footer-support"
          >
            <Heart size={13} />
            <span>Support me</span>
          </a>
        </div>
      </div>
    </footer>
  );
};
