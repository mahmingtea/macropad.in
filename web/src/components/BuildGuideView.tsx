import React, { useState, useMemo, useEffect } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Cpu,
  Download,
  HardDrive,
  Info,
  ShieldCheck,
  X,
  ZoomIn,
} from 'lucide-react';
import { useDiyTranslation } from '../hooks/useDiyTranslation';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { DiyBomPartLocale, DiyPinoutRowLocale } from '../locales';
import { DEVICE_SHORTCUTS } from '../config/deviceShortcuts';
import { buildCustomFirmwarePrompt, CustomFirmwareTarget } from '../config/firmwarePrompts';
import { SupportBanner } from './SupportBanner';
import '../styles/build-guide.css';

interface BuildGuideViewProps {
  onBackToStudio?: () => void;
  onOpen3DViewer?: () => void;
  onOpenFirmwareModal?: () => void;
}

const SCHEMATIC_KEYS = [
  // Left Column (Backside View): Column 2 (Keys 3, 6, 9)
  { id: 'k3', keyNum: 3, x: 90, y: 168, r: 0, c: 2, rowY: 222, colX: 152 },
  { id: 'k6', keyNum: 6, x: 90, y: 288, r: 1, c: 2, rowY: 342, colX: 152 },
  { id: 'k9', keyNum: 9, x: 90, y: 408, r: 2, c: 2, rowY: 462, colX: 152 },

  // Middle Column: Column 1 (Keys 2, 5, 8)
  { id: 'k2', keyNum: 2, x: 290, y: 168, r: 0, c: 1, rowY: 222, colX: 352 },
  { id: 'k5', keyNum: 5, x: 290, y: 288, r: 1, c: 1, rowY: 342, colX: 352 },
  { id: 'k8', keyNum: 8, x: 290, y: 408, r: 2, c: 1, rowY: 462, colX: 352 },

  // Right Column (Backside View): Column 0 (Keys 1, 4, 7)
  { id: 'k1', keyNum: 1, x: 490, y: 168, r: 0, c: 0, rowY: 222, colX: 552 },
  { id: 'k4', keyNum: 4, x: 490, y: 288, r: 1, c: 0, rowY: 342, colX: 552 },
  { id: 'k7', keyNum: 7, x: 490, y: 408, r: 2, c: 0, rowY: 462, colX: 552 },
];

const SCHEMATIC_COLS = [
  { id: 'c2', name: 'Col 2 (GP5)', colX: 152, badgeX: 107 },
  { id: 'c1', name: 'Col 1 (GP4)', colX: 352, badgeX: 307 },
  { id: 'c0', name: 'Col 0 (GP3)', colX: 552, badgeX: 507 },
];

const SCHEMATIC_ROWS = [
  { id: 'r0', name: 'Row 0 (GP0)', rowY: 222, badgeY: 208 },
  { id: 'r1', name: 'Row 1 (GP1)', rowY: 342, badgeY: 328 },
  { id: 'r2', name: 'Row 2 (GP2)', rowY: 462, badgeY: 448 },
];

interface PinoutStaticEntry {
  pin: string;
  group: string;
  groupColor: 'orange' | 'red' | 'blue' | 'purple' | 'amber' | 'emerald' | 'slate';
}

const PINOUT_STATIC: PinoutStaticEntry[] = [
  { pin: 'GP0', group: 'Matrix Rows', groupColor: 'orange' },
  { pin: 'GP1', group: 'Matrix Rows', groupColor: 'orange' },
  { pin: 'GP2', group: 'Matrix Rows', groupColor: 'orange' },
  { pin: 'GP3', group: 'Matrix Columns', groupColor: 'blue' },
  { pin: 'GP4', group: 'Matrix Columns', groupColor: 'blue' },
  { pin: 'GP5', group: 'Matrix Columns', groupColor: 'blue' },
  { pin: 'GP6', group: 'Mode Key', groupColor: 'purple' },
  { pin: 'GP7', group: 'HW-040 Encoder', groupColor: 'amber' },
  { pin: 'GP8', group: 'HW-040 Encoder', groupColor: 'amber' },
  { pin: 'GP9', group: 'HW-040 Encoder', groupColor: 'amber' },
  { pin: 'GP10', group: 'Status LEDs', groupColor: 'emerald' },
  { pin: '5V', group: 'Power Rail', groupColor: 'red' },
  { pin: '3V3', group: 'Power Rail', groupColor: 'red' },
  { pin: 'GND', group: 'Ground', groupColor: 'slate' },
];

interface BomStaticPart {
  id: string;
  category: 'electronics' | 'hardware' | 'printed';
  image?: string;
  altImage?: string;
  isRealPhoto?: boolean;
}

interface MasterHotspot {
  x: number;
  y: number;
  color: 'blue' | 'amber' | 'green' | 'purple' | 'orange' | 'gray';
  hex: string;
  extraPoints?: { x: number; y: number }[];
}

const MASTER_PHOTO_HOTSPOTS: MasterHotspot[] = [
  { x: 30, y: 29, color: 'blue', hex: '#38bdf8' },
  { x: 22, y: 56, color: 'amber', hex: '#f59e0b', extraPoints: [{ x: 40, y: 70 }] },
  { x: 13.5, y: 35, color: 'green', hex: '#10b981' },
  { x: 62, y: 23, color: 'purple', hex: '#a855f7' },
  { x: 76, y: 63, color: 'orange', hex: '#f97316' },
  { x: 86, y: 22, color: 'gray', hex: '#94a3b8' },
];

const BOM_STATIC: BomStaticPart[] = [
  {
    id: 'rp2040',
    category: 'electronics',
    image: '/guide/rp2040-zero.jpg',
    isRealPhoto: true,
  },
  {
    id: 'hw040',
    category: 'electronics',
    image: '/guide/rotary-encoder-hw040.webp',
    isRealPhoto: true,
  },
  {
    id: 'switches',
    category: 'electronics',
    image: '/guide/mx-switch-brown.webp',
    isRealPhoto: true,
  },
  {
    id: 'keycaps',
    category: 'hardware',
    image: '/guide/xda-keycap-black.jpg',
    isRealPhoto: true,
  },
  {
    id: 'diodes',
    category: 'electronics',
    image: '/guide/1n4148-diode.jpg',
    isRealPhoto: true,
  },
  {
    id: 'led_strip',
    category: 'electronics',
    image: '/guide/ws2812b-led-strip.jpg',
    altImage: '/guide/ws2812b-led-module.jpg',
    isRealPhoto: true,
  },
  {
    id: 'm2_screws',
    category: 'hardware',
    image: '/guide/m2-screws.jpg',
    isRealPhoto: true,
  },
  {
    id: 'm2_inserts',
    category: 'hardware',
    image: '/guide/m2-brass-insert.jpg',
    isRealPhoto: true,
  },
  {
    id: 'case_parts',
    category: 'printed',
    image: '/guide/case-assembled.jpg',
    isRealPhoto: true,
  },
];

