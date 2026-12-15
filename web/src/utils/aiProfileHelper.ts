/**
 * AI Profile Assistant Helper
 * Generates structured prompts for LLMs (ChatGPT, Claude, Gemini, DeepSeek)
 * and robustly parses and validates user-pasted AI responses into MacroPad profiles.
 */

export const SUGGESTED_APPS = [
  { name: 'Excel / Sheets', desc: 'Formulas, paste values, insert rows, format', color: '#107C41' },
  { name: 'Photoshop', desc: 'Digital painting, photo retouching, brush adjustments', color: '#31A8FF' },
  { name: 'Blender', desc: '3D modeling, sculpting, and viewport navigation', color: '#F5792A' },
  { name: 'Figma', desc: 'UI/UX design, frame creation, alignment, and zoom', color: '#A259FF' },
  { name: 'VS Code', desc: 'Development, debugging, multi-cursor, and terminal', color: '#007ACC' },
  { name: 'Final Cut Pro', desc: 'Timeline scrub, blade tool, ripple edit, playback', color: '#00E5FF' },
  { name: 'DaVinci Resolve', desc: 'Color grading, timeline zoom, mark in/out, cut', color: '#FF5722' },
  { name: 'Discord & Streaming', desc: 'Mic mute, deafen, scene toggle, push-to-talk', color: '#5865F2' },
];

/**
 * Generate a strict, self-contained AI prompt for any app or workflow.
 */
export function generateAiProfilePrompt(appName = 'Excel / Sheets', details = '') {
  const targetDesc = details ? `${appName} (${details})` : appName;

  return `You are an expert keyboard shortcut designer for the "MacroPad Studio".
Please design an ergonomic, productive preset profile for: "${targetDesc}".

### Hardware Specifications:
- 3x3 Switch Matrix (exactly 9 keys):
  * Row 1: Key 1 (Top-Left), Key 2 (Top-Center), Key 3 (Top-Right)
  * Row 2: Key 4 (Mid-Left), Key 5 (Mid-Center), Key 6 (Mid-Right)
  * Row 3: Key 7 (Bottom-Left), Key 8 (Bottom-Center), Key 9 (Bottom-Right)
- Rotary Encoder Knob (Turn Left CCW, Turn Right CW, Knob Press Click).
- RGB Indicator LED (choose an iconic hex brand/theme color for the app).

### Rules & Formatting:
1. "name": App or workflow name (max 12 chars).
2. "color": Hex color string (e.g. "#107C41" for Excel, "#31A8FF" for Photoshop, "#F5792A" for Blender).
3. "encoder_label": Friendly description of the knob's job (max 16 chars, e.g. "Zoom", "Timeline Scrub").
4. "encoder_mac": [CCW_key, CW_key, Press_key] for macOS.
   CRITICAL: On macOS, use "OPT", "CMD", "SHIFT", "CTRL". NEVER output "ALT" for macOS!
5. "encoder_win": [CCW_key, CW_key, Press_key] for Windows (use "CTRL", "ALT", "SHIFT", "WIN").
6. "keymap_mac": Exactly 9 KMK keycodes for macOS.
   CRITICAL FOR MACOS: Apple keyboards DO NOT have an "ALT" key! ALWAYS use "OPT" (Option) instead of "ALT", and "CMD" (Command) instead of "CTRL" or "WIN" for standard Mac shortcuts (e.g., use "OPT+ENTER" NOT "ALT+ENTER", "CMD+C" NOT "CTRL+C", "CMD+OPT+V" NOT "CTRL+ALT+V"). NEVER output "ALT" for macOS!
7. "keymap_win": Exactly 9 KMK keycodes for Windows (use "CTRL+", "ALT+", "SHIFT+", "WIN+", "NO").
8. "key_labels": Exactly 9 human-friendly action labels for each button (max 16 chars each).
   On macOS, always write "Opt" or "Option" (NEVER "Alt").
9. Supported Keycodes: Standard alphanumeric ("A", "1"), modifiers (macOS: "CMD+", "OPT+", "CTRL+", "SHIFT+"; Windows: "CTRL+", "ALT+", "SHIFT+", "WIN+"), arrows ("UP", "DOWN", "LEFT", "RIGHT"), media ("VOL+", "VOL-", "MUTE", "MPLY", "MNXT", "MPRV"), navigation ("PAGEUP", "PAGEDOWN", "HOME", "END", "SPACE", "ENTER", "ESCAPE", "TAB").

Return ONLY valid JSON matching this exact structure (no surrounding conversational text, no markdown prose):
{
  "name": "${appName.slice(0, 12)}",
  "color": "#HEX_COLOR",
  "encoder_label": "Knob Function",
  "encoder_mac": ["CCW_KEY", "CW_KEY", "PRESS_KEY"],
  "encoder_win": ["CCW_KEY", "CW_KEY", "PRESS_KEY"],
  "keymap_mac": [
    "K1", "K2", "K3",
    "K4", "K5", "K6",
    "K7", "K8", "K9"
  ],
  "keymap_win": [
    "K1", "K2", "K3",
    "K4", "K5", "K6",
    "K7", "K8", "K9"
  ],
  "key_labels": [
    "Label 1", "Label 2", "Label 3",
    "Label 4", "Label 5", "Label 6",
    "Label 7", "Label 8", "Label 9"
  ]
}`;
}

