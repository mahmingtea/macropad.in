import { useState, useEffect, useCallback } from 'react';

export type AppViewMode = 'device' | 'pc_library' | 'case' | 'build';
export type CaseGuideTab = 'downloads' | 'slicer';

/**
 * Synchronizes top-level DIY / Studio view state with URL hash routes (#/build, #/3d, #/device, #/library).
 */
export function useHashRoute() {
  const [viewMode, setViewMode] = useState<AppViewMode>('build');
  const [caseInitialTab, setCaseInitialTab] = useState<CaseGuideTab>('downloads');

  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash.toLowerCase();
      if (!hash || hash === '#/' || hash === '#/build' || hash === '#build' || hash === '#/wiring' || hash === '#wiring' || hash === '#/diy' || hash === '#diy') {
        setViewMode('build');
      } else if (hash === '#/3d' || hash === '#3d' || hash === '#/case' || hash === '#case' || hash === '#/guide' || hash === '#guide') {
        setViewMode('case');
        setCaseInitialTab('downloads');
      } else if (hash === '#/library' || hash === '#library') {
        setViewMode('pc_library');
      } else if (hash === '#/device' || hash === '#/studio' || hash === '#device') {
        setViewMode('device');
      }
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  const handleViewModeChange = useCallback((mode: AppViewMode) => {
    setViewMode(mode);
    if (mode === 'build') {
      window.location.hash = '#/build';
    } else if (mode === 'case') {
      window.location.hash = '#/3d';
    } else if (mode === 'pc_library') {
      window.location.hash = '#/library';
    } else {
      window.location.hash = '#/device';
    }
  }, []);

  return {
    viewMode,
    setViewMode,
    caseInitialTab,
    setCaseInitialTab,
    handleViewModeChange,
  };
}
