import React, { useState, useEffect, useRef } from 'react';
import { ThreeCaseViewer } from './ThreeCaseViewer';
import { MatrixWiringGuide } from './MatrixWiringGuide';
import { CASE_PARTS, ALL_DOWNLOADABLE_STLS } from '../config/caseModels';
import '../styles/case-guide.css';
import {
  ArrowLeft,
  Play,
  Pause,
  Download,
  Printer,
  Wrench,
  Cpu,
  Layers,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Info,
  Lightbulb,
  Sliders,
  ExternalLink,
  RotateCw,
  Box,
  Flame,
  Zap,
} from 'lucide-react';

interface CaseGuideViewProps {
  onBackToStudio: () => void;
  onOpenBuildGuide?: () => void;
  initialTab?: 'assembly' | 'wiring' | 'slicer' | 'bom' | 'downloads';
}

const COLOR_PRESETS = [
  { name: 'Space Gray', case: '#334155', knob: '#475569', accent: '#38bdf8' },
  { name: 'Stealth Black', case: '#1c1f24', knob: '#2a2f38', accent: '#3b4252' },
  { name: 'Chalk White', case: '#f1f5f9', knob: '#cbd5e1', accent: '#94a3b8' },
  { name: 'Cyberpunk Coral', case: '#18181b', knob: '#ff3366', accent: '#ff3366' },
  { name: 'Neon Mint', case: '#0f172a', knob: '#00e676', accent: '#00e676' },
];

