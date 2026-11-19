/**
 * LocalStorage Persistence and Profile Library Management for MacroPad 3x3 Mini
 */

export const STORAGE_KEYS = {
  PC_LIBRARY: 'macropad_3x3_pc_library',
  DEVICE_DRAFT: 'macropad_3x3_device_draft',
  OS_MODE: 'macropad_os_mode',
  THEME: 'macropad_theme',
  BRIGHTNESS: 'macropad_3x3_brightness',
  LED_SLEEP: 'macropad_3x3_led_sleep',
};

export const DEFAULT_BRIGHTNESS = 10;

export const DEFAULT_PROFILE_COLORS = [
  '#FF0000', // Slot 1: Red
  '#00FF00', // Slot 2: Green
  '#9D4EDD', // Slot 3: Vibrant Purple
  '#FF9E00', // Slot 4: Warm Amber
  '#0000FF', // Slot 5: Blue
];

export const DEFAULT_OS_COLORS = {
  mac: '#FFFFFF', // Pure White
  win: '#0078D4', // Windows Azure
};

// Generate unique ID for PC presets
export function generateId() {
  return 'pc3_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 6);
}

// -----------------------------------------------------------------------------
// 3x3 Mini Starter Presets (9 Keys + Top Mode Key + Dual-RGB + Rotary Knob)
// First 5 correspond to the default firmware slots in firmware_3x3/profiles.json
// -----------------------------------------------------------------------------
export const STARTER_PRESETS = [
  {
    id: 'starter_3x3_general',
    name: 'General',
    color: '#FF0000',
    icon: 'work',
    encoder_label: 'System Volume',
    encoder_mac: ['VOL-', 'VOL+', 'MUTE'],
    encoder_win: ['VOL-', 'VOL+', 'MUTE'],
    encoder: ['VOL-', 'VOL+', 'MUTE'],
    keymap_mac: [
      'CMD+C', 'CMD+V', 'CMD+A',
      'CMD+Z', 'CMD+SHIFT+Z', 'CMD+TAB',
      'CMD+SHIFT+4', 'CMD+SPACE', 'CTRL+CMD+Q'
    ],
    keymap_win: [
      'CTRL+C', 'CTRL+V', 'CTRL+A',
      'CTRL+Z', 'CTRL+Y', 'ALT+TAB',
      'WIN+SHIFT+S', 'CTRL+SPACE', 'WIN+L'
    ],
    keymap: [
      'CMD+C', 'CMD+V', 'CMD+A',
      'CMD+Z', 'CMD+SHIFT+Z', 'CMD+TAB',
      'CMD+SHIFT+4', 'CMD+SPACE', 'CTRL+CMD+Q'
    ],
    key_labels: [
      'Copy', 'Paste', 'Select All',
      'Undo', 'Redo', 'App Switch',
      'Snip / Screen', 'Search', 'Lock Screen'
    ],
    os_mode: 'mac',
    createdAt: Date.now() - 70000,
    updatedAt: Date.now() - 70000,
  },
  {
    id: 'starter_3x3_numpad',
    name: 'Numpad',
    color: '#00FF00',
    icon: 'numpad',
    encoder_label: 'Back / Enter',
    encoder_mac: ['BACKSPACE', 'ENTER', '0'],
    encoder_win: ['BACKSPACE', 'ENTER', '0'],
    encoder: ['BACKSPACE', 'ENTER', '0'],
    keymap_mac: [
      '7', '8', '9',
      '4', '5', '6',
      '1', '2', '3'
    ],
    keymap_win: [
      '7', '8', '9',
      '4', '5', '6',
      '1', '2', '3'
    ],
    keymap: [
      '7', '8', '9',
      '4', '5', '6',
      '1', '2', '3'
    ],
    key_labels: [
      '7', '8', '9',
      '4', '5', '6',
      '1', '2', '3'
    ],
    os_mode: 'win',
    createdAt: Date.now() - 60000,
    updatedAt: Date.now() - 60000,
  },
  {
    id: 'starter_3x3_media',
    name: 'Media',
    color: '#9D4EDD',
    icon: 'work',
    encoder_label: 'Master Volume',
    encoder_mac: ['VOL-', 'VOL+', 'MUTE'],
    encoder_win: ['VOL-', 'VOL+', 'MUTE'],
    encoder: ['VOL-', 'VOL+', 'MUTE'],
    keymap_mac: [
      'MPRV', 'MPLY', 'MNXT',
      'VOLD', 'MUTE', 'VOLU',
      'CMD+SHIFT+A', 'CMD+SHIFT+V', 'SPACE'
    ],
    keymap_win: [
      'MPRV', 'MPLY', 'MNXT',
      'VOLD', 'MUTE', 'VOLU',
      'CTRL+SHIFT+A', 'CTRL+SHIFT+V', 'SPACE'
    ],
    keymap: [
      'MPRV', 'MPLY', 'MNXT',
      'VOLD', 'MUTE', 'VOLU',
      'CMD+SHIFT+A', 'CMD+SHIFT+V', 'SPACE'
    ],
    key_labels: [
      'Prev', 'Play/Pause', 'Next',
      'Vol -', 'Mute', 'Vol +',
      'Mic Toggle', 'Cam Toggle', 'Push2Talk'
    ],
    os_mode: 'mac',
    createdAt: Date.now() - 50000,
    updatedAt: Date.now() - 50000,
  },
  {
    id: 'starter_3x3_timeline',
    name: 'Video Cut',
    color: '#FF9E00',
    icon: 'editing',
    encoder_label: 'Jog / Scrub',
    encoder_mac: ['LEFT', 'RIGHT', 'SPACE'],
    encoder_win: ['LEFT', 'RIGHT', 'SPACE'],
    encoder: ['LEFT', 'RIGHT', 'SPACE'],
    keymap_mac: [
      'I', 'O', 'CMD+K',
      'V', 'B', 'CMD+Z',
      'J', 'K', 'L'
    ],
    keymap_win: [
      'I', 'O', 'CTRL+K',
      'V', 'B', 'CTRL+Z',
      'J', 'K', 'L'
    ],
    keymap: [
      'I', 'O', 'CMD+K',
      'V', 'B', 'CMD+Z',
      'J', 'K', 'L'
    ],
    key_labels: [
      'Mark In', 'Mark Out', 'Razor Cut',
      'Select (V)', 'Blade (B)', 'Undo',
      'Shuttle Rev', 'Pause (K)', 'Shuttle Fwd'
    ],
    os_mode: 'mac',
    createdAt: Date.now() - 40000,
    updatedAt: Date.now() - 40000,
  },
  {
    id: 'starter_3x3_audio',
    name: 'Audio DAW',
    color: '#14B8A6',
    icon: 'editing',
    encoder_label: 'Master Vol',
    encoder_mac: ['VOL-', 'VOL+', 'SPACE'],
    encoder_win: ['VOL-', 'VOL+', 'SPACE'],
    encoder: ['VOL-', 'VOL+', 'SPACE'],
    keymap_mac: [
      'R', 'SPACE', 'CMD+T',
      'M', 'S', 'CMD+D',
      'CMD+[', 'CMD+]', 'CMD+S'
    ],
    keymap_win: [
      'R', 'SPACE', 'CTRL+T',
      'M', 'S', 'CTRL+D',
      'CTRL+[', 'CTRL+]', 'CTRL+S'
    ],
    keymap: [
      'R', 'SPACE', 'CMD+T',
      'M', 'S', 'CMD+D',
      'CMD+[', 'CMD+]', 'CMD+S'
    ],
    key_labels: [
      'Record', 'Play/Pause', 'Trim Clip',
      'Mute Track', 'Solo Track', 'Duplicate',
      'Zoom Out', 'Zoom In', 'Save Mix'
    ],
    os_mode: 'mac',
    createdAt: Date.now() - 30000,
    updatedAt: Date.now() - 30000,
  },
  {
    id: 'starter_3x3_streaming',
    name: 'Streaming',
    color: '#EC4899',
    icon: 'streaming',
    encoder_label: 'Broadcast Vol',
    encoder_mac: ['VOL-', 'VOL+', 'F13'],
    encoder_win: ['VOL-', 'VOL+', 'F13'],
    encoder: ['VOL-', 'VOL+', 'F13'],
    keymap_mac: [
      'F13', 'F14', 'F15',
      'CMD+SHIFT+M', 'CMD+SHIFT+D', 'F16',
      'CMD+F9', 'CMD+F10', 'F17'
    ],
    keymap_win: [
      'F13', 'F14', 'F15',
      'CTRL+SHIFT+M', 'CTRL+SHIFT+D', 'F16',
      'CTRL+F9', 'CTRL+F10', 'F17'
    ],
    keymap: [
      'F13', 'F14', 'F15',
      'CTRL+SHIFT+M', 'CTRL+SHIFT+D', 'F16',
      'CTRL+F9', 'CTRL+F10', 'F17'
    ],
    key_labels: [
      'Scene: Main', 'Scene: Chat', 'Scene: BRB',
      'Mute Mic', 'Deafen Audio', 'Clip Replay',
      'Go Live', 'Record', 'End Stream'
    ],
    os_mode: 'win',
    createdAt: Date.now() - 20000,
    updatedAt: Date.now() - 20000,
  },
  {
    id: 'starter_3x3_gaming',
    name: 'Gaming',
    color: '#0000FF',
    icon: 'gaming',
    encoder_label: 'Game Volume',
    encoder_mac: ['VOL-', 'VOL+', 'MUTE'],
    encoder_win: ['VOL-', 'VOL+', 'MUTE'],
    encoder: ['VOL-', 'VOL+', 'MUTE'],
    keymap_mac: [
      'CTRL+SHIFT+M', 'CTRL+SHIFT+D', 'ALT+Z',
      'F1', 'F2', 'F3',
      'WIN+G', 'WIN+D', 'ALT+TAB'
    ],
    keymap_win: [
      'CTRL+SHIFT+M', 'CTRL+SHIFT+D', 'ALT+Z',
      'F1', 'F2', 'F3',
      'WIN+G', 'WIN+D', 'ALT+TAB'
    ],
    keymap: [
      'CTRL+SHIFT+M', 'CTRL+SHIFT+D', 'ALT+Z',
      'F1', 'F2', 'F3',
      'WIN+G', 'WIN+D', 'ALT+TAB'
    ],
    key_labels: [
      'Discord Mute', 'Discord Deafen', 'Overlay',
      'Quick Ping', 'Quick Chat', 'Scoreboard',
      'Game Bar', 'Show Desktop', 'Alt+Tab'
    ],
    os_mode: 'win',
    createdAt: Date.now() - 10000,
    updatedAt: Date.now() - 10000,
  },
];

