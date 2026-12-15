import { DEFAULT_OS_COLORS, DEFAULT_PROFILE_COLORS } from './storage';
import { translateKeyStrForUi } from './keyTranslation';
import type {
  ChangedColorDiff,
  ChangedEncoderDiff,
  ChangedKeyDiff,
  ChangedNameDiff,
  ConfigDiff,
  DeviceConfig,
  DeviceProfile,
  LedSleepConfig,
} from '../types/macropad';

export type { LedSleepConfig };

export const MAX_PROFILES = 4;
export const TOTAL_KEYS = 9;

const DEFAULT_ENCODER = ['VOL-', 'VOL+', 'MUTE'] as const;

function padArray(arr: string[], targetLen: number, fillValue: string | ((idx: number) => string)): string[] {
  const out = arr.slice(0, targetLen);
  while (out.length < targetLen) {
    out.push(typeof fillValue === 'function' ? fillValue(out.length) : fillValue);
  }
  return out;
}

function sanitizeKeyList(list: unknown): string[] {
  const clean = (Array.isArray(list) ? list : []).map((k: unknown) => {
    if (!k || typeof k !== 'string' || !k.trim() || k.trim() === 'TEXT()' || k.trim() === 'MACRO()') {
      return 'NO';
    }
    return k.trim();
  });
  return padArray(clean, TOTAL_KEYS, 'NO');
}

function sanitizeEncoderList(list: unknown): string[] {
  const clean = (Array.isArray(list) ? list : []).map((k: unknown) =>
    k && typeof k === 'string' && k.trim() ? k.trim() : 'NO'
  );
  return padArray(clean, 3, 'NO');
}

/**
 * Creates a fresh default profile slot populated with empty keys and default encoder volume controls.
 */
export function createBlankProfile(slotIdx: number, icon = 'custom'): DeviceProfile {
  const emptyKm = new Array(TOTAL_KEYS).fill('NO');
  const emptyEnc = [...DEFAULT_ENCODER];
  return {
    name: `Profile ${slotIdx + 1}`,
    color: DEFAULT_PROFILE_COLORS[slotIdx % DEFAULT_PROFILE_COLORS.length],
    icon,
    encoder_label: 'System Volume',
    encoder: [...emptyEnc],
    encoder_mac: [...emptyEnc],
    encoder_win: [...emptyEnc],
    keymap: [...emptyKm],
    keymap_mac: [...emptyKm],
    keymap_win: [...emptyKm],
    key_labels: Array.from({ length: TOTAL_KEYS }, (_, i) => `Key ${i + 1}`),
  };
}

/**
 * Normalizes a profile's OS-specific keymaps, encoder bindings, labels, and metadata.
 */
export function normalizeProfileForOs(
  prof: Partial<DeviceProfile> | null | undefined,
  activeOs: 'mac' | 'win' | string = 'win',
  pIdx = 0
): DeviceProfile {
  const isMac = activeOs === 'mac';
  const rawKeymap = Array.isArray(prof?.keymap) ? prof.keymap : [];
  const keymapMac = sanitizeKeyList(
    prof?.keymap_mac || (isMac ? rawKeymap : rawKeymap.map((k: string) => translateKeyStrForUi(k, 'mac')))
  );
  const keymapWin = sanitizeKeyList(
    prof?.keymap_win || (!isMac ? rawKeymap : rawKeymap.map((k: string) => translateKeyStrForUi(k, 'win')))
  );

  const rawEncoder = Array.isArray(prof?.encoder) ? prof.encoder : [...DEFAULT_ENCODER];
  const encMac = sanitizeEncoderList(
    prof?.encoder_mac || (isMac ? rawEncoder : rawEncoder.map((k: string) => translateKeyStrForUi(k, 'mac')))
  );
  const encWin = sanitizeEncoderList(
    prof?.encoder_win || (!isMac ? rawEncoder : rawEncoder.map((k: string) => translateKeyStrForUi(k, 'win')))
  );

  const rawLabels: unknown[] = Array.isArray(prof?.key_labels) ? prof.key_labels : [];
  const cleanLabels = padArray(
    rawLabels.map((l: unknown, i: number) => (l && typeof l === 'string' && l.trim() ? l.trim() : `Key ${i + 1}`)),
    TOTAL_KEYS,
    (idx) => `Key ${idx + 1}`
  );

  return {
    ...prof,
    name: (prof?.name || `Profile ${pIdx + 1}`).slice(0, 12),
    color: prof?.color || DEFAULT_PROFILE_COLORS[pIdx % DEFAULT_PROFILE_COLORS.length],
    encoder_label: (prof?.encoder_label || 'System Volume').slice(0, 16),
    encoder: isMac ? encMac : encWin,
    keymap: isMac ? keymapMac : keymapWin,
    key_labels: cleanLabels,
    keymap_mac: keymapMac,
    keymap_win: keymapWin,
    encoder_mac: encMac,
    encoder_win: encWin,
  };
}

/**
 * Sanitizes all profiles into the clean firmware JSON format expected by RP2040-Zero over Web Serial.
 */
