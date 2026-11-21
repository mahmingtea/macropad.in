import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ThreeCaseViewer } from './ThreeCaseViewer';
import { STANDARD_STLS, KNOB_VARIANTS, ALL_DOWNLOADABLE_STLS } from '../config/caseModels';
import { useDiyTranslation } from '../hooks/useDiyTranslation';
import { DiyAssemblyStepLocale } from '../locales';
import '../styles/case-guide.css';
import {
  Play,
  Pause,
  Download,
  Printer,
  Layers,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Lightbulb,
  Box,
  Disc,
} from 'lucide-react';

interface CaseGuideViewProps {
  onBackToStudio?: () => void;
  onOpenBuildGuide?: () => void;
  initialTab?: 'assembly' | 'slicer' | 'downloads';
}

const COLOR_PRESETS = [
  { name: 'Space Gray', case: '#334155', knob: '#475569', accent: '#38bdf8' },
  { name: 'Stealth Black', case: '#1c1f24', knob: '#2a2f38', accent: '#3b4252' },
  { name: 'Chalk White', case: '#f1f5f9', knob: '#cbd5e1', accent: '#94a3b8' },
  { name: 'Cyberpunk Coral', case: '#18181b', knob: '#ff3366', accent: '#ff3366' },
  { name: 'Neon Mint', case: '#0f172a', knob: '#00e676', accent: '#00e676' },
];

const ASSEMBLY_STEPS_META = [
  { step: 1, focusPartId: 'cover' },
  { step: 2, focusPartId: 'base' },
  { step: 3, focusPartId: 'base' },
  { step: 4, focusPartId: 'led' },
  { step: 5, focusPartId: 'cover' },
  { step: 6, focusPartId: 'knob' },
];