const ASSEMBLY_STEPS = [
  {
    step: 1,
    title: '3D Printing & Filament Prep',
    focusPartId: 'cover',
    highlight: 'Slicer & Filament Selection',
    summary: 'Print the case parts at 0.20mm layer height with 20% gyroid infill. Note the specific filament requirements for the diffuser and knob.',
    details: [
      'Print base.stl, cover.stl, and side.stl in your preferred opaque filament (PETG, PLA, or ABS) — Space Gray or Matte Black recommended.',
      'CRITICAL: Print led.stl in WHITE TRANSLUCENT or NATURAL CLEAR filament. This optical window diffuses status lighting through the faceplate without harsh pinpoint glare.',
      'Select your knob variant: print knob-long.stl if using an EC11 module with an external tightening nut, or knob.stl if using an internal M2 heat-set module.',
    ],
    proTip: 'For led.stl, slice with 100% concentric infill to create a solid, crystalline refraction block.',
  },
  {
    step: 2,
    title: 'M2 Heat-Set Brass Inserts Installation',
    focusPartId: 'base',
    highlight: 'Threaded Hardware Fasteners',
    summary: 'Melt M2 brass threaded heat-set inserts into the mounting bosses of base.stl (and cover.stl if using the compact encoder) using a soldering iron.',
    details: [
      'Heat your soldering iron to ~220°C–250°C (slightly above your filament printing temperature).',
      'Case Mounting: Place an M2 threaded brass insert (M2 × 3mm or 4mm) squarely over each of the 2 mounting standoffs in base.stl.',
      'Gently press the iron tip into the insert bore until it sinks flush with the standoff rim. Do not overheat.',
      'Compact Encoder Mounting: If using the compact encoder module (without nut), melt 2 additional M2 inserts into the mounting bosses under cover.stl (2 inserts for case + 2 for encoder = 4 total; or only 2 if using the external nut encoder).',
    ],
    proTip: 'Let the brass insert cool completely for 60 seconds before testing screw threading so the molten plastic fully hardens.',
  },
  {
    step: 3,
    title: 'Diode Matrix & Mode Switch Wiring',
    focusPartId: 'base',
    highlight: 'COL2ROW Matrix & GP6 Mode Key',
    summary: 'Solder the 9 anti-ghosting switching diodes across the 3x3 key matrix and wire the dedicated Mode mechanical switch.',
    details: [
      'Solder 9× 1N4148 diodes across the switch pins. The black cathode stripe MUST point toward Row wires (GP0, GP1, GP2).',
      'Bridge the cathode ends into 3 horizontal Row lines: Row 0 (Keys 1-3), Row 1 (Keys 4-6), Row 2 (Keys 7-9).',
      'Solder 3 vertical Column lines across the other switch pins: Col 0 (GP3), Col 1 (GP4), Col 2 (GP5).',
      'Wire the top-left Mode mechanical switch: connect one terminal to RP2040 GP6, and the other to common GND (no diode needed).',
    ],
    proTip: 'Use silicone-coated 30 AWG wire for flexible, snag-free routing inside the compact base enclosure.',
  },
  {
    step: 4,
    title: 'Individual LED Mounting & Data Direction',
    focusPartId: 'led',
    highlight: 'Adhesive Strip Mounting & GP10 DIN',
    summary: 'Cut 2 LEDs individually from your WS2812B strip, stick them under the casing holes, and bridge together following the data arrow.',
    details: [
      'Cut 2 LEDs Individually: LED strip pitches vary across manufacturers. Cut 2 LEDs separately across the copper cut line so each fits squarely under its casing hole.',
      'Stick Individually: Peel the pre-applied 3M adhesive backing and stick each LED inside the casing cavity directly under the status holes.',
      'Bridge Leads & Observe Arrow: Solder short jumper wires bridging +5V and GND. Solder DO (Data Out of LED 0) to DIN (Data In of LED 1), strictly following the printed white arrow. Never connect data in reverse!',
      'Wire to RP2040: Connect LED 0 DIN to GP10, +5V to the RP2040 5V pin, and GND to the common Ground rail. (No capacitor needed).',
      'Press the 3D-printed translucent led.stl diffuser window into the rectangular faceplate cutout until flush.',
    ],
    proTip: 'LED #0 is the left hole (OS Mode indicator: Mac White / Win Blue), and LED #1 is the right hole (Active Profile color). Verify the white arrow points from LED 0 to LED 1!',
  },
  {
    step: 5,
    title: 'EC11 Rotary Encoder Module & Faceplate',
    focusPartId: 'cover',
    highlight: 'Dual-Mounting Options & Matrix Seating',
    summary: 'Snap all 10 mechanical switches into cover.stl and secure your rotary encoder module variant.',
    details: [
      'Snap all 10 MX mechanical switches firmly into cover.stl (9 for 3x3 matrix + 1 for Mode key).',
      'For External Nut Module: insert the encoder bushing through the cover hole and tighten the included washer and hex nut from outside.',
      'For Internal M2 Module (without nut): screw the encoder breakout PCB to the 2 brass heat-set inserts under cover.stl using 2× M2 6mm screws.',
      'Wire the encoder module: CLK/A to GP7, DT/B to GP8, SW (knob press) to GP9, + to 3.3V, and GND to common Ground.',
    ],
    proTip: 'Test all 10 keys, encoder rotation, and knob click in Web Studio before screwing the casing together.',
  },
  {
    step: 6,
    title: 'Enclosure Fastening & Keycap Assembly',
    focusPartId: 'knob',
    highlight: 'M2 Screws & Knob-Long Finalization',
    summary: 'Fasten cover.stl to base.stl with 2× M2 machine screws (6–10mm), press on the knob, and install your keycaps.',
    details: [
      'Seat the RP2040-Zero in the base.stl rear tray with its USB-C port aligned with the casing cutout.',
      'Wrap side.stl accent rails around the perimeter, then secure cover.stl to base.stl using 2× M2 screws (6–10mm length) into the 2 base heat-set inserts.',
      'Press your chosen knob (knob-long.stl or knob.stl) firmly onto the EC11 D-shaft, leaving a 1mm gap above the faceplate.',
      'Install keycaps across all 10 mechanical switches and plug into Web Studio to configure your shortcuts!',
    ],
    proTip: 'Hold down the rotary encoder knob while plugging in USB to enter CIRCUITPY edit mode whenever you want to inspect files.',
  },
];

