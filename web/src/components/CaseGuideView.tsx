import React, { useState, useEffect, useRef } from 'react';
import { ThreeCaseViewer } from './ThreeCaseViewer';
import { CASE_PARTS } from '../config/caseModels';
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
} from 'lucide-react';

interface CaseGuideViewProps {
  onBackToStudio: () => void;
}

const COLOR_PRESETS = [
  { name: 'Stealth Black', case: '#1c1f24', knob: '#2a2f38', accent: '#3b4252' },
  { name: 'Chalk White', case: '#f1f5f9', knob: '#cbd5e1', accent: '#94a3b8' },
  { name: 'Space Gray', case: '#334155', knob: '#475569', accent: '#0284c7' },
  { name: 'Cyberpunk Coral', case: '#18181b', knob: '#ff3366', accent: '#ff3366' },
  { name: 'Neon Mint', case: '#0f172a', knob: '#00e676', accent: '#00e676' },
];

const ASSEMBLY_STEPS = [
  {
    step: 1,
    title: '3D Printing & Filament Prep',
    focusPartId: 'cover',
    highlight: 'Slicer & Filament Selection',
    summary: 'Print all 5 case components using recommended 0.20mm layer height and 20% gyroid infill.',
    details: [
      'Print base.stl, cover.stl, and side.stl in your preferred opaque filament (PLA, PETG, or ABS).',
      'CRITICAL: Print led.stl in white translucent or natural clear filament so status light diffuses cleanly without harsh hotspots.',
      'Print knob-long.stl upright with 3 perimeters and 30% infill for a rigid, tactile encoder grip.',
    ],
    proTip: 'For the LED diffuser (led.stl), set 100% infill with concentric top/bottom pattern to maximize internal light refraction.',
  },
  {
    step: 2,
    title: 'RP2040-Zero & Diode Matrix Wiring',
    focusPartId: 'base',
    highlight: 'Diode Orientation (COL2ROW)',
    summary: 'Prepare the Waveshare RP2040-Zero controller and solder the 9 switching diodes across the 3x3 key matrix.',
    details: [
      'Connect Rows 0-2 (Keys 1-3, 4-6, 7-9) to GP0, GP1, and GP2.',
      'Connect Columns 0-2 to GP3, GP4, and GP5.',
      'Solder 9× 1N4148 diodes with the black cathode band pointing toward the Row pins (COL2ROW orientation).',
      'Connect top-left Mode mechanical switch to GP6 with common GND (no diode needed).',
    ],
    proTip: 'Keep diode leads flush against switch pins to ensure low profile clearance inside base.stl.',
  },
  {
    step: 3,
    title: 'Dual Status LEDs & Diffuser Insertion',
    focusPartId: 'led',
    highlight: 'Translucent Light-Pipe Assembly',
    summary: 'Install the dual WS2812B RGB LEDs and press the translucent diffuser window into the faceplate.',
    details: [
      'Connect LED DIN to RP2040 GP10, VCC to 3.3V, and GND to common Ground.',
      'Align LED #0 directly under the left hole (OS indicator) and LED #1 under the right hole (Profile indicator).',
      'Gently press the 3D-printed led.stl diffuser into the rectangular window of cover.stl until flush with the top surface.',
    ],
    proTip: 'If your cover.stl is printed in dark filament, painting the interior rim of the LED cavity white with an acrylic pen significantly increases light output.',
  },
  {
    step: 4,
    title: 'Mechanical Switches & Top Faceplate',
    focusPartId: 'cover',
    highlight: 'Plate Snapping & Soldering',
    summary: 'Snap all 10 mechanical switches (9 for 3x3 matrix + 1 for Mode key) into the faceplate.',
    details: [
      'Snap standard MX-style mechanical switches into the 10 14×14mm cutouts in cover.stl (9 matrix keys + 1 Mode key).',
      'Verify all 10 switches are firmly seated and level before soldering matrix rows, columns, and the GP6 Mode switch.',
      'Ensure the EC11 rotary encoder fits cleanly into the upper-right mount cutout.',
    ],
    proTip: 'Test each switch using the Web Studio key recorder before permanently closing the enclosure.',
  },
  {
    step: 5,
    title: 'Base Enclosure & Side Rails',
    focusPartId: 'side',
    highlight: 'Final Housing Assembly',
    summary: 'Route the USB-C port into the base tray, mount the side accent rails, and fasten the enclosure.',
    details: [
      'Seat the RP2040-Zero into the base.stl rear tray so the USB-C port aligns with the rear cutout.',
      'Wrap the side.stl accent rails around the perimeter of the casing.',
      'Fasten cover.stl to base.stl using M2 or M2.5 socket head cap screws.',
    ],
    proTip: 'Apply small adhesive rubber pads to the four recessed corners of base.stl for non-slip desk stability.',
  },
  {
    step: 6,
    title: 'Knob-Long & Keycaps',
    focusPartId: 'knob',
    highlight: 'Hardware Completion',
    summary: 'Press the fluted knob onto the rotary encoder D-shaft and install keycaps on all 10 switches.',
    details: [
      'Align the flat of knob-long.stl with the EC11 D-shaft and press firmly into place.',
      'Ensure a 1mm gap between the bottom of the knob and the cover plate so knob press (GP9) moves freely.',
      'Install your favorite DSA or Cherry MX profile keycaps across the 9 matrix keys and the top Mode key.',
      'Connect to Web Studio via USB and enjoy your custom MacroPad 3x3!',
    ],
    proTip: 'Holding the rotary knob down while plugging in USB enters CIRCUITPY edit drive mode whenever needed.',
  },
];

