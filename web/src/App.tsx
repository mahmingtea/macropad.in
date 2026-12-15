import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Header } from './components/Header';
import { ProfileTabs } from './components/ProfileTabs';
import { DeviceToolbar } from './components/DeviceToolbar';
import { DeviceConnectHero } from './components/DeviceConnectHero';
import { PhysicalDevice3x3 } from './components/PhysicalDevice3x3';
import { DeviceShortcutsCard } from './components/DeviceShortcutsCard';
import { StudioInspector } from './components/StudioInspector';
import { FirmwareUpdateBanner } from './components/FirmwareUpdateBanner';
import { FloatingSaveDock } from './components/FloatingSaveDock';
import { AppFooter } from './components/AppFooter';
import { ToastBanner } from './components/ToastBanner';
import { RgbSettingsModal } from './components/RgbSettingsModal';
import { SerialConsole } from './components/SerialConsole';
import { FirmwareUpdateModal } from './components/FirmwareUpdateModal';
import { AiProfileModal } from './components/AiProfileModal';
import { useWebSerial } from './hooks/useWebSerial';
import { useTheme } from './hooks/useTheme';
import { useToast } from './hooks/useToast';
import { useHashRoute } from './hooks/useHashRoute';
import { useHardwareTelemetry } from './hooks/useHardwareTelemetry';

