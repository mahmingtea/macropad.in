import { useState, useEffect, useRef, useMemo } from 'react';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import {
  Sparkles,
  X,
  Copy,
  Check,
  ExternalLink,
  RotateCw,
  AlertTriangle,
  Download,
  CheckCircle2,
} from 'lucide-react';
import type { DeviceProfile, OsMode } from '../types/macropad';
import {
  SUGGESTED_APPS,
  generateAiProfilePrompt,
  parseAiProfile,
} from '../utils/aiProfileHelper';

export interface AiProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeSlotIdx?: number;
  osMode?: OsMode;
  onApplyToSlot?: (profile: DeviceProfile, slotIdx: number) => void;
  onDownloadPreset?: (profile: DeviceProfile) => void;
}

export function AiProfileModal({
  isOpen,
  onClose,
  activeSlotIdx = 0,
  osMode = 'mac',
  onApplyToSlot,
  onDownloadPreset,
}: AiProfileModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  useBodyScrollLock(Boolean(isOpen));
  const [selectedApp, setSelectedApp] = useState('Photoshop');
  const [customDetails, setCustomDetails] = useState('');
  const [pastedText, setPastedText] = useState('');
  const [hasCopied, setHasCopied] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [parsedProfile, setParsedProfile] = useState<DeviceProfile | null>(null);

  // Sync dialog visibility
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Generate current prompt
  const currentPrompt = useMemo(() => {
    return generateAiProfilePrompt(selectedApp, customDetails);
  }, [selectedApp, customDetails]);

  // Attempt parsing whenever pastedText changes
  useEffect(() => {
    if (!pastedText.trim()) {
      setParsedProfile(null);
      setParseError(null);
      return;
    }

    try {
      const result = parseAiProfile(pastedText, osMode);
      setParsedProfile(result);
      setParseError(null);
    } catch (err) {
      setParsedProfile(null);
      setParseError(err.message);
    }
  }, [pastedText, osMode]);

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(currentPrompt);
      setHasCopied(true);
      setTimeout(() => setHasCopied(false), 2200);
    } catch {
      // Fallback
      setHasCopied(true);
      setTimeout(() => setHasCopied(false), 2200);
    }
  };

  const handleSelectChip = (chip: (typeof SUGGESTED_APPS)[number]) => {
    setSelectedApp(chip.name);
    setCustomDetails('');
  };

  const handleApplyToSlot = () => {
    if (!parsedProfile || !onApplyToSlot) return;
    onApplyToSlot(parsedProfile, activeSlotIdx);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialogRef}
      className="fw-modal-dialog ai-profile-dialog"
      onCancel={onClose}
      aria-labelledby="ai-modal-title"
    >
      <div className="fw-modal-surface">
        {/* Header */}
        <div className="fw-modal-header">
          <div className="fw-modal-title-group">
            <div className="ai-modal-icon-badge">
              <Sparkles size={18} />
            </div>
            <div>
              <h2 id="ai-modal-title" className="fw-modal-title">
                AI Preset Studio
              </h2>
              <p className="fw-modal-subtitle">
                Generate tailored shortcuts for any application with Gemini, ChatGPT, or Claude
              </p>
            </div>
          </div>
          <button
            type="button"
            className="ghost fw-modal-close"
            onClick={onClose}
            aria-label="Close AI dialog"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="fw-modal-body ai-modal-body">
          {/* STEP 1: Generate Prompt */}
          <section className="ai-step-card">
            <div className="ai-step-header">
              <span className="ai-step-num">1</span>
              <div>
                <strong>Choose App & Copy Prompt</strong>
                <p>Pick a preset or type your custom app/game name.</p>
              </div>
            </div>

            <div className="ai-input-group">
              <input
                type="text"
                className="ai-app-input"
                placeholder="e.g. Photoshop, Blender, Final Cut, VS Code, Discord"
                value={selectedApp}
                onChange={(e) => setSelectedApp(e.target.value)}
              />
              <input
                type="text"
                className="ai-details-input"
                placeholder="Optional workflow (e.g. Sculpting, Color Grading, Debugging)"
                value={customDetails}
                onChange={(e) => setCustomDetails(e.target.value)}
              />
            </div>

            {/* Quick Pick Chips */}
            <div className="ai-chips-cloud">
              {SUGGESTED_APPS.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  className={`ai-chip ${selectedApp.toLowerCase() === item.name.toLowerCase() ? 'active' : ''}`}
                  onClick={() => handleSelectChip(item)}
                >
                  <span className="ai-chip-dot" style={{ backgroundColor: item.color }} />
                  <span>{item.name}</span>
                </button>
              ))}
            </div>

            <div className="ai-prompt-actions">
              <button
                type="button"
                className={`primary ai-copy-btn ${hasCopied ? 'copied' : ''}`}
                onClick={handleCopyPrompt}
              >
                {hasCopied ? <Check size={14} /> : <Copy size={14} />}
                <span>{hasCopied ? 'Prompt Copied!' : 'Copy AI Prompt'}</span>
              </button>

              <div className="ai-external-links">
                <a
                  href="https://gemini.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ai-ext-link"
                  title="Open Google Gemini in a new tab"
                >
                  <span>Gemini</span>
                  <ExternalLink size={12} />
                </a>
                <a
                  href="https://chatgpt.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ai-ext-link"
                  title="Open ChatGPT in a new tab"
                >
                  <span>ChatGPT</span>
                  <ExternalLink size={12} />
                </a>
                <a
                  href="https://claude.ai"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ai-ext-link"
                  title="Open Claude in a new tab"
                >
                  <span>Claude</span>
                  <ExternalLink size={12} />
                </a>
              </div>
            </div>
          </section>

          {/* STEP 2: Paste Response */}
          <section className="ai-step-card">
            <div className="ai-step-header">
              <span className="ai-step-num">2</span>
              <div>
                <strong>Paste AI Response</strong>
                <p>Paste the response text from the AI below (markdown is parsed automatically).</p>
              </div>
            </div>

            <textarea
              className="ai-paste-textarea"
              rows={4}
              placeholder={`Paste the AI's response here...\n\nExample:\n{\n  "name": "Blender",\n  "color": "#F5792A",\n  ...\n}`}
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
            />

            {parseError && (
              <div className="ai-error-box">
                <AlertTriangle size={15} />
                <span>{parseError}</span>
              </div>
            )}
          </section>

          {/* STEP 3: Live Visual Preview */}
          {parsedProfile && (
            <section className="ai-preview-card">
              <div className="ai-preview-header">
                <div className="ai-preview-badge">
                  <span
                    className="ai-preview-dot"
                    style={{ backgroundColor: parsedProfile.color }}
                  />
                  <strong>{parsedProfile.name}</strong>
                  <span className="ai-preview-os">
                    {osMode === 'mac' ? ' macOS' : '⊞ Windows'}
                  </span>
                </div>
                <div className="ai-preview-encoder">
                  <RotateCw size={13} />
                  <span>
                    <strong>Knob:</strong> {parsedProfile.encoder_label}
                  </span>
                </div>
              </div>

              {/* 3x3 Grid Visualizer */}
              <div className="ai-grid-preview">
                {parsedProfile.key_labels.map((label, idx) => {
                  const hotkey =
                    osMode === 'mac'
                      ? parsedProfile.keymap_mac[idx]
                      : parsedProfile.keymap_win[idx];
                  return (
                    <div key={idx} className="ai-grid-key">
                      <span className="ai-key-idx">#{idx + 1}</span>
                      <strong className="ai-key-label">{label}</strong>
                      <span className="ai-key-hotkey">{hotkey}</span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="fw-modal-footer">
          <button type="button" className="ghost" onClick={onClose}>
            Cancel
          </button>

          <div className="fw-footer-right">
            {parsedProfile && (
              <>
                {onDownloadPreset && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      onDownloadPreset(parsedProfile);
                    }}
                    title="Download this AI preset as a .json file to your computer"
                  >
                    <Download size={15} />
                    <span>Download Preset</span>
                  </button>
                )}

                <button
                  type="button"
                  className="primary"
                  onClick={handleApplyToSlot}
                  title={`Apply this preset directly to hardware Slot #${activeSlotIdx + 1}`}
                >
                  <CheckCircle2 size={15} />
                  <span>Apply to Slot #{activeSlotIdx + 1}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