export const CaseGuideView: React.FC<CaseGuideViewProps> = ({ onOpenBuildGuide, initialTab = 'assembly' }) => {
  const { t } = useDiyTranslation();
  const [activeTab, setActiveTab] = useState<'assembly' | 'slicer' | 'downloads'>(initialTab);
  const [currentStep, setCurrentStep] = useState(1);
  const [explodeProgress, setExplodeProgress] = useState(0.0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [knobVariant, setKnobVariant] = useState<'short' | 'long'>('long');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const assemblySteps = useMemo(() => {
    return ASSEMBLY_STEPS_META.map((meta, idx) => {
      const stepData: Partial<DiyAssemblyStepLocale> = t.caseGuide.assembly.steps[idx] || {};
      return {
        ...meta,
        title: stepData.title || `Step ${meta.step}`,
        highlight: stepData.highlight || '',
        summary: stepData.summary || '',
        details: stepData.details || [],
        proTip: stepData.proTip || '',
      };
    });
  }, [t]);

  // Exit fullscreen on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen]);

  // Sync initialTab when passed/changed
  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Space Gray is default filament color!
  const [caseColor, setCaseColor] = useState(COLOR_PRESETS[0].case);
  const [knobColor, setKnobColor] = useState(COLOR_PRESETS[0].knob);
  const [accentColor, setAccentColor] = useState(COLOR_PRESETS[0].accent);
  const [focusedPartId, setFocusedPartId] = useState<string | null>(null);
  const [isWireframe, setIsWireframe] = useState(false);

  const animDirectionRef = useRef<'explode' | 'assemble'>('explode');

  // Exploded View Auto-Animation Loop
  useEffect(() => {
    if (!isAnimating) return;

    let animFrame: number;
    const speed = 0.008;

    const tick = () => {
      setExplodeProgress((prev) => {
        if (animDirectionRef.current === 'explode') {
          if (prev >= 1.0) {
            animDirectionRef.current = 'assemble';
            return 1.0;
          }
          return Math.min(1.0, prev + speed);
        } else {
          if (prev <= 0.0) {
            animDirectionRef.current = 'explode';
            return 0.0;
          }
          return Math.max(0.0, prev - speed);
        }
      });
      animFrame = requestAnimationFrame(tick);
    };

    animFrame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animFrame);
  }, [isAnimating]);

  // Sync 3D focus with active assembly step
  const handleSelectStep = (stepNumber: number) => {
    setCurrentStep(stepNumber);
    const stepData = assemblySteps[stepNumber - 1];
    if (stepData) {
      setFocusedPartId(stepData.focusPartId);
      if (stepNumber === 2) setExplodeProgress(0.3);
      else if (stepNumber === 4) setExplodeProgress(0.4);
      else if (stepNumber === 6) setExplodeProgress(0.2);
    }
  };

  const handleNextStep = () => {
    if (currentStep < assemblySteps.length) {
      handleSelectStep(currentStep + 1);
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 1) {
      handleSelectStep(currentStep - 1);
    }
  };

  const currentStepData = assemblySteps[currentStep - 1] || assemblySteps[0];

  return (
    <div className="case-guide-container">
      {/* Main 2-Column Responsive Workspace */}
      <div className="case-guide-split-layout">
        {/* Left Column: Interactive 3D WebGL Canvas */}
        <div className="case-guide-canvas-column">
          <div className={`case-guide-canvas-card ${isFullscreen ? 'is-fullscreen' : ''}`}>
            {/* Live 3D Model Viewport */}
            <ThreeCaseViewer
              explodeProgress={explodeProgress}
              caseColor={caseColor}
              knobColor={knobColor}
              accentColor={accentColor}
              focusedPartId={focusedPartId}
              knobVariant={knobVariant}
              isWireframe={isWireframe}
              isFullscreen={isFullscreen}
              onToggleFullscreen={() => setIsFullscreen(!isFullscreen)}
            />

            {/* Bottom 3D Toolbar: Explode Slider, Knob Selector & Material Controls */}
            <div className="case-guide-3d-toolbar">
              {/* Explode Slider Row */}
              <div className="case-guide-slider-row">
                <div className="case-guide-slider-label">
                  <Layers size={14} />
                  <span>{t.caseGuide.controls.explodedView}</span>
                  <strong>{Math.round(explodeProgress * 100)}%</strong>
                </div>

                <div className="case-guide-slider-input-group">
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={explodeProgress}
                    onChange={(e) => {
                      setIsAnimating(false);
                      setExplodeProgress(parseFloat(e.target.value));
                    }}
                    className="case-guide-range"
                    aria-label="Exploded assembly slider"
                  />
                  <button
                    type="button"
                    className={`ghost case-guide-play-btn ${isAnimating ? 'active' : ''}`}
                    onClick={() => setIsAnimating(!isAnimating)}
                    title={isAnimating ? 'Pause Animation' : 'Auto Play Explode/Assemble'}
                  >
                    {isAnimating ? <Pause size={14} /> : <Play size={14} />}
                  </button>
                </div>
              </div>

              {/* Knob Variant Selector Row */}
              <div className="case-guide-knob-variant-row">
                <span className="case-guide-chip-label">{t.caseGuide.controls.encoderVariant}</span>
                <div className="case-guide-knob-variant-toggle">
                  <button
                    type="button"
                    className={`case-guide-knob-btn ${knobVariant === 'long' ? 'active' : ''}`}
                    onClick={() => setKnobVariant('long')}
                    title="16mm tall fluted knob for EC11 modules tightened with an external nut & washer"
                  >
                    <span className="knob-label-desktop">{t.caseGuide.controls.longKnobDesktop}</span>
                    <span className="knob-label-mobile">{t.caseGuide.controls.longKnobMobile}</span>
                  </button>
                  <button
                    type="button"
                    className={`case-guide-knob-btn ${knobVariant === 'short' ? 'active' : ''}`}
                    onClick={() => setKnobVariant('short')}
                    title="13mm compact knob for EC11 modules mounted inside using M2 screws into heat-set brass inserts"
                  >
                    <span className="knob-label-desktop">{t.caseGuide.controls.shortKnobDesktop}</span>
                    <span className="knob-label-mobile">{t.caseGuide.controls.shortKnobMobile}</span>
                  </button>
                </div>
              </div>

              {/* Color Presets & Part Focus Chips */}
              <div className="case-guide-toolbar-bottom">
                {/* Color Palettes */}
                <div className="case-guide-color-presets">
                  <span className="case-guide-chip-label">{t.caseGuide.controls.filament}</span>
                  {COLOR_PRESETS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      className={`case-guide-color-swatch ${caseColor === p.case ? 'active' : ''}`}
                      style={{ backgroundColor: p.case, borderColor: p.accent }}
                      onClick={() => {
                        setCaseColor(p.case);
                        setKnobColor(p.knob);
                        setAccentColor(p.accent);
                      }}
                      title={p.name}
                    />
                  ))}
                </div>

                {/* Part Filter Chips */}
                <div className="case-guide-part-chips">
                  <button
                    type="button"
                    className={`case-guide-chip ${!focusedPartId ? 'active' : ''}`}
                    onClick={() => setFocusedPartId(null)}
                  >
                    {t.caseGuide.controls.allParts}
                  </button>
                  <button
                    type="button"
                    className={`case-guide-chip ${focusedPartId === 'cover' ? 'active' : ''}`}
                    onClick={() => setFocusedPartId(focusedPartId === 'cover' ? null : 'cover')}
                  >
                    {t.caseGuide.controls.cover}
                  </button>
                  <button
                    type="button"
                    className={`case-guide-chip ${focusedPartId === 'base' ? 'active' : ''}`}
                    onClick={() => setFocusedPartId(focusedPartId === 'base' ? null : 'base')}
                  >
                    {t.caseGuide.controls.base}
                  </button>
                  <button
                    type="button"
                    className={`case-guide-chip ${focusedPartId === 'led' ? 'active' : ''}`}
                    onClick={() => setFocusedPartId(focusedPartId === 'led' ? null : 'led')}
                  >
                    {t.caseGuide.controls.led}
                  </button>
                  <button
                    type="button"
                    className={`case-guide-chip ${focusedPartId === 'knob' ? 'active' : ''}`}
                    onClick={() => setFocusedPartId(focusedPartId === 'knob' ? null : 'knob')}
                  >
                    {t.caseGuide.controls.knob} ({knobVariant === 'short' ? 'Short' : 'Long'})
                  </button>
                  <button
                    type="button"
                    className={`case-guide-chip ${isWireframe ? 'active' : ''}`}
                    onClick={() => setIsWireframe(!isWireframe)}
                    title="Toggle Wireframe Mesh"
                  >
                    {t.caseGuide.controls.wireframe}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Guide & Walkthrough Tabs */}
        <div className="case-guide-info-column">
          <div className="case-guide-info-card">
            {/* Cross-Link Banner to Photo Build Guide */}
            {onOpenBuildGuide && (
              <div
                className="case-to-build-banner"
                onClick={onOpenBuildGuide}
                style={{
                  cursor: 'pointer',
                  background: 'rgba(16, 185, 129, 0.08)',
                  border: '1px solid rgba(16, 185, 129, 0.25)',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  marginBottom: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--text-main)' }}>
                  <Sparkles size={15} style={{ color: '#10b981', flexShrink: 0 }} />
                  <span>{t.caseGuide.crossLinkBanner.text}</span>
                </div>
                <button
                  type="button"
                  className="ghost"
                  style={{
                    fontSize: '11px',
                    color: '#10b981',
                    fontWeight: 600,
                    padding: '4px 8px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <span>{t.caseGuide.crossLinkBanner.button}</span>
                  <ChevronRight size={13} />
                </button>
              </div>
            )}

            {/* Tab Navigation */}
            <div className="case-guide-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'assembly'}
                className={`case-guide-tab-btn ${activeTab === 'assembly' ? 'active' : ''}`}
                onClick={() => setActiveTab('assembly')}
              >
                <Layers size={14} />
                <span>{t.caseGuide.tabs.assembly}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'slicer'}
                className={`case-guide-tab-btn ${activeTab === 'slicer' ? 'active' : ''}`}
                onClick={() => setActiveTab('slicer')}
              >
                <Printer size={14} />
                <span>{t.caseGuide.tabs.slicer}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'downloads'}
                className={`case-guide-tab-btn ${activeTab === 'downloads' ? 'active' : ''}`}
                onClick={() => setActiveTab('downloads')}
              >
                <Download size={14} />
                <span>{t.caseGuide.tabs.downloads} ({ALL_DOWNLOADABLE_STLS.length})</span>
              </button>
            </div>

            {/* Tab Content Area */}
            <div className="case-guide-tab-content">
              {/* TAB 1: STEP-BY-STEP ASSEMBLY WALKTHROUGH */}
              {activeTab === 'assembly' && (
                <div className="case-guide-assembly-pane">
                  {/* Step Progress Stepper */}
                  <div className="case-guide-stepper">
                    {assemblySteps.map((s) => (
                      <button
                        key={s.step}
                        type="button"
                        className={`case-guide-step-node ${currentStep === s.step ? 'active' : ''} ${currentStep > s.step ? 'completed' : ''}`}
                        onClick={() => handleSelectStep(s.step)}
                        title={`Step ${s.step}: ${s.title}`}
                      >
                        <span className="case-guide-step-num">{s.step}</span>
                        <span className="case-guide-step-title-short">{s.title.split(' ')[0]}</span>
                      </button>
                    ))}
                  </div>

                  {/* Step Details Card */}
                  <div className="case-guide-step-card">
                    <div className="case-guide-step-header">
                      <div className="case-guide-step-badge">
                        {t.caseGuide.assembly.stepLabel} {currentStepData.step} {t.caseGuide.assembly.of} {assemblySteps.length}
                      </div>
                      <h2 className="case-guide-step-title">{currentStepData.title}</h2>
                      <p className="case-guide-step-summary">{currentStepData.summary}</p>
                    </div>

                    <div className="case-guide-step-checklist">
                      {currentStepData.details.map((detail, idx) => (
                        <div key={idx} className="case-guide-check-item">
                          <CheckCircle2 size={16} className="case-guide-check-icon" />
                          <span>{detail}</span>
                        </div>
                      ))}
                    </div>

                    {/* Pro Tip Callout */}
                    <div className="case-guide-pro-tip">
                      <Lightbulb size={18} className="case-guide-tip-icon" />
                      <div>
                        <strong>{t.caseGuide.assembly.proTip}</strong>
                        <p>{currentStepData.proTip}</p>
                      </div>
                    </div>

                    {/* Stepper Footer Controls */}
                    <div className="case-guide-step-nav">
                      <button
                        type="button"
                        className="ghost case-guide-nav-btn"
                        onClick={handlePrevStep}
                        disabled={currentStep === 1}
                      >
                        <ChevronLeft size={16} />
                        <span>{t.caseGuide.assembly.prevBtn}</span>
                      </button>
                      <button
                        type="button"
                        className="primary case-guide-nav-btn"
                        onClick={handleNextStep}
                        disabled={currentStep === assemblySteps.length}
                      >
                        <span>{currentStep === assemblySteps.length ? t.caseGuide.assembly.completedBtn : t.caseGuide.assembly.nextBtn}</span>
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: SLICER & FILAMENT GUIDE */}
              {activeTab === 'slicer' && (
                <div className="case-guide-slicer-pane">
                  <div className="case-guide-slicer-grid">
                    <div className="case-guide-slicer-card">
                      <h3>{t.caseGuide.slicer.settingsTitle}</h3>
                      <ul>
                        {t.caseGuide.slicer.settings.map((item, idx) => (
                          <li key={idx}><strong>{item.label}</strong> {item.value}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="case-guide-slicer-card highlight">
                      <div className="case-guide-diffuser-note-header">
                        <Sparkles size={18} className="case-guide-sparkle" />
                        <h3>{t.caseGuide.slicer.diffuser.title}</h3>
                      </div>
                      <p>{t.caseGuide.slicer.diffuser.desc}</p>
                      <div className="case-guide-alert-box">
                        <strong>{t.caseGuide.slicer.diffuser.alertTitle}</strong>
                        <p>{t.caseGuide.slicer.diffuser.alertDesc}</p>
                      </div>
                    </div>

                    <div className="case-guide-slicer-card">
                      <h3>{t.caseGuide.slicer.knob.title}</h3>
                      <p>{t.caseGuide.slicer.knob.desc}</p>
                      <ul>
                        {t.caseGuide.slicer.knob.items.map((item, idx) => (
                          <li key={idx}><strong>{item.file}</strong> {item.text}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: DIRECT STL DOWNLOADS */}
              {activeTab === 'downloads' && (
                <div className="case-guide-downloads-pane">
                  <div className="case-guide-download-list">
                    {/* Standard Enclosure Components */}
                    {STANDARD_STLS.map((part) => (
                      <div key={part.id} className="case-guide-download-card">
                        <div className="case-guide-download-info">
                          <Box size={20} className="case-guide-part-icon" />
                          <div>
                            <h4>{part.name}</h4>
                            <code>{part.filename}</code>
                            <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginLeft: '8px' }}>({part.size})</span>
                            <p>{part.description}</p>
                          </div>
                        </div>
                        <a
                          href={part.file}
                          download={part.filename}
                          className="primary case-guide-download-btn"
                        >
                          <Download size={14} />
                          <span>{t.caseGuide.downloads.downloadBtn}</span>
                        </a>
                      </div>
                    ))}

                    {/* Combined Rotary Encoder Knob Group with Subtitles & Explanations */}
                    <div className="case-guide-download-group-card">
                      <div className="case-guide-group-header">
                        <div className="case-guide-group-title-row">
                          <div className="case-guide-group-icon-wrap">
                            <Disc size={20} className="case-guide-part-icon" />
                          </div>
                          <div>
                            <div className="case-guide-group-heading-line">
                              <h4>{t.caseGuide.downloads.knobGroup.title}</h4>
                              <span className="case-guide-badge-pill">{t.caseGuide.downloads.knobGroup.badge}</span>
                            </div>
                            <p className="case-guide-group-desc">
                              {t.caseGuide.downloads.knobGroup.desc}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="case-guide-knob-variants-list">
                        {KNOB_VARIANTS.map((knob) => (
                          <div key={knob.id} className="case-guide-knob-item-row">
                            <div className="case-guide-knob-item-info">
                              <div className="case-guide-knob-item-header">
                                <div className="case-guide-knob-sub-title">
                                  <span className="knob-variant-tag">{knob.tag}</span>
                                  <h5>{knob.subTitle}</h5>
                                </div>
                                <div className="case-guide-knob-meta">
                                  <code>{knob.filename}</code>
                                  <span className="case-guide-file-size">({knob.size})</span>
                                </div>
                              </div>

                              <p className="case-guide-knob-explain">{knob.description}</p>
                            </div>

                            <div className="case-guide-knob-item-action">
                              <a
                                href={knob.file}
                                download={knob.filename}
                                className="primary case-guide-download-btn"
                              >
                                <Download size={14} />
                                <span>{t.caseGuide.downloads.downloadBtn}</span>
                              </a>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default CaseGuideView;