const CaseGuideView = React.lazy(() => import('./components/CaseGuideView'));
const BuildGuideView = React.lazy(() => import('./components/BuildGuideView'));
import { PRODUCT_CONFIG } from './config/product';
import {
  getDeviceDraft,
  saveDeviceDraft,
  createDefaultConfig,
  STORAGE_KEYS,
  DEFAULT_PROFILE_COLORS,
  DEFAULT_OS_COLORS,
  DEFAULT_BRIGHTNESS,
} from './utils/storage';
import { translateKeyStrForUi } from './utils/keyTranslation';
import {
  MAX_PROFILES,
  TOTAL_KEYS,
  createBlankProfile,
  normalizeProfileForOs,
  sanitizeProfilesForDevice,
  serializeConfigForSync,
  computeConfigDiff,
  formatLedSleepLabel,
  downloadJsonFile,
  readJsonFile,
} from './utils/profileUtils';
import { saveChangesToHardware } from './utils/deviceSync';
import type {
  DeviceConfig,
  DeviceProfile,
  LedSleepConfig,
  OsMode,
  ProfileFieldKey,
} from './types/macropad';
import { Loader2 } from 'lucide-react';

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const { toast, showToast } = useToast();
  const { viewMode, setViewMode, caseInitialTab, handleViewModeChange } = useHashRoute();

  // Profile Configuration State
  const [osMode, setOsMode] = useState<'mac' | 'win'>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.OS_MODE);
    return saved === 'mac' ? 'mac' : 'win';
  });

  const [config, setConfig] = useState<DeviceConfig>(() => {
    const draft = getDeviceDraft();
    if (draft && draft.profiles && Array.isArray(draft.profiles) && draft.profiles.length > 0) {
      return draft;
    }
    const initialOs = localStorage.getItem(STORAGE_KEYS.OS_MODE) || 'win';
    return createDefaultConfig(initialOs);
  });

  // Saved baseline on device (used to compute diffs & enable discard/save)
  const [savedConfig, setSavedConfig] = useState<DeviceConfig>(() => config);
  const [isSaving, setIsSaving] = useState(false);

  const [brightness, setBrightness] = useState<number>(() => {
    const draft = getDeviceDraft();
    if (draft && typeof draft.brightness === 'number') {
      return draft.brightness;
    }
    const saved = localStorage.getItem(STORAGE_KEYS.BRIGHTNESS);
    return saved ? parseInt(saved, 10) : DEFAULT_BRIGHTNESS;
  });

  // Indicator LED Sleep State (Default: 5 min / 300s idle timeout)
  const [ledSleep, setLedSleep] = useState<LedSleepConfig>(() => {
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

  const [activeProfileIdx, setActiveProfileIdx] = useState(0);
  const [selectedKeyIdx, setSelectedKeyIdx] = useState(0);
  const [selectedTarget, setSelectedTarget] = useState<'key' | 'knob' | 'rgb'>('key');

  // Auto-Sync to Hardware State (Hybrid Model: 800ms debounce)
  const [, setSyncStatus] = useState('idle'); // 'idle' | 'pending' | 'syncing' | 'synced' | 'error'
  const lastSyncedPayloadRef = useRef<string | null>(null);
  const autoSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isReceivingDeviceDataRef = useRef(false);
  const hasLoadedInitialConfigRef = useRef(false);
  const ledSleepRef = useRef<LedSleepConfig>(ledSleep);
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

  // Callback when profiles are received over USB Serial
  useEffect(() => {
    document.title = PRODUCT_CONFIG.pageTitle;
  }, []);

  const switchProfilesOs = useCallback((profiles: DeviceProfile[] | undefined, targetMode: OsMode) => {
    return (profiles || []).map((p, idx) => normalizeProfileForOs(p, targetMode, idx));
  }, []);

  const handleProfilesFromDevice = useCallback((receivedConfig: DeviceConfig) => {
    isReceivingDeviceDataRef.current = true;
    const savedOs = localStorage.getItem(STORAGE_KEYS.OS_MODE);
    const devOsMode: OsMode =
      receivedConfig.os_mode === 'mac' || receivedConfig.os_mode === 'win'
        ? receivedConfig.os_mode
        : savedOs === 'mac'
          ? 'mac'
          : 'win';

    setOsMode(devOsMode);
    localStorage.setItem(STORAGE_KEYS.OS_MODE, devOsMode);

    if (receivedConfig.profiles && Array.isArray(receivedConfig.profiles)) {
      receivedConfig.profiles = receivedConfig.profiles.map((p: DeviceProfile, idx: number) =>
        normalizeProfileForOs(p, devOsMode, idx)
      );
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
    } else if (receivedConfig.active_profile !== undefined && !isNaN(parseInt(String(receivedConfig.active_profile), 10))) {
      targetActive = parseInt(String(receivedConfig.active_profile), 10);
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

  const handleOsModeFromDevice = useCallback((mode: string) => {
    if (mode === 'mac' || mode === 'win') {
      isReceivingDeviceDataRef.current = true;
      setOsMode(mode);
      localStorage.setItem(STORAGE_KEYS.OS_MODE, mode);
      setConfig((prev) => {
        const next: DeviceConfig = {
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

  const handleBrightnessTelemetry = useCallback((nextVal: number) => {
    setBrightness(nextVal);
    localStorage.setItem(STORAGE_KEYS.BRIGHTNESS, String(nextVal));
    setConfig((prev) => ({ ...prev, brightness: nextVal }));
  }, []);

  const handleSelectTelemetryKey = useCallback((keyIdx: number) => {
    setSelectedKeyIdx(keyIdx);
    setSelectedTarget('key');
  }, []);

  const {
    pressedKeys,
    knobRotationDeg,
    isKnobTwisting,
    isKnobPressed,
    resetTelemetry,
    handleDeviceEvent,
  } = useHardwareTelemetry({
    ledSleepRef,
    onProfileSwitch: setActiveProfileIdx,
    onSelectKey: handleSelectTelemetryKey,
    onLedSleepUpdate: setLedSleep,
    onBrightnessUpdate: handleBrightnessTelemetry,
    showToast,
  });

  const [isFwModalOpen, setIsFwModalOpen] = useState(false);
  const [isUpdateBannerDismissed, setIsUpdateBannerDismissed] = useState(false);

  const handleDeviceDisconnect = useCallback((isManual = false) => {
    if (isManual) {
      showToast('Disconnected from device');
    } else {
      showToast('Device unplugged (Disconnected)', true);
    }
    resetTelemetry();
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
  }, [resetTelemetry, showToast]);

  // Web Serial Hook
  const {
    isConnected,
    isSupported,
    connectionError,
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

  const handleChangeOsMode = (mode: OsMode) => {
    setOsMode(mode);
    localStorage.setItem(STORAGE_KEYS.OS_MODE, mode);
    if (isConnected) {
      setOsModeOnDevice(mode);
    }
    setConfig((prev) => ({
      ...prev,
      os_mode: mode,
      profiles: switchProfilesOs(prev.profiles, mode),
    }));
    showToast(`OS Mode set to ${mode === 'mac' ? 'macOS  (CMD shortcuts)' : 'Windows ⊞ (CTRL shortcuts)'}`);
  };

  const handleChangeBrightness = useCallback((newBrightness: number) => {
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

  const handleChangeLedSleep = useCallback((newMode: string, newTimeoutSec?: number) => {
    const updated: LedSleepConfig = {
      mode: newMode || ledSleep.mode,
      timeoutSec: newTimeoutSec !== undefined ? Number(newTimeoutSec) : (ledSleep.timeoutSec || 300),
    };
    ledSleepRef.current = updated;
    setLedSleep(updated);
    localStorage.setItem(STORAGE_KEYS.LED_SLEEP, JSON.stringify(updated));
    if (isConnected) {
      setLedSleepOnDevice(updated.mode, updated.timeoutSec);
    }
    showToast(`LED Sleep: ${formatLedSleepLabel(updated.mode, updated.timeoutSec)}`);
  }, [isConnected, ledSleep, setLedSleepOnDevice, showToast]);

  // Profile CRUD Actions
  const handleSelectProfile = (idx: number) => {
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
    const newProfile = createBlankProfile(config.profiles.length);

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
    setConfig((prev) => ({ ...prev, profiles: updated }));
    setActiveProfileIdx((prev) => Math.max(0, prev - 1));
    showToast(`Deleted ${name}`);
  };

  const handleUpdateProfileField = (field: ProfileFieldKey, value: string) => {
    setConfig((prev) => {
      const nextProfiles = [...prev.profiles];
      nextProfiles[activeProfileIdx] = {
        ...nextProfiles[activeProfileIdx],
        [field]: value,
      };
      return { ...prev, profiles: nextProfiles };
    });
  };

  const handleChangeOsColor = (modeKey: OsMode, hex: string) => {
    setConfig((prev) => ({
      ...prev,
      os_colors: {
        ...(prev.os_colors || DEFAULT_OS_COLORS),
        [modeKey]: hex,
      },
    }));
  };

  const handleResetColors = () => {
    setConfig((prev) => ({
      ...prev,
      os_colors: { ...DEFAULT_OS_COLORS },
      brightness: DEFAULT_BRIGHTNESS,
      profiles: prev.profiles.map((p, i) => ({
        ...p,
        color: DEFAULT_PROFILE_COLORS[i % DEFAULT_PROFILE_COLORS.length],
      })),
    }));
    handleChangeBrightness(DEFAULT_BRIGHTNESS);
    showToast('Reset indicator colors & brightness to defaults');
  };

  const handleUpdateEncoder = (newEncoder: string[]) => {
    setConfig((prev) => {
      const nextProfiles = [...prev.profiles];
      const cur = { ...nextProfiles[activeProfileIdx] };
      const isMac = osMode === 'mac';

      const encMac = newEncoder.map((code: string) => translateKeyStrForUi(code, 'mac'));
      const encWin = newEncoder.map((code: string) => translateKeyStrForUi(code, 'win'));

      cur.encoder = isMac ? encMac : encWin;
      cur.encoder_mac = encMac;
      cur.encoder_win = encWin;
      nextProfiles[activeProfileIdx] = cur;

      return { ...prev, profiles: nextProfiles };
    });
  };

  const handleUpdateKey = (newLabel: string, newCode: string) => {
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
      const ok = await saveChangesToHardware({
        config,
        configDiff,
        osMode,
        activeProfileIdx,
        brightness,
        ledSleep,
        saveKeyOnDevice,
        saveEncoderOnDevice,
        saveColorOnDevice,
        saveNameOnDevice,
        commitNvmOnDevice,
        syncProfiles,
      });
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
    setActiveProfileIdx((prev) => Math.min(prev, Math.max(0, (savedConfig.profiles?.length || 1) - 1)));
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
    const filename = `${PRODUCT_CONFIG.defaultExportPrefix}_profiles.json`;
    downloadJsonFile(exportData, filename);
    showToast(`Downloaded ${filename} backup`);
  };

  const handleDownloadPreset = (
    profileToSave: Partial<DeviceProfile> | null | undefined,
    slotIdx = activeProfileIdx
  ) => {
    if (!profileToSave) return;
    const [sanitized] = sanitizeProfilesForDevice([profileToSave], osMode);
    const presetData = {
      type: 'macropad_in_preset',
      model: '3x3_mini',
      os_mode: osMode,
      icon: profileToSave.icon || 'custom',
      ...sanitized,
      name: (profileToSave.name || sanitized.name || `Profile ${slotIdx + 1}`).trim().slice(0, 12),
    };
    const slug = (presetData.name || 'preset')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const filename = `${PRODUCT_CONFIG.defaultExportPrefix}_preset_${slug || 'profile'}.json`;
    downloadJsonFile(presetData, filename);
    showToast(`Downloaded preset "${presetData.name}" (${filename})`);
  };

  const handleLoadProfileToSlot = (presetProfile: Partial<DeviceProfile>, targetSlotIdx: number) => {
    const safeSlot = Math.max(0, Math.min(targetSlotIdx, MAX_PROFILES - 1));

    setConfig((prev) => {
      const next = [...prev.profiles];
      while (next.length <= safeSlot) {
        next.push(createBlankProfile(next.length, 'work'));
      }

      const norm = normalizeProfileForOs(presetProfile, osMode, safeSlot);
      next[safeSlot] = {
        ...norm,
        icon: presetProfile.icon || 'custom',
      };

      return { ...prev, profiles: next };
    });

    setActiveProfileIdx(safeSlot);
    setViewMode('device');
    showToast(`Loaded "${presetProfile.name || `Profile ${safeSlot + 1}`}" into #${safeSlot + 1}!`);
  };

  const isSinglePresetObj = (obj: unknown): obj is Partial<DeviceProfile> =>
    Boolean(
      obj &&
        typeof obj === 'object' &&
        ('keymap' in obj || 'keymap_mac' in obj || 'keymap_win' in obj) &&
        (Array.isArray((obj as Partial<DeviceProfile>).keymap) ||
          Array.isArray((obj as Partial<DeviceProfile>).keymap_mac) ||
          Array.isArray((obj as Partial<DeviceProfile>).keymap_win))
    );

  const importFromJsonFile = (e: React.ChangeEvent<HTMLInputElement>, singleSlotOnly: boolean) => {
    const file = e.target.files?.[0];
    if (!file) return;
    readJsonFile(
      file,
      (parsed: unknown) => {
        const parsedRecord = parsed && typeof parsed === 'object' && !Array.isArray(parsed)
          ? (parsed as Partial<DeviceConfig>)
          : null;

        if (!singleSlotOnly && parsedRecord?.profiles && Array.isArray(parsedRecord.profiles)) {
          const importedProfiles = parsedRecord.profiles
            .slice(0, MAX_PROFILES)
            .map((p, idx) => normalizeProfileForOs(p, parsedRecord.os_mode || osMode, idx));
          if (parsedRecord.os_mode === 'mac' || parsedRecord.os_mode === 'win') {
            setOsMode(parsedRecord.os_mode);
            localStorage.setItem(STORAGE_KEYS.OS_MODE, parsedRecord.os_mode);
          }
          setConfig({ ...parsedRecord, profiles: importedProfiles, model: '3x3_mini' });
          if (typeof parsedRecord.active_profile === 'number') {
            setActiveProfileIdx(Math.max(0, Math.min(parsedRecord.active_profile, importedProfiles.length - 1)));
          } else {
            setActiveProfileIdx(0);
          }
          setSelectedKeyIdx(0);
          showToast(`Imported ${importedProfiles.length} profiles from JSON!`);
          return;
        }

        const candidate = isSinglePresetObj(parsed)
          ? parsed
          : Array.isArray(parsed) && isSinglePresetObj(parsed[0])
            ? parsed[0]
            : parsedRecord?.profiles && Array.isArray(parsedRecord.profiles) && isSinglePresetObj(parsedRecord.profiles[0])
              ? parsedRecord.profiles[0]
              : null;

        if (candidate) {
          handleLoadProfileToSlot(candidate, activeProfileIdx);
          return;
        }

        showToast(
          singleSlotOnly
            ? 'Invalid preset JSON: missing keymap data'
            : 'Invalid JSON: missing profiles or keymap data',
          true
        );
      },
      (err) => showToast(`JSON parse error: ${err.message}`, true)
    );
    e.target.value = '';
  };

  const handleLoadPresetFile = (e: React.ChangeEvent<HTMLInputElement>) => importFromJsonFile(e, true);
  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => importFromJsonFile(e, false);

  const currentProfile: DeviceProfile = config.profiles[activeProfileIdx] || createBlankProfile(activeProfileIdx);
  const currentKeyLabel =
    currentProfile.key_labels && currentProfile.key_labels[selectedKeyIdx] !== undefined
      ? currentProfile.key_labels[selectedKeyIdx]
      : '';
  const currentKeyCode =
    currentProfile.keymap && currentProfile.keymap[selectedKeyIdx] !== undefined
      ? currentProfile.keymap[selectedKeyIdx]
      : '';

  const handleSelectKey = (idx: number) => {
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
              initialTab={caseInitialTab}
            />
          </React.Suspense>
        ) : !isConnected ? (
          <DeviceConnectHero
            onConnect={connect}
            isSupported={isSupported}
            connectionError={connectionError}
            onSwitchToGuide={() => handleViewModeChange('case')}
            onSwitchToBuild={() => handleViewModeChange('build')}
          />
        ) : (
          <>
            {firmwareDiff?.status === 'update_available' && !isUpdateBannerDismissed && (
              <FirmwareUpdateBanner
                webVersion={firmwareDiff.webVersion}
                deviceVersion={firmwareDiff.deviceVersion}
                onDismiss={() => setIsUpdateBannerDismissed(true)}
                onReview={() => setIsFwModalOpen(true)}
              />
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
              onSavePresetToFile={() => handleDownloadPreset(currentProfile, activeProfileIdx)}
              onLoadPresetFromFile={handleLoadPresetFile}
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
              <StudioInspector
                selectedTarget={selectedTarget}
                onSelectTarget={setSelectedTarget}
                activeProfileIdx={activeProfileIdx}
                selectedKeyIdx={selectedKeyIdx}
                currentProfile={currentProfile}
                currentKeyLabel={currentKeyLabel}
                currentKeyCode={currentKeyCode}
                osMode={osMode}
                osColors={config.os_colors || DEFAULT_OS_COLORS}
                brightness={brightness}
                ledSleep={ledSleep}
                onUpdateKey={handleUpdateKey}
                onUpdateEncoder={handleUpdateEncoder}
                onUpdateProfileField={handleUpdateProfileField}
                onOpenPaletteModal={() => setIsRgbModalOpen(true)}
                onChangeOsColor={handleChangeOsColor}
                onToggleOsMode={handleToggleOsMode}
                onChangeBrightness={handleChangeBrightness}
                onChangeLedSleep={handleChangeLedSleep}
                onImportJson={handleImportJson}
                onExportJson={handleExportJson}
              />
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

      <AppFooter />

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
        onDownloadPreset={(aiProfile) => handleDownloadPreset(aiProfile, activeProfileIdx)}
      />

      {isDirty && (
        <FloatingSaveDock
          changeCount={configDiff.count}
          isConnected={isConnected}
          isSaving={isSaving}
          onDiscard={handleDiscardChanges}
          onSave={handleSaveChanges}
        />
      )}

      <ToastBanner toast={toast} />
    </div>
  );
}