/**
 * Get all 3x3 profiles stored in PC LocalStorage.
 * Seeds with starter presets (or migrates 3x3 items from legacy key if present).
 */
export function getPcLibrary() {
  try {
    let raw = localStorage.getItem(STORAGE_KEYS.PC_LIBRARY);
    if (!raw) {
      const legacyRaw = localStorage.getItem('macropad_pc_library');
      if (legacyRaw) {
        try {
          const legacyParsed = JSON.parse(legacyRaw);
          if (Array.isArray(legacyParsed)) {
            const filtered = legacyParsed.filter(
              (p) => p && (p.model === '3x3_mini' || (p.keymap && p.keymap.length === 9))
            );
            if (filtered.length > 0) {
              localStorage.setItem(STORAGE_KEYS.PC_LIBRARY, JSON.stringify(filtered));
              raw = JSON.stringify(filtered);
            }
          }
        } catch (_) {}
      }
    }

    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.PC_LIBRARY, JSON.stringify(STARTER_PRESETS));
      return STARTER_PRESETS;
    }

    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      let modified = false;
      const existingIds = new Set(parsed.map((p) => p.id));
      const missingStarters = STARTER_PRESETS.filter((p) => !existingIds.has(p.id));
      let updated = parsed;
      if (missingStarters.length > 0) {
        updated = [...parsed, ...missingStarters];
        modified = true;
      }
      // Clean legacy "3x3" / "3×3" suffixes from built-in starter presets
      if (!localStorage.getItem('macropad_3x3_clean_names_lib_v1')) {
        updated = updated.map((item) => {
          if (item && typeof item.id === 'string' && item.id.startsWith('starter_3x3_')) {
            const fresh = STARTER_PRESETS.find((s) => s.id === item.id);
            if (fresh && item.name !== fresh.name && /3[×x]3|OBS/i.test(item.name || '')) {
              modified = true;
              return { ...item, name: fresh.name };
            }
          }
          return item;
        });
        localStorage.setItem('macropad_3x3_clean_names_lib_v1', '1');
      }
      if (modified) {
        localStorage.setItem(STORAGE_KEYS.PC_LIBRARY, JSON.stringify(updated));
      }
      return updated;
    }
    return [];
  } catch (e) {
    console.error('Failed to load 3x3 PC profile library from localStorage:', e);
    return [];
  }
}

