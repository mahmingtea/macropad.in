import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Header } from './components/Header';
import { ProfileTabs } from './components/ProfileTabs';
import { DeviceToolbar } from './components/DeviceToolbar';
import { DeviceConnectHero } from './components/DeviceConnectHero';
import { PhysicalDevice3x3 } from './components/PhysicalDevice3x3';
import { DeviceShortcutsCard } from './components/DeviceShortcutsCard';
import { EncoderControls } from './components/EncoderControls';
import { KeyEditor } from './components/KeyEditor';
import { RgbSettingsModal } from './components/RgbSettingsModal';
import { SerialConsole } from './components/SerialConsole';
import { PcLibraryView } from './components/PcLibraryView';
import { FirmwareUpdateModal } from './components/FirmwareUpdateModal';
import { AiProfileModal } from './components/AiProfileModal';
import { useWebSerial } from './hooks/useWebSerial';

const CaseGuideView = React.lazy(() => import('./components/CaseGuideView'));
const BuildGuideView = React.lazy(() => import('./components/BuildGuideView'));
import { PRODUCT_CONFIG } from './config/product';
import {
  getPcLibrary,
  savePcProfile,
  deletePcProfile,
  duplicatePcProfile,
  getDeviceDraft,
  saveDeviceDraft,
  generateId,
  createDefaultConfig,
  STORAGE_KEYS,
  DEFAULT_PROFILE_COLORS,
  DEFAULT_OS_COLORS,
  DEFAULT_BRIGHTNESS,
} from './utils/storage';
import { Download, Upload as FileUpload, CheckCircle, AlertCircle, Sliders, RotateCw, Cpu, Lightbulb, Sun, Moon, Undo2, Check, Loader2, Heart, ExternalLink } from 'lucide-react';

const MAX_PROFILES = 4;
const TOTAL_KEYS = 9;

function translateKeyStrForUi(keyStr, targetOs = 'mac') {
  if (!keyStr || typeof keyStr !== 'string') return keyStr;
  const s = keyStr.trim();
  const upper = s.toUpperCase();

  if (upper === 'VOLD' || upper === 'VOLUME_DOWN') return 'VOL-';
  if (upper === 'VOLU' || upper === 'VOLUME_UP') return 'VOL+';
  if (upper.startsWith('EMOJI(') || upper.startsWith('TEXT(') || upper.startsWith('MACRO(')) return s;

  if (upper === 'CMD+CMD+Q' || upper === 'CTRL+CMD+Q') return 'CTRL+CMD+Q';

  if (targetOs === 'mac') {
    const macMap = {
      'CTRL+C': 'CMD+C',
      'CTRL+V': 'CMD+V',
      'CTRL+X': 'CMD+X',
      'CTRL+A': 'CMD+A',
      'CTRL+Z': 'CMD+Z',
      'CTRL+Y': 'CMD+SHIFT+Z',
      'CTRL+S': 'CMD+S',
      'CTRL+F': 'CMD+F',
      'CTRL+P': 'CMD+P',
      'CTRL+W': 'CMD+W',
      'CTRL+/': 'CMD+/',
      'CTRL+B': 'CMD+B',
      'CTRL+K': 'CMD+K',
      'CTRL+D': 'CMD+D',
      'CTRL+R': 'CMD+R',
      'CTRL+N': 'CMD+N',
      'CTRL+T': 'CMD+T',
      'CTRL+SPACE': 'CMD+SPACE',
      'CTRL+SHIFT+A': 'CMD+SHIFT+A',
      'CTRL+SHIFT+V': 'CMD+SHIFT+V',
      'ALT+TAB': 'CMD+TAB',
      'WIN+SHIFT+S': 'CMD+SHIFT+4',
      'WIN+L': 'CTRL+CMD+Q',
      'CTRL+CMD+Q': 'CTRL+CMD+Q',
      'WIN+.': 'CTRL+CMD+SPACE',
      'WIN+;': 'CTRL+CMD+SPACE',
      'CTRL+CMD+SPACE': 'CTRL+CMD+SPACE',
      'EMOJI_PICKER': 'CTRL+CMD+SPACE',
      'EMOJI': 'CTRL+CMD+SPACE',
    };
    if (macMap[upper]) return macMap[upper];
    let res = upper.startsWith('MOD+') ? 'CMD+' + s.slice(4) : s;
    return res.replace(/\bALT\b/g, 'OPT').replace(/\bLALT\b/g, 'OPT').replace(/\bRALT\b/g, 'OPT');
  } else if (targetOs === 'win') {
    const winMap = {
      'CMD+C': 'CTRL+C',
      'CMD+V': 'CTRL+V',
      'CMD+X': 'CTRL+X',
      'CMD+A': 'CTRL+A',
      'CMD+Z': 'CTRL+Z',
      'CMD+SHIFT+Z': 'CTRL+Y',
      'CMD+S': 'CTRL+S',
      'CMD+F': 'CTRL+F',
      'CMD+P': 'CTRL+P',
      'CMD+W': 'CTRL+W',
      'CMD+/': 'CTRL+/',
      'CMD+B': 'CTRL+B',
      'CMD+K': 'CTRL+K',
      'CMD+D': 'CTRL+D',
      'CMD+R': 'CTRL+R',
      'CMD+N': 'CTRL+N',
      'CMD+T': 'CTRL+T',
      'CMD+SPACE': 'CTRL+SPACE',
      'CMD+SHIFT+A': 'CTRL+SHIFT+A',
      'CMD+SHIFT+V': 'CTRL+SHIFT+V',
      'CMD+TAB': 'ALT+TAB',
      'CMD+SHIFT+4': 'WIN+SHIFT+S',
      'WIN+SHIFT+S': 'WIN+SHIFT+S',
      'CTRL+CMD+Q': 'WIN+L',
      'CMD+CMD+Q': 'WIN+L',
      'WIN+L': 'WIN+L',
      'CMD+SHIFT+P': 'CTRL+SHIFT+P',
      'CTRL+CMD+SPACE': 'WIN+.',
      'WIN+.': 'WIN+.',
      'EMOJI_PICKER': 'WIN+.',
      'EMOJI': 'WIN+.',
    };
    if (winMap[upper]) return winMap[upper];
    let res = upper.startsWith('MOD+') ? 'CTRL+' + s.slice(4) : upper.startsWith('CMD+') ? 'CTRL+' + s.slice(4) : s;
    return res.replace(/\bOPT\b/g, 'ALT').replace(/\bOPTION\b/g, 'ALT').replace(/\bLOPT\b/g, 'ALT').replace(/\bROPT\b/g, 'ALT');
  }
  return s;
}

function sanitizeProfilesForDevice(rawProfiles, activeOs = 'win') {
  return (rawProfiles || []).map((prof, pIdx) => {
    const isMac = activeOs === 'mac';
    const sanitizeList = (list) => {
      const clean = (list || []).map((k) => {
        if (!k || typeof k !== 'string' || !k.trim() || k.trim() === 'TEXT()' || k.trim() === 'MACRO()') {
          return 'NO';
        }
        return k.trim();
      });
      while (clean.length < TOTAL_KEYS) clean.push('NO');
      return clean.slice(0, TOTAL_KEYS);
    };

    const rawKeymap = prof.keymap || [];
    const keymapMac = sanitizeList(prof.keymap_mac || (isMac ? rawKeymap : rawKeymap.map(k => translateKeyStrForUi(k, 'mac'))));
    const keymapWin = sanitizeList(prof.keymap_win || (!isMac ? rawKeymap : rawKeymap.map(k => translateKeyStrForUi(k, 'win'))));
    const activeKeymap = isMac ? keymapMac : keymapWin;

    const rawEncoder = prof.encoder || ['VOL-', 'VOL+', 'MUTE'];
    const sanitizeEncoder = (encList) => {
      const clean = (encList || []).map((k) => (k && typeof k === 'string' && k.trim()) ? k.trim() : 'NO');
      while (clean.length < 3) clean.push('NO');
      return clean.slice(0, 3);
    };
    const encMac = sanitizeEncoder(prof.encoder_mac || (isMac ? rawEncoder : rawEncoder.map(k => translateKeyStrForUi(k, 'mac'))));
    const encWin = sanitizeEncoder(prof.encoder_win || (!isMac ? rawEncoder : rawEncoder.map(k => translateKeyStrForUi(k, 'win'))));
    const activeEncoder = isMac ? encMac : encWin;

    const rawLabels = prof.key_labels || [];
    const labels = rawLabels.map((l, i) => {
      if (!l || typeof l !== 'string' || !l.trim()) {
        return `Key ${i + 1}`;
      }
      return l.trim();
    });
    while (labels.length < TOTAL_KEYS) labels.push(`Key ${labels.length + 1}`);

    const res: Record<string, any> = {
      name: (prof.name || `Profile ${pIdx + 1}`).slice(0, 12),
      color: prof.color || DEFAULT_PROFILE_COLORS[pIdx % DEFAULT_PROFILE_COLORS.length],
      encoder_label: (prof.encoder_label || 'System Volume').slice(0, 16),
      encoder: activeEncoder,
      keymap: activeKeymap,
      key_labels: labels.slice(0, TOTAL_KEYS),
    };

    // Always include explicit OS maps and encoder maps for full multi-OS and firmware compatibility
    res.keymap_mac = keymapMac;
    res.keymap_win = keymapWin;
    res.encoder_mac = encMac;
    res.encoder_win = encWin;

    return res;
  });
}

