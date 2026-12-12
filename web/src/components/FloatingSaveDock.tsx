import React from 'react';
import { Check, Loader2, Undo2 } from 'lucide-react';

interface FloatingSaveDockProps {
  changeCount: number;
  isConnected: boolean;
  isSaving: boolean;
  onDiscard: () => void;
  onSave: () => void;
}

/**
 * Floating dock anchored above the footer whenever draft profile edits differ from device flash.
 */
export const FloatingSaveDock: React.FC<FloatingSaveDockProps> = ({
  changeCount,
  isConnected,
  isSaving,
  onDiscard,
  onSave,
}) => {
  return (
    <div className="floating-save-dock" role="region" aria-label="Unsaved changes">
      <div className="floating-save-dock-info">
        <span className="floating-save-dock-dot" />
        <span className="floating-save-dock-text">
          {changeCount === 1 ? '1 unsaved change' : `${changeCount} unsaved changes`}
        </span>
      </div>
      <div className="floating-save-dock-actions">
        <button
          type="button"
          className="floating-save-dock-btn ghost"
          onClick={onDiscard}
          disabled={isSaving}
          title="Discard all unsaved edits and restore device configuration"
        >
          <Undo2 size={14} />
          <span>Discard Changes</span>
        </button>
        <button
          type="button"
          className="floating-save-dock-btn primary"
          onClick={onSave}
          disabled={isSaving}
          title={isConnected ? 'Save changes to device' : 'Connect device to save'}
        >
          {isSaving ? (
            <>
              <Loader2 size={14} className="spin" />
              <span>Saving...</span>
            </>
          ) : (
            <>
              <Check size={14} />
              <span>Save to Device</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