export function savePcProfile(profile) {
  try {
    const library = getPcLibrary();
    const now = Date.now();
    const existingIdx = library.findIndex((p) => p.id === profile.id);

    const sanitized = {
      ...profile,
      id: profile.id || generateId(),
      name: (profile.name || 'Untitled Preset').trim().slice(0, 16),
      updatedAt: now,
    };

    if (existingIdx >= 0) {
      library[existingIdx] = { ...library[existingIdx], ...sanitized };
    } else {
      sanitized.createdAt = now;
      library.unshift(sanitized);
    }

    localStorage.setItem(STORAGE_KEYS.PC_LIBRARY, JSON.stringify(library));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('macropad_library_updated'));
    }
    return sanitized;
  } catch (e) {
    console.error('Failed to save 3x3 PC profile to localStorage:', e);
    return null;
  }
}

export function deletePcProfile(id) {
  try {
    const library = getPcLibrary().filter((p) => p.id !== id);
    localStorage.setItem(STORAGE_KEYS.PC_LIBRARY, JSON.stringify(library));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('macropad_library_updated'));
    }
    return true;
  } catch (e) {
    console.error('Failed to delete 3x3 PC profile from localStorage:', e);
    return false;
  }
}

export function duplicatePcProfile(id) {
  try {
    const library = getPcLibrary();
    const target = library.find((p) => p.id === id);
    if (!target) return null;

    const copy = {
      ...JSON.parse(JSON.stringify(target)),
      id: generateId(),
      name: `${target.name} Copy`.slice(0, 16),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    library.unshift(copy);
    localStorage.setItem(STORAGE_KEYS.PC_LIBRARY, JSON.stringify(library));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('macropad_library_updated'));
    }
    return copy;
  } catch (e) {
    console.error('Failed to duplicate 3x3 PC profile:', e);
    return null;
  }
}

