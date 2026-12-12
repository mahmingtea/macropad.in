import { LedSleepConfig, sanitizeProfilesForDevice } from './profileUtils';

export interface SaveChangesParams {
  config: any;
  configDiff: {
    changedKeys: any[];
    changedEncoders: any[];
    changedColors: any[];
    changedNames: any[];
  };
  osMode: 'mac' | 'win';
  activeProfileIdx: number;
  brightness: number;
  ledSleep: LedSleepConfig;
  saveKeyOnDevice: (...args: any[]) => Promise<string | null | undefined>;
  saveEncoderOnDevice: (...args: any[]) => Promise<string | null | undefined>;
  saveColorOnDevice: (...args: any[]) => Promise<string | null | undefined>;
  saveNameOnDevice: (...args: any[]) => Promise<string | null | undefined>;
  commitNvmOnDevice: () => Promise<string | null | undefined>;
  syncProfiles: (payload: any) => Promise<boolean>;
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
  let allGranularOk = true;

  for (const item of configDiff.changedKeys) {
    const resp = await saveKeyOnDevice(item.pIdx, item.kIdx, item.macKey, item.winKey, item.label);
    if (resp && resp.includes('UNKNOWN_CMD')) {
      allGranularOk = false;
      break;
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
      if (resp && resp.includes('UNKNOWN_CMD')) {
        allGranularOk = false;
        break;
      }
    }
  }

  if (allGranularOk) {
    for (const item of configDiff.changedColors) {
      const resp = await saveColorOnDevice(item.pIdx, item.color);
      if (resp && resp.includes('UNKNOWN_CMD')) {
        allGranularOk = false;
        break;
      }
    }
  }

  if (allGranularOk) {
    for (const item of configDiff.changedNames) {
      const resp = await saveNameOnDevice(item.pIdx, item.name);
      if (resp && resp.includes('UNKNOWN_CMD')) {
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

  // Backward-compatible fallback for legacy firmware without granular commands
  const sanitizedProfiles = sanitizeProfilesForDevice(config.profiles, osMode);
  const payload = {
    model: '3x3_mini',
    version: 1,
    profiles: sanitizedProfiles,
    os_mode: osMode,
    active_profile: activeProfileIdx,
    brightness,
    led_sleep: {
      mode: ledSleep.mode,
      timeout_sec: ledSleep.timeoutSec,
    },
  };
  return Boolean(await syncProfiles(payload));
}
