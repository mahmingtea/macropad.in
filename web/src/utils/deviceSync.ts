import { LedSleepConfig, sanitizeProfilesForDevice } from './profileUtils';
import type { ConfigDiff, DeviceConfig, OsMode, SerialSyncPayload } from '../types/macropad';

export interface SaveChangesParams {
  config: DeviceConfig;
  configDiff: ConfigDiff;
  osMode: OsMode;
  activeProfileIdx: number;
  brightness: number;
  ledSleep: LedSleepConfig;
  saveKeyOnDevice: (
    pIdx: number,
    kIdx: number,
    macKey: string,
    winKey: string,
    label?: string
  ) => Promise<string | null | undefined>;
  saveEncoderOnDevice: (
    pIdx: number,
    ccwMac: string,
    cwMac: string,
    prMac: string,
    ccwWin: string,
    cwWin: string,
    prWin: string,
    label?: string
  ) => Promise<string | null | undefined>;
  saveColorOnDevice: (pIdx: number, hexColor: string) => Promise<string | null | undefined>;
  saveNameOnDevice: (pIdx: number, name: string) => Promise<string | null | undefined>;
  commitNvmOnDevice: () => Promise<string | null | undefined>;
  syncProfiles: (payload: SerialSyncPayload) => Promise<boolean>;
}

/**
 * Persists pending config changes over Web Serial using granular delta commands with full-sync fallback.
 */
export async function saveChangesToHardware({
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
}: SaveChangesParams): Promise<boolean> {
  // Adding, duplicating, or deleting profiles requires full SET_PROFILES sync to resize NVRAM slots
  let allGranularOk = !configDiff.profileCountChanged;

  if (allGranularOk) {
    for (const item of configDiff.changedKeys) {
      const resp = await saveKeyOnDevice(item.pIdx, item.kIdx, item.macKey, item.winKey, item.label);
      if (resp && (resp.includes('UNKNOWN_CMD') || resp.includes('_ERR:'))) {
        allGranularOk = false;
        break;
      }
    }
  }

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
      if (resp && (resp.includes('UNKNOWN_CMD') || resp.includes('_ERR:'))) {
        allGranularOk = false;
        break;
      }
    }
  }

  if (allGranularOk) {
    for (const item of configDiff.changedColors) {
      const resp = await saveColorOnDevice(item.pIdx, item.color);
      if (resp && (resp.includes('UNKNOWN_CMD') || resp.includes('_ERR:'))) {
        allGranularOk = false;
        break;
      }
    }
  }

  if (allGranularOk) {
    for (const item of configDiff.changedNames) {
      const resp = await saveNameOnDevice(item.pIdx, item.name);
      if (resp && (resp.includes('UNKNOWN_CMD') || resp.includes('_ERR:'))) {
        allGranularOk = false;
        break;
      }
    }
  }

  if (allGranularOk) {
    const commitResp = await commitNvmOnDevice();
    if (commitResp && commitResp.includes('SAVE_OK')) {
      return true;
    }
  }

  // Full profile sync (used for profile add/duplicate/delete, legacy firmware, or granular mismatch fallback)
  const sanitizedProfiles = sanitizeProfilesForDevice(config.profiles, osMode, true);
  const payload = {
    model: '3x3_mini',
    version: 1,
    profiles: sanitizedProfiles,
    os_mode: osMode,
    os_colors: config.os_colors,
    active_profile: activeProfileIdx,
    brightness,
    led_sleep: {
      mode: ledSleep.mode,
      timeout_sec: ledSleep.timeoutSec,
    },
  };
  return Boolean(await syncProfiles(payload));
}