function serializeConfigForSync(cfg, osMode, brightness, ledSleep) {
  if (!cfg || !cfg.profiles) return '';
  const sanitized = sanitizeProfilesForDevice(cfg.profiles, osMode);
  return JSON.stringify({
    model: '3x3_mini',
    profiles: sanitized,
    os_mode: osMode,
    os_colors: cfg.os_colors || DEFAULT_OS_COLORS,
    brightness: brightness,
    led_sleep: {
      mode: ledSleep?.mode || 'timeout',
      timeout_sec: ledSleep?.timeoutSec || 300,
    },
  });
}

function computeConfigDiff(current, baseline) {
  if (!current || !baseline || !current.profiles || !baseline.profiles) {
    return { hasChanges: false, count: 0, changedKeys: [], changedEncoders: [], changedColors: [], changedNames: [] };
  }

  const changedKeys = [];
  const changedEncoders = [];
  const changedColors = [];
  const changedNames = [];

  const curProfs = current.profiles;
  const baseProfs = baseline.profiles;

  for (let pIdx = 0; pIdx < Math.min(curProfs.length, baseProfs.length); pIdx++) {
    const cp = curProfs[pIdx];
    const bp = baseProfs[pIdx];
    if (!cp || !bp) continue;

    // Check color
    if (cp.color && bp.color && cp.color !== bp.color) {
      changedColors.push({ pIdx, color: cp.color });
    }

    // Check name
    if (cp.name && bp.name && cp.name !== bp.name) {
      changedNames.push({ pIdx, name: cp.name });
    }

    // Check keys (both OS layers & labels)
    const cKmMac = cp.keymap_mac || cp.keymap || [];
    const bKmMac = bp.keymap_mac || bp.keymap || [];
    const cKmWin = cp.keymap_win || cp.keymap || [];
    const bKmWin = bp.keymap_win || bp.keymap || [];
    const cLabels = cp.key_labels || [];
    const bLabels = bp.key_labels || [];

    for (let kIdx = 0; kIdx < 9; kIdx++) {
      const macDiff = (cKmMac[kIdx] || 'NO') !== (bKmMac[kIdx] || 'NO');
      const winDiff = (cKmWin[kIdx] || 'NO') !== (bKmWin[kIdx] || 'NO');
      const labelDiff = (cLabels[kIdx] || `Key ${kIdx + 1}`) !== (bLabels[kIdx] || `Key ${kIdx + 1}`);

      if (macDiff || winDiff || labelDiff) {
        changedKeys.push({
          pIdx,
          kIdx,
          macKey: cKmMac[kIdx] || 'NO',
          winKey: cKmWin[kIdx] || 'NO',
          label: cLabels[kIdx] || `Key ${kIdx + 1}`,
        });
      }
    }

    // Check encoder
    const cEncMac = cp.encoder_mac || cp.encoder || ['VOL-', 'VOL+', 'MUTE'];
    const bEncMac = bp.encoder_mac || bp.encoder || ['VOL-', 'VOL+', 'MUTE'];
    const cEncWin = cp.encoder_win || cp.encoder || ['VOL-', 'VOL+', 'MUTE'];
    const bEncWin = bp.encoder_win || bp.encoder || ['VOL-', 'VOL+', 'MUTE'];
    const cEncLbl = cp.encoder_label || 'System Volume';
    const bEncLbl = bp.encoder_label || 'System Volume';

    const encMacDiff = JSON.stringify(cEncMac) !== JSON.stringify(bEncMac);
    const encWinDiff = JSON.stringify(cEncWin) !== JSON.stringify(bEncWin);
    const encLblDiff = cEncLbl !== bEncLbl;

    if (encMacDiff || encWinDiff || encLblDiff) {
      changedEncoders.push({
        pIdx,
        ccwMac: cEncMac[0] || 'VOL-',
        cwMac: cEncMac[1] || 'VOL+',
        prMac: cEncMac[2] || 'MUTE',
        ccwWin: cEncWin[0] || 'VOL-',
        cwWin: cEncWin[1] || 'VOL+',
        prWin: cEncWin[2] || 'MUTE',
        label: cEncLbl,
      });
    }
  }

  const count = changedKeys.length + changedEncoders.length + changedColors.length + changedNames.length;
  return {
    hasChanges: count > 0,
    count,
    changedKeys,
    changedEncoders,
    changedColors,
    changedNames,
  };
}