export function getDeviceDraft() {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEYS.DEVICE_DRAFT) ||
      localStorage.getItem('macropad_device_draft_3x3');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.profiles) && parsed.profiles.length > 0) {
      // One-time migration for previous Mac default (#38BDF8) -> White (#FFFFFF)
      if (!localStorage.getItem('macropad_3x3_mac_white_v1')) {
        if (parsed.os_colors && typeof parsed.os_colors.mac === 'string' && parsed.os_colors.mac.toUpperCase() === '#38BDF8') {
          parsed.os_colors.mac = '#FFFFFF';
          localStorage.setItem(STORAGE_KEYS.DEVICE_DRAFT, JSON.stringify(parsed));
        }
        localStorage.setItem('macropad_3x3_mac_white_v1', '1');
      }
      // One-time migration to strip "3x3" / "3×3" from default profile names
      if (!localStorage.getItem('macropad_3x3_clean_names_v1')) {
        let renamed = false;
        parsed.profiles = parsed.profiles.map((p) => {
          if (p && typeof p.name === 'string' && /\s*3[×x]3\s*/i.test(p.name)) {
            renamed = true;
            return { ...p, name: p.name.replace(/\s*3[×x]3\s*/gi, ' ').trim() };
          }
          return p;
        });
        if (renamed) {
          localStorage.setItem(STORAGE_KEYS.DEVICE_DRAFT, JSON.stringify(parsed));
        }
        localStorage.setItem('macropad_3x3_clean_names_v1', '1');
      }
      // One-time migration for updated default colors and numpad knob actions (CCW: Backspace, CW: Enter, Push: 0)
      if (!localStorage.getItem('macropad_3x3_colors_v3')) {
        let updated = false;
        if (parsed.profiles[0] && (parsed.profiles[0].color === '#FF3366' || !parsed.profiles[0].color)) {
          parsed.profiles[0].color = '#FF0040';
          updated = true;
        }
        if (parsed.profiles[1]) {
          if (parsed.profiles[1].color === '#00E676' || !parsed.profiles[1].color) {
            parsed.profiles[1].color = '#00B85F';
            updated = true;
          }
          parsed.profiles[1].encoder = ['BACKSPACE', 'ENTER', '0'];
          parsed.profiles[1].encoder_label = 'Back / Enter';
          updated = true;
        }
        if (parsed.profiles[4] && (parsed.profiles[4].color === '#00B4D8' || !parsed.profiles[4].color)) {
          parsed.profiles[4].color = '#0033FF';
          updated = true;
        }
        parsed.brightness = 10;
        localStorage.setItem(STORAGE_KEYS.BRIGHTNESS, '10');
        updated = true;
        if (updated) {
          localStorage.setItem(STORAGE_KEYS.DEVICE_DRAFT, JSON.stringify(parsed));
        }
        localStorage.setItem('macropad_3x3_colors_v3', '1');
      }
      // One-time migration for Profile 1 General keymap updates (K3: Select All, K5: Redo, K6: App Switch)
      if (!localStorage.getItem('macropad_3x3_general_layout_v1')) {
        let updated = false;
        if (parsed.profiles[0] && Array.isArray(parsed.profiles[0].keymap)) {
          parsed.profiles[0].keymap[2] = 'CMD+A';
          parsed.profiles[0].keymap[4] = 'CMD+SHIFT+Z';
          parsed.profiles[0].keymap[5] = 'CMD+TAB';
          if (Array.isArray(parsed.profiles[0].key_labels)) {
            parsed.profiles[0].key_labels[2] = 'Select All';
            parsed.profiles[0].key_labels[4] = 'Redo';
            parsed.profiles[0].key_labels[5] = 'App Switch';
          }
          updated = true;
        }
        if (updated) {
          localStorage.setItem(STORAGE_KEYS.DEVICE_DRAFT, JSON.stringify(parsed));
        }
        localStorage.setItem('macropad_3x3_general_layout_v1', '1');
      }
      // One-time migration for pure RGB default profile colors (General: #FF0000, Numpad: #00FF00, Gaming: #0000FF)
      if (!localStorage.getItem('macropad_3x3_colors_v4')) {
        let updated = false;
        if (parsed.profiles[0] && (parsed.profiles[0].color === '#FF0040' || parsed.profiles[0].color === '#FF3366' || !parsed.profiles[0].color)) {
          parsed.profiles[0].color = '#FF0000';
          updated = true;
        }
        if (parsed.profiles[1] && (parsed.profiles[1].color === '#00B85F' || parsed.profiles[1].color === '#00E676' || !parsed.profiles[1].color)) {
          parsed.profiles[1].color = '#00FF00';
          updated = true;
        }
        if (parsed.profiles[4] && (parsed.profiles[4].color === '#0033FF' || parsed.profiles[4].color === '#00B4D8' || !parsed.profiles[4].color)) {
          parsed.profiles[4].color = '#0000FF';
          updated = true;
        }
        if (updated) {
          localStorage.setItem(STORAGE_KEYS.DEVICE_DRAFT, JSON.stringify(parsed));
        }
        localStorage.setItem('macropad_3x3_colors_v4', '1');
      }
      // One-time migration for Media profile (swap K4 Vol- and K6 Vol+)
      if (!localStorage.getItem('macropad_3x3_media_vol_swap_v1')) {
        let updated = false;
        if (parsed.profiles[2] && Array.isArray(parsed.profiles[2].keymap)) {
          parsed.profiles[2].keymap[3] = 'VOLD';
          parsed.profiles[2].keymap[5] = 'VOLU';
          if (Array.isArray(parsed.profiles[2].key_labels)) {
            parsed.profiles[2].key_labels[3] = 'Vol -';
            parsed.profiles[2].key_labels[5] = 'Vol +';
          }
          updated = true;
        }
        if (updated) {
          localStorage.setItem(STORAGE_KEYS.DEVICE_DRAFT, JSON.stringify(parsed));
        }
        localStorage.setItem('macropad_3x3_media_vol_swap_v1', '1');
      }
      if (typeof parsed.brightness !== 'number' || isNaN(parsed.brightness)) {
        parsed.brightness = DEFAULT_BRIGHTNESS;
      }
      return parsed;
    }
  } catch (e) {
    console.warn('Failed to parse 3x3 device draft from localStorage:', e);
  }
  return null;
}