const BOM_ITEMS = [
  { item: 'Microcontroller', spec: 'Waveshare RP2040-Zero', qty: '1', purpose: 'KMK Firmware Engine & Web Serial' },
  { item: 'Mechanical Switches', spec: 'Any MX Compatible (Linear / Tactile / Clicky, 3-Pin or 5-Pin)', qty: '10', purpose: '9 Matrix Keys + 1 Top Mode Key' },
  { item: '1U Keycaps Set', spec: 'Any 1U MX Keycaps (XDA, DSA, OEM, Cherry, etc. — any color/legends)', qty: '10 pieces', purpose: 'Fits all 10 standard MX switches' },
  { item: 'Rotary Encoder Module', spec: 'EC11 with Breakout PCB (HW-040)', qty: '1', purpose: 'Volume/Scrub + Mode toggle' },
  { item: 'Switching Diodes', spec: '1N4148 (Fast Switching)', qty: '9', purpose: 'Anti-ghosting COL2ROW on 3x3 matrix' },
  { item: 'ARGB LED Strip', spec: 'WS2812B 5V (2-LED Cut)', qty: '1 segment', purpose: 'OS & Profile status with adhesive tape' },
  { item: 'M2 Case Screws', spec: 'M2 × 6mm to 10mm (Countersunk Flat Head)', qty: '2 pieces', purpose: 'Fasten cover faceplate to base enclosure' },
  { item: 'M2 Case Brass Inserts', spec: 'M2 × 3mm / 4mm (OD ~3.5mm)', qty: '2 pieces', purpose: 'Heat-set into the 2 base standoffs for case fastening' },
  { item: 'M2 Encoder Screws', spec: 'M2 × 6mm (Countersunk Flat Head)', qty: '2 pieces (Alt)', purpose: 'For smaller rotary encoder module (without nut)' },
  { item: 'M2 Encoder Brass Inserts', spec: 'M2 × 3mm / 4mm (OD ~3.5mm)', qty: '2 pieces (Alt)', purpose: 'Heat-set under cover for smaller rotary encoder module' },
  { item: 'Case Base Enclosure', spec: '3D Printed (base.stl)', qty: '1', purpose: 'Bottom housing with M2 insert bosses' },
  { item: 'Top Faceplate Plate', spec: '3D Printed (cover.stl)', qty: '1', purpose: 'Mounts 10 MX switches, encoder & LED window' },
  { item: 'LED Diffuser Window', spec: '3D Printed (led.stl, Translucent)', qty: '1', purpose: 'Optical status window (Clear/Translucent filament)' },
  { item: 'Side Protective Frame', spec: '3D Printed (side.stl)', qty: '1', purpose: 'Perimeter desk accent bumper' },
  { item: 'Fluted Knob (Tall)', spec: '3D Printed (knob-long.stl)', qty: '1', purpose: 'For external nut-tightened encoder module' },
  { item: 'Compact Knob (Short)', spec: '3D Printed (knob.stl)', qty: '1 (Alt)', purpose: 'For internal M2 screw heat-set encoder module' },
];

