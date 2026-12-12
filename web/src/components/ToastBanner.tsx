import React from 'react';
import { AlertCircle, CheckCircle } from 'lucide-react';
import { ToastState } from '../hooks/useToast';

interface ToastBannerProps {
  toast: ToastState | null;
}

/**
 * Transient toast notification rendered in the lower-right viewport above the footer.
 */
export const ToastBanner: React.FC<ToastBannerProps> = ({ toast }) => {
  if (!toast) return null;

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '58px',
        right: '24px',
        backgroundColor: toast.isError ? 'var(--danger)' : 'var(--success)',
        color: '#ffffff',
        padding: '12px 18px',
        borderRadius: '8px',
        fontWeight: 600,
        fontSize: '0.88rem',
        boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        zIndex: 9999,
      }}
    >
      {toast.isError ? <AlertCircle size={16} /> : <CheckCircle size={16} />}
      <span>{toast.message}</span>
    </div>
  );
};
