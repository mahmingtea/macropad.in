import React, { useState, useEffect, useRef } from "react";
import { ThreeCaseViewer } from "./ThreeCaseViewer";
import { STANDARD_STLS, ALL_DOWNLOADABLE_STLS } from "../config/caseModels";
import { SupportBanner } from "./SupportBanner";
import { useDiyTranslation } from "../hooks/useDiyTranslation";
import "../styles/case-guide.css";
import {
  Play,
  Pause,
  Download,
  Printer,
  Layers,
  Sparkles,
  AlertTriangle,
  Box,
} from "lucide-react";

interface CaseGuideViewProps {
  onBackToStudio?: () => void;
  initialTab?: "downloads" | "slicer";
}

interface ColorPreset {
  name: string;
  case: string;
  accent: string;
  knob: string;
  modeKey: string;
  matrixKey: string;
  swatchBg: string;
  swatchBorder: string;
}

const COLOR_PRESETS: ColorPreset[] = [
  {
    name: "Cobalt Blue & Black",
    case: "#1c1f24",
    accent: "#1c6ce0",
    knob: "#2270e5",
    modeKey: "#e85a30",
    matrixKey: "#2270e5",
    swatchBg: "#1c6ce0",
    swatchBorder: "#e85a30",
  },
  {
    name: "Pastel Pink & Mint",
    case: "#f1f5f9",
    accent: "#e89bb6",
    knob: "#e89bb6",
    modeKey: "#e89bb6",
    matrixKey: "#98cfa1",
    swatchBg: "#e89bb6",
    swatchBorder: "#98cfa1",
  },
  {
    name: "Yellow & Black",
    case: "#1c1f24",
    accent: "#ebd61f",
    knob: "#ebd61f",
    modeKey: "#eaeae6",
    matrixKey: "#1e2126",
    swatchBg: "#ebd61f",
    swatchBorder: "#1c1f24",
  },
  {
    name: "Ember Orange & Black",
    case: "#ea5818",
    accent: "#1c1f24",
    knob: "#1c1f24",
    modeKey: "#eb5c28",
    matrixKey: "#2b2e33",
    swatchBg: "#ea5818",
    swatchBorder: "#1c1f24",
  },
  {
    name: "Chalk White & Orange",
    case: "#1c1f24",
    accent: "#eceee9",
    knob: "#e8662e",
    modeKey: "#e85a30",
    matrixKey: "#eceee9",
    swatchBg: "#eceee9",
    swatchBorder: "#e85a30",
  },
];