export const CaseGuideView: React.FC<CaseGuideViewProps> = ({ onBackToStudio, onOpenBuildGuide, initialTab = 'assembly' }) => {
  const [activeTab, setActiveTab] = useState<'assembly' | 'wiring' | 'slicer' | 'bom' | 'downloads'>(initialTab);
  const [currentStep, setCurrentStep] = useState(1);
  const [explodeProgress, setExplodeProgress] = useState(0.0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [knobVariant, setKnobVariant] = useState<'short' | 'long'>('long');
  const [isWiringExpanded, setIsWiringExpanded] = useState(false);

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
    const stepData = ASSEMBLY_STEPS[stepNumber - 1];
    if (stepData) {
      setFocusedPartId(stepData.focusPartId);
      if (stepNumber === 2) setExplodeProgress(0.3);
      else if (stepNumber === 4) setExplodeProgress(0.4);
      else if (stepNumber === 6) setExplodeProgress(0.2);
    }
  };

  const handleNextStep = () => {
    if (currentStep < ASSEMBLY_STEPS.length) {
      handleSelectStep(currentStep + 1);
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 1) {
      handleSelectStep(currentStep - 1);
    }
  };

  const currentStepData = ASSEMBLY_STEPS[currentStep - 1];

  return (
    <div className="case-guide-container">
      {/* Top Breadcrumb Bar */}
      <div className="case-guide-header">
        <div className="case-guide-header-left">
          <button
            type="button"
            className="ghost case-guide-back-btn"
            onClick={onBackToStudio}
            title="Return to Studio Workbench"
          >
            <ArrowLeft size={16} />
            <span>Studio Configurator</span>
          </button>
          <div className="case-guide-title-lockup">
            <h1 className="case-guide-main-title">3x3 Mini Hardware &amp; Case Guide</h1>
            <span className="case-guide-sub-badge">3D Assembly • Wiring • Slicer</span>
          </div>
        </div>

        <div className="case-guide-header-right">
          {onOpenBuildGuide && (
            <button
              type="button"
              className="secondary case-guide-quick-action"
              onClick={onOpenBuildGuide}
              title="Open the step-by-step photographic build guide with real module photos"
              style={{ borderColor: 'rgba(16, 185, 129, 0.4)', color: '#10b981' }}
            >
              <Wrench size={14} />
              <span>Photo Build Guide</span>
            </button>
          )}
          <button
            type="button"
            className="secondary case-guide-quick-action"
            onClick={() => setActiveTab('downloads')}
            title="Browse and download all 6 3D printable STL files"
          >
            <Download size={14} />
            <span>All STL Files ({ALL_DOWNLOADABLE_STLS.length})</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Responsive Workspace */}
      <div className={`case-guide-split-layout ${activeTab === 'wiring' && isWiringExpanded ? 'wiring-expanded-layout' : ''}`}>
        {/* Left Column: Interactive 3D WebGL Canvas */}
        <div className="case-guide-canvas-column">
          <div className="case-guide-canvas-card">
            {/* Live 3D Model Viewport */}
            <ThreeCaseViewer
              explodeProgress={explodeProgress}
              caseColor={caseColor}
              knobColor={knobColor}
              accentColor={accentColor}
              focusedPartId={focusedPartId}
              knobVariant={knobVariant}
              isWireframe={isWireframe}
            />

            {/* Bottom 3D Toolbar: Explode Slider, Knob Selector & Material Controls */}
            <div className="case-guide-3d-toolbar">
              {/* Explode Slider Row */}
              <div className="case-guide-slider-row">
                <div className="case-guide-slider-label">
                  <Layers size={14} />
                  <span>Exploded View:</span>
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
                <span className="case-guide-chip-label">Encoder Module Variant:</span>
                <div className="case-guide-knob-variant-toggle">
                  <button
                    type="button"
                    className={`case-guide-knob-btn ${knobVariant === 'long' ? 'active' : ''}`}
                    onClick={() => setKnobVariant('long')}
                    title="16mm tall fluted knob for EC11 modules tightened with an external nut & washer"
                  >
                    Long Knob (External Nut Module)
                  </button>
                  <button
                    type="button"
                    className={`case-guide-knob-btn ${knobVariant === 'short' ? 'active' : ''}`}
                    onClick={() => setKnobVariant('short')}
                    title="13mm compact knob for EC11 modules mounted inside using M2 screws into heat-set brass inserts"
                  >
                    Short Knob (M2 Heat-Set Module)
                  </button>
                </div>
              </div>

              {/* Color Presets & Part Focus Chips */}
              <div className="case-guide-toolbar-bottom">
                {/* Color Palettes */}
                <div className="case-guide-color-presets">
                  <span className="case-guide-chip-label">Filament:</span>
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
                    All Parts
                  </button>
                  <button
                    type="button"
                    className={`case-guide-chip ${focusedPartId === 'cover' ? 'active' : ''}`}
                    onClick={() => setFocusedPartId(focusedPartId === 'cover' ? null : 'cover')}
                  >
                    Cover
                  </button>
                  <button
                    type="button"
                    className={`case-guide-chip ${focusedPartId === 'base' ? 'active' : ''}`}
                    onClick={() => setFocusedPartId(focusedPartId === 'base' ? null : 'base')}
                  >
                    Base
                  </button>
                  <button
                    type="button"
                    className={`case-guide-chip ${focusedPartId === 'led' ? 'active' : ''}`}
                    onClick={() => setFocusedPartId(focusedPartId === 'led' ? null : 'led')}
                  >
                    LED Diffuser
                  </button>
                  <button
                    type="button"
                    className={`case-guide-chip ${focusedPartId === 'knob' ? 'active' : ''}`}
                    onClick={() => setFocusedPartId(focusedPartId === 'knob' ? null : 'knob')}
                  >
                    Knob ({knobVariant === 'short' ? 'Short' : 'Long'})
                  </button>
                  <button
                    type="button"
                    className={`case-guide-chip ${isWireframe ? 'active' : ''}`}
                    onClick={() => setIsWireframe(!isWireframe)}
                    title="Toggle Wireframe Mesh"
                  >
                    Wireframe
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Guide & Walkthrough Tabs */}
        <div className="case-guide-info-column">
          <div className="case-guide-info-card">
            {/* Tab Navigation */}
            <div className="case-guide-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'assembly'}
                className={`case-guide-tab-btn ${activeTab === 'assembly' ? 'active' : ''}`}
                onClick={() => setActiveTab('assembly')}
              >
                <Wrench size={14} />
                <span>Assembly</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'wiring'}
                className={`case-guide-tab-btn ${activeTab === 'wiring' ? 'active' : ''}`}
                onClick={() => setActiveTab('wiring')}
              >
                <Zap size={14} />
                <span>Wiring &amp; Soldering</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'slicer'}
                className={`case-guide-tab-btn ${activeTab === 'slicer' ? 'active' : ''}`}
                onClick={() => setActiveTab('slicer')}
              >
                <Printer size={14} />
                <span>3D Print</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'bom'}
                className={`case-guide-tab-btn ${activeTab === 'bom' ? 'active' : ''}`}
                onClick={() => setActiveTab('bom')}
              >
                <Cpu size={14} />
                <span>BOM</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'downloads'}
                className={`case-guide-tab-btn ${activeTab === 'downloads' ? 'active' : ''}`}
                onClick={() => setActiveTab('downloads')}
              >
                <Download size={14} />
                <span>STLs ({ALL_DOWNLOADABLE_STLS.length})</span>
              </button>
            </div>

            {/* Tab Content Area */}
            <div className="case-guide-tab-content">
              {/* TAB 1: STEP-BY-STEP ASSEMBLY WALKTHROUGH */}
              {activeTab === 'assembly' && (
                <div className="case-guide-assembly-pane">
                  {/* Step Progress Stepper */}
                  <div className="case-guide-stepper">
                    {ASSEMBLY_STEPS.map((s) => (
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
                        Step {currentStepData.step} of {ASSEMBLY_STEPS.length}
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
                        <strong>Pro Tip:</strong>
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
                        <span>Previous</span>
                      </button>
                      <button
                        type="button"
                        className="primary case-guide-nav-btn"
                        onClick={handleNextStep}
                        disabled={currentStep === ASSEMBLY_STEPS.length}
                      >
                        <span>{currentStep === ASSEMBLY_STEPS.length ? 'Completed' : 'Next Step'}</span>
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: COMPREHENSIVE WIRING & SOLDERING GUIDE */}
              {activeTab === 'wiring' && (
                <div className="case-guide-wiring-pane">
                  <MatrixWiringGuide
                    isExpanded={isWiringExpanded}
                    onToggleExpand={() => setIsWiringExpanded(!isWiringExpanded)}
                  />
                </div>
              )}

              {/* TAB 3: SLICER & FILAMENT GUIDE */}
              {activeTab === 'slicer' && (
                <div className="case-guide-slicer-pane">
                  <div className="case-guide-slicer-grid">
                    <div className="case-guide-slicer-card">
                      <h3>Recommended Slicer Settings</h3>
                      <ul>
                        <li><strong>Layer Height:</strong> 0.20mm (standard) or 0.16mm (fine detail)</li>
                        <li><strong>Perimeters / Walls:</strong> 3 walls minimum for rigid screw threading</li>
                        <li><strong>Infill Density:</strong> 20% Gyroid or Grid</li>
                        <li><strong>Supports:</strong> None required (all 5 parts designed support-free)</li>
                        <li><strong>Bed Adhesion:</strong> Smooth PEI sheet or textured PEI plate</li>
                      </ul>
                    </div>

                    <div className="case-guide-slicer-card highlight">
                      <div className="case-guide-diffuser-note-header">
                        <Sparkles size={18} className="case-guide-sparkle" />
                        <h3>LED Window Diffuser (led.stl)</h3>
                      </div>
                      <p>
                        The rectangular cutout in <code>cover.stl</code> holds the <code>led.stl</code> cover window.
                      </p>
                      <div className="case-guide-alert-box">
                        <strong>Filament Recommendation:</strong>
                        <p>
                          Print <code>led.stl</code> in <strong>White Translucent, Clear Natural PLA, or Frosted PETG</strong>.
                          This diffuses the dual WS2812B LEDs smoothly across the two casing holes without harsh pinpoint glare.
                        </p>
                      </div>
                    </div>

                    <div className="case-guide-slicer-card">
                      <h3>Encoder Knob Variants</h3>
                      <p>Select the knob file matching your EC11 breakout module:</p>
                      <ul>
                        <li><strong>knob-long.stl (16mm):</strong> For EC11 modules tightened with an external hex nut/washer from outside the case.</li>
                        <li><strong>knob.stl (13mm):</strong> For compact EC11 modules mounted inside using M2 screws into brass heat-set inserts.</li>
                        <li>Print orientation: Flat top surface down or base down, 30% infill for weighted tactile feel.</li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: BILL OF MATERIALS */}
              {activeTab === 'bom' && (
                <div className="case-guide-bom-pane">
                  <table className="case-guide-table">
                    <thead>
                      <tr>
                        <th>Component</th>
                        <th>Specification</th>
                        <th>Qty</th>
                        <th>Function</th>
                      </tr>
                    </thead>
                    <tbody>
                      {BOM_ITEMS.map((item, idx) => (
                        <tr key={idx}>
                          <td><strong>{item.item}</strong></td>
                          <td><code>{item.spec}</code></td>
                          <td><span className="case-guide-qty-badge">{item.qty}</span></td>
                          <td>{item.purpose}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* TAB 5: DIRECT STL DOWNLOADS */}
              {activeTab === 'downloads' && (
                <div className="case-guide-downloads-pane">
                  <div className="case-guide-download-list">
                    {ALL_DOWNLOADABLE_STLS.map((part) => (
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
                          <span>Download STL</span>
                        </a>
                      </div>
                    ))}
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