export function saveDeviceDraft(config) {
  try {
    if (!config || !config.profiles) return;
    localStorage.setItem(STORAGE_KEYS.DEVICE_DRAFT, JSON.stringify(config));
  } catch (e) {
    console.warn('Failed to save 3x3 device draft to localStorage:', e);
  }
}

// 5 default device profiles matching firmware_3x3 slots
const DEFAULT_SLOT_IDS = [
  'starter_3x3_general',
  'starter_3x3_numpad',
  'starter_3x3_media',
  'starter_3x3_timeline',
  'starter_3x3_gaming',
];

export function createDefaultConfig(os = 'win') {
  const isMac = os === 'mac';
  const defaultSlots = DEFAULT_SLOT_IDS
    .map((id) => STARTER_PRESETS.find((p) => p.id === id))
    .filter(Boolean);

  return {
    model: '3x3_mini',
    version: 1,
    max_profiles: 5,
    os_mode: os,
    brightness: DEFAULT_BRIGHTNESS,
    os_colors: { ...DEFAULT_OS_COLORS },
    profiles: defaultSlots.map((p) => {
      const keymapMac = p.keymap_mac ? [...p.keymap_mac] : [...p.keymap];
      const keymapWin = p.keymap_win ? [...p.keymap_win] : [...p.keymap];
      const encoderMac = p.encoder_mac ? [...p.encoder_mac] : [...p.encoder];
      const encoderWin = p.encoder_win ? [...p.encoder_win] : [...p.encoder];
      return {
        name: p.name.slice(0, 12),
        color: p.color,
        icon: p.icon,
        encoder_label: p.encoder_label,
        keymap_mac: keymapMac,
        keymap_win: keymapWin,
        encoder_mac: encoderMac,
        encoder_win: encoderWin,
        encoder: isMac ? [...encoderMac] : [...encoderWin],
        keymap: isMac ? [...keymapMac] : [...keymapWin],
        key_labels: [...p.key_labels],
      };
    }),
  };
}