/**
 * Normalizes a single keycode string (e.g. "Cmd+c" -> "CMD+C", "Ctrl-Alt-Del" -> "CTRL+ALT+DEL").
 * Correctly distinguishes macOS (Option/OPT, Command/CMD) vs Windows (Alt/ALT, Windows/WIN).
 */
export function normalizeKeycode(raw: unknown, targetOs: 'mac' | 'win' = 'mac'): string {
  if (!raw || typeof raw !== 'string') return 'NO';
  let s = raw.trim();
  if (!s || s === 'none' || s === 'null') return 'NO';

  // Standardize delimiter to +
  s = s.replace(/-/g, '+');

  // Common aliases
  const parts = s.split('+').map((p) => {
    const up = p.trim().toUpperCase();
    if (up === 'COMMAND' || up === 'CMD' || up === 'SUPER' || up === 'GUI') {
      return targetOs === 'win' ? 'WIN' : 'CMD';
    }
    if (up === 'CONTROL' || up === 'CTRL') return 'CTRL';
    if (up === 'OPTION' || up === 'OPT' || up === 'ALT' || up === 'LALT' || up === 'RALT') {
      return targetOs === 'mac' ? 'OPT' : 'ALT';
    }
    if (up === 'SHIFT' || up === 'LSHIFT' || up === 'RSHIFT') return 'SHIFT';
    if (up === 'WINDOWS' || up === 'WIN') {
      return targetOs === 'mac' ? 'CMD' : 'WIN';
    }
    if (up === 'RETURN') return 'ENTER';
    if (up === 'ESC') return 'ESCAPE';
    if (up === 'DEL') return 'DELETE';
    if (up === 'BS' || up === 'BKSP') return 'BACKSPACE';
    if (up === 'SPACEBAR') return 'SPACE';
    if (up === 'VOLUP' || up === 'VOLUME_UP' || up === 'VOL_UP') return 'VOL+';
    if (up === 'VOLDOWN' || up === 'VOLUME_DOWN' || up === 'VOL_DOWN') return 'VOL-';
    return up;
  });

  return parts.join('+');
}

import type { DeviceProfile } from '../types/macropad';

/**
 * Extracts and robustly parses a JSON profile from raw AI text.
 * Tolerates surrounding markdown, conversational remarks, and missing fields.
 */
