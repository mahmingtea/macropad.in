/**
 * Utility to map browser KeyboardEvent to KMK keycode and human-friendly keycap label.
 */

const COMMON_HOTKEY_LABELS: Record<string, string> = {
  'CTRL+C': 'Copy',
  'CMD+C': 'Copy',
  'CTRL+V': 'Paste',
  'CMD+V': 'Paste',
  'CTRL+X': 'Cut',
  'CMD+X': 'Cut',
  'CTRL+A': 'Select All',
  'CMD+A': 'Select All',
  'CTRL+Z': 'Undo',
  'CMD+Z': 'Undo',
  'CTRL+Y': 'Redo',
  'CMD+SHIFT+Z': 'Redo',
  'CTRL+S': 'Save',
  'CMD+S': 'Save',
  'CTRL+P': 'Quick Open',
  'CMD+P': 'Quick Open',
  'CTRL+SHIFT+P': 'Palette',
  'CMD+SHIFT+P': 'Palette',
  'CTRL+F': 'Find',
  'CMD+F': 'Find',
  'CTRL+W': 'Close Tab',
  'CMD+W': 'Close Tab',
  'CTRL+T': 'New Tab',
  'CMD+T': 'New Tab',
  'ALT+TAB': 'App Switch',
  'CMD+TAB': 'App Switch',
  'CTRL+`': 'Terminal',
  'CMD+`': 'Terminal',
  'CAPS': 'Caps Lock',
  'ESC': 'Escape',
  'TAB': 'Tab',
  'ENT': 'Enter',
  'BSPC': 'Backspace',
  'DEL': 'Delete',
  'SPACE': 'Space',
  'VOL+': 'Volume +',
  'VOL-': 'Volume -',
  'MUTE': 'Mute',
  'PLAY': 'Play/Pause',
  'NEXT': 'Next Track',
  'PREV': 'Prev Track',
};

const CODE_MAP: Record<string, { code: string; label: string }> = {
  CapsLock: { code: 'CAPS', label: 'Caps Lock' },
  Escape: { code: 'ESC', label: 'Escape' },
  Tab: { code: 'TAB', label: 'Tab' },
  Space: { code: 'SPACE', label: 'Space' },
  Enter: { code: 'ENT', label: 'Enter' },
  NumpadEnter: { code: 'ENT', label: 'Enter' },
  Backspace: { code: 'BSPC', label: 'Backspace' },
  Delete: { code: 'DEL', label: 'Delete' },
  Insert: { code: 'INS', label: 'Insert' },
  Home: { code: 'HOME', label: 'Home' },
  End: { code: 'END', label: 'End' },
  PageUp: { code: 'PGUP', label: 'Page Up' },
  PageDown: { code: 'PGDN', label: 'Page Down' },
  ArrowLeft: { code: 'LEFT', label: 'Left' },
  ArrowRight: { code: 'RGHT', label: 'Right' },
  ArrowUp: { code: 'UP', label: 'Up' },
  ArrowDown: { code: 'DOWN', label: 'Down' },
  PrintScreen: { code: 'PSCR', label: 'Print Screen' },
  ScrollLock: { code: 'SLCK', label: 'Scroll Lock' },
  Pause: { code: 'PAUS', label: 'Pause' },
  NumLock: { code: 'NLCK', label: 'Num Lock' },
  // Media Keys
  AudioVolumeUp: { code: 'VOL+', label: 'Volume +' },
  AudioVolumeDown: { code: 'VOL-', label: 'Volume -' },
  AudioVolumeMute: { code: 'MUTE', label: 'Mute' },
  MediaTrackNext: { code: 'NEXT', label: 'Next' },
  MediaTrackPrevious: { code: 'PREV', label: 'Prev' },
  MediaPlayPause: { code: 'PLAY', label: 'Play/Pause' },
  MediaStop: { code: 'STOP', label: 'Stop' },
  // Symbols
  Minus: { code: '-', label: 'Minus' },
  Equal: { code: '=', label: 'Equal' },
  BracketLeft: { code: '[', label: '[' },
  BracketRight: { code: ']', label: ']' },
  Backslash: { code: '\\', label: '\\' },
  Semicolon: { code: ';', label: ';' },
  Quote: { code: "'", label: "'" },
  Backquote: { code: '`', label: 'Terminal (` )' },
  Comma: { code: ',', label: ',' },
  Period: { code: '.', label: '.' },
  Slash: { code: '/', label: '/' },
  // Numpad Math
  NumpadAdd: { code: '+', label: 'Num +' },
  NumpadSubtract: { code: '-', label: 'Num -' },
  NumpadMultiply: { code: '*', label: 'Num *' },
  NumpadDivide: { code: '/', label: 'Num /' },
  NumpadDecimal: { code: '.', label: 'Num .' },
};

