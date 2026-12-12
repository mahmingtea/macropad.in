import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, Copy, Download, HardDrive } from 'lucide-react';
import { useDiyTranslation } from '../../hooks/useDiyTranslation';
import { DEVICE_SHORTCUTS } from '../../config/deviceShortcuts';
import { buildCustomFirmwarePrompt, CustomFirmwareTarget } from '../../config/firmwarePrompts';

interface BuildFirmwareSectionProps {
  onOpenFirmwareModal?: () => void;
}

export const BuildFirmwareSection: React.FC<BuildFirmwareSectionProps> = ({ onOpenFirmwareModal }) => {
  const { t } = useDiyTranslation();
  const [customFwTarget, setCustomFwTarget] = useState<CustomFirmwareTarget>('kmk');
  const [copiedFwPrompt, setCopiedFwPrompt] = useState(false);
  const [showFwPromptPreview, setShowFwPromptPreview] = useState(false);

  const customFwPrompt = useMemo(() => buildCustomFirmwarePrompt(customFwTarget), [customFwTarget]);

  const handleCopyCustomFwPrompt = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(customFwPrompt);
      } else {
        const area = document.createElement('textarea');
        area.value = customFwPrompt;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        document.body.removeChild(area);
      }
      setCopiedFwPrompt(true);
      window.setTimeout(() => setCopiedFwPrompt(false), 2200);
    } catch {
      setShowFwPromptPreview(true);
    }
  };

  return (
    <>
      {/* FRESH MCU FIRMWARE SETUP & FACTORY RESET */}
      <section className="build-guide-section" id="firmware-setup">
        <div className="build-section-header">
          <div>
            <div className="build-section-tag">{t.buildGuide.firmwareSetup.tag}</div>
            <h3 className="build-section-title">{t.buildGuide.firmwareSetup.title}</h3>
            <p className="build-section-desc">{t.buildGuide.firmwareSetup.desc}</p>
          </div>
        </div>

        <div className="build-firmware-steps">
          {t.buildGuide.firmwareSetup.steps.map((item) => (
            <div key={item.step} className="build-firmware-step-card">
              <div className="build-firmware-step-top">
                <span className="diode-step-num">{item.step}</span>
              </div>
              <h5>{item.title}</h5>
              <p>{item.desc}</p>

              {item.action === 'circuitpython' && (
                <div className="build-firmware-actions">
                  <a
                    href="/firmware/circuitpython-rp2040-zero.uf2"
                    download="circuitpython-rp2040-zero.uf2"
                    className="build-firmware-btn"
                  >
                    <Download size={14} />
                    <span>{t.buildGuide.firmwareSetup.downloadCpBtn}</span>
                  </a>
                </div>
              )}

              {item.action === 'flasher' && onOpenFirmwareModal && (
                <div className="build-firmware-actions">
                  <button
                    type="button"
                    className="primary build-firmware-flash-btn"
                    onClick={onOpenFirmwareModal}
                  >
                    <HardDrive size={14} />
                    <span>{t.buildGuide.firmwareSetup.openFlasherBtn}</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Custom Firmware Option (KMK / QMK Pinout Reference Prompt for AI Agents) */}
        <div className="build-custom-firmware-card">
          <div className="build-custom-fw-header">
            <div>
              <span className="build-custom-fw-badge">{t.buildGuide.firmwareSetup.customBuilder.badge}</span>
              <h5>{t.buildGuide.firmwareSetup.customBuilder.title}</h5>
              <p>{t.buildGuide.firmwareSetup.customBuilder.desc}</p>
            </div>

            <div className="build-custom-fw-tabs" role="tablist" aria-label="Custom firmware framework">
              <button
                type="button"
                role="tab"
                aria-selected={customFwTarget === 'kmk'}
                className={`build-custom-fw-tab ${customFwTarget === 'kmk' ? 'active' : ''}`}
                onClick={() => {
                  setCustomFwTarget('kmk');
                  setCopiedFwPrompt(false);
                }}
              >
                {t.buildGuide.firmwareSetup.customBuilder.kmkTab}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={customFwTarget === 'qmk'}
                className={`build-custom-fw-tab ${customFwTarget === 'qmk' ? 'active' : ''}`}
                onClick={() => {
                  setCustomFwTarget('qmk');
                  setCopiedFwPrompt(false);
                }}
              >
                {t.buildGuide.firmwareSetup.customBuilder.qmkTab}
              </button>
            </div>
          </div>

          <div className="build-custom-fw-actions">
            <button
              type="button"
              className={`primary build-custom-fw-copy-btn ${copiedFwPrompt ? 'is-copied' : ''}`}
              onClick={handleCopyCustomFwPrompt}
            >
              {copiedFwPrompt ? <Check size={14} /> : <Copy size={14} />}
              <span>
                {copiedFwPrompt
                  ? t.buildGuide.firmwareSetup.customBuilder.copiedBtn
                  : t.buildGuide.firmwareSetup.customBuilder.copyBtn}
              </span>
            </button>

            <button
              type="button"
              className="build-firmware-btn"
              onClick={() => setShowFwPromptPreview((prev) => !prev)}
              aria-expanded={showFwPromptPreview}
            >
              <span>
                {showFwPromptPreview
                  ? t.buildGuide.firmwareSetup.customBuilder.previewHideBtn
                  : t.buildGuide.firmwareSetup.customBuilder.previewShowBtn}
              </span>
              <ChevronDown
                size={14}
                className={`build-bom-details-chevron ${showFwPromptPreview ? 'is-rotated' : ''}`}
              />
            </button>
          </div>

          {showFwPromptPreview && (
            <pre className="build-custom-fw-preview">
              <code>{customFwPrompt}</code>
            </pre>
          )}
        </div>
      </section>

      {/* ON-DEVICE SHORTCUTS & HARDWARE COMBOS */}
      <section className="build-guide-section" id="device-shortcuts">
        <div className="build-section-header">
          <div>
            <div className="build-section-tag">{t.buildGuide.deviceShortcuts.tag}</div>
            <h3 className="build-section-title">{t.buildGuide.deviceShortcuts.title}</h3>
            <p className="build-section-desc">{t.buildGuide.deviceShortcuts.desc}</p>
          </div>
        </div>

        <div className="build-shortcuts-grid">
          {DEVICE_SHORTCUTS.map((item) => (
            <div key={item.id} className="build-shortcut-card">
              <div className="build-shortcut-top">
                <kbd className="device-shortcut-combo">{item.combo}</kbd>
                <span className={`device-shortcut-cat cat-${item.category}`}>
                  {t.buildGuide.deviceShortcuts.categories[item.category]}
                </span>
              </div>
              <h5>{item.action}</h5>
              <p>{item.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
};
