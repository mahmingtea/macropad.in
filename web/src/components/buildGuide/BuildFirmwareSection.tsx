import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, ChevronDown, Code2, Copy, Download, HardDrive, Sliders } from 'lucide-react';
import { useDiyTranslation } from '../../hooks/useDiyTranslation';
import { DEVICE_SHORTCUTS } from '../../config/deviceShortcuts';
import { buildCustomFirmwarePrompt, CustomFirmwareTarget } from '../../config/firmwarePrompts';
import { FirmwarePathTab } from './types';

interface BuildFirmwareSectionProps {
  firmwarePath?: FirmwarePathTab;
  onFirmwarePathChange?: (path: FirmwarePathTab) => void;
  onOpenFirmwareModal?: () => void;
}

export const BuildFirmwareSection: React.FC<BuildFirmwareSectionProps> = ({
  firmwarePath: controlledPath,
  onFirmwarePathChange,
  onOpenFirmwareModal,
}) => {
  const { t } = useDiyTranslation();
  const [uncontrolledPath, setUncontrolledPath] = useState<FirmwarePathTab>('custom');
  const firmwarePath = controlledPath ?? uncontrolledPath;
  const setFirmwarePath = onFirmwarePathChange ?? setUncontrolledPath;
  const [customFwTarget, setCustomFwTarget] = useState<CustomFirmwareTarget>('qmk');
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

  const { pathSelector, customBuilder } = t.buildGuide.firmwareSetup;

  return (
    <>
      {/* 2-Part Firmware Path Selector: Custom (QMK / KMK) vs Pre-Built + Studio */}
      <div className="build-fw-path-tabs" role="tablist" aria-label="Firmware path">
        <button
          type="button"
          role="tab"
          aria-selected={firmwarePath === 'custom'}
          className={`build-fw-path-tab ${firmwarePath === 'custom' ? 'active' : ''}`}
          onClick={() => setFirmwarePath('custom')}
        >
          <span className="build-fw-path-icon">
            <Code2 size={17} />
          </span>
          <span className="build-fw-path-text">
            <span className="build-fw-path-tag">{pathSelector.custom.tag}</span>
            <span className="build-fw-path-title">{pathSelector.custom.title}</span>
            <span className="build-fw-path-desc">{pathSelector.custom.desc}</span>
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={firmwarePath === 'prebuilt'}
          className={`build-fw-path-tab ${firmwarePath === 'prebuilt' ? 'active' : ''}`}
          onClick={() => setFirmwarePath('prebuilt')}
        >
          <span className="build-fw-path-icon">
            <Sliders size={17} />
          </span>
          <span className="build-fw-path-text">
            <span className="build-fw-path-tag">{pathSelector.prebuilt.tag}</span>
            <span className="build-fw-path-title">{pathSelector.prebuilt.title}</span>
            <span className="build-fw-path-desc">{pathSelector.prebuilt.desc}</span>
          </span>
        </button>
      </div>

      {/* PART 1: BUILD YOUR OWN CUSTOM FIRMWARE (QMK / KMK) */}
      {firmwarePath === 'custom' && (
        <section className="build-guide-section" id="custom-firmware">
        <div className="build-section-header">
          <div>
            <div className="build-section-tag">{customBuilder.sectionTag}</div>
            <h3 className="build-section-title">{customBuilder.sectionTitle}</h3>
            <p className="build-section-desc">{customBuilder.sectionDesc}</p>
          </div>
        </div>

        {/* Closed-case bootloader warning */}
        <div className="build-step-pro-tip warning">
          <AlertTriangle size={18} className="build-tip-icon" />
          <div>
            <strong>{customBuilder.bootWarningTitle}</strong> {customBuilder.bootWarningDesc}
          </div>
        </div>

        {/* QMK vs KMK Comparison Cards */}
        <div className="fasteners-grid">
          <div className="fastener-card">
            <div className="fastener-header">
              <span className="fastener-pill">{customBuilder.qmkCard.pill}</span>
              <h5>{customBuilder.qmkCard.title}</h5>
            </div>
            <ul className="fastener-list">
              {customBuilder.qmkCard.bullets.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="fastener-card">
            <div className="fastener-header">
              <span className="fastener-pill alt">{customBuilder.kmkCard.pill}</span>
              <h5>{customBuilder.kmkCard.title}</h5>
            </div>
            <ul className="fastener-list">
              {customBuilder.kmkCard.bullets.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* How to Flash Custom QMK vs Custom KMK */}
        <div className="build-firmware-steps">
          {customBuilder.flashSteps.map((item) => (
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
            </div>
          ))}
        </div>

        {/* Custom Firmware Pinout Prompt Builder */}
        <div className="build-custom-firmware-card">
          <div className="build-custom-fw-header">
            <div>
              <span className="build-custom-fw-badge">{customBuilder.badge}</span>
              <h5>{customBuilder.title}</h5>
              <p>{customBuilder.desc}</p>
            </div>

            <div className="build-custom-fw-tabs" role="tablist" aria-label="Custom firmware framework">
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
                {customBuilder.qmkTab}
              </button>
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
                {customBuilder.kmkTab}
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
              <span>{copiedFwPrompt ? customBuilder.copiedBtn : customBuilder.copyBtn}</span>
            </button>

            <button
              type="button"
              className="build-firmware-btn"
              onClick={() => setShowFwPromptPreview((prev) => !prev)}
              aria-expanded={showFwPromptPreview}
            >
              <span>{showFwPromptPreview ? customBuilder.previewHideBtn : customBuilder.previewShowBtn}</span>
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
      )}

      {/* PART 2: PRE-BUILT FIRMWARE + STUDIO */}
      {firmwarePath === 'prebuilt' && (
        <>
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
          </section>

          {/* ON-DEVICE SHORTCUTS & HARDWARE COMBOS (FOR PRE-BUILT FIRMWARE) */}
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
      )}
    </>
  );
};