export const BuildGuideView: React.FC<BuildGuideViewProps> = ({ onOpenFirmwareModal }) => {
  const { t } = useDiyTranslation();
  const [activeCategory, setActiveCategory] = useState<'all' | 'electronics' | 'hardware' | 'printed'>('all');
  const [selectedPhoto, setSelectedPhoto] = useState<{
    src: string;
    title: string;
    subtitle: string;
    details: string[];
  } | null>(null);
  const [activeSchematicFilter, setActiveSchematicFilter] = useState<string | null>(null);
  const [expandedBomIds, setExpandedBomIds] = useState<Record<string, boolean>>({});
  const [hoveredCalloutIdx, setHoveredCalloutIdx] = useState<number | null>(null);
  const [pinnedCalloutIdx, setPinnedCalloutIdx] = useState<number | null>(null);
  const [customFwTarget, setCustomFwTarget] = useState<CustomFirmwareTarget>('kmk');
  const [copiedFwPrompt, setCopiedFwPrompt] = useState(false);
  const [showFwPromptPreview, setShowFwPromptPreview] = useState(false);

  const activeCalloutIdx = hoveredCalloutIdx ?? pinnedCalloutIdx;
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

  useBodyScrollLock(Boolean(selectedPhoto));

  useEffect(() => {
    if (!selectedPhoto) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedPhoto(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPhoto]);

  const toggleBomDetails = (id: string) => {
    setExpandedBomIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const bomParts = useMemo(() => {
    return BOM_STATIC.map((part) => {
      const loc: Partial<DiyBomPartLocale> = t.buildGuide.visualBom.parts[part.id] || {};
      return {
        id: part.id,
        category: part.category,
        image: part.image,
        altImage: part.altImage,
        isRealPhoto: part.isRealPhoto,
        name: loc.name || part.id,
        moduleName: loc.moduleName,
        qty: loc.qty || '',
        spec: loc.spec || '',
        description: loc.description || '',
        keyNotes: loc.keyNotes || [],
        pinout: loc.pinout,
      };
    });
  }, [t]);

  const pinoutData = useMemo(() => {
    return PINOUT_STATIC.map((row) => {
      const loc: Partial<DiyPinoutRowLocale> = t.buildGuide.pinoutTable.rows[row.pin] || {};
      return {
        ...row,
        signal: loc.signal || row.pin,
        target: loc.target || '',
        details: loc.details || '',
        mode: loc.mode || '',
      };
    });
  }, [t]);

  const filteredParts = bomParts.filter(
    (part) => activeCategory === 'all' || part.category === activeCategory
  );

  return (
    <div className="build-guide-container">
      {/* Hero Welcome Card */}
      <div className="build-guide-hero-banner">
        <div className="build-guide-hero-content">
          <span className="build-guide-hero-badge">{t.buildGuide.hero.badge}</span>
          <h2>{t.buildGuide.hero.title}</h2>
          <p>{t.buildGuide.hero.description}</p>
        </div>

        <div
          className="build-guide-hero-photo"
          onClick={() =>
            setSelectedPhoto({
              src: '/guide/finished-macropad-on.jpg',
              title: t.buildGuide.hero.photoTitle,
              subtitle: t.buildGuide.hero.photoSubtitle,
              details: t.buildGuide.hero.details,
            })
          }
          title={t.buildGuide.hero.zoomOverlay}
        >
          <img
            src="/guide/finished-macropad-on.jpg"
            alt={t.buildGuide.hero.photoTitle}
            className="build-guide-hero-img"
          />
          <div className="build-master-zoom-overlay build-hero-zoom-pill">
            <ZoomIn size={14} />
            <span>{t.buildGuide.hero.zoomOverlay}</span>
          </div>
        </div>
      </div>

      {/* Two Essential Builder Notes (Ground & Capacitor) */}
      <div className="matrix-critical-callouts">
        <div className="matrix-callout-card ground-callout">
          <div className="matrix-callout-badge">
            <ShieldCheck size={16} />
            <span>{t.buildGuide.criticalCallouts.groundBus.badge}</span>
          </div>
          <p>{t.buildGuide.criticalCallouts.groundBus.desc}</p>
        </div>

        <div className="matrix-callout-card capacitor-callout">
          <div className="matrix-callout-badge">
            <CheckCircle2 size={16} />
            <span>{t.buildGuide.criticalCallouts.power5v.badge}</span>
          </div>
          <p>{t.buildGuide.criticalCallouts.power5v.desc}</p>
        </div>
      </div>

      {/* SECTION 1: VISUAL BOM & REAL MODULE GALLERY */}
      <section className="build-guide-section" id="visual-bom">
        <div className="build-section-header">
          <div>
            <div className="build-section-tag">{t.buildGuide.visualBom.tag}</div>
            <h3 className="build-section-title">{t.buildGuide.visualBom.title}</h3>
            <p className="build-section-desc">{t.buildGuide.visualBom.desc}</p>
          </div>

          <div className="build-category-filter">
            <button
              type="button"
              className={`build-cat-btn ${activeCategory === 'all' ? 'active' : ''}`}
              onClick={() => setActiveCategory('all')}
            >
              {t.buildGuide.visualBom.categories.all} ({bomParts.length})
            </button>
            <button
              type="button"
              className={`build-cat-btn ${activeCategory === 'electronics' ? 'active' : ''}`}
              onClick={() => setActiveCategory('electronics')}
            >
              {t.buildGuide.visualBom.categories.electronics}
            </button>
            <button
              type="button"
              className={`build-cat-btn ${activeCategory === 'hardware' ? 'active' : ''}`}
              onClick={() => setActiveCategory('hardware')}
            >
              {t.buildGuide.visualBom.categories.hardware}
            </button>
            <button
              type="button"
              className={`build-cat-btn ${activeCategory === 'printed' ? 'active' : ''}`}
              onClick={() => setActiveCategory('printed')}
            >
              {t.buildGuide.visualBom.categories.printed}
            </button>
          </div>
        </div>

        {/* Full Parts Kit Flat-Lay Reference */}
        <div className="build-master-reference-card diode-real-photo-card">
          <div className="diode-real-photo-header">
            <div>
              <h5>{t.buildGuide.visualBom.kitPhoto.title}</h5>
              <p>{t.buildGuide.visualBom.kitPhoto.caption}</p>
            </div>
          </div>
          <div
            className="build-master-photo-box diode-real-photo-box"
            onClick={() =>
              setSelectedPhoto({
                src: '/guide/all-components-kit.jpg',
                title: t.buildGuide.visualBom.kitPhoto.title,
                subtitle: t.buildGuide.visualBom.kitPhoto.subtitle,
                details: t.buildGuide.visualBom.kitPhoto.details,
              })
            }
            title={t.buildGuide.visualBom.kitPhoto.zoomOverlay}
          >
            <img
              src="/guide/all-components-kit.jpg"
              alt={t.buildGuide.visualBom.kitPhoto.title}
              className="build-master-image"
            />
            <div className="build-master-zoom-overlay">
              <ZoomIn size={16} />
              <span>{t.buildGuide.visualBom.kitPhoto.zoomOverlay}</span>
            </div>
          </div>
        </div>

        {/* Clear Scannable BOM List with Small Thumbnail Beside Each Part */}
        <div className="build-bom-list">
          {filteredParts.map((part, idx) => {
            const isExpanded = Boolean(expandedBomIds[part.id]);
            const hasDetails = part.keyNotes.length > 0 || (part.pinout && part.pinout.length > 0);

            return (
              <div key={part.id} className="build-bom-row">
                <div className="build-bom-row-top">
                  {/* Left: Clear Part Checklist Details */}
                  <div className="build-bom-row-main">
                    <div className="build-bom-row-title-line">
                      <span className="build-bom-index">{String(idx + 1).padStart(2, '0')}</span>
                      <h4 className="build-bom-part-name">{part.name}</h4>
                      <span className="build-bom-qty-badge">{part.qty}</span>
                      <span className="build-bom-cat-tag">
                        {t.buildGuide.visualBom.categories[part.category]}
                      </span>
                    </div>

                    {part.spec && <div className="build-bom-spec">{part.spec}</div>}
                    <p className="build-bom-desc">{part.description}</p>

                    {hasDetails && (
                      <button
                        type="button"
                        className={`build-bom-details-toggle ${isExpanded ? 'is-open' : ''}`}
                        onClick={() => toggleBomDetails(part.id)}
                        aria-expanded={isExpanded}
                      >
                        <span>
                          {t.buildGuide.masterPhoto.notesHeading.replace(':', '')}
                          {part.pinout ? ` & ${t.buildGuide.visualBom.pinoutHeading.replace(':', '')}` : ''}
                        </span>
                        <ChevronDown size={13} className="build-bom-details-chevron" />
                      </button>
                    )}
                  </div>

                  {/* Right: Compact Clickable Thumbnail(s) */}
                  <div className="build-bom-row-thumb">
                    {part.image ? (
                      <>
                        <button
                          type="button"
                          className="build-bom-thumb-btn"
                          onClick={() =>
                            setSelectedPhoto({
                              src: part.image!,
                              title: part.altImage ? t.buildGuide.ledInstall.photoTitle : part.name,
                              subtitle: part.spec || part.qty,
                              details: part.keyNotes,
                            })
                          }
                          title={t.buildGuide.visualBom.zoomPhoto}
                          aria-label={`${t.buildGuide.visualBom.zoomPhoto}: ${part.name}`}
                        >
                          <img src={part.image} alt={part.name} className="build-bom-thumb-img" />
                          <span className="build-bom-thumb-zoom" aria-hidden="true">
                            <ZoomIn size={11} />
                          </span>
                        </button>
                        {part.altImage && (
                          <button
                            type="button"
                            className="build-bom-thumb-btn"
                            onClick={() =>
                              setSelectedPhoto({
                                src: part.altImage!,
                                title: t.buildGuide.ledInstall.moduleTitle,
                                subtitle: t.buildGuide.ledInstall.moduleSubtitle,
                                details: t.buildGuide.ledInstall.moduleDetails,
                              })
                            }
                            title={t.buildGuide.ledInstall.moduleZoom}
                            aria-label={t.buildGuide.ledInstall.moduleTitle}
                          >
                            <img
                              src={part.altImage}
                              alt={t.buildGuide.ledInstall.moduleTitle}
                              className="build-bom-thumb-img"
                            />
                            <span className="build-bom-thumb-zoom" aria-hidden="true">
                              <ZoomIn size={11} />
                            </span>
                          </button>
                        )}
                      </>
                    ) : (
                      <div className="build-bom-thumb-placeholder" title={t.buildGuide.visualBom.comingSoon}>
                        <Cpu size={22} className="build-bom-placeholder-icon" />
                      </div>
                    )}
                  </div>
                </div>

                {/* Optional Expanded Notes & Pinout */}
                {isExpanded && (
                  <div className="build-bom-row-details">
                    {part.keyNotes.length > 0 && (
                      <div className="build-bom-notes-list">
                        {part.keyNotes.map((note, nIdx) => (
                          <div key={nIdx} className="build-bom-note-row">
                            <Check size={13} className="build-bom-check-icon" />
                            <span>{note}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {part.pinout && (
                      <div className="build-bom-pinout-box">
                        <span className="build-bom-pinout-label">{t.buildGuide.visualBom.pinoutHeading}</span>
                        <div className="build-bom-pinout-grid">
                          {part.pinout.map((pin, pIdx) => (
                            <div key={pIdx} className="build-bom-pin-cell">
                              <code>{pin.pin}</code>
                              <span>➔ {pin.target}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 2: FASTENER SPECIFICATIONS (M2 SCREWS & HEAT-SET INSERTS) */}
      <section className="build-guide-section" id="fasteners">
        <div className="build-section-header">
          <div>
            <div className="build-section-tag">{t.buildGuide.fasteners.tag}</div>
            <h3 className="build-section-title">{t.buildGuide.fasteners.title}</h3>
            <p className="build-section-desc">{t.buildGuide.fasteners.desc}</p>
          </div>
        </div>

        <div className="fasteners-grid">
          <div className="fastener-card">
            <div className="fastener-header">
              <span className="fastener-pill">{t.buildGuide.fasteners.case.pill}</span>
              <h5>{t.buildGuide.fasteners.case.title}</h5>
            </div>
            <ul className="fastener-list">
              <li><strong>Screws:</strong> {t.buildGuide.fasteners.case.screws}</li>
              <li><strong>Inserts:</strong> {t.buildGuide.fasteners.case.inserts}</li>
              <li><strong>Location:</strong> {t.buildGuide.fasteners.case.location}</li>
              <li><strong>Purpose:</strong> {t.buildGuide.fasteners.case.purpose}</li>
            </ul>
          </div>

          <div className="fastener-card">
            <div className="fastener-header">
              <span className="fastener-pill alt">{t.buildGuide.fasteners.encoder.pill}</span>
              <h5>{t.buildGuide.fasteners.encoder.title}</h5>
            </div>
            <ul className="fastener-list">
              <li><strong>Screws:</strong> {t.buildGuide.fasteners.encoder.screws}</li>
              <li><strong>Inserts:</strong> {t.buildGuide.fasteners.encoder.inserts}</li>
              <li><strong>Location:</strong> {t.buildGuide.fasteners.encoder.location}</li>
              <li><strong>Knob Pairing:</strong> {t.buildGuide.fasteners.encoder.knobPairing}</li>
              {t.buildGuide.fasteners.encoder.note && <li><em>{t.buildGuide.fasteners.encoder.note}</em></li>}
            </ul>
          </div>
        </div>
      </section>

      {/* ASSEMBLED ENCLOSURE & OPTIONAL HOT-GLUE NON-SLIP BOTTOM */}
      <section className="build-guide-section" id="enclosure-finish">
        <div className="build-section-header">
          <div>
            <div className="build-section-tag">{t.buildGuide.enclosureFinish.tag}</div>
            <h3 className="build-section-title">{t.buildGuide.enclosureFinish.title}</h3>
            <p className="build-section-desc">{t.buildGuide.enclosureFinish.desc}</p>
          </div>
        </div>

        <div className="build-enclosure-photo-grid">
          <div className="build-master-reference-card">
            <div className="diode-real-photo-header">
              <div>
                <h5>{t.buildGuide.enclosureFinish.assembledTitle}</h5>
                <p>{t.buildGuide.enclosureFinish.assembledCaption}</p>
              </div>
            </div>
            <div
              className="build-master-photo-box diode-real-photo-box"
              onClick={() =>
                setSelectedPhoto({
                  src: '/guide/case-assembled.jpg',
                  title: t.buildGuide.enclosureFinish.assembledTitle,
                  subtitle: t.buildGuide.enclosureFinish.assembledSubtitle,
                  details: t.buildGuide.enclosureFinish.assembledDetails,
                })
              }
              title={t.buildGuide.enclosureFinish.assembledZoom}
            >
              <img
                src="/guide/case-assembled.jpg"
                alt={t.buildGuide.enclosureFinish.assembledTitle}
                className="build-master-image"
              />
              <div className="build-master-zoom-overlay">
                <ZoomIn size={16} />
                <span>{t.buildGuide.enclosureFinish.assembledZoom}</span>
              </div>
            </div>
          </div>

          <div className="build-master-reference-card">
            <div className="diode-real-photo-header">
              <div>
                <h5>{t.buildGuide.enclosureFinish.nonSlipTitle}</h5>
                <p>{t.buildGuide.enclosureFinish.nonSlipCaption}</p>
              </div>
            </div>
            <div
              className="build-master-photo-box diode-real-photo-box"
              onClick={() =>
                setSelectedPhoto({
                  src: '/guide/base-nonslip-holes.jpg',
                  title: t.buildGuide.enclosureFinish.nonSlipTitle,
                  subtitle: t.buildGuide.enclosureFinish.nonSlipSubtitle,
                  details: t.buildGuide.enclosureFinish.nonSlipDetails,
                })
              }
              title={t.buildGuide.enclosureFinish.nonSlipZoom}
            >
              <img
                src="/guide/base-nonslip-holes.jpg"
                alt={t.buildGuide.enclosureFinish.nonSlipTitle}
                className="build-master-image"
              />
              <div className="build-master-zoom-overlay">
                <ZoomIn size={16} />
                <span>{t.buildGuide.enclosureFinish.nonSlipZoom}</span>
              </div>
            </div>
          </div>

          <div className="build-master-reference-card">
            <div className="diode-real-photo-header">
              <div>
                <h5>{t.buildGuide.enclosureFinish.mcuLockTitle}</h5>
                <p>{t.buildGuide.enclosureFinish.mcuLockCaption}</p>
              </div>
            </div>
            <div
              className="build-master-photo-box diode-real-photo-box"
              onClick={() =>
                setSelectedPhoto({
                  src: '/guide/mcu-filament-lock.jpg',
                  title: t.buildGuide.enclosureFinish.mcuLockTitle,
                  subtitle: t.buildGuide.enclosureFinish.mcuLockSubtitle,
                  details: t.buildGuide.enclosureFinish.mcuLockDetails,
                })
              }
              title={t.buildGuide.enclosureFinish.mcuLockZoom}
            >
              <img
                src="/guide/mcu-filament-lock.jpg"
                alt={t.buildGuide.enclosureFinish.mcuLockTitle}
                className="build-master-image"
              />
              <div className="build-master-zoom-overlay">
                <ZoomIn size={16} />
                <span>{t.buildGuide.enclosureFinish.mcuLockZoom}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MASTER PHOTOGRAPHIC ASSEMBLY REFERENCE */}
      <section className="build-guide-section" id="master-reference">
        <div className="build-section-header">
          <div>
            <div className="build-section-tag">{t.buildGuide.masterPhoto.tag}</div>
            <h3 className="build-section-title">{t.buildGuide.masterPhoto.title}</h3>
            <p className="build-section-desc">{t.buildGuide.masterPhoto.desc}</p>
          </div>
        </div>

        <div className="build-master-reference-card">
          <div
            className={`build-master-photo-box build-master-interactive ${activeCalloutIdx !== null ? 'has-active-pin' : ''}`}
            onClick={() =>
              setSelectedPhoto({
                src: '/guide/assembled-inside.jpg',
                title: t.buildGuide.masterPhoto.photoTitle,
                subtitle: t.buildGuide.masterPhoto.photoSubtitle,
                details: t.buildGuide.masterPhoto.details,
              })
            }
            title={t.buildGuide.masterPhoto.zoomOverlay}
          >
            <div className="build-master-stage">
              <img
                src="/guide/assembled-inside.jpg"
                alt={t.buildGuide.masterPhoto.photoTitle}
                className="build-master-image build-master-stage-img"
              />
              {activeCalloutIdx !== null && <div className="build-master-scrim" aria-hidden="true" />}

              {t.buildGuide.masterPhoto.callouts.map((callout, idx) => {
                const spot = MASTER_PHOTO_HOTSPOTS[idx];
                if (!spot) return null;
                const isActive = activeCalloutIdx === idx;
                const tooltipAlignClass = spot.x > 64 ? 'align-right' : spot.x < 26 ? 'align-left' : '';

                return (
                  <React.Fragment key={idx}>
                    <button
                      type="button"
                      className={`build-master-pin ${isActive ? 'is-active' : ''}`}
                      style={
                        {
                          left: `${spot.x}%`,
                          top: `${spot.y}%`,
                          '--pin-color': spot.hex,
                        } as React.CSSProperties
                      }
                      onMouseEnter={() => setHoveredCalloutIdx(idx)}
                      onMouseLeave={() => setHoveredCalloutIdx(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        setPinnedCalloutIdx((prev) => (prev === idx ? null : idx));
                      }}
                      aria-label={`${callout.label} ${callout.text}`}
                      aria-pressed={pinnedCalloutIdx === idx}
                    >
                      <span className="build-master-pin-num">{idx + 1}</span>
                      {isActive && (
                        <span className={`build-master-pin-tooltip ${tooltipAlignClass}`}>
                          <strong>{callout.label}</strong> {callout.text}
                        </span>
                      )}
                    </button>
                    {isActive &&
                      spot.extraPoints?.map((pt, eIdx) => (
                        <span
                          key={eIdx}
                          className="build-master-extra-ring"
                          style={
                            {
                              left: `${pt.x}%`,
                              top: `${pt.y}%`,
                              '--pin-color': spot.hex,
                            } as React.CSSProperties
                          }
                          aria-hidden="true"
                        />
                      ))}
                  </React.Fragment>
                );
              })}
            </div>

            <div className="build-master-zoom-overlay">
              <ZoomIn size={16} />
              <span>{t.buildGuide.masterPhoto.zoomOverlay}</span>
            </div>
          </div>

          {/* Interactive Callout Legend Pills */}
          <div className="build-master-callout-grid">
            {t.buildGuide.masterPhoto.callouts.map((c, idx) => {
              const spot = MASTER_PHOTO_HOTSPOTS[idx];
              const colorName = spot?.color || 'gray';
              const isSelected = activeCalloutIdx === idx;
              const isPinned = pinnedCalloutIdx === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  className={`build-master-pill ${isSelected ? 'is-active' : ''} ${isPinned ? 'is-pinned' : ''}`}
                  style={spot ? ({ '--pin-color': spot.hex } as React.CSSProperties) : undefined}
                  onMouseEnter={() => setHoveredCalloutIdx(idx)}
                  onMouseLeave={() => setHoveredCalloutIdx(null)}
                  onFocus={() => setHoveredCalloutIdx(idx)}
                  onBlur={() => setHoveredCalloutIdx(null)}
                  onClick={() => setPinnedCalloutIdx((prev) => (prev === idx ? null : idx))}
                  aria-pressed={isPinned}
                >
                  <span className={`pill-dot ${colorName}`}>{idx + 1}</span>
                  <span>
                    <strong>{c.label}</strong> {c.text}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 3: ILLUSTRATED DIODE INSTALLATION (COL2ROW) */}
      <section className="build-guide-section" id="diodes">
        <div className="build-section-header">
          <div>
            <div className="build-section-tag">{t.buildGuide.diodeGuide.tag}</div>
            <h3 className="build-section-title">{t.buildGuide.diodeGuide.title}</h3>
            <p className="build-section-desc">{t.buildGuide.diodeGuide.desc}</p>
          </div>
        </div>

        <div className="diode-steps-grid">
          {/* Step 1: Polarity */}
          <div className="diode-step-card">
            <div className="diode-step-num">{t.buildGuide.diodeGuide.step1.num}</div>
            <h5>{t.buildGuide.diodeGuide.step1.title}</h5>
            <div className="diode-diagram-box">
              <svg viewBox="0 0 400 130" className="diode-svg" role="img" aria-label="1N4148 Diode Polarity and Anatomy">
                {/* Background glow for diode body */}
                <rect x="135" y="36" width="130" height="34" rx="8" fill="#f97316" opacity="0.1" />

                {/* Anode Lead */}
                <line x1="60" y1="53" x2="135" y2="53" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
                <circle cx="60" cy="53" r="4.5" fill="#f59e0b" />
                <text x="60" y="80" fontSize="10.5" fontWeight="bold" fill="#f59e0b" textAnchor="middle">Anode (+)</text>
                <text x="60" y="96" fontSize="8.5" fill="var(--text-muted)" textAnchor="middle">To Higher Left Pin</text>

                {/* Diode DO-35 Glass Body */}
                <rect x="135" y="38" width="130" height="30" rx="6" fill="#f97316" stroke="#ea580c" strokeWidth="2" opacity="0.95" />
                {/* Glass Glare Highlight */}
                <rect x="145" y="42" width="75" height="5" rx="2" fill="#fed7aa" opacity="0.65" />
                <text x="180" y="57" fontSize="10" fontWeight="bold" fill="#ffffff" textAnchor="middle">1N4148</text>

                {/* Black Band (Cathode) */}
                <rect x="225" y="38" width="22" height="30" rx="2" fill="#0f172a" stroke="#020617" strokeWidth="1" />
                <line x1="236" y1="18" x2="236" y2="34" stroke="var(--accent)" strokeWidth="1.5" />
                <text x="236" y="14" fontSize="9.5" fontWeight="bold" fill="var(--accent)" textAnchor="middle">BLACK BAND</text>

                {/* Cathode Lead */}
                <line x1="265" y1="53" x2="340" y2="53" stroke="#f97316" strokeWidth="2.5" strokeLinecap="round" />
                <circle cx="340" cy="53" r="4.5" fill="#f97316" />
                <text x="340" y="80" fontSize="10.5" fontWeight="bold" fill="#f97316" textAnchor="middle">Cathode (-)</text>
                <text x="340" y="96" fontSize="8.5" fill="var(--text-muted)" textAnchor="middle">Bends 90° ➔ Row</text>

                {/* Direction indicator at bottom */}
                <text x="200" y="118" fontSize="8.5" fontWeight="bold" fill="var(--text-main)" textAnchor="middle">
                  Current Flow: Anode (+) ──▶ Cathode (-)
                </text>
              </svg>
            </div>
            <p className="diode-step-desc">
              {t.buildGuide.diodeGuide.step1.desc}
            </p>
          </div>

          {/* Step 2: Solder to Higher Left Pin & L-Bend */}
          <div className="diode-step-card">
            <div className="diode-step-num">{t.buildGuide.diodeGuide.step2.num}</div>
            <h5>{t.buildGuide.diodeGuide.step2.title}</h5>
            <div className="diode-diagram-box">
              <svg viewBox="0 0 400 130" className="diode-svg" role="img" aria-label="Soldering Diode to Higher Left Pin and Bending L-Shape">
                {/* Switch Casing (Backside view) */}
                <rect x="30" y="14" width="90" height="96" rx="8" fill="var(--bg-subtle)" stroke="var(--border-color)" strokeWidth="1.5" />
                {/* Center Stem Circle */}
                <circle cx="75" cy="62" r="12" fill="var(--bg-panel)" stroke="var(--border-color)" strokeWidth="1" />
                <text x="75" y="65" fontSize="7.5" fill="var(--text-muted)" textAnchor="middle">Stem</text>

                {/* Pin Guidelines showing height offset */}
                <line x1="52" y1="30" x2="115" y2="30" stroke="#10b981" strokeWidth="1" strokeDasharray="2 2" opacity="0.6" />
                <line x1="98" y1="46" x2="120" y2="46" stroke="#0ea5e9" strokeWidth="1" strokeDasharray="2 2" opacity="0.6" />

                {/* Higher Left Pin */}
                <rect x="47" y="26" width="10" height="8" rx="1.5" fill="#cbd5e1" stroke="#94a3b8" />
                <circle cx="52" cy="30" r="3.5" fill="#10b981" stroke="#059669" strokeWidth="1" />
                <text x="52" y="21" fontSize="8" fontWeight="bold" fill="#10b981" textAnchor="middle">Left Pin (High)</text>

                {/* Lower Right Pin (for Columns) */}
                <rect x="93" y="42" width="10" height="8" rx="1.5" fill="#cbd5e1" stroke="#94a3b8" />
                <circle cx="98" cy="46" r="3" fill="#0ea5e9" opacity="0.7" />
                <text x="98" y="59" fontSize="7.5" fill="#0ea5e9" textAnchor="middle">Right Pin (Low)</text>

                {/* Diode body pointing straight down */}
                <line x1="52" y1="30" x2="52" y2="38" stroke="#f59e0b" strokeWidth="2.5" />
                <rect x="46" y="38" width="12" height="24" rx="3" fill="#f97316" stroke="#ea580c" strokeWidth="1.5" />
                <rect x="48" y="40" width="3" height="14" rx="1" fill="#fed7aa" opacity="0.6" />
                {/* Black Ring at bottom */}
                <rect x="46" y="54" width="12" height="8" fill="#0f172a" />

                {/* Cathode wire exits bottom and bends 90° right across middle */}
                <path d="M 52 62 L 52 78 L 135 78" fill="none" stroke="#f97316" strokeWidth="2.5" strokeLinecap="round" />
                <polygon points="135,74 143,78 135,82" fill="#f97316" />

                {/* Callout Info on Right */}
                <rect x="155" y="14" width="220" height="96" rx="6" fill="var(--bg-panel)" stroke="var(--border-color)" strokeWidth="1" />
                <rect x="165" y="21" width="75" height="16" rx="3" fill="#10b981" opacity="0.15" />
                <text x="202" y="33" fontSize="8.5" fontWeight="bold" fill="#10b981" textAnchor="middle">L-SHAPE BEND</text>

                <text x="165" y="52" fontSize="9" fill="var(--text-main)" fontWeight="bold">1. Solder Anode to High Pin</text>
                <text x="165" y="67" fontSize="8.5" fill="var(--text-muted)">2. Body points STRAIGHT DOWN ↓</text>
                <text x="165" y="82" fontSize="8.5" fill="var(--text-muted)">3. Black ring at bottom (Cathode)</text>
                <text x="165" y="97" fontSize="8.5" fill="#f97316" fontWeight="bold">4. Bend 90° RIGHT ➔ across middle</text>
              </svg>
            </div>
            <p className="diode-step-desc">
              {t.buildGuide.diodeGuide.step2.desc}
            </p>
          </div>

          {/* Step 3: Interlink L-Diodes into Row Bus & Connect to GPIO on Right */}
          <div className="diode-step-card">
            <div className="diode-step-num">{t.buildGuide.diodeGuide.step3.num}</div>
            <h5>{t.buildGuide.diodeGuide.step3.title}</h5>
            <div className="diode-diagram-box">
              <svg viewBox="0 0 400 130" className="diode-svg" role="img" aria-label="Interlinking L-Shape Diodes into Continuous Row Bus with GPIO Connection on Right End">
                {/* 3 Switches in a Row (Backside View: Col 2 on left, Col 0 on right) */}
                {[
                  { id: 'sw3', label: 'Key 3 (C2)', x: 18 },
                  { id: 'sw2', label: 'Key 2 (C1)', x: 110 },
                  { id: 'sw1', label: 'Key 1 (C0)', x: 202 },
                ].map((sw) => (
                  <g key={sw.id}>
                    <rect x={sw.x} y="12" width="66" height="74" rx="6" fill="var(--bg-subtle)" stroke="var(--border-color)" strokeWidth="1" />
                    <text x={sw.x + 33} y="24" fontSize="7.5" fontWeight="bold" fill="var(--text-muted)" textAnchor="middle">{sw.label}</text>
                    {/* Higher Left Pin */}
                    <circle cx={sw.x + 16} cy="32" r="2.5" fill="#10b981" />
                    {/* Lower Right Pin (Connected to vertical blue column) */}
                    <line x1={sw.x + 48} y1="4" x2={sw.x + 48} y2="44" stroke="#0ea5e9" strokeWidth="1.5" strokeDasharray="2 2" />
                    <circle cx={sw.x + 48} cy="44" r="2.8" fill="#0ea5e9" />
                    {/* Diode body straight down */}
                    <rect x={sw.x + 12} y="35" width="8" height="18" rx="2" fill="#f97316" />
                    <rect x={sw.x + 12} y="47" width="8" height="6" fill="#0f172a" />
                  </g>
                ))}

                {/* Horizontal Interlinked Row Bus (ORANGE) */}
                {/* SW3 L-shape: down from 34,32 to 34,66, then right to 126 */}
                <path d="M 34 32 L 34 66 L 126 66" fill="none" stroke="#f97316" strokeWidth="2.5" strokeLinecap="round" />
                {/* SW2 L-shape: down from 126,32 to 126,66, then right to 218 */}
                <path d="M 126 32 L 126 66 L 218 66" fill="none" stroke="#f97316" strokeWidth="2.5" strokeLinecap="round" />
                {/* SW1 L-shape: down from 218,32 to 218,66, then right to 290 */}
                <path d="M 218 32 L 218 66 L 290 66" fill="none" stroke="#f97316" strokeWidth="2.5" strokeLinecap="round" />

                {/* Solder Bridge Dots */}
                <circle cx="126" cy="66" r="3.5" fill="#10b981" stroke="#059669" strokeWidth="1" />
                <circle cx="218" cy="66" r="3.5" fill="#10b981" stroke="#059669" strokeWidth="1" />

                {/* Rightmost End connection to GPIO Wire */}
                <circle cx="290" cy="66" r="3.5" fill="#10b981" stroke="#059669" strokeWidth="1" />
                <line x1="290" y1="66" x2="385" y2="66" stroke="#f97316" strokeWidth="2.5" />
                <circle cx="385" cy="66" r="3" fill="#f97316" />

                {/* GPIO Callout on Right End */}
                <rect x="270" y="82" width="120" height="22" rx="4" fill="#f97316" opacity="0.18" stroke="#f97316" strokeWidth="1" />
                <text x="330" y="96" fontSize="8" fontWeight="bold" fill="#f97316" textAnchor="middle">TO ROW GPIO (GP0) ➔</text>
                <line x1="330" y1="82" x2="330" y2="70" stroke="#f97316" strokeWidth="1" strokeDasharray="2 2" />

                {/* Row Bus Label across bottom left */}
                <text x="110" y="104" fontSize="8.5" fontWeight="bold" fill="#10b981" textAnchor="middle">
                  Overlapping L-Legs ➔ Continuous Row
                </text>
              </svg>
            </div>
            <p className="diode-step-desc">
              {t.buildGuide.diodeGuide.step3.desc}
            </p>
          </div>
        </div>

        {/* Real Hardware Photo Reference for Diode Rows */}
        <div className="build-master-reference-card diode-real-photo-card">
          <div className="diode-real-photo-header">
            <div>
              <h5>{t.buildGuide.diodeGuide.photoRef.title}</h5>
              <p>{t.buildGuide.diodeGuide.photoRef.caption}</p>
            </div>
          </div>

          <div
            className="build-master-photo-box diode-real-photo-box"
            onClick={() =>
              setSelectedPhoto({
                src: '/guide/diode-rows-backside.jpg',
                title: t.buildGuide.diodeGuide.photoRef.title,
                subtitle: t.buildGuide.diodeGuide.photoRef.subtitle,
                details: t.buildGuide.diodeGuide.photoRef.details,
              })
            }
            title={t.buildGuide.diodeGuide.photoRef.zoomOverlay}
          >
            <img
              src="/guide/diode-rows-backside.jpg"
              alt={t.buildGuide.diodeGuide.photoRef.title}
              className="build-master-image"
            />
            <div className="build-master-zoom-overlay">
              <ZoomIn size={16} />
              <span>{t.buildGuide.diodeGuide.photoRef.zoomOverlay}</span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: INTERACTIVE MASTER KEY MATRIX SCHEMATIC */}
      <section className="build-guide-section" id="schematic">
        <div className="build-section-header">
          <div>
            <div className="build-section-tag">{t.buildGuide.schematic.tag}</div>
            <h3 className="build-section-title">{t.buildGuide.schematic.title}</h3>
            <p className="build-section-desc">{t.buildGuide.schematic.desc}</p>
          </div>

          <div className="matrix-filter-pills">
            <button
              type="button"
              className={`matrix-pill ${activeSchematicFilter === 'rows' ? 'active' : ''}`}
              onClick={() => setActiveSchematicFilter(activeSchematicFilter === 'rows' ? null : 'rows')}
            >
              {t.buildGuide.schematic.highlightRows}
            </button>
            <button
              type="button"
              className={`matrix-pill ${activeSchematicFilter === 'cols' ? 'active' : ''}`}
              onClick={() => setActiveSchematicFilter(activeSchematicFilter === 'cols' ? null : 'cols')}
            >
              {t.buildGuide.schematic.highlightCols}
            </button>
            <button
              type="button"
              className={`matrix-pill ${activeSchematicFilter === 'gnd' ? 'active' : ''}`}
              onClick={() => setActiveSchematicFilter(activeSchematicFilter === 'gnd' ? null : 'gnd')}
            >
              {t.buildGuide.schematic.highlightGnd}
            </button>
            <button
              type="button"
              className={`matrix-pill ${activeSchematicFilter === null ? 'active' : ''}`}
              onClick={() => setActiveSchematicFilter(null)}
            >
              {t.buildGuide.schematic.resetView}
            </button>
          </div>
        </div>

        {/* Backside Orientation Callout */}
        <div className="build-step-pro-tip" style={{ marginBottom: '1.25rem' }}>
          <Info size={18} className="build-tip-icon" />
          <div>
            <strong>{t.buildGuide.schematic.proTipTitle}</strong> {t.buildGuide.schematic.proTipDesc}
          </div>
        </div>

        <div className="matrix-master-schematic-container">
          <svg viewBox="0 0 820 575" className="matrix-master-svg">
            <defs>
              <pattern id="build-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1" fill="var(--border-color)" opacity="0.3" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#build-grid)" />

            {/* Top Modules Container */}
            <rect x="20" y="16" width="780" height="92" rx="8" fill="var(--bg-panel)" stroke="var(--border-color)" strokeWidth="1.5" />

            {/* HW-040 Rotary Encoder Module (Top-Left in Backside View) */}
            <g className={`matrix-interactive-group ${activeSchematicFilter === 'gnd' ? 'active' : ''}`}>
              <rect x="36" y="24" width="220" height="56" rx="6" fill="var(--bg-subtle)" stroke="var(--border-color)" strokeWidth="1.5" />
              <circle cx="65" cy="52" r="16" fill="var(--bg-panel)" stroke="var(--accent)" strokeWidth="2" />
              <circle cx="65" cy="52" r="5" fill="var(--accent)" />
              <text x="96" y="42" fontSize="10.5" fontWeight="bold" fill="var(--text-main)">HW-040 Encoder Module</text>
              <text x="96" y="55" fontSize="8.5" fill="var(--text-muted)">CLK: GP7 • DT: GP8 • SW: GP9</text>
              <text x="96" y="67" fontSize="8" fill="var(--accent)">Top-Left Position (Backside)</text>
            </g>

            {/* Dual Status LEDs (Center) */}
            <g className={`matrix-interactive-group ${activeSchematicFilter === 'gnd' ? 'active' : ''}`}>
              <rect x="275" y="24" width="270" height="56" rx="6" fill="var(--bg-subtle)" stroke="var(--border-color)" strokeWidth="1.5" />
              <text x="287" y="42" fontSize="10.5" fontWeight="bold" fill="var(--text-main)">Dual ARGB Strip (WS2812B)</text>
              <text x="287" y="55" fontSize="8.5" fill="var(--text-muted)">Cut 2-LED segment • Self-Adhesive Tape</text>
              <text x="287" y="68" fontSize="8" fill="#10b981">5V Power • No capacitor needed</text>

              <circle cx="485" cy="52" r="13" fill="#38bdf8" opacity="0.25" stroke="#38bdf8" strokeWidth="2" />
              <text x="485" y="56" fontSize="8.5" fontWeight="bold" fill="#38bdf8" textAnchor="middle">OS</text>

              <circle cx="522" cy="52" r="13" fill="#ff3366" opacity="0.25" stroke="#ff3366" strokeWidth="2" />
              <text x="522" y="56" fontSize="8.5" fontWeight="bold" fill="#ff3366" textAnchor="middle">PRF</text>
            </g>

            {/* Mode Key (Top-Right in Backside View) */}
            <g className={`matrix-interactive-group ${activeSchematicFilter === 'gnd' ? 'active' : ''}`}>
              <rect x="565" y="24" width="215" height="56" rx="6" fill="var(--bg-subtle)" stroke="var(--border-color)" strokeWidth="1.5" />
              <rect x="575" y="32" width="20" height="20" rx="4" fill="#a855f7" opacity="0.2" />
              <text x="585" y="46" fontSize="10.5" fontWeight="bold" fill="#a855f7" textAnchor="middle">M</text>
              <text x="605" y="42" fontSize="10.5" fontWeight="bold" fill="var(--text-main)">Mode Key</text>
              <text x="605" y="55" fontSize="8.5" fill="var(--text-muted)">GP6 • Direct</text>
              <text x="605" y="67" fontSize="8" fill="#10b981">NO DIODE (Backside Right)</text>
            </g>

            {/* Shared Common Ground Rail */}
            <g className={`matrix-ground-rail ${activeSchematicFilter === 'gnd' ? 'active-rail' : ''}`}>
              <line x1="175" y1="86" x2="690" y2="86" stroke="#64748b" strokeWidth="2.5" strokeDasharray="4 4" />
              <circle cx="175" cy="86" r="3.5" fill="#64748b" />
              <circle cx="410" cy="86" r="3.5" fill="#64748b" />
              <circle cx="670" cy="86" r="3.5" fill="#64748b" />
              <text x="410" y="101" fontSize="9" fontWeight="bold" fill="#64748b" textAnchor="middle">
                SHARED COMMON GROUND (GND) BUS ──▶ TO RP2040 GND
              </text>
            </g>

            {/* LAYER 1: SWITCH HOUSINGS (Rendered FIRST at bottom layer so wires stay on top!) */}
            {SCHEMATIC_KEYS.map((k) => (
              <g key={`housing-${k.id}`} className="matrix-switch-housing">
                {/* Switch Housing Base */}
                <rect
                  x={k.x}
                  y={k.y}
                  width="84"
                  height="76"
                  rx="8"
                  fill="var(--bg-panel)"
                  stroke="var(--border-color)"
                  strokeWidth="1.5"
                />
                {/* Key Label Box */}
                <rect x={k.x + 8} y={k.y + 8} width="22" height="18" rx="4" fill="var(--bg-subtle)" />
                <text x={k.x + 19} y={k.y + 21} fontSize="10" fontWeight="bold" fill="var(--text-main)" textAnchor="middle">
                  K{k.keyNum}
                </text>
                <text x={k.x + 36} y={k.y + 20} fontSize="8" fill="var(--text-muted)">
                  R{k.r}, C{k.c}
                </text>

                {/* Center Stem Circle */}
                <circle cx={k.x + 42} cy={k.y + 42} r="8" fill="var(--bg-subtle)" stroke="var(--border-color)" strokeWidth="1" opacity="0.6" />
              </g>
            ))}

            {/* LAYER 2: ROWS (ORANGE - Rendered on top of switch housings) */}
            <g className={`matrix-row-group ${activeSchematicFilter === 'rows' ? 'active-row' : ''}`}>
              {/* Continuous Horizontal Row Bus Lines (Running across switches from Key 1/4/7 straight to right badges) */}
              {SCHEMATIC_ROWS.map((r) => (
                <line
                  key={`row-line-${r.id}`}
                  x1="112"
                  y1={r.rowY}
                  x2="705"
                  y2={r.rowY}
                  stroke="#f97316"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              ))}

              {/* Diodes & L-Bends on Each Switch */}
              {SCHEMATIC_KEYS.map((k) => (
                <g key={`diode-${k.id}`}>
                  {/* Higher Left Pin (Anode Solder Point) */}
                  <circle cx={k.x + 22} cy={k.y + 22} r="3" fill="#cbd5e1" stroke="#94a3b8" />
                  <circle cx={k.x + 22} cy={k.y + 22} r="2" fill="#10b981" />
                  <line x1={k.x + 22} y1={k.y + 22} x2={k.x + 22} y2={k.y + 28} stroke="#f59e0b" strokeWidth="2" />

                  {/* Vertical Diode Body (Pointing Straight Down) */}
                  <rect x={k.x + 18} y={k.y + 28} width="8" height="16" rx="2" fill="#f97316" stroke="#ea580c" strokeWidth="1" />
                  {/* Black Ring (Cathode) at Bottom */}
                  <rect x={k.x + 18} y={k.y + 39} width="8" height="4" fill="#020617" />

                  {/* Vertical Cathode wire to horizontal Row line */}
                  <line x1={k.x + 22} y1={k.y + 43} x2={k.x + 22} y2={k.rowY} stroke="#f97316" strokeWidth="2.5" strokeLinecap="round" />
                  {/* Solder Joint where L-Bend joins horizontal Row line */}
                  <circle cx={k.x + 22} cy={k.rowY} r="3.5" fill="#10b981" stroke="#059669" strokeWidth="1" />
                </g>
              ))}

              {/* Right Row Badges (GP0, GP1, GP2) */}
              {SCHEMATIC_ROWS.map((r) => (
                <g key={`row-badge-${r.id}`} className="matrix-row-label">
                  <rect x="705" y={r.badgeY} width="95" height="28" rx="4" fill="#f97316" opacity="0.15" stroke="#f97316" strokeWidth="1.5" />
                  <text x="752" y={r.badgeY + 18} fontSize="11" fontWeight="bold" fill="#f97316" textAnchor="middle">{r.name}</text>
                </g>
              ))}
            </g>

            {/* LAYER 3: COLUMNS & WIRE JUMPERS (BLUE - Rendered IN FRONT of Rows with Semicircles Jumping Over Orange Lines) */}
            <g className={`matrix-col-group ${activeSchematicFilter === 'cols' ? 'active-col' : ''}`}>
              {/* Lower Right Switch Pin Contacts (Connected into vertical column lines) */}
              {SCHEMATIC_KEYS.map((k) => (
                <g key={`col-pin-${k.id}`}>
                  <line x1={k.colX - 10} y1={k.y + 34} x2={k.colX} y2={k.y + 34} stroke="#0ea5e9" strokeWidth="2.5" />
                  <circle cx={k.colX} cy={k.y + 34} r="4.5" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="1" />
                  <circle cx={k.colX} cy={k.y + 34} r="3" fill="#0ea5e9" stroke="#0284c7" strokeWidth="1" />
                </g>
              ))}

              {/* Background air-gap masks for half-circle wire jumpers over Row 0 and Row 1 */}
              {SCHEMATIC_COLS.map((c) =>
                SCHEMATIC_ROWS.filter((r) => r.id !== 'r2').map((r) => (
                  <path
                    key={`jump-mask-${c.id}-${r.id}`}
                    d={`M ${c.colX} ${r.rowY - 7} A 7 7 0 0 1 ${c.colX} ${r.rowY + 7}`}
                    fill="none"
                    stroke="var(--bg-panel)"
                    strokeWidth="5.5"
                    strokeLinecap="round"
                  />
                ))
              )}

              {/* Vertical Column Bus Lines with Half-Circle Jumper Arcs (Jumping OVER Row 0 & Row 1, Stopping at Row 2 Pin) */}
              {SCHEMATIC_COLS.map((c) => {
                const colPath = `
                  M ${c.colX} 142
                  L ${c.colX} ${222 - 7}
                  A 7 7 0 0 1 ${c.colX} ${222 + 7}
                  L ${c.colX} ${342 - 7}
                  A 7 7 0 0 1 ${c.colX} ${342 + 7}
                  L ${c.colX} 442
                `;
                return (
                  <g key={`col-wire-${c.id}`}>
                    <path
                      d={colPath}
                      fill="none"
                      stroke="#0ea5e9"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </g>
                );
              })}

              {/* Top Column Badges (GP3, GP4, GP5) */}
              {SCHEMATIC_COLS.map((c) => (
                <g key={`col-badge-${c.id}`} className="matrix-col-label">
                  <rect x={c.badgeX} y="116" width="90" height="26" rx="4" fill="#0ea5e9" opacity="0.15" stroke="#0ea5e9" strokeWidth="1.5" />
                  <text x={c.colX} y="133" fontSize="11" fontWeight="bold" fill="#0ea5e9" textAnchor="middle">{c.name}</text>
                </g>
              ))}

              {/* Backside View Indicator Pill */}
              <g className="matrix-orientation-badge">
                <rect x="635" y="116" width="165" height="26" rx="4" fill="var(--bg-subtle)" stroke="var(--border-color)" strokeWidth="1.2" />
                <text x="717" y="133" fontSize="9.5" fontWeight="bold" fill="var(--accent)" textAnchor="middle">
                  BACKSIDE VIEW (FLIPPED)
                </text>
              </g>
            </g>

            {/* Bottom Backside Soldering Legend Bar (Generous Gap Below Row 2) */}
            <g className="matrix-schematic-footer">
              <rect x="20" y="510" width="780" height="46" rx="6" fill="var(--bg-panel)" stroke="var(--border-color)" strokeWidth="1.2" />
              <circle cx="34" cy="527" r="3.5" fill="#38bdf8" />
              <text x="44" y="530" fontSize="9.5" fontWeight="bold" fill="var(--accent)">
                BACKSIDE SOLDERING PERSPECTIVE (FLIPPED ON WORKBENCH)
              </text>
              <text x="44" y="546" fontSize="9" fill="var(--text-muted)">
                Columns: <tspan fill="#0ea5e9" fontWeight="bold">Col 2 (GP5) on Left</tspan> ◀── <tspan fill="#0ea5e9" fontWeight="bold">Col 1 (GP4) Center</tspan> ──▶ <tspan fill="#0ea5e9" fontWeight="bold">Col 0 (GP3) on Right</tspan> &nbsp;•&nbsp; Rows: <tspan fill="#f97316" fontWeight="bold">Row 0 (GP0), Row 1 (GP1), Row 2 (GP2)</tspan> exit on Right
              </text>
            </g>
          </svg>
        </div>

        {/* Real Hardware Photo Reference for Column + Row Matrix Wiring */}
        <div className="build-master-reference-card diode-real-photo-card">
          <div className="diode-real-photo-header">
            <div>
              <h5>{t.buildGuide.schematic.photoRef.title}</h5>
              <p>{t.buildGuide.schematic.photoRef.caption}</p>
            </div>
          </div>

          <div
            className="build-master-photo-box diode-real-photo-box"
            onClick={() =>
              setSelectedPhoto({
                src: '/guide/matrix-columns-backside.jpg',
                title: t.buildGuide.schematic.photoRef.title,
                subtitle: t.buildGuide.schematic.photoRef.subtitle,
                details: t.buildGuide.schematic.photoRef.details,
              })
            }
            title={t.buildGuide.schematic.photoRef.zoomOverlay}
          >
            <img
              src="/guide/matrix-columns-backside.jpg"
              alt={t.buildGuide.schematic.photoRef.title}
              className="build-master-image"
            />
            <div className="build-master-zoom-overlay">
              <ZoomIn size={16} />
              <span>{t.buildGuide.schematic.photoRef.zoomOverlay}</span>
            </div>
          </div>
        </div>
      </section>

      {/* REAL HARDWARE REFERENCE: DUAL LED MOUNTING WITH TRIMMED DIODE LEGS */}
      <section className="build-guide-section" id="led-mounting">
        <div className="build-section-header">
          <div>
            <div className="build-section-tag">{t.buildGuide.ledInstall.tag}</div>
            <h3 className="build-section-title">{t.buildGuide.ledInstall.title}</h3>
            <p className="build-section-desc">{t.buildGuide.ledInstall.desc}</p>
          </div>
        </div>

        <div className="build-enclosure-photo-grid">
          <div className="build-master-reference-card diode-real-photo-card">
            <div className="diode-real-photo-header">
              <div>
                <h5>{t.buildGuide.ledInstall.photoTitle}</h5>
                <p>{t.buildGuide.ledInstall.photoSubtitle}</p>
              </div>
            </div>
            <div
              className="build-master-photo-box diode-real-photo-box"
              onClick={() =>
                setSelectedPhoto({
                  src: '/guide/led-diode-leg-bridge.jpg',
                  title: t.buildGuide.ledInstall.photoTitle,
                  subtitle: t.buildGuide.ledInstall.photoSubtitle,
                  details: t.buildGuide.ledInstall.details,
                })
              }
              title={t.buildGuide.ledInstall.zoomOverlay}
            >
              <img
                src="/guide/led-diode-leg-bridge.jpg"
                alt={t.buildGuide.ledInstall.photoTitle}
                className="build-master-image"
              />
              <div className="build-master-zoom-overlay">
                <ZoomIn size={16} />
                <span>{t.buildGuide.ledInstall.zoomOverlay}</span>
              </div>
            </div>
          </div>

          <div className="build-master-reference-card diode-real-photo-card">
            <div className="diode-real-photo-header">
              <div>
                <h5>{t.buildGuide.ledInstall.moduleTitle}</h5>
                <p>{t.buildGuide.ledInstall.moduleCaption}</p>
              </div>
            </div>
            <div
              className="build-master-photo-box diode-real-photo-box"
              onClick={() =>
                setSelectedPhoto({
                  src: '/guide/ws2812b-led-module.jpg',
                  title: t.buildGuide.ledInstall.moduleTitle,
                  subtitle: t.buildGuide.ledInstall.moduleSubtitle,
                  details: t.buildGuide.ledInstall.moduleDetails,
                })
              }
              title={t.buildGuide.ledInstall.moduleZoom}
            >
              <img
                src="/guide/ws2812b-led-module.jpg"
                alt={t.buildGuide.ledInstall.moduleTitle}
                className="build-master-image"
              />
              <div className="build-master-zoom-overlay">
                <ZoomIn size={16} />
                <span>{t.buildGuide.ledInstall.moduleZoom}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: ELECTRICAL PINOUT TABLE */}
      <section className="build-guide-section" id="pinout">
        <div className="build-section-header">
          <div>
            <div className="build-section-tag">{t.buildGuide.pinoutTable.tag}</div>
            <h3 className="build-section-title">{t.buildGuide.pinoutTable.title}</h3>
            <p className="build-section-desc">
              {t.buildGuide.pinoutTable.desc}
            </p>
          </div>
        </div>

        <div className="build-pinout-card">
          <div className="build-pinout-header">
            <div className="build-pinout-stat">
              <span className="build-pinout-count">{pinoutData.length}</span>
              <span className="build-pinout-label">{t.buildGuide.pinoutTable.statLabel}</span>
            </div>
            <div className="build-pinout-legend">
              <span className="legend-chip orange"><span className="dot" /> {t.buildGuide.pinoutTable.legend.rows}</span>
              <span className="legend-chip blue"><span className="dot" /> {t.buildGuide.pinoutTable.legend.cols}</span>
              <span className="legend-chip purple"><span className="dot" /> {t.buildGuide.pinoutTable.legend.mode}</span>
              <span className="legend-chip amber"><span className="dot" /> {t.buildGuide.pinoutTable.legend.encoder}</span>
              <span className="legend-chip emerald"><span className="dot" /> {t.buildGuide.pinoutTable.legend.leds}</span>
              <span className="legend-chip red"><span className="dot" /> {t.buildGuide.pinoutTable.legend.power}</span>
              <span className="legend-chip slate"><span className="dot" /> {t.buildGuide.pinoutTable.legend.ground}</span>
            </div>
          </div>

          <div className="build-pinout-table-wrapper">
            <table className="build-pinout-table">
              <thead>
                <tr>
                  <th>{t.buildGuide.pinoutTable.columns.pin}</th>
                  <th>{t.buildGuide.pinoutTable.columns.signal}</th>
                  <th>{t.buildGuide.pinoutTable.columns.target}</th>
                  <th>{t.buildGuide.pinoutTable.columns.details}</th>
                  <th>{t.buildGuide.pinoutTable.columns.mode}</th>
                </tr>
              </thead>
              <tbody>
                {pinoutData.map((row) => (
                  <tr key={row.pin}>
                    <td>
                      <span className={`pin-badge ${row.groupColor}`}>
                        {row.pin}
                      </span>
                    </td>
                    <td>
                      <span className="pin-signal-name">{row.signal}</span>
                    </td>
                    <td>
                      <span className="pin-target-name">{row.target}</span>
                    </td>
                    <td>
                      <span className="pin-details-desc">{row.details}</span>
                    </td>
                    <td>
                      <span className="pin-mode-tag">{row.mode}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* SECTION 6: FRESH MCU FIRMWARE SETUP & FACTORY RESET */}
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

        <SupportBanner
          description="All wiring diagrams, firmware files, and Web Studio tools are free and open-source. Consider supporting if you like my work or if this guide helped your build."
        />
      </section>

      {/* HIGH RESOLUTION PHOTO LIGHTBOX MODAL */}
      {selectedPhoto && (
        <div className="build-lightbox-overlay" onClick={() => setSelectedPhoto(null)}>
          <div className="build-lightbox-dialog" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="build-lightbox-close-btn"
              onClick={() => setSelectedPhoto(null)}
              title="Close photo inspection"
            >
              <X size={20} />
            </button>

            <div className="build-lightbox-body">
              <div className="build-lightbox-img-wrap">
                <img
                  src={selectedPhoto.src}
                  alt={selectedPhoto.title}
                  className="build-lightbox-image"
                />
              </div>

              <div className="build-lightbox-details">
                <h3>{selectedPhoto.title}</h3>
                {selectedPhoto.subtitle && (
                  <p className="build-lightbox-spec">{selectedPhoto.subtitle}</p>
                )}

                <div className="build-lightbox-notes">
                  <h4>{t.buildGuide.masterPhoto.notesHeading}</h4>
                  <ul>
                    {selectedPhoto.details.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BuildGuideView;