export function parseAiProfile(rawText: string, currentOsMode: 'mac' | 'win' | string = 'mac'): DeviceProfile {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('Please paste the AI response text.');
  }

  // 1. Strip markdown code fences if present (```json ... ``` or ``` ...)
  let cleanText = rawText.trim();
  const jsonBlockMatch = cleanText.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (jsonBlockMatch && jsonBlockMatch[1]) {
    cleanText = jsonBlockMatch[1].trim();
  }

  // 2. Find outermost JSON object braces { ... }
  const firstBrace = cleanText.indexOf('{');
  const lastBrace = cleanText.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('No valid JSON object found in the pasted text. Make sure to copy the full AI response.');
  }

  const jsonSnippet = cleanText.substring(firstBrace, lastBrace + 1);

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(jsonSnippet) as Record<string, unknown>;
  } catch (err: unknown) {
    // Try minor JSON cleanup (trailing commas)
    try {
      const fixed = jsonSnippet.replace(/,\s*([}\]])/g, '$1');
      parsed = JSON.parse(fixed) as Record<string, unknown>;
    } catch {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`Invalid JSON syntax: ${msg}. Please check the pasted text.`);
    }
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Parsed result is not a valid JSON object.');
  }

  // 3. Extract and sanitize Profile fields
  const name = String(parsed.name || 'AI Preset').trim().slice(0, 12);
  let color = String(parsed.color || '#A259FF').trim();
  if (!/^#[0-9A-Fa-f]{6}$/.test(color)) {
    color = '#A259FF';
  }

  const encoderLabel = String(parsed.encoder_label || parsed.encoderLabel || 'Rotary Knob').trim().slice(0, 16);

  // 4. Resolve 9 keys for Mac and Win
  const rawKmMac: unknown[] = Array.isArray(parsed.keymap_mac)
    ? parsed.keymap_mac
    : Array.isArray(parsed.keymap)
    ? parsed.keymap
    : [];

  const rawKmWin: unknown[] = Array.isArray(parsed.keymap_win)
    ? parsed.keymap_win
    : Array.isArray(parsed.keymap)
    ? parsed.keymap
    : rawKmMac;

  const keymapMac = Array.from({ length: 9 }, (_, i) => normalizeKeycode(rawKmMac[i] || 'NO', 'mac'));
  const keymapWin = Array.from({ length: 9 }, (_, i) => normalizeKeycode(rawKmWin[i] || keymapMac[i] || 'NO', 'win'));

  // 5. Resolve 9 key labels
  const rawLabels: unknown[] = Array.isArray(parsed.key_labels)
    ? parsed.key_labels
    : Array.isArray(parsed.labels)
    ? parsed.labels
    : [];

  const keyLabels = Array.from({ length: 9 }, (_, i) => {
    const l = rawLabels[i];
    if (l && typeof l === 'string' && l.trim()) {
      let cleaned = l.trim().slice(0, 16);
      if (currentOsMode === 'mac') {
        cleaned = cleaned.replace(/\bAlt\b/gi, 'Opt');
      }
      return cleaned;
    }
    const fallbackCode = currentOsMode === 'mac' ? keymapMac[i] : keymapWin[i];
    return fallbackCode !== 'NO' ? fallbackCode : `Key ${i + 1}`;
  });

  // 6. Resolve Rotary Encoder [CCW, CW, Press]
  const rawEncMac: unknown[] = Array.isArray(parsed.encoder_mac)
    ? parsed.encoder_mac
    : Array.isArray(parsed.encoder)
    ? parsed.encoder
    : ['VOL-', 'VOL+', 'MUTE'];

  const rawEncWin: unknown[] = Array.isArray(parsed.encoder_win)
    ? parsed.encoder_win
    : Array.isArray(parsed.encoder)
    ? parsed.encoder
    : rawEncMac;

  const encoderMac = [
    normalizeKeycode(rawEncMac[0] || 'VOL-', 'mac'),
    normalizeKeycode(rawEncMac[1] || 'VOL+', 'mac'),
    normalizeKeycode(rawEncMac[2] || 'MUTE', 'mac'),
  ];

  const encoderWin = [
    normalizeKeycode(rawEncWin[0] || encoderMac[0], 'win'),
    normalizeKeycode(rawEncWin[1] || encoderMac[1], 'win'),
    normalizeKeycode(rawEncWin[2] || encoderMac[2], 'win'),
  ];

  const isWin = currentOsMode === 'win';

  return {
    name,
    color,
    icon: 'custom',
    encoder_label: encoderLabel,
    encoder_mac: encoderMac,
    encoder_win: encoderWin,
    encoder: isWin ? encoderWin : encoderMac,
    keymap_mac: keymapMac,
    keymap_win: keymapWin,
    keymap: isWin ? keymapWin : keymapMac,
    key_labels: keyLabels,
    os_mode: currentOsMode,
  };
}
