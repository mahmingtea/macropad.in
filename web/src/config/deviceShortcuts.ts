export type DeviceShortcutCategory = 'mode' | 'lighting' | 'boot';

export interface DeviceShortcut {
  id: string;
  combo: string;
  action: string;
  detail: string;
  category: DeviceShortcutCategory;
}

/**
 * Hardcoded on-device shortcuts implemented in firmware (`settings_manager.py` and `boot.py`).
 * Keep aligned with firmware behavior whenever combos change.
 */
export const DEVICE_SHORTCUTS: DeviceShortcut[] = [
  {
    id: 'cycle-profile',
    combo: 'Tap Mode',
    action: 'Cycle Profile (#1–#4)',
    detail: 'Quick press (< 0.6s) steps to the next active profile and updates LED 1.',
    category: 'mode',
  },
  {
    id: 'toggle-os',
    combo: 'Hold Mode + Click Knob',
    action: 'Switch OS (macOS ↔ Windows)',
    detail: 'Toggles active OS hotkey translation and updates LED 0.',
    category: 'mode',
  },
  {
    id: 'brightness',
    combo: 'Hold Mode + Twist Knob',
    action: 'Adjust LED Brightness',
    detail: 'Changes LED brightness from 10% to 100% in 5% steps with live preview.',
    category: 'lighting',
  },
  {
    id: 'sleep-timeout',
    combo: 'Hold Mode + K1',
    action: 'LED Sleep: 5 min Timeout',
    detail: 'Dims LEDs off after 5 minutes (300s) idle; wakes on any key or knob turn.',
    category: 'lighting',
  },
  {
    id: 'sleep-on',
    combo: 'Hold Mode + K2',
    action: 'LED Sleep: Always On',
    detail: 'Keeps both status LEDs lit continuously while plugged in.',
    category: 'lighting',
  },
  {
    id: 'sleep-off',
    combo: 'Hold Mode + K3',
    action: 'LED Sleep: Always Off',
    detail: 'Keeps LEDs off while idle; wakes momentarily on OS, profile, or brightness change.',
    category: 'lighting',
  },
  {
    id: 'circuitpy-boot',
    combo: 'Hold Knob + Plug USB',
    action: 'Mount CIRCUITPY Drive',
    detail: 'Hold the center knob while connecting USB (or pressing RESET) to edit or flash files.',
    category: 'boot',
  },
];