export function sanitizeProfilesForDevice(
  rawProfiles: Array<Partial<DeviceProfile>> | null | undefined,
  activeOs: 'mac' | 'win' | string = 'win',
  compactWire = false
): DeviceProfile[] {
  return (rawProfiles || []).map((prof, pIdx) => {
    const norm = normalizeProfileForOs(prof, activeOs, pIdx);
    if (compactWire) {
      return {
        name: norm.name,
        color: norm.color,
        encoder_label: norm.encoder_label,
        key_labels: norm.key_labels,
        keymap_mac: norm.keymap_mac,
        keymap_win: norm.keymap_win,
        encoder_mac: norm.encoder_mac,
        encoder_win: norm.encoder_win,
      } as DeviceProfile;
    }
    return {
      name: norm.name,
      color: norm.color,
      encoder_label: norm.encoder_label,
      encoder: norm.encoder,
      keymap: norm.keymap,
      key_labels: norm.key_labels,
      keymap_mac: norm.keymap_mac,
      keymap_win: norm.keymap_win,
      encoder_mac: norm.encoder_mac,
      encoder_win: norm.encoder_win,
    };
  });
}

/**
 * Serializes device configuration into a deterministic JSON snapshot string for change tracking.
 */
export function serializeConfigForSync(
  cfg: Partial<DeviceConfig> | null | undefined,
  osMode: string,
  brightness: number,
  ledSleep: Partial<LedSleepConfig>
): string {
  if (!cfg || !cfg.profiles) return '';
  return JSON.stringify({
    model: '3x3_mini',
    profiles: sanitizeProfilesForDevice(cfg.profiles, osMode),
    os_mode: osMode,
    os_colors: cfg.os_colors || DEFAULT_OS_COLORS,
    brightness,
    led_sleep: {
      mode: ledSleep?.mode || 'timeout',
      timeout_sec: ledSleep?.timeoutSec || 300,
    },
  });
}

/**
 * Computes field-level differences between current working profiles and the saved device baseline.
 */
export function computeConfigDiff(
  current: Partial<DeviceConfig> | null | undefined,
  baseline: Partial<DeviceConfig> | null | undefined
): ConfigDiff {
  if (!current || !baseline || !current.profiles || !baseline.profiles) {
    return {
      hasChanges: false,
      count: 0,
      profileCountChanged: false,
      changedKeys: [],
      changedEncoders: [],
      changedColors: [],
      changedNames: [],
    };
  }

  const changedKeys: ChangedKeyDiff[] = [];
  const changedEncoders: ChangedEncoderDiff[] = [];
  const changedColors: ChangedColorDiff[] = [];
  const changedNames: ChangedNameDiff[] = [];

  const curProfs = current.profiles;
  const baseProfs = baseline.profiles;
  const profileCountChanged = curProfs.length !== baseProfs.length;
  const profileCountDelta = Math.abs(curProfs.length - baseProfs.length);

  for (let pIdx = 0; pIdx < Math.min(curProfs.length, baseProfs.length); pIdx++) {
    const cp = curProfs[pIdx];
    const bp = baseProfs[pIdx];
    if (!cp || !bp) continue;

    if (cp.color && bp.color && cp.color !== bp.color) {
      changedColors.push({ pIdx, color: cp.color });
    }
    if (cp.name && bp.name && cp.name !== bp.name) {
      changedNames.push({ pIdx, name: cp.name });
    }

    const cKmMac = cp.keymap_mac || cp.keymap || [];
    const bKmMac = bp.keymap_mac || bp.keymap || [];
    const cKmWin = cp.keymap_win || cp.keymap || [];
    const bKmWin = bp.keymap_win || bp.keymap || [];
    const cLabels = cp.key_labels || [];
    const bLabels = bp.key_labels || [];

    for (let kIdx = 0; kIdx < TOTAL_KEYS; kIdx++) {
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

    const cEncMac = cp.encoder_mac || cp.encoder || [...DEFAULT_ENCODER];
    const bEncMac = bp.encoder_mac || bp.encoder || [...DEFAULT_ENCODER];
    const cEncWin = cp.encoder_win || cp.encoder || [...DEFAULT_ENCODER];
    const bEncWin = bp.encoder_win || bp.encoder || [...DEFAULT_ENCODER];
    const cEncLbl = cp.encoder_label || 'System Volume';
    const bEncLbl = bp.encoder_label || 'System Volume';

    if (
      JSON.stringify(cEncMac) !== JSON.stringify(bEncMac) ||
      JSON.stringify(cEncWin) !== JSON.stringify(bEncWin) ||
      cEncLbl !== bEncLbl
    ) {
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

  const count =
    changedKeys.length +
    changedEncoders.length +
    changedColors.length +
    changedNames.length +
    profileCountDelta;
  return {
    hasChanges: count > 0,
    count,
    profileCountChanged,
    changedKeys,
    changedEncoders,
    changedColors,
    changedNames,
  };
}

/**
 * Formats a human-readable toast label for LED sleep state changes.
 */
export function formatLedSleepLabel(mode: string, timeoutSec: number): string {
  const modeLabels: Record<string, string> = {
    timeout: `Idle Timeout (${Math.round(timeoutSec / 60)} min)`,
    always_on: 'Always On (Never sleep)',
    always_off: 'Always Off (Wake on change)',
  };
  return modeLabels[mode] || mode;
}

/**
 * Triggers a browser download of a JSON-serializable object.
 */
export function downloadJsonFile(data: unknown, filename: string): void {
  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(data, null, 2));
  const dlAnchor = document.createElement('a');
  dlAnchor.setAttribute('href', dataStr);
  dlAnchor.setAttribute('download', filename);
  dlAnchor.click();
}

/**
 * Reads and parses a user-selected JSON file via FileReader.
 */
export function readJsonFile(
  file: File,
  onParsed: (parsed: unknown) => void,
  onError: (err: Error) => void
): void {
  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const parsed: unknown = JSON.parse(String(event.target?.result ?? ''));
      onParsed(parsed);
    } catch (err: unknown) {
      onError(err instanceof Error ? err : new Error(String(err)));
    }
  };
  reader.readAsText(file);
}