export function parseKeyboardEventToKMK(
  e: KeyboardEvent,
  osMode: 'mac' | 'win' | string = 'win'
): { code: string; label: string } {
  const isMac = osMode === 'mac';
  const code = e.code;
  const key = e.key;

  let base: { code: string; label: string } | null = null;

  // 1. Function Keys (F1-F24)
  if (/^F\d+$/.test(code)) {
    base = { code: code.toUpperCase(), label: code.toUpperCase() };
  }
  // 2. Letter keys (KeyA -> A)
  else if (/^Key[A-Z]$/.test(code)) {
    const letter = code.replace('Key', '').toUpperCase();
    base = { code: letter, label: letter };
  }
  // 3. Number keys (Digit0 -> 0)
  else if (/^Digit\d$/.test(code)) {
    const num = code.replace('Digit', '');
    base = { code: num, label: num };
  }
  // 4. Numpad numbers (Numpad0 -> 0)
  else if (/^Numpad\d$/.test(code)) {
    const num = code.replace('Numpad', '');
    base = { code: num, label: `Num ${num}` };
  }
  // 5. Look up special codes map (CapsLock, Esc, Enter, Arrow keys, etc.)
  else if (CODE_MAP[code]) {
    base = CODE_MAP[code];
  }
  // 6. Standalone modifier keys
  else if (code === 'ShiftLeft' || code === 'ShiftRight') {
    base = { code: 'SHIFT', label: 'Shift' };
  } else if (code === 'ControlLeft' || code === 'ControlRight') {
    base = { code: 'CTRL', label: 'Ctrl' };
  } else if (code === 'AltLeft' || code === 'AltRight') {
    base = { code: isMac ? 'OPT' : 'ALT', label: isMac ? 'Option' : 'Alt' };
  } else if (code === 'MetaLeft' || code === 'MetaRight') {
    base = { code: isMac ? 'CMD' : 'WIN', label: isMac ? 'Command' : 'Windows' };
  }
  // 7. Single char fallback
  else if (key && key.length === 1) {
    const upper = key.toUpperCase();
    base = { code: upper, label: upper };
  } else {
    base = { code: code.toUpperCase(), label: code };
  }

  // Collect active modifiers (if not pressing modifier itself as base)
  const isModifierKey = ['ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight'].includes(code);

  const mods = [];
  if (!isModifierKey) {
    if (e.ctrlKey) mods.push('CTRL');
    if (e.shiftKey) mods.push('SHIFT');
    if (e.altKey) mods.push(isMac ? 'OPT' : 'ALT');
    if (e.metaKey) mods.push(isMac ? 'CMD' : 'WIN');
  }

  // Construct final token
  let finalCode = base.code;
  if (mods.length > 0) {
    finalCode = `${mods.join('+')}+${base.code}`;
  }

  // Suggested Keycap label
  let suggestedLabel = COMMON_HOTKEY_LABELS[finalCode] || base.label || finalCode;
  if (mods.length > 0 && !COMMON_HOTKEY_LABELS[finalCode]) {
    suggestedLabel = finalCode;
  }

  return {
    code: finalCode,
    label: suggestedLabel,
  };
}
