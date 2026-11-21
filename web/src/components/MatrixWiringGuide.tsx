import React, { useState } from 'react';
import {
  Zap,
  Info,
  Lightbulb,
  Maximize2,
  Minimize2,
  CheckCircle2,
  Flame,
  ShieldCheck,
  AlertTriangle,
  RotateCw,
  Wrench,
} from 'lucide-react';

interface MatrixWiringGuideProps {
  isExpanded?: boolean;
  onToggleExpand?: () => void;
}

export const MatrixWiringGuide: React.FC<MatrixWiringGuideProps> = ({
  isExpanded = false,
  onToggleExpand,
}) => {
  const [activeHighlight, setActiveHighlight] = useState<string | null>(null);

  return (
    <div className={`matrix-wiring-guide ${isExpanded ? 'is-expanded' : ''}`}>
      {/* Header Bar */}
      <div className="matrix-guide-header">
        <div className="matrix-guide-header-title">
          <Zap size={20} className="matrix-zap-icon" />
          <div>
            <h3>Illustrated Matrix &amp; Soldering Master Guide</h3>
            <span className="matrix-guide-subtitle">
              COL2ROW Diode Orientation • Common Ground Bus • 3x3 Matrix Circuit
            </span>
          </div>
        </div>

        {onToggleExpand && (
          <button
            type="button"
            className="ghost matrix-expand-btn"
            onClick={onToggleExpand}
            title={isExpanded ? 'Collapse to standard view' : 'Expand full-width schematic'}
          >
            {isExpanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            <span>{isExpanded ? 'Collapse' : 'Full Width'}</span>
          </button>
        )}
      </div>

      {/* Two Essential Builder Notes (Ground & Capacitor) */}
      <div className="matrix-critical-callouts">
        {/* Callout 1: Unified Common Ground */}
        <div className="matrix-callout-card ground-callout">
          <div className="matrix-callout-badge">
            <ShieldCheck size={16} />
            <span>Shared Ground Bus</span>
          </div>
          <p>
            The <strong>Dual RGB LEDs</strong>, <strong>EC11 Rotary Encoder</strong>, and the <strong>Mode Mechanical Switch</strong> must all share <strong>1 common ground wire / rail</strong> connected to an RP2040-Zero <code>GND</code> pin. Daisy-chaining their ground pins in series keeps wiring neat and prevents wire clutter.
          </p>
        </div>

        {/* Callout 2: No Capacitor Needed */}
        <div className="matrix-callout-card capacitor-callout">
          <div className="matrix-callout-badge">
            <CheckCircle2 size={16} />
            <span>No Capacitor Required</span>
          </div>
          <p>
            The 2-LED segment is powered directly from the RP2040-Zero <strong>5V rail</strong>. Because it is only 2 LEDs, <strong>no electrolytic or decoupling capacitor is needed</strong>, leaving maximum vertical clearance inside <code>base.stl</code>.
          </p>
        </div>
      </div>

      {/* SECTION 1: ILLUSTRATED DIODE INSTALLATION */}
      <div className="matrix-guide-section">
        <h4 className="matrix-section-title">
          <Flame size={16} />
          <span>Part 1: Diode Installation &amp; Bending (COL2ROW)</span>
        </h4>
        <p className="matrix-section-desc">
          Every mechanical switch in the 3x3 matrix requires a <strong>1N4148 switching diode</strong> to block ghosting during simultaneous key combinations.
        </p>

        {/* Step-by-Step Diode Diagrams */}
        <div className="diode-steps-grid">
          {/* Step 1: Polarity & Anatomy */}
          <div className="diode-step-card">
            <div className="diode-step-num">Step 1</div>
            <h5>Diode Anatomy &amp; Direction</h5>
            <div className="diode-diagram-box">
              <svg viewBox="0 0 280 80" className="diode-svg">
                {/* Copper Lead Left */}
                <line x1="20" y1="40" x2="80" y2="40" stroke="var(--border-color)" strokeWidth="3" strokeLinecap="round" />
                <circle cx="20" cy="40" r="4" fill="var(--text-muted)" />
                <text x="20" y="65" fontSize="10" fill="var(--text-muted)" textAnchor="middle">Anode (+)</text>

                {/* Orange Glass Body */}
                <rect x="80" y="24" width="120" height="32" rx="6" fill="#f97316" stroke="#ea580c" strokeWidth="2" opacity="0.9" />
                <rect x="88" y="28" width="80" height="8" rx="2" fill="#fdba74" opacity="0.6" />

                {/* Black Band (Cathode) */}
                <rect x="165" y="24" width="22" height="32" rx="2" fill="#0f172a" stroke="#020617" strokeWidth="1" />
                <text x="176" y="16" fontSize="10" fontWeight="bold" fill="var(--accent)" textAnchor="middle">BLACK BAND</text>
                <line x1="176" y1="18" x2="176" y2="24" stroke="var(--accent)" strokeWidth="1.5" />

                {/* Copper Lead Right */}
                <line x1="200" y1="40" x2="260" y2="40" stroke="var(--border-color)" strokeWidth="3" strokeLinecap="round" />
                <circle cx="260" cy="40" r="4" fill="var(--accent)" />
                <text x="250" y="65" fontSize="10" fontWeight="bold" fill="var(--accent)" textAnchor="middle">Cathode (-)</text>
              </svg>
            </div>
            <p className="diode-step-desc">
              The <strong>black ring</strong> indicates the cathode. In COL2ROW scanning, the black ring <strong>always points toward the horizontal row wire</strong>.
            </p>
          </div>

          {/* Step 2: Hook & Solder to Switch Pin */}
          <div className="diode-step-card">
            <div className="diode-step-num">Step 2</div>
            <h5>Hook &amp; Solder to Pin 1</h5>
            <div className="diode-diagram-box">
              <svg viewBox="0 0 280 80" className="diode-svg">
                {/* Switch Body Silhouette */}
                <rect x="20" y="15" width="85" height="50" rx="4" fill="var(--bg-subtle)" stroke="var(--border-color)" strokeWidth="1.5" />
                <text x="62" y="44" fontSize="10" fill="var(--text-muted)" textAnchor="middle">MX Switch</text>

                {/* Switch Pin 1 (Top) */}
                <rect x="85" y="26" width="16" height="6" rx="1" fill="#cbd5e1" stroke="#94a3b8" />
                <text x="80" y="20" fontSize="9" fill="var(--text-muted)">Pin 1</text>

                {/* Hooked Diode Lead */}
                <path d="M 100 29 L 130 29 L 130 50 L 150 50" fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
                {/* Solder Blob */}
                <circle cx="102" cy="29" r="5" fill="#94a3b8" stroke="#64748b" strokeWidth="1" />
                <text x="102" y="16" fontSize="9" fill="#10b981" fontWeight="bold">Solder</text>

                {/* Diode Body */}
                <rect x="150" y="38" width="55" height="24" rx="4" fill="#f97316" />
                <rect x="188" y="38" width="12" height="24" fill="#0f172a" />
                {/* Cathode Lead Continuing to Row */}
                <line x1="205" y1="50" x2="260" y2="50" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
                <text x="245" y="40" fontSize="9" fill="var(--accent)" fontWeight="bold">To Row →</text>
              </svg>
            </div>
            <p className="diode-step-desc">
              Bend the <strong>anode lead (plain side)</strong> into a small 90° hook around switch Pin 1. Solder cleanly and clip excess lead flush.
            </p>
          </div>

          {/* Step 3: Daisy-Chaining Rows */}
          <div className="diode-step-card">
            <div className="diode-step-num">Step 3</div>
            <h5>Bridge Cathodes into Rows</h5>
            <div className="diode-diagram-box">
              <svg viewBox="0 0 280 80" className="diode-svg">
                {/* Diode 1 */}
                <rect x="25" y="20" width="35" height="16" rx="3" fill="#f97316" />
                <rect x="50" y="20" width="8" height="16" fill="#0f172a" />
                <line x1="58" y1="28" x2="105" y2="52" stroke="#ef4444" strokeWidth="2" />

                {/* Diode 2 */}
                <rect x="110" y="20" width="35" height="16" rx="3" fill="#f97316" />
                <rect x="135" y="20" width="8" height="16" fill="#0f172a" />
                <line x1="143" y1="28" x2="190" y2="52" stroke="#ef4444" strokeWidth="2" />

                {/* Diode 3 */}
                <rect x="195" y="20" width="35" height="16" rx="3" fill="#f97316" />
                <rect x="220" y="20" width="8" height="16" fill="#0f172a" />

                {/* Row Bus Wire */}
                <line x1="15" y1="52" x2="265" y2="52" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" />
                <circle cx="65" cy="52" r="3.5" fill="#94a3b8" />
                <circle cx="150" cy="52" r="3.5" fill="#94a3b8" />
                <circle cx="230" cy="52" r="3.5" fill="#94a3b8" />
                <text x="20" y="70" fontSize="10" fontWeight="bold" fill="#ef4444">ROW BUS (e.g. GP0)</text>
              </svg>
            </div>
            <p className="diode-step-desc">
              Connect the black cathode ends together horizontally to form the 3 Row buses: Row 0 (GP0), Row 1 (GP1), and Row 2 (GP2).
            </p>
          </div>
        </div>
      </div>

      {/* SECTION 2: INTERACTIVE SCHEMATIC DIAGRAM */}
      <div className="matrix-guide-section">
        <div className="matrix-section-header-row">
          <div>
            <h4 className="matrix-section-title">
              <Zap size={16} />
              <span>Part 2: Complete Interactive Key Matrix Schematic</span>
            </h4>
            <p className="matrix-section-desc">
              Hover over or click any row, column, or component to highlight its signal path and RP2040-Zero pin.
            </p>
          </div>

          {/* Quick Filter Buttons */}
          <div className="matrix-filter-pills">
            <button
              type="button"
              className={`matrix-pill ${activeHighlight === 'rows' ? 'active' : ''}`}
              onClick={() => setActiveHighlight(activeHighlight === 'rows' ? null : 'rows')}
            >
              Highlight Rows
            </button>
            <button
              type="button"
              className={`matrix-pill ${activeHighlight === 'cols' ? 'active' : ''}`}
              onClick={() => setActiveHighlight(activeHighlight === 'cols' ? null : 'cols')}
            >
              Highlight Columns
            </button>
            <button
              type="button"
              className={`matrix-pill ${activeHighlight === 'gnd' ? 'active' : ''}`}
              onClick={() => setActiveHighlight(activeHighlight === 'gnd' ? null : 'gnd')}
            >
              Highlight Ground Bus
            </button>
            <button
              type="button"
              className={`matrix-pill ${activeHighlight === null ? 'active' : ''}`}
              onClick={() => setActiveHighlight(null)}
            >
              Reset
            </button>
          </div>
        </div>

        {/* Master SVG Circuit Diagram */}
        <div className="matrix-master-schematic-container">
          <svg viewBox="0 0 820 540" className="matrix-master-svg">
            {/* Background Grid Pattern */}
            <defs>
              <pattern id="matrix-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1" fill="var(--border-color)" opacity="0.3" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#matrix-grid)" />

            {/* ========================================================
                TOP MODULES: MODE KEY, DUAL LEDS, ROTARY ENCODER
                ======================================================== */}
            {/* Top Container Border */}
            <rect x="20" y="20" width="780" height="88" rx="8" fill="var(--bg-panel)" stroke="var(--border-color)" strokeWidth="1.5" />

            {/* Mode Mechanical Switch (Top-Left) */}
            <g
              className={`matrix-interactive-group ${activeHighlight === 'mode' || activeHighlight === 'gnd' ? 'active' : ''}`}
              onMouseEnter={() => setActiveHighlight('mode')}
              onMouseLeave={() => setActiveHighlight(null)}
            >
              <rect x="36" y="32" width="130" height="64" rx="6" fill="var(--bg-subtle)" stroke="var(--border-color)" strokeWidth="1.5" />
              <rect x="46" y="40" width="22" height="22" rx="4" fill="#a855f7" opacity="0.2" />
              <text x="57" y="55" fontSize="11" fontWeight="bold" fill="#a855f7" textAnchor="middle">M</text>
              <text x="76" y="48" fontSize="11" fontWeight="bold" fill="var(--text-main)">Mode Key</text>
              <text x="76" y="62" fontSize="9" fill="var(--text-muted)">GP6 • Direct</text>
              <text x="76" y="74" fontSize="8" fill="#10b981">NO DIODE</text>
              {/* Ground lead */}
              <line x1="166" y1="64" x2="195" y2="64" stroke="#64748b" strokeWidth="2.5" />
            </g>

            {/* Dual Status LEDs (WS2812B Strip) */}
            <g
              className={`matrix-interactive-group ${activeHighlight === 'led' || activeHighlight === 'gnd' ? 'active' : ''}`}
              onMouseEnter={() => setActiveHighlight('led')}
              onMouseLeave={() => setActiveHighlight(null)}
            >
              <rect x="230" y="32" width="250" height="64" rx="6" fill="var(--bg-subtle)" stroke="var(--border-color)" strokeWidth="1.5" />
              <text x="242" y="50" fontSize="11" fontWeight="bold" fill="var(--text-main)">Dual ARGB Strip (WS2812B)</text>
              <text x="242" y="64" fontSize="9" fill="var(--text-muted)">Cut 2-LED segment • Self-Adhesive Tape</text>
              <text x="242" y="78" fontSize="8" fill="#10b981">5V Power • No capacitor needed</text>

              {/* LED 0 Circle */}
              <circle cx="410" cy="64" r="14" fill="#38bdf8" opacity="0.25" stroke="#38bdf8" strokeWidth="2" />
              <text x="410" y="68" fontSize="9" fontWeight="bold" fill="#38bdf8" textAnchor="middle">OS</text>

              {/* Data forward arrow */}
              <line x1="428" y1="64" x2="438" y2="64" stroke="var(--text-muted)" strokeWidth="2" markerEnd="url(#arrow)" />

              {/* LED 1 Circle */}
              <circle cx="456" cy="64" r="14" fill="#ff3366" opacity="0.25" stroke="#ff3366" strokeWidth="2" />
              <text x="456" y="68" fontSize="9" fontWeight="bold" fill="#ff3366" textAnchor="middle">PRF</text>
            </g>

            {/* Rotary Encoder EC11 Module (Top-Right) */}
            <g
              className={`matrix-interactive-group ${activeHighlight === 'encoder' || activeHighlight === 'gnd' ? 'active' : ''}`}
              onMouseEnter={() => setActiveHighlight('encoder')}
              onMouseLeave={() => setActiveHighlight(null)}
            >
              <rect x="535" y="32" width="250" height="64" rx="6" fill="var(--bg-subtle)" stroke="var(--border-color)" strokeWidth="1.5" />
              <circle cx="565" cy="64" r="18" fill="var(--bg-panel)" stroke="var(--accent)" strokeWidth="2" />
              <circle cx="565" cy="64" r="6" fill="var(--accent)" />
              <text x="596" y="50" fontSize="11" fontWeight="bold" fill="var(--text-main)">EC11 Rotary Encoder</text>
              <text x="596" y="64" fontSize="9" fill="var(--text-muted)">CLK: GP7 • DT: GP8 • SW: GP9</text>
              <text x="596" y="76" fontSize="8" fill="var(--accent)">Nut Mount OR M2 Heat-Set</text>
            </g>

            {/* ========================================================
                SHARED COMMON GROUND RAIL (Dotted Gray Line Across Top)
                ======================================================== */}
            <g className={`matrix-ground-rail ${activeHighlight === 'gnd' ? 'active-rail' : ''}`}>
              <line x1="166" y1="84" x2="740" y2="84" stroke="#64748b" strokeWidth="3" strokeDasharray="4 4" />
              <circle cx="166" cy="84" r="3.5" fill="#64748b" />
              <circle cx="340" cy="84" r="3.5" fill="#64748b" />
              <circle cx="680" cy="84" r="3.5" fill="#64748b" />
              <text x="450" y="98" fontSize="9" fontWeight="bold" fill="#64748b" textAnchor="middle">
                SHARED COMMON GROUND (GND) BUS ──▶ TO RP2040 GND
              </text>
            </g>

            {/* ========================================================
                3x3 MECHANICAL KEY MATRIX (ROWS & COLUMNS)
                ======================================================== */}
            {/* Row 0 Header */}
            <g className={`matrix-row-label ${activeHighlight === 'rows' || activeHighlight === 'row0' ? 'active-row' : ''}`}>
              <rect x="20" y="145" width="85" height="28" rx="4" fill="#ef4444" opacity="0.15" />
              <text x="62" y="163" fontSize="11" fontWeight="bold" fill="#ef4444" textAnchor="middle">Row 0 (GP0)</text>
              <line x1="105" y1="159" x2="690" y2="159" stroke="#ef4444" strokeWidth="2.5" />
            </g>

            {/* Row 1 Header */}
            <g className={`matrix-row-label ${activeHighlight === 'rows' || activeHighlight === 'row1' ? 'active-row' : ''}`}>
              <rect x="20" y="275" width="85" height="28" rx="4" fill="#f59e0b" opacity="0.15" />
              <text x="62" y="293" fontSize="11" fontWeight="bold" fill="#f59e0b" textAnchor="middle">Row 1 (GP1)</text>
              <line x1="105" y1="289" x2="690" y2="289" stroke="#f59e0b" strokeWidth="2.5" />
            </g>

            {/* Row 2 Header */}
            <g className={`matrix-row-label ${activeHighlight === 'rows' || activeHighlight === 'row2' ? 'active-row' : ''}`}>
              <rect x="20" y="405" width="85" height="28" rx="4" fill="#eab308" opacity="0.15" />
              <text x="62" y="423" fontSize="11" fontWeight="bold" fill="#eab308" textAnchor="middle">Row 2 (GP2)</text>
              <line x1="105" y1="419" x2="690" y2="419" stroke="#eab308" strokeWidth="2.5" />
            </g>

            {/* Column 0 Header (Bottom) */}
            <g className={`matrix-col-label ${activeHighlight === 'cols' || activeHighlight === 'col0' ? 'active-col' : ''}`}>
              <line x1="200" y1="120" x2="200" y2="490" stroke="#0ea5e9" strokeWidth="2.5" />
              <rect x="155" y="495" width="90" height="28" rx="4" fill="#0ea5e9" opacity="0.15" />
              <text x="200" y="513" fontSize="11" fontWeight="bold" fill="#0ea5e9" textAnchor="middle">Col 0 (GP3)</text>
            </g>

            {/* Column 1 Header (Bottom) */}
            <g className={`matrix-col-label ${activeHighlight === 'cols' || activeHighlight === 'col1' ? 'active-col' : ''}`}>
              <line x1="410" y1="120" x2="410" y2="490" stroke="#06b6d4" strokeWidth="2.5" />
              <rect x="365" y="495" width="90" height="28" rx="4" fill="#06b6d4" opacity="0.15" />
              <text x="410" y="513" fontSize="11" fontWeight="bold" fill="#06b6d4" textAnchor="middle">Col 1 (GP4)</text>
            </g>

            {/* Column 2 Header (Bottom) */}
            <g className={`matrix-col-label ${activeHighlight === 'cols' || activeHighlight === 'col2' ? 'active-col' : ''}`}>
              <line x1="620" y1="120" x2="620" y2="490" stroke="#10b981" strokeWidth="2.5" />
              <rect x="575" y="495" width="90" height="28" rx="4" fill="#10b981" opacity="0.15" />
              <text x="620" y="513" fontSize="11" fontWeight="bold" fill="#10b981" textAnchor="middle">Col 2 (GP5)</text>
            </g>

            {/* Render 9 Keys */}
            {[
              { id: 'k1', keyNum: 1, x: 160, y: 135, r: 0, c: 0, rowY: 159, colX: 200 },
              { id: 'k2', keyNum: 2, x: 370, y: 135, r: 0, c: 1, rowY: 159, colX: 410 },
              { id: 'k3', keyNum: 3, x: 580, y: 135, r: 0, c: 2, rowY: 159, colX: 620 },
              { id: 'k4', keyNum: 4, x: 160, y: 265, r: 1, c: 0, rowY: 289, colX: 200 },
              { id: 'k5', keyNum: 5, x: 370, y: 265, r: 1, c: 1, rowY: 289, colX: 410 },
              { id: 'k6', keyNum: 6, x: 580, y: 265, r: 1, c: 2, rowY: 289, colX: 620 },
              { id: 'k7', keyNum: 7, x: 160, y: 395, r: 2, c: 0, rowY: 419, colX: 200 },
              { id: 'k8', keyNum: 8, x: 370, y: 395, r: 2, c: 1, rowY: 419, colX: 410 },
              { id: 'k9', keyNum: 9, x: 580, y: 395, r: 2, c: 2, rowY: 419, colX: 620 },
            ].map((k) => (
              <g key={k.id} className="matrix-switch-node">
                {/* Switch Outer Box */}
                <rect x={k.x} y={k.y} width="80" height="76" rx="8" fill="var(--bg-panel)" stroke="var(--border-color)" strokeWidth="1.5" />
                <rect x={k.x + 8} y={k.y + 8} width="22" height="22" rx="4" fill="var(--bg-subtle)" />
                <text x={k.x + 19} y={k.y + 23} fontSize="11" fontWeight="bold" fill="var(--text-main)" textAnchor="middle">
                  K{k.keyNum}
                </text>
                <text x={k.x + 36} y={k.y + 22} fontSize="9" fill="var(--text-muted)">
                  R{k.r}, C{k.c}
                </text>

                {/* Diode Component Representation inside switch */}
                {/* Switch Pin 1 (Anode) */}
                <circle cx={k.x + 22} cy={k.y + 44} r="3" fill="#f59e0b" />
                {/* Diode body */}
                <rect x={k.x + 28} y={k.y + 38} width="24" height="12" rx="2" fill="#f97316" />
                {/* Black Band on Right */}
                <rect x={k.x + 46} y={k.y + 38} width="6" height="12" fill="#020617" />
                {/* Solder lead to Row */}
                <line x1={k.x + 52} y1={k.y + 44} x2={k.x + 70} y2={k.rowY} stroke="#ef4444" strokeWidth="2" />
                <circle cx={k.x + 70} cy={k.rowY} r="3" fill="#ef4444" />

                {/* Switch Pin 2 (Column connection) */}
                <circle cx={k.colX} cy={k.y + 60} r="3.5" fill="#0ea5e9" />
                <line x1={k.colX - 8} y1={k.y + 60} x2={k.colX} y2={k.y + 60} stroke="#0ea5e9" strokeWidth="2" />
              </g>
            ))}
          </svg>
        </div>
      </div>

      {/* SECTION 3: WIRING PINOUT CHECKLIST TABLE */}
      <div className="matrix-guide-section">
        <h4 className="matrix-section-title">
          <Info size={16} />
          <span>Part 3: Complete RP2040-Zero Electrical Pinout Table</span>
        </h4>

        <div className="matrix-table-wrap">
          <table className="case-guide-table">
            <thead>
              <tr>
                <th>RP2040 Pin</th>
                <th>Signal Name</th>
                <th>Hardware Component</th>
                <th>Electrical Circuit / Solder Details</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>GP0</code></td>
                <td><strong>Matrix Row 0</strong></td>
                <td>Keys 1, 2, 3</td>
                <td>Connects to black cathode band of Diodes 1, 2, 3 (Input Pull-Down)</td>
              </tr>
              <tr>
                <td><code>GP1</code></td>
                <td><strong>Matrix Row 1</strong></td>
                <td>Keys 4, 5, 6</td>
                <td>Connects to black cathode band of Diodes 4, 5, 6 (Input Pull-Down)</td>
              </tr>
              <tr>
                <td><code>GP2</code></td>
                <td><strong>Matrix Row 2</strong></td>
                <td>Keys 7, 8, 9</td>
                <td>Connects to black cathode band of Diodes 7, 8, 9 (Input Pull-Down)</td>
              </tr>
              <tr>
                <td><code>GP3</code></td>
                <td><strong>Matrix Column 0</strong></td>
                <td>Keys 1, 4, 7</td>
                <td>Connects directly to Switch Pin 2 of Col 0 (Active High scan)</td>
              </tr>
              <tr>
                <td><code>GP4</code></td>
                <td><strong>Matrix Column 1</strong></td>
                <td>Keys 2, 5, 8</td>
                <td>Connects directly to Switch Pin 2 of Col 1 (Active High scan)</td>
              </tr>
              <tr>
                <td><code>GP5</code></td>
                <td><strong>Matrix Column 2</strong></td>
                <td>Keys 3, 6, 9</td>
                <td>Connects directly to Switch Pin 2 of Col 2 (Active High scan)</td>
              </tr>
              <tr>
                <td><code>GP6</code></td>
                <td><strong>Mode Select Switch</strong></td>
                <td>Top-Left Mechanical Key</td>
                <td>Direct to switch Pin 1 (Active LOW, internal pull-up enabled, <strong>no diode</strong>)</td>
              </tr>
              <tr>
                <td><code>GP7</code></td>
                <td><strong>Encoder Phase A</strong></td>
                <td>EC11 Rotary CLK</td>
                <td>Quadrature encoder input A</td>
              </tr>
              <tr>
                <td><code>GP8</code></td>
                <td><strong>Encoder Phase B</strong></td>
                <td>EC11 Rotary DT</td>
                <td>Quadrature encoder input B</td>
              </tr>
              <tr>
                <td><code>GP9</code></td>
                <td><strong>Encoder Push Switch</strong></td>
                <td>EC11 Rotary SW</td>
                <td>Rotary knob button (Hold at boot to mount CIRCUITPY)</td>
              </tr>
              <tr>
                <td><code>GP10</code></td>
                <td><strong>NeoPixel Data In</strong></td>
                <td>Dual WS2812B LEDs</td>
                <td>DIN of LED 0 ➔ DO of LED 0 to DIN of LED 1 (Observe arrow ↑, do not reverse)</td>
              </tr>
              <tr>
                <td><code>5V</code></td>
                <td><strong>Power VCC (5V)</strong></td>
                <td>Dual WS2812B LEDs</td>
                <td>Direct 5V USB rail (No capacitor needed)</td>
              </tr>
              <tr>
                <td><code>3V3</code></td>
                <td><strong>Power 3.3V</strong></td>
                <td>EC11 Encoder +</td>
                <td>3.3V breakout pull-up supply</td>
              </tr>
              <tr>
                <td><code>GND</code></td>
                <td><strong>Common Ground</strong></td>
                <td>Mode Key, Encoder, LEDs</td>
                <td><strong>Shared 1 ground rail</strong> across Mode switch, encoder, and RGB strip</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* SECTION 4: HARDWARE FASTENERS (M2 SCREWS & HEAT-SET INSERTS) */}
      <div className="matrix-guide-section">
        <h4 className="matrix-section-title">
          <Wrench size={16} />
          <span>Part 4: Fastener Specifications (M2 Screws &amp; Heat-Set Inserts)</span>
        </h4>
        <div className="fasteners-grid">
          <div className="fastener-card">
            <div className="fastener-header">
              <span className="fastener-pill">Case Assembly</span>
              <h5>Cover to Base Enclosure</h5>
            </div>
            <ul className="fastener-list">
              <li><strong>Screws:</strong> 2× M2 Socket Head Machine Screws (<strong>6mm to 10mm</strong> length)</li>
              <li><strong>Inserts:</strong> 2× M2 Brass Threaded Heat-Set Inserts (OD ~3.5mm, length 3mm–4mm)</li>
              <li><strong>Location:</strong> Melted into the 2 corner mounting bosses inside <code>base.stl</code></li>
            </ul>
          </div>

          <div className="fastener-card">
            <div className="fastener-header">
              <span className="fastener-pill alt">Compact Encoder Variant</span>
              <h5>PCB Internal Mounting (Without Nut)</h5>
            </div>
            <ul className="fastener-list">
              <li><strong>Screws:</strong> 2× M2 Socket Head Machine Screws (<strong>6mm</strong> length)</li>
              <li><strong>Inserts:</strong> 2× M2 Brass Threaded Heat-Set Inserts (OD ~3.5mm, length 3mm–4mm)</li>
              <li><strong>Location:</strong> Melted into the 2 mounting bosses on the underside of <code>cover.stl</code></li>
              <li><em>Note: If using the External Nut encoder module, these 2 screws and inserts are not needed (it secures with its own washer and hex nut).</em></li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
export default MatrixWiringGuide;