const BOM_ITEMS = [
  { item: 'Microcontroller', spec: 'Waveshare RP2040-Zero', qty: '1', purpose: 'KMK Firmware Engine & Web Serial' },
  { item: 'Mechanical Switches', spec: 'Cherry MX / Gateron / Kailh', qty: '10', purpose: '9 Matrix Keys + 1 Top Mode Switch' },
  { item: 'Rotary Encoder', spec: 'EC11 with Push Switch', qty: '1', purpose: 'Volume / Scrub & Mode Toggle' },
  { item: 'Switching Diodes', spec: '1N4148', qty: '9', purpose: 'Anti-ghosting COL2ROW (Matrix keys)' },
  { item: 'RGB LEDs', spec: 'WS2812B (NeoPixel) 5050 / Strip', qty: '2', purpose: 'OS Mode & Active Profile Lights' },
  { item: 'Case Base', spec: '3D Printed (base.stl)', qty: '1', purpose: 'Bottom housing & RP2040 tray' },
  { item: 'Top Faceplate', spec: '3D Printed (cover.stl)', qty: '1', purpose: 'Switch plate (10 MX cutouts) & LED window' },
  { item: 'LED Diffuser Window', spec: '3D Printed (led.stl, Translucent)', qty: '1', purpose: 'Dual LED light-pipe cover' },
  { item: 'Side Frame', spec: '3D Printed (side.stl)', qty: '1', purpose: 'Perimeter accent bumper' },
  { item: 'Rotary Knob', spec: '3D Printed (knob-long.stl)', qty: '1', purpose: 'Fluted encoder grip' },
];