export const CaseGuideView: React.FC<CaseGuideViewProps> = ({
  initialTab = "downloads",
}) => {
  const { t } = useDiyTranslation();
  const [activeTab, setActiveTab] = useState<"downloads" | "slicer">(
    initialTab,
  );
  const [explodeProgress, setExplodeProgress] = useState(0.0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Exit fullscreen on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isFullscreen]);

  // Sync initialTab when passed/changed
  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Cobalt Blue & Black is the default colorway
  const [selectedPreset, setSelectedPreset] = useState<ColorPreset>(
    COLOR_PRESETS[0],
  );
  const [focusedPartId, setFocusedPartId] = useState<string | null>(null);
  const [isWireframe, setIsWireframe] = useState(false);
  const [showKeycaps, setShowKeycaps] = useState(true);

  const animDirectionRef = useRef<"explode" | "assemble">("explode");

  // Exploded View Auto-Animation Loop
  useEffect(() => {
    if (!isAnimating) return;

    let animFrame: number;
    const speed = 0.008;

    const tick = () => {
      setExplodeProgress((prev) => {
        if (animDirectionRef.current === "explode") {
          if (prev >= 1.0) {
            animDirectionRef.current = "assemble";
            return 1.0;
          }
          return Math.min(1.0, prev + speed);
        } else {
          if (prev <= 0.0) {
            animDirectionRef.current = "explode";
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

  return (
    <div className="case-guide-container">
      {/* Main 2-Column Responsive Workspace */}
      <div className="case-guide-split-layout">
        {/* Left Column: Interactive 3D WebGL Canvas */}
        <div className="case-guide-canvas-column">
          <div
            className={`case-guide-canvas-card ${isFullscreen ? "is-fullscreen" : ""}`}
          >
            {/* Live 3D Model Viewport */}
            <ThreeCaseViewer
              explodeProgress={explodeProgress}
              caseColor={selectedPreset.case}
              knobColor={selectedPreset.knob}
              accentColor={selectedPreset.accent}
              modeKeyColor={selectedPreset.modeKey}
              matrixKeyColor={selectedPreset.matrixKey}
              focusedPartId={focusedPartId}
              isWireframe={isWireframe}
              showKeycaps={showKeycaps}
              isFullscreen={isFullscreen}
              onToggleFullscreen={() => setIsFullscreen(!isFullscreen)}
            />

            {/* Bottom 3D Toolbar: Explode Slider & Material Controls */}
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
                    className={`ghost case-guide-play-btn ${isAnimating ? "active" : ""}`}
                    onClick={() => setIsAnimating(!isAnimating)}
                    title={
                      isAnimating
                        ? "Pause Animation"
                        : "Auto Play Explode/Assemble"
                    }
                  >
                    {isAnimating ? <Pause size={14} /> : <Play size={14} />}
                  </button>
                </div>
              </div>

              {/* Color Presets, Part Solo Selector, & Display Toggles */}
              <div className="case-guide-toolbar-bottom">
                {/* Color Palettes */}
                <div className="case-guide-color-presets">
                  <span className="case-guide-chip-label">
                    {t.caseGuide.controls.filament}
                  </span>
                  {COLOR_PRESETS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      className={`case-guide-color-swatch ${selectedPreset.name === p.name ? "active" : ""}`}
                      style={{
                        backgroundColor: p.swatchBg,
                        borderColor: p.swatchBorder,
                      }}
                      onClick={() => setSelectedPreset(p)}
                      title={p.name}
                    />
                  ))}
                </div>

                {/* Part Filter Chips (Isolate single part or view all) */}
                <div className="case-guide-part-chips">
                  <button
                    type="button"
                    className={`case-guide-chip ${!focusedPartId ? "active" : ""}`}
                    onClick={() => setFocusedPartId(null)}
                  >
                    {t.caseGuide.controls.allParts}
                  </button>
                  <button
                    type="button"
                    className={`case-guide-chip ${focusedPartId === "cover" ? "active" : ""}`}
                    onClick={() =>
                      setFocusedPartId(
                        focusedPartId === "cover" ? null : "cover",
                      )
                    }
                  >
                    {t.caseGuide.controls.cover}
                  </button>
                  <button
                    type="button"
                    className={`case-guide-chip ${focusedPartId === "base" ? "active" : ""}`}
                    onClick={() =>
                      setFocusedPartId(focusedPartId === "base" ? null : "base")
                    }
                  >
                    {t.caseGuide.controls.base}
                  </button>
                  <button
                    type="button"
                    className={`case-guide-chip ${focusedPartId === "side" ? "active" : ""}`}
                    onClick={() =>
                      setFocusedPartId(focusedPartId === "side" ? null : "side")
                    }
                  >
                    {t.caseGuide.controls.side}
                  </button>
                  <button
                    type="button"
                    className={`case-guide-chip ${focusedPartId === "led" ? "active" : ""}`}
                    onClick={() =>
                      setFocusedPartId(focusedPartId === "led" ? null : "led")
                    }
                  >
                    {t.caseGuide.controls.led}
                  </button>
                  <button
                    type="button"
                    className={`case-guide-chip ${focusedPartId === "knob" ? "active" : ""}`}
                    onClick={() =>
                      setFocusedPartId(focusedPartId === "knob" ? null : "knob")
                    }
                  >
                    {t.caseGuide.controls.knob}
                  </button>
                  <button
                    type="button"
                    className={`case-guide-chip ${focusedPartId === "keycaps" ? "active" : ""}`}
                    onClick={() => {
                      const next =
                        focusedPartId === "keycaps" ? null : "keycaps";
                      setFocusedPartId(next);
                      if (next === "keycaps") setShowKeycaps(true);
                    }}
                  >
                    {t.caseGuide.controls.keycaps}
                  </button>
                </div>

                {/* Display Mode Toggles (Separated below part filters) */}
                <div className="case-guide-toolbar-toggles">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isWireframe}
                    className={`case-guide-toggle-btn ${isWireframe ? "is-on" : ""}`}
                    onClick={() => setIsWireframe((prev) => !prev)}
                    title="Toggle Wireframe Mesh"
                  >
                    <span className="case-guide-toggle-label">
                      {t.caseGuide.controls.wireframe}
                    </span>
                    <span className="case-guide-switch-track" aria-hidden="true">
                      <span className="case-guide-switch-thumb" />
                    </span>
                    <span className="case-guide-toggle-state">
                      {isWireframe ? "ON" : "OFF"}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={
                      focusedPartId === "keycaps" ||
                      (!focusedPartId && showKeycaps)
                    }
                    className={`case-guide-toggle-btn ${focusedPartId === "keycaps" || (!focusedPartId && showKeycaps) ? "is-on" : ""}`}
                    onClick={() => {
                      if (focusedPartId === "keycaps") {
                        setFocusedPartId(null);
                        setShowKeycaps(false);
                      } else if (focusedPartId) {
                        setFocusedPartId(null);
                        setShowKeycaps(true);
                      } else {
                        setShowKeycaps((prev) => !prev);
                      }
                    }}
                    title="Show or hide the 10 keycaps"
                  >
                    <span className="case-guide-toggle-label">Show Caps</span>
                    <span className="case-guide-switch-track" aria-hidden="true">
                      <span className="case-guide-switch-thumb" />
                    </span>
                    <span className="case-guide-toggle-state">
                      {focusedPartId === "keycaps" ||
                      (!focusedPartId && showKeycaps)
                        ? "ON"
                        : "OFF"}
                    </span>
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
                aria-selected={activeTab === "downloads"}
                className={`case-guide-tab-btn ${activeTab === "downloads" ? "active" : ""}`}
                onClick={() => setActiveTab("downloads")}
              >
                <Download size={14} />
                <span>
                  {t.caseGuide.tabs.downloads} ({ALL_DOWNLOADABLE_STLS.length})
                </span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "slicer"}
                className={`case-guide-tab-btn ${activeTab === "slicer" ? "active" : ""}`}
                onClick={() => setActiveTab("slicer")}
              >
                <Printer size={14} />
                <span>{t.caseGuide.tabs.slicer}</span>
              </button>
            </div>

            {/* Tab Content Area */}
            <div className="case-guide-tab-content">
              {/* TAB 1: DIRECT STL DOWNLOADS */}
              {activeTab === "downloads" && (
                <div className="case-guide-downloads-pane">
                  <div className="case-guide-download-list">
                    {STANDARD_STLS.map((part) => (
                      <div key={part.id} className="case-guide-download-card">
                        <div className="case-guide-download-info">
                          <Box size={20} className="case-guide-part-icon" />
                          <div>
                            <h4>{part.name}</h4>
                            <code>{part.filename}</code>
                            <span
                              style={{
                                fontSize: "11px",
                                color: "var(--text-muted)",
                                marginLeft: "8px",
                              }}
                            >
                              ({part.size})
                            </span>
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
                  </div>
                  <SupportBanner
                    title="Liked the 3D case files?"
                    description="These STL files are free to print and modify. Your support helps fund future hardware and case designs."
                  />
                </div>
              )}

              {/* TAB 2: SLICER & FILAMENT GUIDE */}
              {activeTab === "slicer" && (
                <div className="case-guide-slicer-pane">
                  <div className="case-guide-slicer-grid">
                    <div className="case-guide-slicer-card">
                      <h3>{t.caseGuide.slicer.settingsTitle}</h3>
                      <ul>
                        {t.caseGuide.slicer.settings.map((item, idx) => (
                          <li key={idx}>
                            <strong>{item.label}</strong> {item.value}
                          </li>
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
                        <strong>
                          {t.caseGuide.slicer.diffuser.alertTitle}
                        </strong>
                        <p>{t.caseGuide.slicer.diffuser.alertDesc}</p>
                      </div>
                    </div>

                    <div className="case-guide-slicer-card warning">
                      <div className="case-guide-diffuser-note-header">
                        <AlertTriangle size={18} className="case-guide-warning-icon" />
                        <h3>{t.caseGuide.slicer.keycapNote.title}</h3>
                      </div>
                      <p>{t.caseGuide.slicer.keycapNote.desc}</p>
                      <div className="case-guide-alert-box warning">
                        <strong>
                          {t.caseGuide.slicer.keycapNote.alertTitle}
                        </strong>
                        <p>{t.caseGuide.slicer.keycapNote.alertDesc}</p>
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
