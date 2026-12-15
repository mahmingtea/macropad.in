import type { FirmwareFile } from 'virtual:firmware-bundle';

export type OsMode = 'mac' | 'win';

export interface OsColors {
  mac?: string;
  win?: string;
}

export type LedSleepMode = 'timeout' | 'always_on' | 'always_off' | string;

export interface LedSleepConfig {
  mode: LedSleepMode;
  timeoutSec: number;
}

export interface RawLedSleepPayload {
  mode?: string;
  timeout_sec?: number | string;
}

export interface DeviceProfile {
  id?: string;
  name: string;
  color: string;
  icon?: string;
  encoder_label: string;
  encoder: string[];
  encoder_mac: string[];
  encoder_win: string[];
  keymap: string[];
  keymap_mac: string[];
  keymap_win: string[];
  key_labels: string[];
  os_mode?: string;
  createdAt?: number;
  updatedAt?: number;
}

export type ProfileFieldKey = 'name' | 'color' | 'icon' | 'encoder_label';

export interface DeviceConfig {
  model?: string;
  version?: number;
  max_profiles?: number;
  os_mode?: string;
  brightness?: number;
  active_profile?: number | string;
  os_colors?: OsColors;
  led_sleep?: RawLedSleepPayload;
  fw_version?: string;
  profiles: DeviceProfile[];
}

export interface ChangedKeyDiff {
  pIdx: number;
  kIdx: number;
  macKey: string;
  winKey: string;
  label: string;
}

export interface ChangedEncoderDiff {
  pIdx: number;
  ccwMac: string;
  cwMac: string;
  prMac: string;
  ccwWin: string;
  cwWin: string;
  prWin: string;
  label: string;
}

export interface ChangedColorDiff {
  pIdx: number;
  color: string;
}

export interface ChangedNameDiff {
  pIdx: number;
  name: string;
}

export interface ConfigDiff {
  hasChanges: boolean;
  count: number;
  profileCountChanged?: boolean;
  changedKeys: ChangedKeyDiff[];
  changedEncoders: ChangedEncoderDiff[];
  changedColors: ChangedColorDiff[];
  changedNames: ChangedNameDiff[];
}

export interface SerialSyncPayload {
  model: string;
  version?: number;
  max_profiles?: number;
  profiles: DeviceProfile[];
  os_mode: OsMode;
  os_colors?: OsColors;
  active_profile?: number;
  brightness: number;
  led_sleep: {
    mode: string;
    timeout_sec: number;
  };
}

export type KnobDirection = 'ccw' | 'cw';

export type DeviceEvent =
  | { type: 'key_press'; keyIdx: number }
  | { type: 'key_release'; keyIdx: number }
  | { type: 'knob_turn'; direction: KnobDirection }
  | { type: 'knob_click' }
  | { type: 'knob_press'; pressed: boolean }
  | { type: 'brightness'; brightness: number }
  | { type: 'os_mode'; mode: string }
  | { type: 'profile_switch'; profileIdx: number }
  | { type: 'led_sleep'; mode: string; timeoutSec: number }
  | { type: 'top_button'; pressed: boolean };

export type SerialLogDirection = 'TX' | 'RX' | 'SYS' | 'ERR';

export interface SerialLogEntry {
  direction: SerialLogDirection;
  text: string;
  time: string;
}

export interface FirmwareDeviceInfo {
  version?: string;
  model?: string;
  writable?: boolean;
  files?: Record<string, string>;
}

export interface FirmwareFileDiff extends FirmwareFile {
  deviceCrc: string | null;
  changeType: 'same' | 'modified' | 'new' | 'unknown';
}

export type FirmwareDiffStatus = 'legacy_unknown' | 'up_to_date' | 'update_available';

export interface FirmwareDiffResult {
  status: FirmwareDiffStatus;
  deviceVersion: string | null;
  deviceModel: string;
  webVersion: string;
  modelMatch: boolean;
  writable: boolean | null;
  changedFiles: FirmwareFileDiff[];
  unchangedFiles: FirmwareFileDiff[];
  totalChangedBytes: number;
}

export interface FirmwareProgress {
  phase: 'starting' | 'uploading' | 'writing' | 'rebooting' | 'rebooted' | 'complete';
  fileName?: string;
  fileIndex?: number;
  totalFiles?: number;
  percent: number;
}