export const CaseGuideView: React.FC<CaseGuideViewProps> = ({ onBackToStudio }) => {
  const [activeTab, setActiveTab] = useState<'assembly' | 'slicer' | 'bom' | 'downloads'>('assembly');
  const [currentStep, setCurrentStep] = useState(1);
  const [explodeProgress, setExplodeProgress] = useState(0.0);
  const [isAnimating, setIsAnimating] = useState(false);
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
      // Give a slight exploded spacing on step 3 (diffuser) and step 6 (knob)
      if (stepNumber === 3) setExplodeProgress(0.4);
      else if (stepNumber === 5) setExplodeProgress(0.3);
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
            <span className="case-guide-sub-badge">3D Assembly • Slicer • Wiring</span>
          </div>
        </div>

        <div className="case-guide-header-right">
          <a
            href="/models/3x3/cover.stl"
            download="3x3-mini-cover.stl"
            className="secondary case-guide-quick-action"
            title="Download Top Faceplate STL"
          >
            <Download size={14} />
            <span>Faceplate STL</span>
          </a>
          <a
            href="/models/3x3/led.stl"
            download="3x3-mini-led-diffuser.stl"
            className="secondary case-guide-quick-action"
            title="Download LED Diffuser Window STL"
          >
            <Download size={14} />
            <span>LED Diffuser STL</span>
          </a>
        </div>
      </div>

      {/* Main 2-Column Responsive Workspace */}
      <div className="case-guide-split-layout">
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
              isWireframe={isWireframe}
            />

            {/* Bottom 3D Toolbar: Explode Slider & Material Controls */}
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

              {/* Color Presets & Part Focus Chips */}
              <div className="case-guide-toolbar-bottom">
                {/* Color Palettes */}
                <div className="case-guide-color-presets">
                  <span className="case-guide-chip-label">Filament Theme:</span>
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
                  {CASE_PARTS.map((part) => (
                    <button
                      key={part.id}
                      type="button"
                      className={`case-guide-chip ${focusedPartId === part.id ? 'active' : ''}`}
                      onClick={() => setFocusedPartId(focusedPartId === part.id ? null : part.id)}
                    >
                      {part.name}
                    </button>
                  ))}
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
                <Wrench size={15} />
                <span>Assembly Guide</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'slicer'}
                className={`case-guide-tab-btn ${activeTab === 'slicer' ? 'active' : ''}`}
                onClick={() => setActiveTab('slicer')}
              >
                <Printer size={15} />
                <span>3D Print &amp; Slicer</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'bom'}
                className={`case-guide-tab-btn ${activeTab === 'bom' ? 'active' : ''}`}
                onClick={() => setActiveTab('bom')}
              >
                <Cpu size={15} />
                <span>BOM &amp; Parts</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'downloads'}
                className={`case-guide-tab-btn ${activeTab === 'downloads' ? 'active' : ''}`}
                onClick={() => setActiveTab('downloads')}
              >
                <Download size={15} />
                <span>STLs ({CASE_PARTS.length})</span>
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

              {/* TAB 2: SLICER & FILAMENT GUIDE */}
              {activeTab === 'slicer' && (
                <div className="case-guide-slicer-pane">
                  <div className="case-guide-slicer-grid">
                    <div className="case-guide-slicer-card">
                      <h3>Recommended Slicer Settings</h3>
                      <ul>
                        <li><strong>Layer Height:</strong> 0.20mm (standard) or 0.16mm (fine detail)</li>
                        <li><strong>Perimeters / Walls:</strong> 3 walls minimum for rigid screw threading</li>
                        <li><strong>Infill Density:</strong> 20% Gyroid or Grid</li>
                        <li><strong>Supports:</strong> None required (all parts designed support-free)</li>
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
                      <h3>Fluted Knob (knob-long.stl)</h3>
                      <p>
                        The <code>knob-long.stl</code> variant provides an extended 16mm height profile with knurled side grooves, ensuring effortless rotary scrolling while clearing high-profile keycaps.
                      </p>
                      <ul>
                        <li>Print orientation: Flat top surface down or base down</li>
                        <li>Infill: 30% for weighted, substantial rotation feel</li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: BILL OF MATERIALS */}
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

              {/* TAB 4: DIRECT STL DOWNLOADS */}
              {activeTab === 'downloads' && (
                <div className="case-guide-downloads-pane">
                  <div className="case-guide-download-list">
                    {CASE_PARTS.map((part) => (
                      <div key={part.id} className="case-guide-download-card">
                        <div className="case-guide-download-info">
                          <Box size={20} className="case-guide-part-icon" />
                          <div>
                            <h4>{part.name}</h4>
                            <code>{part.file.replace('/models/3x3/', '')}</code>
                            <p>{part.description}</p>
                          </div>
                        </div>
                        <a
                          href={part.file}
                          download={`3x3-mini-${part.id}.stl`}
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
