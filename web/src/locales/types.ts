export interface DiyBomPartLocale {
  name: string;
  moduleName: string;
  qty: string;
  spec?: string;
  description: string;
  keyNotes: string[];
  pinout?: { pin: string; target: string; note: string }[];
}

export interface DiyPinoutRowLocale {
  signal: string;
  target: string;
  details: string;
  mode: string;
}

export interface DiyLocale {
  buildGuide: {
    hero: {
      badge: string;
      title: string;
      description: string;
      photoTitle: string;
      photoSubtitle: string;
      zoomOverlay: string;
      details: string[];
    };
    visualBom: {
      tag: string;
      title: string;
      desc: string;
      categories: {
        all: string;
        electronics: string;
        hardware: string;
        printed: string;
      };
      zoomPhoto: string;
      comingSoon: string;
      pinoutHeading: string;
      kitPhoto: {
        title: string;
        subtitle: string;
        caption: string;
        zoomOverlay: string;
        details: string[];
      };
      parts: Record<string, DiyBomPartLocale>;
    };
    fasteners: {
      tag: string;
      title: string;
      desc: string;
      case: {
        pill: string;
        title: string;
        screws: string;
        inserts: string;
        location: string;
        purpose: string;
      };
      encoder: {
        pill: string;
        title: string;
        screws: string;
        inserts: string;
        location: string;
        knobPairing: string;
        note?: string;
      };
    };
    masterPhoto: {
      tag: string;
      title: string;
      desc: string;
      photoTitle: string;
      photoSubtitle: string;
      zoomOverlay: string;
      notesHeading: string;
      details: string[];
      callouts: { label: string; text: string }[];
    };
    enclosureFinish: {
      tag: string;
      title: string;
      desc: string;
      steps: {
        step: string;
        title: string;
        desc: string;
      }[];
      assembledTitle: string;
      assembledSubtitle: string;
      assembledCaption: string;
      assembledZoom: string;
      assembledDetails: string[];
      nonSlipTitle: string;
      nonSlipSubtitle: string;
      nonSlipCaption: string;
      nonSlipZoom: string;
      nonSlipDetails: string[];
      mcuLockTitle: string;
      mcuLockSubtitle: string;
      mcuLockCaption: string;
      mcuLockZoom: string;
      mcuLockDetails: string[];
    };
    prepStep: {
      tag: string;
      title: string;
      desc: string;
      steps: {
        step: string;
        title: string;
        desc: string;
      }[];
    };
    diodeGuide: {
      tag: string;
      title: string;
      desc: string;
      step1: {
        num: string;
        title: string;
        desc: string;
      };
      step2: {
        num: string;
        title: string;
        desc: string;
      };
      step3: {
        num: string;
        title: string;
        desc: string;
      };
      photoRef: {
        title: string;
        subtitle: string;
        caption: string;
        zoomOverlay: string;
        details: string[];
      };
    };
    schematic: {
      tag: string;
      title: string;
      desc: string;
      highlightRows: string;
      highlightCols: string;
      highlightGnd: string;
      resetView: string;
      proTipTitle: string;
      proTipDesc: string;
      photoRef: {
        title: string;
        subtitle: string;
        caption: string;
        zoomOverlay: string;
        details: string[];
      };
    };
    ledInstall: {
      tag: string;
      title: string;
      desc: string;
      encoderAndLedSteps: {
        step: string;
        title: string;
        desc: string;
      }[];
      photoTitle: string;
      photoSubtitle: string;
      zoomOverlay: string;
      details: string[];
      moduleTitle: string;
      moduleSubtitle: string;
      moduleCaption: string;
      moduleZoom: string;
      moduleDetails: string[];
    };
    criticalCallouts: {
      groundBus: {
        badge: string;
        desc: string;
      };
      power5v: {
        badge: string;
        desc: string;
      };
    };
    pinoutTable: {
      tag: string;
      title: string;
      desc: string;
      preSeatWarningTitle: string;
      preSeatWarningDesc: string;
      boardDiagramTitle: string;
      boardDiagramSubtitle: string;
      boardDiagramCaption: string;
      boardDiagramZoom: string;
      boardDiagramDetails: string[];
      statLabel: string;
      legend: Record<string, string>;
      columns: {
        pin: string;
        signal: string;
        target: string;
        details: string;
        mode: string;
      };
      rows: Record<string, DiyPinoutRowLocale>;
    };
    firmwareSetup: {
      pathSelector: {
        custom: {
          tag: string;
          title: string;
          desc: string;
        };
        prebuilt: {
          tag: string;
          title: string;
          desc: string;
        };
      };
      tag: string;
      title: string;
      desc: string;
      openFlasherBtn: string;
      downloadCpBtn: string;
      steps: {
        step: string;
        title: string;
        desc: string;
        action?: 'circuitpython' | 'flasher';
      }[];
      customBuilder: {
        sectionTag: string;
        sectionTitle: string;
        sectionDesc: string;
        bootWarningTitle: string;
        bootWarningDesc: string;
        qmkCard: {
          pill: string;
          title: string;
          bullets: string[];
        };
        kmkCard: {
          pill: string;
          title: string;
          bullets: string[];
        };
        flashSteps: {
          step: string;
          title: string;
          desc: string;
          action?: 'circuitpython';
        }[];
        badge: string;
        title: string;
        desc: string;
        kmkTab: string;
        qmkTab: string;
        copyBtn: string;
        copiedBtn: string;
        previewShowBtn: string;
        previewHideBtn: string;
      };
    };
    deviceShortcuts: {
      tag: string;
      title: string;
      desc: string;
      categories: {
        mode: string;
        lighting: string;
        boot: string;
      };
    };
  };
  caseGuide: {
    title: string;
    badge: string;
    tabs: {
      slicer: string;
      downloads: string;
    };
    controls: Record<string, string>;
    slicer: {
      settingsTitle: string;
      settings: { label: string; value: string }[];
      orientationTitle: string;
      orientationItems: { label: string; value: string }[];
      diffuser: {
        title: string;
        desc: string;
        alertTitle: string;
        alertDesc: string;
      };
      keycapNote: {
        title: string;
        desc: string;
        alertTitle: string;
        alertDesc: string;
      };
    };
    downloads: {
      downloadBtn: string;
    };
  };
}
