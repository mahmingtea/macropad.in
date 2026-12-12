import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Cpu,
  Package,
  Sliders,
  Wrench,
  X,
  ZoomIn,
} from 'lucide-react';
import { useDiyTranslation } from '../hooks/useDiyTranslation';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { SupportBanner } from './SupportBanner';
import { BuildBomSection } from './buildGuide/BuildBomSection';
import { BuildAssemblySection } from './buildGuide/BuildAssemblySection';
import { BuildFirmwareSection } from './buildGuide/BuildFirmwareSection';
import { BuildGuidePartTab, FirmwarePathTab, LightboxPhoto } from './buildGuide/types';
import '../styles/build-guide.css';

interface BuildGuideViewProps {
  onBackToStudio?: () => void;
  onOpen3DViewer?: () => void;
  onOpenFirmwareModal?: () => void;
}

const BUILD_PART_TABS: {
  id: BuildGuidePartTab;
  stepNum: string;
  label: string;
  subtitle: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'bom',
    stepNum: '1',
    label: 'BOM',
    subtitle: 'Parts & Fasteners',
    icon: <Package size={16} />,
  },
  {
    id: 'assembly',
    stepNum: '2',
    label: 'Assembly',
    subtitle: 'Soldering & Wiring',
    icon: <Wrench size={16} />,
  },
  {
    id: 'firmware',
    stepNum: '3',
    label: 'Firmware',
    subtitle: 'Flash & Shortcuts',
    icon: <Cpu size={16} />,
  },
];

export const BuildGuideView: React.FC<BuildGuideViewProps> = ({
  onBackToStudio,
  onOpen3DViewer,
  onOpenFirmwareModal,
}) => {
  const { t } = useDiyTranslation();
  const [activePart, setActivePart] = useState<BuildGuidePartTab>('bom');
  const [firmwarePath, setFirmwarePath] = useState<FirmwarePathTab>('custom');
  const [selectedPhoto, setSelectedPhoto] = useState<LightboxPhoto | null>(null);
  const tabsRef = useRef<HTMLDivElement | null>(null);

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

  const handleStepNavigate = (target: BuildGuidePartTab) => {
    setActivePart(target);
    tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const activeIdx = BUILD_PART_TABS.findIndex((tab) => tab.id === activePart);
  const prevTab = activeIdx > 0 ? BUILD_PART_TABS[activeIdx - 1] : null;
  const nextTab = activeIdx < BUILD_PART_TABS.length - 1 ? BUILD_PART_TABS[activeIdx + 1] : null;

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

      {/* 3-Part Stepper Tabs: 1. BOM • 2. Assembly • 3. Firmware */}
      <div ref={tabsRef} className="build-parts-tabs" role="tablist" aria-label="Build guide stages">
        {BUILD_PART_TABS.map((tab) => {
          const isActive = activePart === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`build-part-tab ${isActive ? 'active' : ''}`}
              onClick={() => setActivePart(tab.id)}
            >
              <span className="build-part-tab-num">{tab.stepNum}</span>
              <span className="build-part-tab-text">
                <span className="build-part-tab-title">
                  {tab.icon}
                  <span>{tab.label}</span>
                </span>
                <span className="build-part-tab-sub">{tab.subtitle}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Build Stage */}
      {activePart === 'bom' && (
        <BuildBomSection onSelectPhoto={setSelectedPhoto} onOpen3DViewer={onOpen3DViewer} />
      )}
      {activePart === 'assembly' && <BuildAssemblySection onSelectPhoto={setSelectedPhoto} />}
      {activePart === 'firmware' && (
        <BuildFirmwareSection
          firmwarePath={firmwarePath}
          onFirmwarePathChange={setFirmwarePath}
          onOpenFirmwareModal={onOpenFirmwareModal}
        />
      )}

      {/* Stage Next / Previous Pager */}
      <div className="build-step-pager">
        {prevTab ? (
          <button
            type="button"
            className="build-step-pager-btn prev"
            onClick={() => handleStepNavigate(prevTab.id)}
          >
            <ChevronLeft size={15} />
            <span>
              Back: {prevTab.stepNum}. {prevTab.label}
            </span>
          </button>
        ) : (
          <span />
        )}

        {nextTab ? (
          <button
            type="button"
            className="primary build-step-pager-btn next"
            onClick={() => handleStepNavigate(nextTab.id)}
          >
            <span>
              Next: {nextTab.stepNum}. {nextTab.label} ({nextTab.subtitle})
            </span>
            <ChevronRight size={15} />
          </button>
        ) : (
          onBackToStudio &&
          firmwarePath === 'prebuilt' && (
            <button
              type="button"
              className="primary build-step-pager-btn next"
              onClick={() => {
                onBackToStudio();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              <Sliders size={15} />
              <span>Next: Studio (Connect &amp; Configure)</span>
              <ChevronRight size={15} />
            </button>
          )
        )}
      </div>

      <SupportBanner
        description="All wiring diagrams, firmware files, and Web Studio tools are free and open-source. Consider supporting if you like my work or if this guide helped your build."
      />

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