export default function App() {
  // Theme State (Defaults to Light Mode)
  const [theme, setTheme] = useState(() => {
    const userToggled = localStorage.getItem('macropad_user_toggled_theme');
    if (userToggled) {
      return localStorage.getItem('macropad_theme') || 'light';
    }
    return 'light';
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('macropad_theme', theme);
    const metaTag = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
    if (metaTag) {
      metaTag.content = theme;
    }
  }, [theme]);

  const toggleTheme = () => {
    localStorage.setItem('macropad_user_toggled_theme', 'true');
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Profile Configuration State
  const [osMode, setOsMode] = useState<'mac' | 'win'>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.OS_MODE);
    return saved === 'mac' ? 'mac' : 'win';
  });

  const [config, setConfig] = useState(() => {
    const draft = getDeviceDraft();
    if (draft && draft.profiles && Array.isArray(draft.profiles) && draft.profiles.length > 0) {
      return draft;
    }
    const initialOs = localStorage.getItem(STORAGE_KEYS.OS_MODE) || 'win';
    return createDefaultConfig(initialOs);
  });

  // Saved baseline on device (used to compute diffs & enable discard/save)
  const [savedConfig, setSavedConfig] = useState(() => config);
  const [isSaving, setIsSaving] = useState(false);

  const [brightness, setBrightness] = useState(() => {
    const draft = getDeviceDraft();
    if (draft && typeof draft.brightness === 'number') {
      return draft.brightness;
    }
    const saved = localStorage.getItem(STORAGE_KEYS.BRIGHTNESS);
    return saved ? parseInt(saved, 10) : DEFAULT_BRIGHTNESS;
  });

  // Indicator LED Sleep State (Default: 5 min / 300s idle timeout)
  const [ledSleep, setLedSleep] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LED_SLEEP);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.mode) {
          return { mode: parsed.mode, timeoutSec: parsed.timeoutSec || 300 };
        }
      }
    } catch (_) {}
    return { mode: 'timeout', timeoutSec: 300 };
  });

  // Indicator Light Settings Modal State
  const [isRgbModalOpen, setIsRgbModalOpen] = useState(false);

  // AI Preset Generator Modal State
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);

  // Multi-Tier View Mode: 'device', 'build' (photo manual & visual BOM), 'case' (3D case model & STLs), 'pc_library'
  const [viewMode, setViewMode] = useState<'device' | 'pc_library' | 'case' | 'build'>('device');
  const [caseInitialTab, setCaseInitialTab] = useState<'assembly' | 'slicer' | 'downloads'>('assembly');
  const [pcLibrary, setPcLibrary] = useState(() => getPcLibrary());

  // URL Hash Sync for shareable view routes (#/build, #/3d, #/case, #/library, #/device)
  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash.toLowerCase();
      if (hash === '#/build' || hash === '#build' || hash === '#/wiring' || hash === '#wiring') {
        setViewMode('build');
      } else if (hash === '#/3d' || hash === '#3d' || hash === '#/case' || hash === '#case' || hash === '#/guide' || hash === '#guide') {
        setViewMode('case');
        setCaseInitialTab('assembly');
      } else if (hash === '#/diy' || hash === '#diy') {
        setViewMode('build');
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

  const handleViewModeChange = useCallback((mode: 'device' | 'pc_library' | 'case' | 'build') => {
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

  useEffect(() => {
    if (viewMode === 'pc_library') {
      setPcLibrary(getPcLibrary());
    }
  }, [viewMode]);

  useEffect(() => {
    const handleSync = () => setPcLibrary(getPcLibrary());
    window.addEventListener('storage', handleSync);
    window.addEventListener('macropad_library_updated', handleSync);
    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('macropad_library_updated', handleSync);
    };
  }, []);

  const [activeProfileIdx, setActiveProfileIdx] = useState(0);
  const [selectedKeyIdx, setSelectedKeyIdx] = useState(0);
  const [selectedTarget, setSelectedTarget] = useState('key'); // 'key', 'knob', 'rgb'
  const [toast, setToast] = useState(null);

  // Auto-Sync to Hardware State (Hybrid Model: 800ms debounce)
  const [, setSyncStatus] = useState('idle'); // 'idle' | 'pending' | 'syncing' | 'synced' | 'error'
  const lastSyncedPayloadRef = useRef(null);
  const autoSyncTimerRef = useRef(null);
  const isReceivingDeviceDataRef = useRef(false);
  const hasLoadedInitialConfigRef = useRef(false);
  const ledSleepRef = useRef(ledSleep);
  useEffect(() => {
    ledSleepRef.current = ledSleep;
  }, [ledSleep]);

  // Auto-save working draft
  useEffect(() => {
    saveDeviceDraft({
      ...config,
      model: '3x3_mini',
      os_mode: osMode,
      active_profile: activeProfileIdx,
    });
  }, [config, osMode, activeProfileIdx]);

  const showToast = (message, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => setToast(null), 3200);
  };

  // Callback when profiles are received over USB Serial
  useEffect(() => {
    document.title = PRODUCT_CONFIG.pageTitle;
  }, []);

  const switchProfilesOs = useCallback((profiles, targetMode) => {
    const isMac = targetMode === 'mac';
    return (profiles || []).map(p => {
      const curKm = p.keymap || [];
      const kmMac = (p.keymap_mac || (isMac ? curKm : curKm.map(k => translateKeyStrForUi(k, 'mac')))).slice(0, TOTAL_KEYS);
      while (kmMac.length < TOTAL_KEYS) kmMac.push('NO');
      const kmWin = (p.keymap_win || (!isMac ? curKm : curKm.map(k => translateKeyStrForUi(k, 'win')))).slice(0, TOTAL_KEYS);
      while (kmWin.length < TOTAL_KEYS) kmWin.push('NO');

      const curEnc = p.encoder || ['VOL-', 'VOL+', 'MUTE'];
      const encMac = (p.encoder_mac || (isMac ? curEnc : curEnc.map(k => translateKeyStrForUi(k, 'mac')))).slice(0, 3);
      while (encMac.length < 3) encMac.push('NO');
      const encWin = (p.encoder_win || (!isMac ? curEnc : curEnc.map(k => translateKeyStrForUi(k, 'win')))).slice(0, 3);
      while (encWin.length < 3) encWin.push('NO');

      return {
        ...p,
        keymap_mac: kmMac,
        keymap_win: kmWin,
        encoder_mac: encMac,
        encoder_win: encWin,
        keymap: isMac ? kmMac : kmWin,
        encoder: isMac ? encMac : encWin,
      };
    });
  }, []);

  const handleProfilesFromDevice = useCallback((receivedConfig) => {
    isReceivingDeviceDataRef.current = true;
    const devOsMode = (receivedConfig.os_mode === 'mac' || receivedConfig.os_mode === 'win')
      ? receivedConfig.os_mode
      : (localStorage.getItem(STORAGE_KEYS.OS_MODE) || 'win');

    setOsMode(devOsMode);
    localStorage.setItem(STORAGE_KEYS.OS_MODE, devOsMode);

    if (receivedConfig.profiles && Array.isArray(receivedConfig.profiles)) {
      const isMac = devOsMode === 'mac';
      receivedConfig.profiles = receivedConfig.profiles.map((p, idx) => {
        const curKm = p.keymap || [];
        const kmMac = (p.keymap_mac || (isMac ? curKm : curKm.map(k => translateKeyStrForUi(k, 'mac')))).slice(0, TOTAL_KEYS);
        while (kmMac.length < TOTAL_KEYS) kmMac.push('NO');

        const kmWin = (p.keymap_win || (!isMac ? curKm : curKm.map(k => translateKeyStrForUi(k, 'win')))).slice(0, TOTAL_KEYS);
        while (kmWin.length < TOTAL_KEYS) kmWin.push('NO');

        const curEnc = p.encoder || ['VOL-', 'VOL+', 'MUTE'];
        const encMac = (p.encoder_mac || (isMac ? curEnc : curEnc.map(k => translateKeyStrForUi(k, 'mac')))).slice(0, 3);
        while (encMac.length < 3) encMac.push('NO');

        const encWin = (p.encoder_win || (!isMac ? curEnc : curEnc.map(k => translateKeyStrForUi(k, 'win')))).slice(0, 3);
        while (encWin.length < 3) encWin.push('NO');

        return {
          ...p,
          color: p.color || DEFAULT_PROFILE_COLORS[idx % DEFAULT_PROFILE_COLORS.length],
          keymap_mac: kmMac,
          keymap_win: kmWin,
          encoder_mac: encMac,
          encoder_win: encWin,
          keymap: isMac ? kmMac : kmWin,
          encoder: isMac ? encMac : encWin,
        };
      });
    }

    if (typeof receivedConfig.brightness === 'number') {
      setBrightness(receivedConfig.brightness);
      localStorage.setItem(STORAGE_KEYS.BRIGHTNESS, String(receivedConfig.brightness));
    }

    if (receivedConfig.led_sleep && typeof receivedConfig.led_sleep === 'object') {
      const mode = receivedConfig.led_sleep.mode || 'timeout';
      const sec = Number(receivedConfig.led_sleep.timeout_sec) || 300;
      const lsObj = { mode, timeoutSec: sec };
      ledSleepRef.current = lsObj;
      setLedSleep(lsObj);
      localStorage.setItem(STORAGE_KEYS.LED_SLEEP, JSON.stringify(lsObj));
    }

    const loadedConfig = { ...receivedConfig, model: '3x3_mini' };
    setConfig(loadedConfig);
    setSavedConfig(JSON.parse(JSON.stringify(loadedConfig)));
    let targetActive = 0;
    if (typeof receivedConfig.active_profile === 'number') {
      targetActive = receivedConfig.active_profile;
    } else if (receivedConfig.active_profile !== undefined && !isNaN(parseInt(receivedConfig.active_profile, 10))) {
      targetActive = parseInt(receivedConfig.active_profile, 10);
    }
    const maxIdx = Math.max(0, (receivedConfig.profiles || []).length - 1);
    targetActive = Math.max(0, Math.min(targetActive, maxIdx));
    setActiveProfileIdx(targetActive);
    setSelectedKeyIdx(0);

    // Initial snapshot of hardware config to anchor auto-sync diffing
    const initialSyncedStr = serializeConfigForSync(
      receivedConfig,
      devOsMode,
      typeof receivedConfig.brightness === 'number' ? receivedConfig.brightness : 50,
      receivedConfig.led_sleep && typeof receivedConfig.led_sleep === 'object'
        ? { mode: receivedConfig.led_sleep.mode || 'timeout', timeoutSec: Number(receivedConfig.led_sleep.timeout_sec) || 300 }
        : { mode: 'timeout', timeoutSec: 300 }
    );
    lastSyncedPayloadRef.current = initialSyncedStr;
    hasLoadedInitialConfigRef.current = true;
    setSyncStatus('synced');
    setTimeout(() => {
      isReceivingDeviceDataRef.current = false;
    }, 150);

    showToast(`Connected to device (${devOsMode === 'mac' ? 'macOS ' : 'Windows ⊞'})`);
  }, []);

  const handleOsModeFromDevice = useCallback((mode) => {
    if (mode === 'mac' || mode === 'win') {
      isReceivingDeviceDataRef.current = true;
      setOsMode(mode);
      localStorage.setItem(STORAGE_KEYS.OS_MODE, mode);
      setConfig(prev => {
        const next = {
          ...prev,
          os_mode: mode,
          profiles: switchProfilesOs(prev.profiles, mode),
        };
        lastSyncedPayloadRef.current = serializeConfigForSync(next, mode, brightness, ledSleep);
        return next;
      });
      setSyncStatus('synced');
      setTimeout(() => {
        isReceivingDeviceDataRef.current = false;
      }, 150);
      showToast(`Device OS set to ${mode === 'mac' ? 'macOS ' : 'Windows ⊞'}`);
    }
  }, [switchProfilesOs, brightness, ledSleep]);

  // Live Physical Hardware Telemetry State
  const [pressedKeys, setPressedKeys] = useState<Set<number>>(new Set<number>());
  const [knobRotationDeg, setKnobRotationDeg] = useState(0);
  const [isKnobTwisting, setIsKnobTwisting] = useState(null);
  const [isKnobPressed, setIsKnobPressed] = useState(false);
  const knobTwistTimeoutRef = useRef(null);
  const knobClickTimeoutRef = useRef(null);

  const handleDeviceEvent = useCallback((event) => {
    if (event.type === 'key_press') {
      const idx = event.keyIdx;
      setPressedKeys((prev) => {
        const next = new Set(prev);
        next.add(idx);
        return next;
      });

      const activeEl = document.activeElement;
      const isTyping = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA');
      const isRecording = Boolean(document.querySelector('.record-keystroke-btn.recording, .record-inline-btn.recording, .macro-record-banner.recording'));
      if (!isTyping && !isRecording && idx >= 0 && idx < TOTAL_KEYS) {
        setSelectedKeyIdx(idx);
        setSelectedTarget('key');
      }

      setTimeout(() => {
        setPressedKeys((prev) => {
          if (!prev.has(idx)) return prev;
          const next = new Set(prev);
          next.delete(idx);
          return next;
        });
      }, 200);
    } else if (event.type === 'key_release') {
      const idx = event.keyIdx;
      setPressedKeys((prev) => {
        if (!prev.has(idx)) return prev;
        const next = new Set(prev);
        next.delete(idx);
        return next;
      });
    } else if (event.type === 'knob_turn') {
      const delta = event.direction === 'cw' ? 24 : -24;
      setKnobRotationDeg((prev) => prev + delta);
      setIsKnobTwisting(event.direction);
      if (knobTwistTimeoutRef.current) clearTimeout(knobTwistTimeoutRef.current);
      knobTwistTimeoutRef.current = setTimeout(() => {
        setIsKnobTwisting(null);
      }, 250);
    } else if (event.type === 'knob_click') {
      setIsKnobPressed(true);
      if (knobClickTimeoutRef.current) clearTimeout(knobClickTimeoutRef.current);
      knobClickTimeoutRef.current = setTimeout(() => {
        setIsKnobPressed(false);
      }, 200);
    } else if (event.type === 'profile_switch') {
      setActiveProfileIdx(event.profileIdx);
    } else if (event.type === 'led_sleep') {
      const mode = event.mode || 'timeout';
      const sec = Number(event.timeoutSec) || 300;
      const prev = ledSleepRef.current;
      const hasChanged = !prev || prev.mode !== mode || prev.timeoutSec !== sec;
      const lsObj = { mode, timeoutSec: sec };
      ledSleepRef.current = lsObj;
      setLedSleep(lsObj);
      localStorage.setItem(STORAGE_KEYS.LED_SLEEP, JSON.stringify(lsObj));
      // Only display toast if triggered externally (e.g. physical Mode+Key combo on pad) and actually changed
      if (hasChanged) {
        const modeLabels = {
          timeout: `Idle Timeout (${Math.round(sec / 60)} min)`,
          always_on: 'Always On (Never sleep)',
          always_off: 'Always Off (Wake on change)',
        };
        showToast(`LED Sleep: ${modeLabels[mode] || mode}`);
      }
    } else if (event.type === 'brightness' && typeof event.brightness === 'number') {
      setBrightness(event.brightness);
      localStorage.setItem(STORAGE_KEYS.BRIGHTNESS, String(event.brightness));
      setConfig((prev) => ({ ...prev, brightness: event.brightness }));
    }
  }, []);

  const [isFwModalOpen, setIsFwModalOpen] = useState(false);
  const [isUpdateBannerDismissed, setIsUpdateBannerDismissed] = useState(false);

  const handleDeviceDisconnect = useCallback((isManual = false) => {
    if (isManual) {
      showToast('Disconnected from device');
    } else {
      showToast('Device unplugged (Disconnected)', true);
    }
    setPressedKeys(new Set());
    setIsKnobTwisting(null);
    setIsKnobPressed(false);
    setIsUpdateBannerDismissed(false);
    hasLoadedInitialConfigRef.current = false;
    setSyncStatus('idle');
    lastSyncedPayloadRef.current = null;
    if (autoSyncTimerRef.current) {
      clearTimeout(autoSyncTimerRef.current);
    }
    // Automatically close device-specific modals on disconnect
    setIsFwModalOpen(false);
    setIsRgbModalOpen(false);
  }, []);

  // Web Serial Hook
  const {
    isConnected,
    isSupported,
    logs,
    firmwareDiff,
    isCheckingFirmware,
    connect,
    disconnect,
    syncProfiles,
    saveKeyOnDevice,
    saveEncoderOnDevice,
    saveColorOnDevice,
    saveNameOnDevice,
    commitNvmOnDevice,
    setActiveProfileOnDevice,
    setOsModeOnDevice,
    setBrightnessOnDevice,
    setLedSleepOnDevice,
    clearLogs,
    checkFirmwareStatus,
    flashFirmwareOta,
    softReboot,
    send,
  } = useWebSerial(handleProfilesFromDevice, handleOsModeFromDevice, handleDeviceEvent, handleDeviceDisconnect);

  // Automatically close device-dependent dialogs whenever device is not connected
  useEffect(() => {
    if (!isConnected) {
      setIsFwModalOpen(false);
      setIsRgbModalOpen(false);
    }
  }, [isConnected]);

  const handleChangeOsMode = (mode) => {
    setOsMode(mode);
    localStorage.setItem(STORAGE_KEYS.OS_MODE, mode);
    if (isConnected) {
      setOsModeOnDevice(mode);
    }
    setConfig(prev => ({
      ...prev,
      os_mode: mode,
      profiles: switchProfilesOs(prev.profiles, mode),
    }));
    showToast(`OS Mode set to ${mode === 'mac' ? 'macOS  (CMD shortcuts)' : 'Windows ⊞ (CTRL shortcuts)'}`);
  };

  const handleChangeBrightness = useCallback((newBrightness) => {
    const val = Math.max(10, Math.min(100, Math.round(newBrightness)));
    setBrightness(val);
    localStorage.setItem(STORAGE_KEYS.BRIGHTNESS, String(val));
    setConfig((prev) => {
      const next = { ...prev, brightness: val };
      saveDeviceDraft(next);
      return next;
    });
    if (isConnected) {
      setBrightnessOnDevice(val);
    }
  }, [isConnected, setBrightnessOnDevice]);

  const handleChangeLedSleep = useCallback((newMode, newTimeoutSec) => {
    const updated = {
      mode: newMode || ledSleep.mode,
      timeoutSec: newTimeoutSec !== undefined ? Number(newTimeoutSec) : (ledSleep.timeoutSec || 300),
    };
    ledSleepRef.current = updated;
    setLedSleep(updated);
    localStorage.setItem(STORAGE_KEYS.LED_SLEEP, JSON.stringify(updated));
    if (isConnected) {
      setLedSleepOnDevice(updated.mode, updated.timeoutSec);
    }
    const modeLabels = {
      timeout: `Idle Timeout (${Math.round(updated.timeoutSec / 60)} min)`,
      always_on: 'Always On (Never sleep)',
      always_off: 'Always Off (Wake on change)',
    };
    showToast(`LED Sleep: ${modeLabels[updated.mode] || updated.mode}`);
  }, [isConnected, ledSleep, setLedSleepOnDevice]);

  // Profile CRUD Actions
  const handleSelectProfile = (idx) => {
    setActiveProfileIdx(idx);
    if (isConnected) {
      setActiveProfileOnDevice(idx);
    }
  };

  const handleCycleProfile = () => {
    if (!config.profiles || config.profiles.length === 0) return;
    const nextIdx = (activeProfileIdx + 1) % config.profiles.length;
    handleSelectProfile(nextIdx);
    showToast(`Cycled to ${config.profiles[nextIdx]?.name || ('Profile ' + (nextIdx + 1))}`);
  };

  const handleToggleOsMode = () => {
    const nextMode = osMode === 'mac' ? 'win' : 'mac';
    handleChangeOsMode(nextMode);
  };

  const handleAddProfile = () => {
    if (config.profiles.length >= MAX_PROFILES) {
      showToast(`Maximum ${MAX_PROFILES} profiles reached`, true);
      return;
    }
    const newIdx = config.profiles.length + 1;
    const newColor = DEFAULT_PROFILE_COLORS[(newIdx - 1) % DEFAULT_PROFILE_COLORS.length];
    const emptyKm = new Array(TOTAL_KEYS).fill('NO');
    const emptyEnc = ['VOL-', 'VOL+', 'MUTE'];
    const newProfile = {
      name: `Profile ${newIdx}`,
      color: newColor,
      icon: 'custom',
      encoder_label: 'System Volume',
      encoder: [...emptyEnc],
      encoder_mac: [...emptyEnc],
      encoder_win: [...emptyEnc],
      keymap: [...emptyKm],
      keymap_mac: [...emptyKm],
      keymap_win: [...emptyKm],
      key_labels: Array.from({ length: TOTAL_KEYS }, (_, i) => `Key ${i + 1}`)
    };

    setConfig(prev => ({
      ...prev,
      profiles: [...prev.profiles, newProfile]
    }));
    setActiveProfileIdx(config.profiles.length);
    showToast(`Created Profile ${newIdx}`);
  };

  const handleDuplicateProfile = () => {
    if (config.profiles.length >= MAX_PROFILES) {
      showToast(`Maximum ${MAX_PROFILES} profiles reached`, true);
      return;
    }
    const current = config.profiles[activeProfileIdx];
    const copy = JSON.parse(JSON.stringify(current));
    copy.name = `${copy.name} Copy`.slice(0, 12);

    setConfig(prev => ({
      ...prev,
      profiles: [...prev.profiles, copy]
    }));
    setActiveProfileIdx(config.profiles.length);
    showToast(`Duplicated to ${copy.name}`);
  };

  const handleDeleteProfile = () => {
    if (config.profiles.length <= 1) {
      showToast('At least 1 default profile must remain.', true);
      return;
    }
    const name = config.profiles[activeProfileIdx].name;
    const updated = config.profiles.filter((_, i) => i !== activeProfileIdx);
    setConfig(prev => ({ ...prev, profiles: updated }));
    setActiveProfileIdx(prev => Math.max(0, prev - 1));
    showToast(`Deleted ${name}`);
  };

  const handleUpdateProfileField = (field, value) => {
    setConfig(prev => {
      const nextProfiles = [...prev.profiles];
      nextProfiles[activeProfileIdx] = {
        ...nextProfiles[activeProfileIdx],
        [field]: value
      };
      return { ...prev, profiles: nextProfiles };
    });
  };

  const handleChangeOsColor = (modeKey, hex) => {
    setConfig(prev => ({
      ...prev,
      os_colors: {
        ...(prev.os_colors || DEFAULT_OS_COLORS),
        [modeKey]: hex,
      }
    }));
  };

  const handleResetColors = () => {
    setConfig(prev => ({
      ...prev,
      os_colors: { ...DEFAULT_OS_COLORS },
      brightness: DEFAULT_BRIGHTNESS,
      profiles: prev.profiles.map((p, i) => ({
        ...p,
        color: DEFAULT_PROFILE_COLORS[i % DEFAULT_PROFILE_COLORS.length]
      }))
    }));
    handleChangeBrightness(DEFAULT_BRIGHTNESS);
    showToast('Reset indicator colors & brightness to defaults');
  };

  const handleUpdateEncoder = (newEncoder) => {
    setConfig(prev => {
      const nextProfiles = [...prev.profiles];
      const cur = { ...nextProfiles[activeProfileIdx] };
      const isMac = osMode === 'mac';

      const encMac = [...(cur.encoder_mac || cur.encoder || ['VOL-', 'VOL+', 'MUTE'])];
      const encWin = [...(cur.encoder_win || cur.encoder || ['VOL-', 'VOL+', 'MUTE'])];

      if (isMac) {
        encMac[0] = translateKeyStrForUi(newEncoder[0], 'mac');
        encMac[1] = translateKeyStrForUi(newEncoder[1], 'mac');
        encMac[2] = translateKeyStrForUi(newEncoder[2], 'mac');
        encWin[0] = translateKeyStrForUi(newEncoder[0], 'win');
        encWin[1] = translateKeyStrForUi(newEncoder[1], 'win');
        encWin[2] = translateKeyStrForUi(newEncoder[2], 'win');
      } else {
        encWin[0] = translateKeyStrForUi(newEncoder[0], 'win');
        encWin[1] = translateKeyStrForUi(newEncoder[1], 'win');
        encWin[2] = translateKeyStrForUi(newEncoder[2], 'win');
        encMac[0] = translateKeyStrForUi(newEncoder[0], 'mac');
        encMac[1] = translateKeyStrForUi(newEncoder[1], 'mac');
        encMac[2] = translateKeyStrForUi(newEncoder[2], 'mac');
      }

      cur.encoder = isMac ? encMac : encWin;
      cur.encoder_mac = encMac;
      cur.encoder_win = encWin;
      nextProfiles[activeProfileIdx] = cur;

      return { ...prev, profiles: nextProfiles };
    });
  };

  const handleUpdateKey = (newLabel, newCode) => {
    setConfig(prev => {
      const nextProfiles = [...prev.profiles];
      const cur = { ...nextProfiles[activeProfileIdx] };
      const isMac = osMode === 'mac';

      const nextKeymap = [...(cur.keymap || new Array(TOTAL_KEYS).fill('NO'))];
      const nextLabels = [...(cur.key_labels || new Array(TOTAL_KEYS).fill(''))];
      const nextKeymapMac = [...(cur.keymap_mac || nextKeymap)];
      const nextKeymapWin = [...(cur.keymap_win || nextKeymap)];

      const codeVal = newCode !== undefined ? newCode : 'NO';
      const labelVal = newLabel !== undefined ? newLabel : '';

      const translatedMac = translateKeyStrForUi(codeVal, 'mac');
      const translatedWin = translateKeyStrForUi(codeVal, 'win');

      nextKeymap[selectedKeyIdx] = isMac ? translatedMac : translatedWin;
      nextLabels[selectedKeyIdx] = labelVal;
      nextKeymapMac[selectedKeyIdx] = translatedMac;
      nextKeymapWin[selectedKeyIdx] = translatedWin;

      cur.keymap = nextKeymap;
      cur.key_labels = nextLabels;
      cur.keymap_mac = nextKeymapMac;
      cur.keymap_win = nextKeymapWin;
      nextProfiles[activeProfileIdx] = cur;

      return { ...prev, profiles: nextProfiles };
    });
  };

  // Diff computation between working draft and saved baseline
  const configDiff = computeConfigDiff(config, savedConfig);
  const isDirty = configDiff.hasChanges;

  const handleSaveChanges = async () => {
    if (!isConnected) {
      showToast('Connect device first to save.', true);
      return;
    }
    if (!isDirty) {
      showToast('No unsaved changes to save.');
      return;
    }

    setIsSaving(true);
    try {
      let allGranularOk = true;

      // 1. Send changed keys (~30 bytes each)
      for (const item of configDiff.changedKeys) {
        const resp = await saveKeyOnDevice(item.pIdx, item.kIdx, item.macKey, item.winKey, item.label);
        if (resp && resp.includes('UNKNOWN_CMD')) {
          allGranularOk = false;
          break;
        }
      }

      // 2. Send changed encoders (~35 bytes each)
      if (allGranularOk) {
        for (const item of configDiff.changedEncoders) {
          const resp = await saveEncoderOnDevice(
            item.pIdx,
            item.ccwMac,
            item.cwMac,
            item.prMac,
            item.ccwWin,
            item.cwWin,
            item.prWin,
            item.label
          );
          if (resp && resp.includes('UNKNOWN_CMD')) {
            allGranularOk = false;
            break;
          }
        }
      }

      // 3. Send changed colors (~20 bytes each)
      if (allGranularOk) {
        for (const item of configDiff.changedColors) {
          const resp = await saveColorOnDevice(item.pIdx, item.color);
          if (resp && resp.includes('UNKNOWN_CMD')) {
            allGranularOk = false;
            break;
          }
        }
      }

      // 4. Send changed names (~25 bytes each)
      if (allGranularOk) {
        for (const item of configDiff.changedNames) {
          const resp = await saveNameOnDevice(item.pIdx, item.name);
          if (resp && resp.includes('UNKNOWN_CMD')) {
            allGranularOk = false;
            break;
          }
        }
      }

      // 5. Commit to hardware NVRAM
      if (allGranularOk) {
        const commitResp = await commitNvmOnDevice();
        if (commitResp && commitResp.includes('SAVE_OK')) {
          setSavedConfig(JSON.parse(JSON.stringify(config)));
          showToast('Saved changes to device!');
          setIsSaving(false);
          return;
        }
      }

      // Backward-compatible fallback for legacy firmware without granular commands
      const sanitizedProfiles = sanitizeProfilesForDevice(config.profiles, osMode);
      const payload = {
        model: '3x3_mini',
        version: 1,
        profiles: sanitizedProfiles,
        os_mode: osMode,
        active_profile: activeProfileIdx,
        brightness: brightness,
        led_sleep: {
          mode: ledSleep.mode,
          timeout_sec: ledSleep.timeoutSec,
        },
      };
      const ok = await syncProfiles(payload);
      if (ok) {
        setSavedConfig(JSON.parse(JSON.stringify(config)));
        showToast('Saved changes to device!');
      } else {
        showToast('Failed to save profiles to device.', true);
      }
    } catch (err) {
      console.error('Save error:', err);
      showToast(`Save error: ${err.message}`, true);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDiscardChanges = () => {
    if (!savedConfig) return;
    setConfig(JSON.parse(JSON.stringify(savedConfig)));
    showToast('Discarded unsaved changes');
  };

  const handleExportJson = () => {
    const exportData = {
      ...config,
      model: '3x3_mini',
      profiles: sanitizeProfilesForDevice(config.profiles, osMode),
      os_mode: osMode,
      os_colors: config.os_colors || DEFAULT_OS_COLORS,
      active_profile: activeProfileIdx,
      brightness: brightness,
      led_sleep: {
        mode: ledSleep.mode,
        timeout_sec: ledSleep.timeoutSec,
      },
    };
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(exportData, null, 2));
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute('href', dataStr);
    dlAnchor.setAttribute('download', `${PRODUCT_CONFIG.defaultExportPrefix}_profiles.json`);
    dlAnchor.click();
    showToast(`Downloaded ${PRODUCT_CONFIG.defaultExportPrefix}_profiles.json backup`);
  };

  const handleSaveCurrentSlotToPc = (customName) => {
    const cur = config.profiles[activeProfileIdx];
    if (!cur) return;
    const toSave = {
      ...cur,
      id: generateId(),
      name: (customName || cur.name || `#${activeProfileIdx + 1}`).trim().slice(0, 16),
      os_mode: osMode,
    };
    const saved = savePcProfile(toSave);
    if (saved) {
      setPcLibrary(getPcLibrary());
      showToast(`Saved "${saved.name}" to Local Library!`);
    }
  };

  const handleSaveAllSlotsToPc = () => {
    const profiles = config.profiles || [];
    let count = 0;
    profiles.forEach((p, idx) => {
      savePcProfile({
        ...p,
        id: generateId(),
        name: `${p.name || 'Profile'} #${idx + 1}`.slice(0, 16),
        os_mode: osMode,
      });
      count++;
    });
    setPcLibrary(getPcLibrary());
    showToast(`Saved all ${count} profiles to Local Library!`);
  };

  const handleLoadProfileToSlot = (pcProfile, targetSlotIdx) => {
    const safeSlot = Math.max(0, Math.min(targetSlotIdx, MAX_PROFILES - 1));

    setConfig((prev) => {
      const next = [...prev.profiles];
      const emptyKm = new Array(TOTAL_KEYS).fill('NO');
      const emptyEnc = ['VOL-', 'VOL+', 'MUTE'];
      while (next.length <= safeSlot) {
        next.push({
          name: `Profile ${next.length + 1}`,
          color: DEFAULT_PROFILE_COLORS[next.length % DEFAULT_PROFILE_COLORS.length],
          icon: 'work',
          encoder_label: 'System Volume',
          encoder: [...emptyEnc],
          encoder_mac: [...emptyEnc],
          encoder_win: [...emptyEnc],
          keymap: [...emptyKm],
          keymap_mac: [...emptyKm],
          keymap_win: [...emptyKm],
          key_labels: Array.from({ length: TOTAL_KEYS }, (_, i) => `Key ${i + 1}`),
        });
      }

      const isMac = osMode === 'mac';
      const rawKeymap = pcProfile.keymap || [];
      const keymapMac = (pcProfile.keymap_mac || rawKeymap.map(k => translateKeyStrForUi(k, 'mac'))).slice(0, TOTAL_KEYS);
      while (keymapMac.length < TOTAL_KEYS) keymapMac.push('NO');

      const keymapWin = (pcProfile.keymap_win || rawKeymap.map(k => translateKeyStrForUi(k, 'win'))).slice(0, TOTAL_KEYS);
      while (keymapWin.length < TOTAL_KEYS) keymapWin.push('NO');

      const rawLabels = pcProfile.key_labels || [];
      const cleanLabels = [...rawLabels];
      while (cleanLabels.length < TOTAL_KEYS) cleanLabels.push(`Key ${cleanLabels.length + 1}`);

      const curEnc = pcProfile.encoder || ['VOL-', 'VOL+', 'MUTE'];
      const encoderMac = (pcProfile.encoder_mac || curEnc.map(k => translateKeyStrForUi(k, 'mac'))).slice(0, 3);
      while (encoderMac.length < 3) encoderMac.push('NO');

      const encoderWin = (pcProfile.encoder_win || curEnc.map(k => translateKeyStrForUi(k, 'win'))).slice(0, 3);
      while (encoderWin.length < 3) encoderWin.push('NO');

      next[safeSlot] = {
        name: (pcProfile.name || `Profile ${safeSlot + 1}`).slice(0, 12),
        color: pcProfile.color || DEFAULT_PROFILE_COLORS[safeSlot % DEFAULT_PROFILE_COLORS.length],
        icon: pcProfile.icon || 'custom',
        encoder_label: pcProfile.encoder_label || 'System Volume',
        encoder_mac: encoderMac,
        encoder_win: encoderWin,
        keymap_mac: keymapMac,
        keymap_win: keymapWin,
        encoder: isMac ? encoderMac : encoderWin,
        keymap: isMac ? keymapMac : keymapWin,
        key_labels: cleanLabels.slice(0, TOTAL_KEYS),
      };

      return { ...prev, profiles: next };
    });

    setActiveProfileIdx(safeSlot);
    setViewMode('device');
    showToast(`Loaded "${pcProfile.name}" into #${safeSlot + 1}!`);
  };

  const handleSaveAiProfileToPc = (aiProfile) => {
    if (!aiProfile) return;
    const toSave = {
      ...aiProfile,
      id: generateId(),
      os_mode: osMode,
    };
    const saved = savePcProfile(toSave);
    if (saved) {
      setPcLibrary(getPcLibrary());
      showToast(`Saved AI preset "${saved.name}" to Local Library!`);
    }
  };

  const handleDeletePcProfile = (id) => {
    if (deletePcProfile(id)) {
      setPcLibrary(getPcLibrary());
      showToast('Deleted preset from Local Library');
    }
  };

  const handleDuplicatePcProfile = (id) => {
    const dup = duplicatePcProfile(id);
    if (dup) {
      setPcLibrary(getPcLibrary());
      showToast(`Duplicated to "${dup.name}"`);
    }
  };

  const handleExportLibraryJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(pcLibrary, null, 2));
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute('href', dataStr);
    dlAnchor.setAttribute('download', `${PRODUCT_CONFIG.defaultExportPrefix}_library.json`);
    dlAnchor.click();
    showToast('Downloaded Local Library backup');
  };

  const handleImportLibraryJson = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        const list = Array.isArray(parsed) ? parsed : (parsed.profiles ? parsed.profiles : [parsed]);
        let importedCount = 0;
        list.forEach((item) => {
          if (item && item.keymap) {
            savePcProfile({
              ...item,
              id: generateId(),
              name: item.name || 'Imported Preset',
            });
            importedCount++;
          }
        });
        setPcLibrary(getPcLibrary());
        showToast(`Imported ${importedCount} presets into Local Library!`);
      } catch (err) {
        showToast(`JSON Import Error: ${err.message}`, true);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleImportJson = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.profiles && Array.isArray(parsed.profiles)) {
          parsed.profiles = parsed.profiles.slice(0, MAX_PROFILES);
          if (parsed.os_mode === 'mac' || parsed.os_mode === 'win') {
            setOsMode(parsed.os_mode);
            localStorage.setItem(STORAGE_KEYS.OS_MODE, parsed.os_mode);
          }
          setConfig({ ...parsed, model: '3x3_mini' });
          if (typeof parsed.active_profile === 'number') {
            setActiveProfileIdx(Math.max(0, Math.min(parsed.active_profile, parsed.profiles.length - 1)));
          } else {
            setActiveProfileIdx(0);
          }
          setSelectedKeyIdx(0);
          showToast(`Imported ${parsed.profiles.length} profiles from JSON!`);
        } else {
          showToast('Invalid JSON: missing profiles array', true);
        }
      } catch (err) {
        showToast(`JSON parse error: ${err.message}`, true);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const currentProfile = config.profiles[activeProfileIdx] || {};
  const currentKeyLabel =
    currentProfile.key_labels && currentProfile.key_labels[selectedKeyIdx] !== undefined
      ? currentProfile.key_labels[selectedKeyIdx]
      : '';
  const currentKeyCode =
    currentProfile.keymap && currentProfile.keymap[selectedKeyIdx] !== undefined
      ? currentProfile.keymap[selectedKeyIdx]
      : '';

  const handleSelectKey = (idx) => {
    setSelectedKeyIdx(idx);
    setSelectedTarget('key');
  };

  const handleSelectKnob = () => {
    setSelectedTarget('knob');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Header
        viewMode={viewMode}
        onChangeViewMode={handleViewModeChange}
        pcLibraryCount={pcLibrary.length}
        deviceSlotCount={config.profiles.length}
        maxDeviceSlots={MAX_PROFILES}
        isConnected={isConnected}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main className="workbench-container" style={{ flex: 1 }}>
        {viewMode === 'build' ? (
          <React.Suspense
            fallback={
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '440px', gap: '12px' }}>
                <Loader2 size={32} className="spin" style={{ color: '#10b981' }} />
                <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Loading Hardware Build Guide...</span>
              </div>
            }
          >
            <BuildGuideView
              onBackToStudio={() => handleViewModeChange('device')}
              onOpen3DViewer={() => handleViewModeChange('case')}
              onOpenFirmwareModal={() => setIsFwModalOpen(true)}
            />
          </React.Suspense>
        ) : viewMode === 'case' ? (
          <React.Suspense
            fallback={
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '440px', gap: '12px' }}>
                <Loader2 size={32} className="spin" style={{ color: 'var(--accent)' }} />
                <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Loading 3D Hardware Viewport...</span>
              </div>
            }
          >
            <CaseGuideView
              onBackToStudio={() => handleViewModeChange('device')}
              onOpenBuildGuide={() => handleViewModeChange('build')}
              initialTab={caseInitialTab}
            />
          </React.Suspense>
        ) : viewMode === 'pc_library' ? (
          <PcLibraryView
            pcLibrary={pcLibrary}
            activeDeviceProfile={currentProfile}
            activeSlotIdx={activeProfileIdx}
            onSaveCurrentSlotToPc={handleSaveCurrentSlotToPc}
            onSaveAllSlotsToPc={handleSaveAllSlotsToPc}
            onLoadProfileToSlot={handleLoadProfileToSlot}
            onDeletePcProfile={handleDeletePcProfile}
            onDuplicatePcProfile={handleDuplicatePcProfile}
            onImportLibrary={handleImportLibraryJson}
            onExportLibrary={handleExportLibraryJson}
            onOpenAiModal={() => setIsAiModalOpen(true)}
            isConnected={isConnected}
          />
        ) : !isConnected ? (
          <DeviceConnectHero
            onConnect={connect}
            isSupported={isSupported}
            onSwitchToLibrary={() => handleViewModeChange('pc_library')}
            onSwitchToGuide={() => handleViewModeChange('case')}
            onSwitchToBuild={() => handleViewModeChange('build')}
          />
        ) : (
          <>
            {firmwareDiff?.status === 'update_available' && !isUpdateBannerDismissed && (
              <div className="fw-update-banner" role="status">
                <div className="fw-update-banner-text">
                  <Cpu size={16} />
                  <span>
                    <strong>Firmware Update Available (v{firmwareDiff.webVersion}):</strong>{' '}
                    Your device is currently on v{firmwareDiff.deviceVersion}. Your profiles stay untouched.
                  </span>
                </div>
                <div className="fw-update-banner-actions">
                  <button type="button" className="ghost" onClick={() => setIsUpdateBannerDismissed(true)}>
                    Later
                  </button>
                  <button type="button" className="primary" onClick={() => setIsFwModalOpen(true)}>
                    Review &amp; Update
                  </button>
                </div>
              </div>
            )}

            <DeviceToolbar
              osMode={osMode}
              onChangeOsMode={handleChangeOsMode}
              firmwareDiff={firmwareDiff}
              isCheckingFirmware={isCheckingFirmware}
              onOpenFirmwareModal={() => setIsFwModalOpen(true)}
              onDisconnect={() => disconnect(true)}
              onOpenAiModal={() => setIsAiModalOpen(true)}
              onOpenRgbModal={() => setIsRgbModalOpen(true)}
              onSaveCurrentSlotToPc={() => handleSaveCurrentSlotToPc(currentProfile.name)}
            />

            <ProfileTabs
              profiles={config.profiles}
              activeIdx={activeProfileIdx}
              onSelectProfile={handleSelectProfile}
              onAddProfile={handleAddProfile}
              onDuplicateProfile={handleDuplicateProfile}
              onDeleteProfile={handleDeleteProfile}
              onUpdateProfileField={handleUpdateProfileField}
            />

            <div className="studio-grid">
            {/* Left Column: Physical 3x3 Mini Enclosure */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <PhysicalDevice3x3
                profile={currentProfile}
                activeProfileIdx={activeProfileIdx}
                totalProfiles={config.profiles.length}
                selectedKeyIdx={selectedKeyIdx}
                onSelectKey={handleSelectKey}
                onSelectKnob={handleSelectKnob}
                onTurnKnobCcw={handleSelectKnob}
                onTurnKnobCw={handleSelectKnob}
                onClickKnob={() => setSelectedTarget('knob')}
                isKnobSelected={selectedTarget === 'knob'}
                osMode={osMode}
                osColors={config.os_colors || DEFAULT_OS_COLORS}
                isConnected={isConnected}
                onConnect={connect}
                pressedKeys={pressedKeys}
                knobRotationDeg={knobRotationDeg}
                isKnobTwisting={isKnobTwisting}
                isKnobPressed={isKnobPressed}
                onCycleProfile={handleCycleProfile}
                onToggleOsMode={handleToggleOsMode}
                onChangeOsColor={handleChangeOsColor}
                onChangeProfileColor={(c) => handleUpdateProfileField('color', c)}
              />
              <DeviceShortcutsCard />
            </div>

            {/* Right Column: Studio Inspector */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="inspector-tab-row">
                <button
                  type="button"
                  className={`inspector-tab-btn ${selectedTarget === 'key' ? 'active' : ''}`}
                  onClick={() => setSelectedTarget('key')}
                >
                  <Sliders size={14} />
                  <span>Key #{selectedKeyIdx + 1}</span>
                </button>
                <button
                  type="button"
                  className={`inspector-tab-btn ${selectedTarget === 'knob' ? 'active' : ''}`}
                  onClick={() => setSelectedTarget('knob')}
                >
                  <RotateCw size={14} />
                  <span>Rotary Knob</span>
                </button>
                <button
                  type="button"
                  className={`inspector-tab-btn ${selectedTarget === 'rgb' ? 'active' : ''}`}
                  onClick={() => setSelectedTarget('rgb')}
                >
                  <Lightbulb size={14} />
                  <span>Indicator Lights</span>
                </button>
              </div>

              {selectedTarget === 'key' ? (
                <KeyEditor
                  key={`${activeProfileIdx}-${selectedKeyIdx}`}
                  selectedKeyIdx={selectedKeyIdx}
                  currentLabel={currentKeyLabel}
                  currentCode={currentKeyCode}
                  onChangeKey={handleUpdateKey}
                  osMode={osMode}
                />
              ) : selectedTarget === 'knob' ? (
                <EncoderControls
                  encoder={currentProfile.encoder}
                  encoderLabel={currentProfile.encoder_label}
                  onChangeEncoder={handleUpdateEncoder}
                  onChangeLabel={(lbl) => handleUpdateProfileField('encoder_label', lbl)}
                  osMode={osMode}
                />
              ) : (
                <div className="studio-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Lightbulb size={18} color="var(--accent)" />
                      <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700 }}>Indicator Lights Settings</h3>
                    </div>
                    <button
                      type="button"
                      className="primary"
                      onClick={() => setIsRgbModalOpen(true)}
                      style={{ fontSize: '0.78rem', padding: '5px 10px' }}
                    >
                      Palette Dialog
                    </button>
                  </div>

                  <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.4 }}>
                    The device indicates active states through two small lights directly under the Mode button:
                  </p>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                    {/* OS Indicator */}
                    <div className="studio-card" style={{ padding: '14px', background: 'var(--bg-subtle)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                        <div
                          style={{
                            width: '14px',
                            height: '14px',
                            borderRadius: '50%',
                            backgroundColor: osMode === 'mac' ? (config.os_colors?.mac || '#FFFFFF') : (config.os_colors?.win || '#0078D4'),
                            boxShadow: `0 0 8px ${osMode === 'mac' ? (config.os_colors?.mac || '#FFFFFF') : (config.os_colors?.win || '#0078D4')}`,
                            border: '1px solid var(--border-color)',
                          }}
                        />
                        <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>OS Indicator</span>
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
                        Active: <strong>{osMode === 'mac' ? ' macOS' : '⊞ Windows'}</strong>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                        <input
                          type="color"
                          aria-label={`${osMode === 'mac' ? 'macOS' : 'Windows'} indicator color`}
                          value={
                            /^#[0-9A-Fa-f]{6}$/.test(osMode === 'mac' ? (config.os_colors?.mac || '#FFFFFF') : (config.os_colors?.win || '#0078D4'))
                              ? (osMode === 'mac' ? (config.os_colors?.mac || '#FFFFFF') : (config.os_colors?.win || '#0078D4'))
                              : (osMode === 'mac' ? '#FFFFFF' : '#0078D4')
                          }
                          onChange={(e) => handleChangeOsColor(osMode, e.target.value.toUpperCase())}
                          style={{ width: '28px', height: '28px', padding: '1px', borderRadius: '4px', cursor: 'pointer' }}
                        />
                        <span style={{ fontSize: '0.74rem', fontFamily: 'var(--font-mono)' }}>
                          {osMode === 'mac' ? (config.os_colors?.mac || '#FFFFFF') : (config.os_colors?.win || '#0078D4')}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="ghost"
                        onClick={handleToggleOsMode}
                        style={{ fontSize: '0.76rem', padding: '4px 8px', width: '100%', justifyContent: 'center' }}
                      >
                        Toggle OS Mode (Combo Test)
                      </button>
                    </div>

                    {/* Profile Indicator */}
                    <div className="studio-card" style={{ padding: '14px', background: 'var(--bg-subtle)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                        <div
                          style={{
                            width: '14px',
                            height: '14px',
                            borderRadius: '50%',
                            backgroundColor: currentProfile.color || '#FF3366',
                            boxShadow: `0 0 8px ${currentProfile.color || '#FF3366'}`,
                          }}
                        />
                        <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>Profile Indicator</span>
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
                        Color: <strong>{currentProfile.color || '#FF3366'}</strong>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <input
                          type="color"
                          value={currentProfile.color || '#FF3366'}
                          onChange={(e) => handleUpdateProfileField('color', e.target.value)}
                          style={{ width: '28px', height: '28px', padding: '1px', borderRadius: '4px', cursor: 'pointer' }}
                        />
                        <span style={{ fontSize: '0.74rem', fontFamily: 'var(--font-mono)' }}>{currentProfile.color || '#FF3366'}</span>
                      </div>
                    </div>

                    {/* Indicator LED Brightness Control */}
                    <div className="brightness-card" style={{ gridColumn: 'span 2' }}>
                      <div className="brightness-header">
                        <div className="brightness-title-row">
                          <Sun size={15} style={{ color: 'var(--accent)' }} />
                          <label htmlFor="workbench-brightness-slider" style={{ fontSize: '0.82rem', fontWeight: 700, margin: 0, cursor: 'pointer' }}>
                            LED Brightness
                          </label>
                        </div>
                        <span className="brightness-pill">{brightness}%</span>
                      </div>

                      <div className="brightness-slider-wrap">
                        <input
                          id="workbench-brightness-slider"
                          type="range"
                          className="brightness-slider"
                          min="10"
                          max="100"
                          step="5"
                          value={brightness}
                          aria-label="Indicator LED Brightness"
                          aria-valuetext={`${brightness}%`}
                          onChange={(e) => handleChangeBrightness(Number(e.target.value))}
                        />
                      </div>

                      <div className="brightness-presets">
                        {[10, 25, 50, 75, 100].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            className={`brightness-preset-btn ${brightness === preset ? 'active' : ''}`}
                            onClick={() => handleChangeBrightness(preset)}
                          >
                            {preset}%
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* LED Sleep & Power Saving Card */}
                    <div className="brightness-card" style={{ gridColumn: 'span 2' }}>
                      <div className="brightness-header">
                        <div className="brightness-title-row">
                          <Moon size={15} style={{ color: 'var(--accent)' }} />
                          <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                            LED Sleep &amp; Power Saving
                          </span>
                        </div>
                        <span className="brightness-pill">
                          {ledSleep.mode === 'timeout'
                            ? `${Math.round(ledSleep.timeoutSec / 60)}m Timeout`
                            : ledSleep.mode === 'always_on'
                            ? 'Always On'
                            : 'Always Off'}
                        </span>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', marginTop: '4px', marginBottom: '8px' }}>
                        {[
                          { id: 'timeout', label: '⏱ Idle Timeout' },
                          { id: 'always_on', label: '☀️ Always On' },
                          { id: 'always_off', label: '🌙 Always Off' },
                        ].map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            className={`brightness-preset-btn ${ledSleep.mode === m.id ? 'active' : ''}`}
                            onClick={() => handleChangeLedSleep(m.id, ledSleep.timeoutSec || 300)}
                            style={{ padding: '6px 4px', fontSize: '0.74rem' }}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>

                      {ledSleep.mode === 'timeout' && (
                        <div className="brightness-presets" style={{ marginTop: '4px' }}>
                          {[
                            { label: '1m', sec: 60 },
                            { label: '2m', sec: 120 },
                            { label: '5m', sec: 300 },
                            { label: '10m', sec: 600 },
                            { label: '15m', sec: 900 },
                            { label: '30m', sec: 1800 },
                          ].map((p) => (
                            <button
                              key={p.sec}
                              type="button"
                              className={`brightness-preset-btn ${ledSleep.timeoutSec === p.sec ? 'active' : ''}`}
                              onClick={() => handleChangeLedSleep('timeout', p.sec)}
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Offline File Backup Card */}
              <div className="studio-card" style={{ padding: '14px 18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>File Backup &amp; Migration</span>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <label>
                      <input type="file" accept=".json" onChange={handleImportJson} style={{ display: 'none' }} />
                      <span role="button" className="ghost" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '5px 10px', fontSize: '0.78rem', border: '1px solid var(--border-color)', borderRadius: '6px', cursor: 'pointer' }}>
                        <FileUpload size={13} />
                        Import
                      </span>
                    </label>
                    <button className="ghost" onClick={handleExportJson} style={{ fontSize: '0.78rem', padding: '5px 10px' }}>
                      <Download size={13} />
                      Export
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          </>
        )}

        {isConnected && (
          <SerialConsole
            logs={logs}
            onClear={clearLogs}
            onSendCommand={send}
            isConnected={isConnected}
          />
        )}
      </main>

      <footer className="app-footer">
        <div className="app-footer-inner">
          <span className="app-footer-brand">
            <strong>{PRODUCT_CONFIG.title}</strong> · Open-Source 3×3 Macro Pad
          </span>
          <div className="app-footer-links">
            <a
              href={PRODUCT_CONFIG.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="app-footer-link"
            >
              <span>GitHub</span>
              <ExternalLink size={12} />
            </a>
            <span className="app-footer-sep" aria-hidden="true">·</span>
            <a
              href={PRODUCT_CONFIG.supportUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="app-footer-link app-footer-support"
            >
              <Heart size={13} />
              <span>Support via Razorpay</span>
            </a>
          </div>
        </div>
      </footer>

      <RgbSettingsModal
        isOpen={isRgbModalOpen}
        onClose={() => setIsRgbModalOpen(false)}
        isConnected={isConnected}
        activeProfileName={currentProfile.name || `Profile ${activeProfileIdx + 1}`}
        activeProfileColor={currentProfile.color || DEFAULT_PROFILE_COLORS[activeProfileIdx % DEFAULT_PROFILE_COLORS.length]}
        onChangeProfileColor={(c) => handleUpdateProfileField('color', c)}
        osMode={osMode}
        osColors={config.os_colors || DEFAULT_OS_COLORS}
        onChangeOsColor={handleChangeOsColor}
        brightness={brightness}
        onChangeBrightness={handleChangeBrightness}
        onResetColors={handleResetColors}
        ledSleep={ledSleep}
        onChangeLedSleep={handleChangeLedSleep}
      />

      <FirmwareUpdateModal
        isOpen={isFwModalOpen}
        onClose={() => setIsFwModalOpen(false)}
        isConnected={isConnected}
        firmwareDiff={firmwareDiff}
        isCheckingFirmware={isCheckingFirmware}
        onCheckFirmware={checkFirmwareStatus}
        onInstallOta={flashFirmwareOta}
        onReconnect={connect}
        onSoftReboot={softReboot}
      />

      <AiProfileModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        activeSlotIdx={activeProfileIdx}
        osMode={osMode}
        onApplyToSlot={handleLoadProfileToSlot}
        onSaveToLibrary={handleSaveAiProfileToPc}
      />

      {/* Floating Unsaved Changes Action Dock */}
      {isDirty && (
        <div className="floating-save-dock" role="region" aria-label="Unsaved changes">
          <div className="floating-save-dock-info">
            <span className="floating-save-dock-dot" />
            <span className="floating-save-dock-text">
              {configDiff.count === 1 ? '1 unsaved change' : `${configDiff.count} unsaved changes`}
            </span>
          </div>
          <div className="floating-save-dock-actions">
            <button
              type="button"
              className="floating-save-dock-btn ghost"
              onClick={handleDiscardChanges}
              disabled={isSaving}
              title="Discard all unsaved edits and restore device configuration"
            >
              <Undo2 size={14} />
              <span>Discard Changes</span>
            </button>
            <button
              type="button"
              className="floating-save-dock-btn primary"
              onClick={handleSaveChanges}
              disabled={isSaving}
              title={isConnected ? 'Save changes to device' : 'Connect device to save'}
            >
              {isSaving ? (
                <>
                  <Loader2 size={14} className="spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Check size={14} />
                  <span>Save to Device</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          backgroundColor: toast.isError ? 'var(--danger)' : 'var(--success)',
          color: '#ffffff',
          padding: '12px 18px',
          borderRadius: '8px',
          fontWeight: 600,
          fontSize: '0.88rem',
          boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          zIndex: 9999,
        }}>
          {toast.isError ? <AlertCircle size={16} /> : <CheckCircle size={16} />}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
