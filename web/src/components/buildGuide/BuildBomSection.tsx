import React, { useMemo, useState } from 'react';
import { Box, Check, ChevronDown, ChevronRight, Cpu, ZoomIn } from 'lucide-react';
import { useDiyTranslation } from '../../hooks/useDiyTranslation';
import { DiyBomPartLocale } from '../../locales';
import { LightboxPhoto } from './types';

interface BomStaticPart {
  id: string;
  category: 'electronics' | 'hardware' | 'printed';
  image?: string;
  altImage?: string;
  isRealPhoto?: boolean;
}

const BOM_STATIC: BomStaticPart[] = [
  { id: 'rp2040', category: 'electronics', image: '/guide/rp2040-zero.jpg', isRealPhoto: true },
  { id: 'hw040', category: 'electronics', image: '/guide/rotary-encoder-hw040.webp', isRealPhoto: true },
  { id: 'switches', category: 'electronics', image: '/guide/mx-switch-brown.webp', isRealPhoto: true },
  { id: 'keycaps', category: 'hardware', image: '/guide/xda-keycap-blue.webp', isRealPhoto: true },
  { id: 'diodes', category: 'electronics', image: '/guide/1n4148-diode.jpg', isRealPhoto: true },
  {
    id: 'led_strip',
    category: 'electronics',
    image: '/guide/ws2812b-led-strip.jpg',
    altImage: '/guide/ws2812b-led-module.jpg',
    isRealPhoto: true,
  },
  { id: 'hookup_wire', category: 'electronics', image: '/guide/hookup-wire.jpg', isRealPhoto: true },
  { id: 'm2_screws', category: 'hardware', image: '/guide/m2-screws.jpg', isRealPhoto: true },
  { id: 'm2_inserts', category: 'hardware', image: '/guide/m2-brass-insert.jpg', isRealPhoto: true },
  { id: 'case_parts', category: 'printed', image: '/guide/case-assembled.jpg', isRealPhoto: true },
];

interface BuildBomSectionProps {
  onSelectPhoto: (photo: LightboxPhoto) => void;
  onOpen3DViewer?: () => void;
}

export const BuildBomSection: React.FC<BuildBomSectionProps> = ({
  onSelectPhoto,
  onOpen3DViewer,
}) => {
  const { t } = useDiyTranslation();
  const [activeCategory, setActiveCategory] = useState<'all' | 'electronics' | 'hardware' | 'printed'>('all');
  const [expandedBomIds, setExpandedBomIds] = useState<Record<string, boolean>>({});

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
        name: loc.name || part.id,
        qty: loc.qty || '',
        spec: loc.spec || '',
        description: loc.description || '',
        keyNotes: loc.keyNotes || [],
        pinout: loc.pinout,
      };
    });
  }, [t]);

  const filteredParts = bomParts.filter(
    (part) => activeCategory === 'all' || part.category === activeCategory
  );

  return (
    <>
      {/* VISUAL BOM & REAL MODULE GALLERY */}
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
              onSelectPhoto({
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

                    {(hasDetails ||
                      ((part.id === 'case_parts' || part.id === 'keycaps') && onOpen3DViewer)) && (
                      <div className="build-bom-row-actions">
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
                        {(part.id === 'case_parts' || part.id === 'keycaps') && onOpen3DViewer && (
                          <button
                            type="button"
                            className="build-bom-link-btn"
                            onClick={() => {
                              onOpen3DViewer();
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                          >
                            <Box size={13} />
                            <span>
                              {part.id === 'keycaps' ? 'Get keycap.stl in 3D Case' : 'Open 3D Case & STLs'}
                            </span>
                            <ChevronRight size={13} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="build-bom-row-thumb">
                    {part.image ? (
                      <>
                        <button
                          type="button"
                          className="build-bom-thumb-btn"
                          onClick={() =>
                            onSelectPhoto({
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
                              onSelectPhoto({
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

      {/* FASTENER SPECIFICATIONS (M2 SCREWS & HEAT-SET INSERTS) */}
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
    </>
  );
};
