import React, { useState, useEffect, useRef } from 'react';
import { parseKeyboardEventToKMK } from '../utils/keystrokeRecorder';
import {
  Smile, Sparkles, Terminal, Check, Star, Keyboard, Flame, Briefcase,
  MessageSquareQuote, Sliders, Type, CircleDot, Clock, Plus, Trash2,
  Square, Timer, ChevronRight, Zap, ArrowRight, Layers
} from 'lucide-react';

function generateId() {
  return 'step_' + Math.random().toString(36).substr(2, 9);
}

function parseMacroStringToSteps(code) {
  if (!code || typeof code !== 'string') return [];
  const trimmed = code.trim();
  const upper = trimmed.toUpperCase();
  if (!upper.startsWith('MACRO(') || !trimmed.endsWith(')')) return [];
  const inner = trimmed.slice(6, -1).trim();
  if (!inner) return [];

  const tokens = inner.split(',').map((t) => t.trim()).filter(Boolean);
  const steps = [];

  for (const token of tokens) {
    const tUpper = token.toUpperCase();
    if (/^\d+$/.test(token)) {
      steps.push({
        id: generateId(),
        type: 'delay',
        ms: Math.max(0, Math.min(parseInt(token, 10), 10000)),
      });
    } else if (tUpper.startsWith('PRESS:')) {
      const k = token.slice(6).trim();
      steps.push({
        id: generateId(),
        type: 'action',
        action: 'PRESS',
        key: k,
        label: k,
      });
    } else if (tUpper.startsWith('RELEASE:')) {
      const k = token.slice(8).trim();
      steps.push({
        id: generateId(),
        type: 'action',
        action: 'RELEASE',
        key: k,
        label: k,
      });
    } else if (tUpper.startsWith('TAP:')) {
      const k = token.slice(4).trim();
      steps.push({
        id: generateId(),
        type: 'action',
        action: 'TAP',
        key: k,
        label: k,
      });
    } else {
      steps.push({
        id: generateId(),
        type: 'action',
        action: 'TAP',
        key: token,
        label: token,
      });
    }
  }
  return steps;
}

function stepsToMacroString(steps) {
  if (!steps || steps.length === 0) return 'MACRO()';
  const tokens = [];
  for (const s of steps) {
    if (s.type === 'delay') {
      const val = s.ms === '' || s.ms === undefined || s.ms === null ? 50 : parseInt(s.ms, 10);
      const ms = isNaN(val) ? 50 : Math.max(0, Math.min(val, 10000));
      tokens.push(String(ms));
    } else if (s.type === 'action') {
      const act = s.action || 'TAP';
      const k = (s.key || '').trim().toUpperCase();
      if (k) {
        tokens.push(`${act}:${k}`);
      }
    }
  }
  return `MACRO(${tokens.join(',')})`;
}

const QUICK_MACRO_KEYS = [
  { label: 'ESC', code: 'ESC' },
  { label: 'TAB', code: 'TAB' },
  { label: 'ENTER', code: 'ENT' },
  { label: 'SPACE', code: 'SPACE' },
  { label: 'BSPC', code: 'BSPC' },
  { label: 'CAPS', code: 'CAPS' },
  { label: 'UP', code: 'UP' },
  { label: 'DOWN', code: 'DOWN' },
  { label: 'LEFT', code: 'LEFT' },
  { label: 'RIGHT', code: 'RGHT' },
  { label: 'F5', code: 'F5' },
];

const MACRO_PRESETS = [
  {
    name: 'Hadoken (QCF 236P)',
    label: 'Hadoken',
    desc: 'Down ➔ Down-Forward ➔ Forward + Punch (Overlap)',
    steps: [
      { type: 'action', action: 'PRESS', key: 'DOWN', label: 'Down' },
      { type: 'delay', ms: 25 },
      { type: 'action', action: 'PRESS', key: 'RGHT', label: 'Right' },
      { type: 'delay', ms: 25 },
      { type: 'action', action: 'RELEASE', key: 'DOWN', label: 'Rel Down' },
      { type: 'delay', ms: 25 },
      { type: 'action', action: 'PRESS', key: 'J', label: 'Punch (J)' },
      { type: 'delay', ms: 30 },
      { type: 'action', action: 'RELEASE', key: 'RGHT', label: 'Rel Right' },
      { type: 'action', action: 'RELEASE', key: 'J', label: 'Rel Punch' },
    ],
  },
  {
    name: 'Shoryuken (DP 623P)',
    label: 'Dragon Punch',
    desc: 'Forward ➔ Down ➔ Down-Forward + Punch (Overlap)',
    steps: [
      { type: 'action', action: 'PRESS', key: 'RGHT', label: 'Right' },
      { type: 'delay', ms: 25 },
      { type: 'action', action: 'RELEASE', key: 'RGHT', label: 'Rel Right' },
      { type: 'delay', ms: 20 },
      { type: 'action', action: 'PRESS', key: 'DOWN', label: 'Down' },
      { type: 'delay', ms: 25 },
      { type: 'action', action: 'PRESS', key: 'RGHT', label: 'Right' },
      { type: 'delay', ms: 25 },
      { type: 'action', action: 'PRESS', key: 'J', label: 'Punch (J)' },
      { type: 'delay', ms: 30 },
      { type: 'action', action: 'RELEASE', key: 'DOWN', label: 'Rel Down' },
      { type: 'action', action: 'RELEASE', key: 'RGHT', label: 'Rel Right' },
      { type: 'action', action: 'RELEASE', key: 'J', label: 'Rel Punch' },
    ],
  },
  {
    name: 'Drive Impact (HP+HK)',
    label: 'Drive Impact',
    desc: 'Simultaneous heavy punch and heavy kick',
    steps: [
      { type: 'action', action: 'PRESS', key: 'U', label: 'HP (U)' },
      { type: 'action', action: 'PRESS', key: 'I', label: 'HK (I)' },
      { type: 'delay', ms: 35 },
      { type: 'action', action: 'RELEASE', key: 'U', label: 'Rel HP' },
      { type: 'action', action: 'RELEASE', key: 'I', label: 'Rel HK' },
    ],
  },
  {
    name: 'Esc ➔ Tab ➔ Enter',
    label: 'Esc Tab Enter',
    desc: 'Sequence through dialogs or web forms',
    steps: [
      { type: 'action', action: 'TAP', key: 'ESC', label: 'Escape' },
      { type: 'delay', ms: 100 },
      { type: 'action', action: 'TAP', key: 'TAB', label: 'Tab' },
      { type: 'delay', ms: 100 },
      { type: 'action', action: 'TAP', key: 'ENT', label: 'Enter' },
    ],
  },
  {
    name: 'Dev Restart',
    label: 'Dev Restart',
    desc: 'Cancel process (Ctrl+C), recall cmd, and Enter',
    steps: [
      { type: 'action', action: 'TAP', key: 'CTRL+C', label: 'Cancel' },
      { type: 'delay', ms: 250 },
      { type: 'action', action: 'TAP', key: 'UP', label: 'Recall' },
      { type: 'delay', ms: 100 },
      { type: 'action', action: 'TAP', key: 'ENT', label: 'Execute' },
    ],
  },
  {
    name: 'Quick Save & Reload',
    label: 'Save & Reload',
    desc: 'Save file then reload preview window',
    macSteps: [
      { type: 'action', action: 'TAP', key: 'CMD+S', label: 'Save' },
      { type: 'delay', ms: 150 },
      { type: 'action', action: 'TAP', key: 'CMD+R', label: 'Reload' },
    ],
    winSteps: [
      { type: 'action', action: 'TAP', key: 'CTRL+S', label: 'Save' },
      { type: 'delay', ms: 150 },
      { type: 'action', action: 'TAP', key: 'CTRL+R', label: 'Reload' },
    ],
  },
  {
    name: 'Double Tab & Select',
    label: 'Next Field',
    desc: 'Fast double-tab navigation and space select',
    steps: [
      { type: 'action', action: 'TAP', key: 'TAB', label: 'Tab' },
      { type: 'delay', ms: 80 },
      { type: 'action', action: 'TAP', key: 'TAB', label: 'Tab' },
      { type: 'delay', ms: 80 },
      { type: 'action', action: 'TAP', key: 'SPACE', label: 'Space' },
    ],
  },
];

const VALID_NAMED_KEYS = [
  'ENTER', 'RETURN', 'ESC', 'ESCAPE', 'SPACE', 'SPC', 'TAB',
  'BACKSPACE', 'BSPC', 'DELETE', 'DEL', 'INSERT', 'INS',
  'CAPS', 'CAPSLOCK', 'UP', 'DOWN', 'LEFT', 'RIGHT',
  'PAGEUP', 'PGUP', 'PAGEDOWN', 'PGDN', 'HOME', 'END',
  'VOL+', 'VOL-', 'VOLD', 'VOLU', 'MUTE', 'PLAY', 'PAUSE', 'NEXT', 'PREV', 'STOP',
  'MPRV', 'MPLY', 'MNXT', 'MSTP',
  'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12',
  'F13', 'F14', 'F15', 'F16', 'F17', 'F18', 'F19', 'F20', 'F21', 'F22', 'F23', 'F24',
  'PRINT_SCREEN', 'PRINTSCREEN', 'PSCR', 'SCROLL_LOCK', 'PAUSE_BREAK', 'NUM_LOCK', 'NO'
];

const PRESETS_LIBRARY_WIN = [
  {
    group: 'General & Windows',
    items: [
      { label: 'Copy', code: 'CTRL+C' },
      { label: 'Paste', code: 'CTRL+V' },
      { label: 'Cut', code: 'CTRL+X' },
      { label: 'Select All', code: 'CTRL+A' },
      { label: 'Undo', code: 'CTRL+Z' },
      { label: 'Redo', code: 'CTRL+Y' },
      { label: 'Save', code: 'CTRL+S' },
      { label: 'Find', code: 'CTRL+F' },
      { label: 'Lock Screen', code: 'WIN+L' },
      { label: 'File Explorer', code: 'WIN+E' },
      { label: 'Task View', code: 'WIN+TAB' },
      { label: 'Run Dialog', code: 'WIN+R' },
      { label: 'Caps Lock', code: 'CAPS' },
      { label: 'Escape', code: 'ESC' },
      { label: 'Emoji Picker', code: 'WIN+.' },
    ],
  },
  {
    group: 'VS Code & Dev',
    items: [
      { label: 'Quick Open', code: 'CTRL+P' },
      { label: 'Command Palette', code: 'CTRL+SHIFT+P' },
      { label: 'Terminal', code: 'CTRL+`' },
      { label: 'Sidebar Toggle', code: 'CTRL+B' },
      { label: 'Comment Line', code: 'CTRL+/' },
      { label: 'Format Code', code: 'SHIFT+ALT+F' },
      { label: 'Run / Debug', code: 'F5' },
      { label: 'Close Editor', code: 'CTRL+W' },
      { label: 'Split Editor', code: 'CTRL+\\' },
      { label: 'Go to Line', code: 'CTRL+G' },
    ],
  },
  {
    group: 'Navigation & Media',
    items: [
      { label: 'Page Up', code: 'PGUP' },
      { label: 'Page Down', code: 'PGDN' },
      { label: 'Home', code: 'HOME' },
      { label: 'End', code: 'END' },
      { label: 'Volume Up', code: 'VOL+' },
      { label: 'Volume Down', code: 'VOL-' },
      { label: 'Mute Audio', code: 'MUTE' },
      { label: 'Play / Pause', code: 'PLAY' },
      { label: 'Next Track', code: 'NEXT' },
      { label: 'Previous Track', code: 'PREV' },
    ],
  },
];

const PRESETS_LIBRARY_MAC = [
  {
    group: 'macOS Essentials',
    items: [
      { label: 'Copy', code: 'CMD+C' },
      { label: 'Paste', code: 'CMD+V' },
      { label: 'Cut', code: 'CMD+X' },
      { label: 'Select All', code: 'CMD+A' },
      { label: 'Undo', code: 'CMD+Z' },
      { label: 'Redo', code: 'CMD+SHIFT+Z' },
      { label: 'Save', code: 'CMD+S' },
      { label: 'Find', code: 'CMD+F' },
      { label: 'Spotlight', code: 'CMD+SPACE' },
      { label: 'App Switcher', code: 'CMD+TAB' },
      { label: 'Screenshot', code: 'CMD+SHIFT+4' },
      { label: 'Lock Mac', code: 'CTRL+CMD+Q' },
      { label: 'Caps Lock', code: 'CAPS' },
      { label: 'Escape', code: 'ESC' },
      { label: 'Emoji Picker', code: 'CTRL+CMD+SPACE' },
    ],
  },
  {
    group: 'VS Code & Dev (Mac)',
    items: [
      { label: 'Quick Open', code: 'CMD+P' },
      { label: 'Command Palette', code: 'CMD+SHIFT+P' },
      { label: 'Terminal', code: 'CTRL+`' },
      { label: 'Sidebar Toggle', code: 'CMD+B' },
      { label: 'Comment Line', code: 'CMD+/' },
      { label: 'Format Code', code: 'SHIFT+OPT+F' },
      { label: 'Run / Debug', code: 'F5' },
      { label: 'Close Editor', code: 'CMD+W' },
      { label: 'Split Editor', code: 'CMD+\\' },
    ],
  },
  {
    group: 'Navigation & Media',
    items: [
      { label: 'Page Up', code: 'PGUP' },
      { label: 'Page Down', code: 'PGDN' },
      { label: 'Home', code: 'HOME' },
      { label: 'End', code: 'END' },
      { label: 'Volume Up', code: 'VOL+' },
      { label: 'Volume Down', code: 'VOL-' },
      { label: 'Mute Audio', code: 'MUTE' },
      { label: 'Play / Pause', code: 'PLAY' },
      { label: 'Next Track', code: 'NEXT' },
      { label: 'Previous Track', code: 'PREV' },
    ],
  },
];

const EMOJI_REACTIONS = [
  { emoji: '😂', name: 'Joy', query: 'joy' },
  { emoji: '🔥', name: 'Fire', query: 'fire' },
  { emoji: '❤️', name: 'Heart', query: 'heart' },
  { emoji: '👍', name: 'Thumbs Up', query: 'thumbs' },
  { emoji: '🎉', name: 'Party', query: 'party' },
  { emoji: '🚀', name: 'Rocket', query: 'rocket' },
  { emoji: '✨', name: 'Sparkles', query: 'sparkles' },
  { emoji: '💀', name: 'Skull', query: 'skull' },
  { emoji: '👀', name: 'Eyes', query: 'eyes' },
  { emoji: '💯', name: '100', query: '100' },
  { emoji: '👏', name: 'Clap', query: 'clap' },
  { emoji: '🙌', name: 'Praise', query: 'hands' },
  { emoji: '🤔', name: 'Thinking', query: 'thinking' },
  { emoji: '😎', name: 'Cool', query: 'sunglasses' },
  { emoji: '🥳', name: 'Celebrate', query: 'partying' },
  { emoji: '😭', name: 'Sobbing', query: 'crying' },
  { emoji: '🫡', name: 'Salute', query: 'salute' },
  { emoji: '🤝', name: 'Handshake', query: 'handshake' },
  { emoji: '🤩', name: 'Star-Struck', query: 'star' },
  { emoji: '🤯', name: 'Mind Blown', query: 'exploding' },
  { emoji: '🎯', name: 'Target', query: 'target' },
  { emoji: '💪', name: 'Flex', query: 'muscle' },
  { emoji: '✌️', name: 'Peace', query: 'peace' },
  { emoji: '🍿', name: 'Popcorn', query: 'popcorn' },
];

const EMOJI_WORK = [
  { emoji: '🐛', name: 'Bug', query: 'bug' },
  { emoji: '💡', name: 'Idea', query: 'bulb' },
  { emoji: '✅', name: 'Check', query: 'check' },
  { emoji: '⚠️', name: 'Warning', query: 'warning' },
  { emoji: '⚡', name: 'Zap', query: 'zap' },
  { emoji: '☕', name: 'Coffee', query: 'coffee' },
  { emoji: '💻', name: 'Laptop', query: 'laptop' },
  { emoji: '🎨', name: 'Design', query: 'palette' },
  { emoji: '🔒', name: 'Lock', query: 'lock' },
  { emoji: '⭐', name: 'Star', query: 'star' },
  { emoji: '📌', name: 'Pin', query: 'pushpin' },
  { emoji: '📝', name: 'Notes', query: 'memo' },
  { emoji: '🔧', name: 'Wrench', query: 'wrench' },
  { emoji: '📦', name: 'Package', query: 'package' },
  { emoji: '🚀', name: 'Deploy', query: 'rocket' },
  { emoji: '🧪', name: 'Test', query: 'flask' },
];

const KAOMOJI_ITEMS = [
  { text: '¯\\_(ツ)_/¯', label: 'Shrug', query: 'shrug' },
  { text: '(╯°□°)╯︵ ┻━┻', label: 'Table Flip', query: 'angry' },
  { text: '┬─┬ノ( º _ ºノ)', label: 'Unflip', query: 'table' },
  { text: '(•‿•)', label: 'Happy', query: 'smile' },
  { text: '( ͡° ͜ʖ ͡°)', label: 'Lenny', query: 'smirk' },
  { text: 'ʕ•ᴥ•ʔ', label: 'Bear', query: 'bear' },
  { text: '♥', label: 'Heart', query: 'heart' },
  { text: '★', label: 'Star', query: 'star' },
  { text: '✓', label: 'Check', query: 'check' },
  { text: '♪', label: 'Music Note', query: 'musical' },
];

function detectKeyActionType(code) {
  if (!code || typeof code !== 'string') return 'keys';
  const trimmed = code.trim();
  const upper = trimmed.toUpperCase();

  if (upper.startsWith('MACRO(') && upper.endsWith(')')) {
    return 'macro';
  }

  if (
    upper === 'EMOJI_PICKER' ||
    upper === 'EMOJI' ||
    upper === 'WIN+.' ||
    upper === 'CTRL+CMD+SPACE' ||
    (upper.startsWith('EMOJI(') && upper.endsWith(')'))
  ) {
    return 'emoji';
  }

  if (upper.startsWith('TEXT(') && upper.endsWith(')')) {
    const inner = trimmed.slice(5, -1);
    const isKaomoji = KAOMOJI_ITEMS.some(
      (k) => k.text === inner || (k.label && k.label.toLowerCase() === inner.toLowerCase())
    );
    if (isKaomoji) return 'emoji';
    return 'text';
  }

  return 'keys';
}

export function KeyEditor({
  selectedKeyIdx,
  currentLabel,
  currentCode,
  onChangeKey,
  osMode = 'win',
}) {
  const cols = 3;
  const row = Math.floor(selectedKeyIdx / cols);
  const col = selectedKeyIdx % cols;
  const isMac = osMode === 'mac';
  const presets = isMac ? PRESETS_LIBRARY_MAC : PRESETS_LIBRARY_WIN;

  // Active Inspector Tab: 'keys' | 'macro' | 'text' | 'emoji'
  const detectedInitialType = detectKeyActionType(currentCode);
  const [activeTab, setActiveTab] = useState(detectedInitialType);
  const [emojiCategory, setEmojiCategory] = useState(() => {
    if (detectedInitialType === 'emoji') {
      const trimmed = (currentCode || '').trim();
      if (trimmed.toUpperCase().startsWith('TEXT(')) {
        return 'kaomoji';
      }
    }
    return 'reactions';
  });

  // Keystroke Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [lastRecorded, setLastRecorded] = useState(null);
  const recordBtnRef = useRef(null);

  // Decompose current code into modifiers and base key (only for standard key types)
  const isStandardKeyType = detectKeyActionType(currentCode) === 'keys';
  const effectiveCode = isStandardKeyType ? (currentCode || '') : '';
  const normalizedCode = effectiveCode
    .replace(/\bVOLD\b/g, 'VOL-')
    .replace(/\bVOLU\b/g, 'VOL+')
    .replace(/\bVOLUME_DOWN\b/g, 'VOL-')
    .replace(/\bVOLUME_UP\b/g, 'VOL+');

  const MOD_NAMES = new Set([
    'CTRL', 'LCTRL', 'RCTRL',
    'SHIFT', 'LSHIFT', 'RSHIFT',
    'ALT', 'LALT', 'RALT', 'OPT',
    'CMD', 'WIN', 'GUI', 'LGUI', 'RGUI'
  ]);

  const allTokens = normalizedCode
    .split('+')
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
  const modTokens = allTokens.filter((t) => MOD_NAMES.has(t));
  const baseTokens = allTokens.filter((t) => !MOD_NAMES.has(t));
  const baseKey = baseTokens.length > 0 ? baseTokens[baseTokens.length - 1] : '';
  const mods = new Set(modTokens);

  const hasCtrl = mods.has('CTRL') || mods.has('LCTRL');
  const hasShift = mods.has('SHIFT') || mods.has('LSHIFT');
  const hasAlt = mods.has('ALT') || mods.has('LALT') || mods.has('OPT');
  const hasCmd = mods.has('CMD') || mods.has('WIN') || mods.has('GUI') || mods.has('LGUI');

  // Keystroke recording listener
  useEffect(() => {
    if (!isRecording) return;

    const handleKeyDown = (e) => {
      e.preventDefault();
      e.stopPropagation();

      if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) {
        return;
      }

      const result = parseKeyboardEventToKMK(e, osMode);
      if (result && result.code) {
        onChangeKey(result.label, result.code);
        setLastRecorded(result.code);
        setIsRecording(false);
      }
    };

    const handleKeyUp = (e) => {
      if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) {
        const result = parseKeyboardEventToKMK(e, osMode);
        if (result && result.code) {
          onChangeKey(result.label, result.code);
          setLastRecorded(result.code);
          setIsRecording(false);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    window.addEventListener('keyup', handleKeyUp, { capture: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
      window.removeEventListener('keyup', handleKeyUp, { capture: true });
    };
  }, [isRecording, osMode, onChangeKey]);

  const isTextMacro = (currentCode || '').toUpperCase().startsWith('TEXT(');
  const textMacroValue = isTextMacro
    ? (currentCode || '').slice(5, -1)
    : '';

  // Macro Studio State
  const [isRecordingMacro, setIsRecordingMacro] = useState(false);
  const [macroTimingMode, setMacroTimingMode] = useState('recorded'); // 'recorded' | '50' | '100'
  const [macroSteps, setMacroSteps] = useState(() => {
    return detectedInitialType === 'macro' ? parseMacroStringToSteps(currentCode) : [];
  });
  const lastMacroTimeRef = useRef(null);
  const modifierPressedRef = useRef(null);

  // Auto-switch tab and sync state whenever selected key changes
  const prevKeyIdxRef = useRef(selectedKeyIdx);
  useEffect(() => {
    if (prevKeyIdxRef.current !== selectedKeyIdx) {
      prevKeyIdxRef.current = selectedKeyIdx;
      setIsRecording(false);
      setIsRecordingMacro(false);
      setLastRecorded(null);
      lastMacroTimeRef.current = null;
      modifierPressedRef.current = null;

      const type = detectKeyActionType(currentCode);
      setActiveTab(type);
      if (type === 'macro') {
        setMacroSteps(parseMacroStringToSteps(currentCode));
      } else {
        setMacroSteps([]);
      }
      if (type === 'emoji' && (currentCode || '').trim().toUpperCase().startsWith('TEXT(')) {
        setEmojiCategory('kaomoji');
      }
    }
  }, [selectedKeyIdx, currentCode]);

  // Keep macroSteps in sync when currentCode changes externally on the macro tab
  useEffect(() => {
    const upper = (currentCode || '').trim().toUpperCase();
    if (upper.startsWith('MACRO(')) {
      const generated = stepsToMacroString(macroSteps);
      if (generated !== currentCode) {
        setMacroSteps(parseMacroStringToSteps(currentCode));
      }
    } else if (activeTab !== 'macro') {
      if (macroSteps.length > 0) {
        setMacroSteps([]);
      }
    }
  }, [currentCode, activeTab]);

  // Live Macro Recording Listener
  useEffect(() => {
    if (!isRecordingMacro) return;

    const handleMacroKeyDown = (e) => {
      e.preventDefault();
      e.stopPropagation();

      if (e.repeat) return;

      if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) {
        modifierPressedRef.current = e.key;
        return;
      }

      modifierPressedRef.current = null;
      const result = parseKeyboardEventToKMK(e, osMode);
      if (!result || !result.code) return;

      const now = performance.now();
      let delayMs = 100;
      if (macroTimingMode === '50') {
        delayMs = 50;
      } else if (macroTimingMode === '100') {
        delayMs = 100;
      } else {
        if (lastMacroTimeRef.current !== null) {
          const rawDelta = Math.round(now - lastMacroTimeRef.current);
          delayMs = Math.max(20, Math.min(rawDelta, 5000));
        } else {
          delayMs = 0;
        }
      }
      lastMacroTimeRef.current = now;

      const newStepKey = {
        id: generateId(),
        type: 'action',
        action: 'TAP',
        key: result.code,
        label: result.label || result.code,
      };

      setMacroSteps((prev) => {
        const next = [...prev];
        if (next.length > 0 && delayMs > 0) {
          next.push({
            id: generateId(),
            type: 'delay',
            ms: delayMs,
          });
        }
        next.push(newStepKey);
        const macroStr = stepsToMacroString(next);
        const autoLabel = currentLabel && !currentLabel.startsWith('Key ') ? currentLabel : `Macro (${next.filter((s) => s.type === 'action').length} keys)`;
        onChangeKey(autoLabel, macroStr);
        return next;
      });
    };

    const handleMacroKeyUp = (e) => {
      if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) {
        if (modifierPressedRef.current === e.key) {
          modifierPressedRef.current = null;
          const result = parseKeyboardEventToKMK(e, osMode);
          if (!result || !result.code) return;

          const now = performance.now();
          let delayMs = 100;
          if (macroTimingMode === '50') {
            delayMs = 50;
          } else if (macroTimingMode === '100') {
            delayMs = 100;
          } else {
            if (lastMacroTimeRef.current !== null) {
              const rawDelta = Math.round(now - lastMacroTimeRef.current);
              delayMs = Math.max(20, Math.min(rawDelta, 5000));
            } else {
              delayMs = 0;
            }
          }
          lastMacroTimeRef.current = now;

          const newStepKey = {
            id: generateId(),
            type: 'action',
            action: 'TAP',
            key: result.code,
            label: result.label || result.code,
          };

          setMacroSteps((prev) => {
            const next = [...prev];
            if (next.length > 0 && delayMs > 0) {
              next.push({
                id: generateId(),
                type: 'delay',
                ms: delayMs,
              });
            }
            next.push(newStepKey);
            const macroStr = stepsToMacroString(next);
            const autoLabel = currentLabel && !currentLabel.startsWith('Key ') ? currentLabel : `Macro (${next.filter((s) => s.type === 'action').length} keys)`;
            onChangeKey(autoLabel, macroStr);
            return next;
          });
        }
      }
    };

    window.addEventListener('keydown', handleMacroKeyDown, { capture: true });
    window.addEventListener('keyup', handleMacroKeyUp, { capture: true });
    return () => {
      window.removeEventListener('keydown', handleMacroKeyDown, { capture: true });
      window.removeEventListener('keyup', handleMacroKeyUp, { capture: true });
    };
  }, [isRecordingMacro, macroTimingMode, osMode, currentLabel, onChangeKey]);

  const handleStartMacroRecording = (append = false) => {
    if (!append) {
      setMacroSteps([]);
      onChangeKey(currentLabel, 'MACRO()');
    }
    lastMacroTimeRef.current = null;
    modifierPressedRef.current = null;
    setIsRecordingMacro(true);
  };

  const handleStopMacroRecording = () => {
    setIsRecordingMacro(false);
    lastMacroTimeRef.current = null;
    modifierPressedRef.current = null;
  };

  const handleUpdateStepDelay = (id, newMs) => {
    if (newMs === '') {
      setMacroSteps((prev) => {
        const next = prev.map((s) => (s.id === id ? { ...s, ms: '' } : s));
        onChangeKey(currentLabel, stepsToMacroString(next));
        return next;
      });
      return;
    }
    const val = parseInt(newMs, 10);
    if (isNaN(val)) return;
    const clamped = Math.max(0, Math.min(val, 10000));
    setMacroSteps((prev) => {
      const next = prev.map((s) => (s.id === id ? { ...s, ms: clamped } : s));
      onChangeKey(currentLabel, stepsToMacroString(next));
      return next;
    });
  };

  const handleBlurStepDelay = (id) => {
    setMacroSteps((prev) => {
      const next = prev.map((s) => {
        if (s.id !== id) return s;
        const val = parseInt(s.ms, 10);
        const finalMs = isNaN(val) || s.ms === '' ? 50 : Math.max(0, Math.min(val, 10000));
        return { ...s, ms: finalMs };
      });
      onChangeKey(currentLabel, stepsToMacroString(next));
      return next;
    });
  };

  const handleUpdateStepAction = (id, newAction) => {
    setMacroSteps((prev) => {
      const next = prev.map((s) => (s.id === id ? { ...s, action: newAction } : s));
      onChangeKey(currentLabel, stepsToMacroString(next));
      return next;
    });
  };

  const handleDeleteStep = (id) => {
    setMacroSteps((prev) => {
      const idx = prev.findIndex((s) => s.id === id);
      if (idx === -1) return prev;
      const target = prev[idx];
      let next = [...prev];
      if (target.type === 'action') {
        if (idx > 0 && next[idx - 1].type === 'delay') {
          next.splice(idx - 1, 2);
        } else if (idx + 1 < next.length && next[idx + 1].type === 'delay') {
          next.splice(idx, 2);
        } else {
          next.splice(idx, 1);
        }
      } else {
        next.splice(idx, 1);
      }
      onChangeKey(currentLabel, stepsToMacroString(next));
      return next;
    });
  };

  const handleNormalizeDelays = (ms) => {
    setMacroSteps((prev) => {
      const next = prev.map((s) => (s.type === 'delay' ? { ...s, ms } : s));
      onChangeKey(currentLabel, stepsToMacroString(next));
      return next;
    });
  };

  const handleQuickAddKey = (keyCode, keyLabel) => {
    setMacroSteps((prev) => {
      const next = [...prev];
      const defaultDelay = macroTimingMode === '50' ? 50 : 100;
      if (next.length > 0) {
        next.push({ id: generateId(), type: 'delay', ms: defaultDelay });
      }
      next.push({
        id: generateId(),
        type: 'action',
        action: 'TAP',
        key: keyCode,
        label: keyLabel || keyCode,
      });
      const macroStr = stepsToMacroString(next);
      const autoLabel = currentLabel && !currentLabel.startsWith('Key ') ? currentLabel : `Macro (${next.filter((s) => s.type === 'action').length} keys)`;
      onChangeKey(autoLabel, macroStr);
      return next;
    });
  };

  const handleAddDelayManual = (ms = 100) => {
    setMacroSteps((prev) => {
      const next = [...prev, { id: generateId(), type: 'delay', ms }];
      onChangeKey(currentLabel, stepsToMacroString(next));
      return next;
    });
  };

  const handleClearMacro = () => {
    setMacroSteps([]);
    onChangeKey(currentLabel, 'MACRO()');
  };

  const handleApplyPreset = (preset) => {
    const rawSteps = isMac && preset.macSteps ? preset.macSteps : (preset.steps || preset.winSteps);
    const stepsWithIds = rawSteps.map((s) => ({
      ...s,
      id: generateId(),
    }));
    setMacroSteps(stepsWithIds);
    onChangeKey(preset.label, stepsToMacroString(stepsWithIds));
  };

  const isInvalidBaseKey =
    baseKey.length > 1 &&
    !VALID_NAMED_KEYS.includes(baseKey) &&
    !VALID_NAMED_KEYS.some((k) => k.startsWith(baseKey));

  const toggleMod = (modName) => {
    const newMods = [];
    if (modName === 'CTRL' ? !hasCtrl : hasCtrl) newMods.push('CTRL');
    if (modName === 'SHIFT' ? !hasShift : hasShift) newMods.push('SHIFT');
    const wantAlt = modName === 'ALT' || modName === 'OPT' ? !hasAlt : hasAlt;
    if (wantAlt) newMods.push(isMac ? 'OPT' : 'ALT');
    const wantCmd = modName === 'CMD' || modName === 'WIN' ? !hasCmd : hasCmd;
    if (wantCmd) newMods.push(isMac ? 'CMD' : 'WIN');

    const newCode =
      newMods.length > 0
        ? baseKey
          ? `${newMods.join('+')}+${baseKey}`
          : newMods.join('+')
        : baseKey;
    onChangeKey(currentLabel, newCode);
  };

  const handleBaseKeyChange = (val) => {
    let raw = val.trim().toUpperCase();

    // Restrict multi-letter entry: only allow if it's a valid named key or prefix
    if (raw.length > 1) {
      const isNamedPrefix = VALID_NAMED_KEYS.some((k) => k.startsWith(raw));
      if (!isNamedPrefix && !VALID_NAMED_KEYS.includes(raw)) {
        // Not a prefix of any valid key -> enforce single key by taking latest char
        raw = raw.slice(-1);
      }
    }

    const activeMods = [];
    if (hasCtrl) activeMods.push('CTRL');
    if (hasShift) activeMods.push('SHIFT');
    if (hasAlt) activeMods.push(isMac ? 'OPT' : 'ALT');
    if (hasCmd) activeMods.push(isMac ? 'CMD' : 'WIN');

    const newCode =
      activeMods.length > 0
        ? raw
          ? `${activeMods.join('+')}+${raw}`
          : activeMods.join('+')
        : raw;
    onChangeKey(currentLabel, newCode);
  };

  const handleTextMacroChange = (val) => {
    const code = val ? `TEXT(${val})` : 'TEXT()';
    onChangeKey(currentLabel, code);
  };

  const handlePresetSelect = (preset) => {
    const code = isMac ? preset.code.replace(/\bALT\b/g, 'OPT') : preset.code;
    onChangeKey(preset.label, code);
  };

  const handleEmojiSelect = (item) => {
    // Automated emoji macro: opens picker, searches keyword, and selects & inserts the emoji!
    const query = item.query || item.name.toLowerCase();
    const emojiCode = `EMOJI(${query})`;
    const label = `${item.emoji} ${item.name}`;
    onChangeKey(label, emojiCode);
  };

  const handleKaomojiSelect = (item) => {
    // Kaomoji are ASCII text expressions: bind as TEXT macro so they type directly!
    const textStr = item.text || item.label;
    onChangeKey(item.label || item.text, `TEXT(${textStr})`);
  };

  const handleSystemEmojiPicker = () => {
    // Opens the blank system emoji picker so the user can browse anything
    onChangeKey('Emoji Panel', 'EMOJI_PICKER');
  };

  const handleSelectTabKeys = () => {
    setActiveTab('keys');
    setMacroSteps([]);
    const curType = detectKeyActionType(currentCode);
    if (curType !== 'keys') {
      onChangeKey(currentLabel, 'NO');
    }
  };

  const handleSelectTabMacro = () => {
    setActiveTab('macro');
    const curType = detectKeyActionType(currentCode);
    if (curType !== 'macro') {
      if (currentCode && currentCode !== 'NO') {
        const initial = [{
          id: generateId(),
          type: 'action',
          action: 'TAP',
          key: currentCode,
          label: currentLabel || currentCode,
        }];
        setMacroSteps(initial);
        onChangeKey(currentLabel, stepsToMacroString(initial));
      } else {
        setMacroSteps([]);
        onChangeKey(currentLabel, 'MACRO()');
      }
    } else {
      setMacroSteps(parseMacroStringToSteps(currentCode));
    }
  };

  const handleSelectTabText = () => {
    setActiveTab('text');
    setMacroSteps([]);
    const curType = detectKeyActionType(currentCode);
    if (curType !== 'text') {
      onChangeKey(currentLabel, 'TEXT()');
    }
  };

  const handleSelectTabEmoji = () => {
    setActiveTab('emoji');
    setMacroSteps([]);
    const curType = detectKeyActionType(currentCode);
    if (curType !== 'emoji') {
      onChangeKey('Emoji Panel', 'EMOJI_PICKER');
    }
  };

  return (
    <div className="studio-card inspector-card">
      <div className="studio-card-header">
        <div className="card-heading">
          <Sliders size={16} color="var(--accent)" />
          <span>Key #{selectedKeyIdx + 1} Inspector</span>
        </div>
        <span className="card-subtext">
          Matrix: Row {row}, Col {col}
        </span>
      </div>

      {/* Mode Switcher Tabs */}
      <div className="inspector-mode-tabs" style={{ marginBottom: '12px' }}>
        <button
          type="button"
          className={`inspector-mode-tab ${activeTab === 'keys' ? 'active' : ''}`}
          onClick={handleSelectTabKeys}
        >
          <Keyboard size={14} />
          <span>Standard Keys</span>
          {detectKeyActionType(currentCode) === 'keys' && <span className="tab-active-dot" title="Active binding on this key" />}
        </button>
        <button
          type="button"
          className={`inspector-mode-tab ${activeTab === 'macro' ? 'active' : ''}`}
          onClick={handleSelectTabMacro}
        >
          <CircleDot size={14} />
          <span>Macro Studio</span>
          {detectKeyActionType(currentCode) === 'macro' && <span className="tab-active-dot" title="Active binding on this key" />}
        </button>
        <button
          type="button"
          className={`inspector-mode-tab ${activeTab === 'text' ? 'active' : ''}`}
          onClick={handleSelectTabText}
        >
          <Type size={14} />
          <span>Text String Macro</span>
          {detectKeyActionType(currentCode) === 'text' && <span className="tab-active-dot" title="Active binding on this key" />}
        </button>
        <button
          type="button"
          className={`inspector-mode-tab ${activeTab === 'emoji' ? 'active' : ''}`}
          onClick={handleSelectTabEmoji}
        >
          <Smile size={14} />
          <span>Emoji & Kaomoji</span>
          {detectKeyActionType(currentCode) === 'emoji' && <span className="tab-active-dot" title="Active binding on this key" />}
        </button>
      </div>

      {activeTab === 'keys' && (
        <>
          {/* Interactive Keystroke Recorder */}
          <div style={{ marginBottom: '14px' }}>
            <button
              ref={recordBtnRef}
              type="button"
              className={`record-keystroke-btn ${isRecording ? 'recording' : ''}`}
              onClick={() => setIsRecording((prev) => !prev)}
              title="Click then press any key on your keyboard to bind it automatically"
            >
              <div className="record-btn-content">
                <span className={`record-pulse-dot ${isRecording ? 'active' : ''}`} />
                <span className="record-btn-text">
                  {isRecording ? (
                    'Listening... Press any key on your keyboard (e.g. CapsLock, Esc, Ctrl+C)'
                  ) : (
                    <>
                      <Keyboard size={15} style={{ display: 'inline', verticalAlign: '-2px', marginRight: '6px' }} />
                      Record Keystroke (Press Any Key to Bind)
                    </>
                  )}
                </span>
              </div>
              {isRecording && <span className="record-cancel-tag">Click to cancel</span>}
              {!isRecording && lastRecorded && (
                <span className="record-success-tag">
                  <Check size={12} strokeWidth={3} style={{ display: 'inline', verticalAlign: '-1px', marginRight: '3px' }} />
                  Bound {lastRecorded}
                </span>
              )}
            </button>
          </div>

          <div className="key-editor-grid">
            {/* Keycap Display Label */}
            <div className="form-field">
              <label className="form-label">Keycap Label (Max 16 chars)</label>
              <input
                type="text"
                maxLength={16}
                value={currentLabel || ''}
                onChange={(e) => onChangeKey(e.target.value, currentCode)}
                placeholder={`e.g. Key ${selectedKeyIdx + 1}`}
              />
            </div>

            {/* Modifier Switches */}
            <div className="form-field">
              <label className="form-label">Modifier Keys</label>
              <div className="modifier-switches">
                <button
                  type="button"
                  className={`mod-toggle-btn ${hasCtrl ? 'active' : ''}`}
                  onClick={() => toggleMod('CTRL')}
                >
                  Ctrl
                </button>
                <button
                  type="button"
                  className={`mod-toggle-btn ${hasShift ? 'active' : ''}`}
                  onClick={() => toggleMod('SHIFT')}
                >
                  Shift
                </button>
                <button
                  type="button"
                  className={`mod-toggle-btn ${hasAlt ? 'active' : ''}`}
                  onClick={() => toggleMod('ALT')}
                >
                  {isMac ? '⌥ Opt' : 'Alt'}
                </button>
                <button
                  type="button"
                  className={`mod-toggle-btn ${hasCmd ? 'active' : ''}`}
                  onClick={() => toggleMod(isMac ? 'CMD' : 'WIN')}
                >
                  {isMac ? '⌘ Cmd' : '⊞ Win'}
                </button>
              </div>
            </div>

            {/* Base Keycode Token */}
            <div className="form-field">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <label className="form-label" style={{ margin: 0 }}>Base Key Action (Single Key Only)</label>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  1 physical keycode
                </span>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  value={baseKey}
                  onChange={(e) => handleBaseKeyChange(e.target.value)}
                  placeholder="e.g. A, B, ENTER, ESC, TAB, SPACE"
                  style={{
                    borderColor: isInvalidBaseKey ? 'var(--danger, #ef4444)' : undefined,
                    flex: 1
                  }}
                />
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) handleBaseKeyChange(e.target.value);
                  }}
                  title="Quick Pick Base Key"
                  style={{ width: '135px', fontSize: '0.8rem' }}
                >
                  <option value="">Quick Pick Key...</option>
                  <optgroup label="Alphas">
                    {'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Numbers">
                    {'0123456789'.split('').map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Editing & Nav">
                    <option value="ENTER">Enter / Return</option>
                    <option value="ESC">Escape</option>
                    <option value="SPACE">Space</option>
                    <option value="TAB">Tab</option>
                    <option value="BSPC">Backspace</option>
                    <option value="DEL">Delete</option>
                    <option value="CAPS">Caps Lock</option>
                    <option value="UP">Arrow Up</option>
                    <option value="DOWN">Arrow Down</option>
                    <option value="LEFT">Arrow Left</option>
                    <option value="RIGHT">Arrow Right</option>
                    <option value="PGUP">Page Up</option>
                    <option value="PGDN">Page Down</option>
                    <option value="HOME">Home</option>
                    <option value="END">End</option>
                  </optgroup>
                  <optgroup label="Function Keys">
                    {Array.from({ length: 12 }, (_, i) => `F${i + 1}`).map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Media">
                    <option value="VOL+">Volume Up</option>
                    <option value="VOL-">Volume Down</option>
                    <option value="MUTE">Mute</option>
                    <option value="PLAY">Play / Pause</option>
                    <option value="NEXT">Next Track</option>
                    <option value="PREV">Prev Track</option>
                  </optgroup>
                </select>
              </div>

              {isInvalidBaseKey ? (
                <div style={{
                  marginTop: '6px',
                  padding: '6px 10px',
                  borderRadius: '6px',
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.25)',
                  color: 'var(--danger, #ef4444)',
                  fontSize: '0.78rem',
                }}>
                  ⚠️ Single keycode only. "{baseKey}" is not a recognized key. Standard keys trigger 1 key at a time. To type multi-character phrases or words, use the <strong>Text String Macro</strong> tab.
                </div>
              ) : (
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                  Standard keys trigger 1 physical key. For typing words or commands, use <strong>Text String Macro</strong> tab.
                </span>
              )}
            </div>

            {/* Presets Library */}
            <div className="form-field">
              <label className="form-label">Load Action Preset ({isMac ? 'macOS' : 'Windows'})</label>
              <select
                value=""
                onChange={(e) => {
                  const val = e.target.value;
                  if (!val) return;
                  const [code, label] = val.split('|');
                  handlePresetSelect({ label, code });
                }}
              >
                <option value="">-- Select from Library --</option>
                {presets.map((group, gIdx) => (
                  <optgroup key={gIdx} label={group.group}>
                    {group.items.map((item, iIdx) => (
                      <option key={iIdx} value={`${item.code}|${item.label}`}>
                        {item.label} ({isMac ? item.code.replace(/\bALT\b/g, 'OPT') : item.code})
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            {/* Keycode Preview */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'var(--bg-subtle)',
                padding: '8px 12px',
                borderRadius: '6px',
                border: '1px solid var(--border-color)',
              }}
            >
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Bound Keycode String:</span>
              <code
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.85rem',
                  color: 'var(--accent)',
                  fontWeight: 700,
                }}
              >
                {isMac ? (currentCode || 'NO').replace(/\bALT\b/g, 'OPT') : (currentCode || 'NO')}
              </code>
            </div>
          </div>
        </>
      )}

      {activeTab === 'text' && (
        <div className="text-macro-section" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="form-field">
            <label className="form-label">Text / Phrase to Type Sequentially</label>
            <input
              type="text"
              value={textMacroValue}
              onChange={(e) => handleTextMacroChange(e.target.value)}
              placeholder="e.g. git commit -m 'update', console.log"
              style={{ fontSize: '0.95rem', fontWeight: 600, letterSpacing: '0.5px' }}
            />
            <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
              Pressing this key types the entire sequence of characters automatically into whatever app is open.
            </span>
          </div>

          <div className="form-field">
            <label className="form-label">Keycap Label (Max 16 chars)</label>
            <input
              type="text"
              maxLength={16}
              value={currentLabel || ''}
              onChange={(e) => onChangeKey(e.target.value, currentCode)}
              placeholder={`e.g. Key ${selectedKeyIdx + 1}`}
            />
          </div>

          {/* Keycode Preview */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'var(--bg-subtle)',
              padding: '8px 12px',
              borderRadius: '6px',
              border: '1px solid var(--border-color)',
            }}
          >
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Bound Keycode String:</span>
            <code
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.85rem',
                color: 'var(--accent)',
                fontWeight: 700,
              }}
            >
              {currentCode || 'NO'}
            </code>
          </div>
        </div>
      )}

      {activeTab === 'emoji' && (
        /* Emoji & Reactions Section */
        <div className="emoji-inspector-section">
          {/* OS Emoji Panel Launcher */}
          <div className="emoji-system-banner" onClick={handleSystemEmojiPicker}>
            <div className="emoji-system-icon">
              <Sparkles size={20} color="var(--accent)" />
            </div>
            <div className="emoji-system-text">
              <div className="emoji-system-title">
                System Emoji Picker ({isMac ? '⌃⌘Space' : 'Win + .'})
              </div>
              <div className="emoji-system-sub">
                Instantly opens the native {isMac ? 'macOS Character Viewer' : 'Windows Emoji Panel'} anywhere!
              </div>
            </div>
            <button type="button" className="primary" style={{ fontSize: '0.74rem', padding: '4px 10px' }}>
              Bind Key
            </button>
          </div>

          {/* Emoji Category Navigation */}
          <div className="emoji-category-pills">
            <button
              type="button"
              className={`emoji-cat-btn ${emojiCategory === 'reactions' ? 'active' : ''}`}
              onClick={() => setEmojiCategory('reactions')}
            >
              <Flame size={13} />
              <span>Reactions ({EMOJI_REACTIONS.length})</span>
            </button>
            <button
              type="button"
              className={`emoji-cat-btn ${emojiCategory === 'work' ? 'active' : ''}`}
              onClick={() => setEmojiCategory('work')}
            >
              <Briefcase size={13} />
              <span>Work & Dev ({EMOJI_WORK.length})</span>
            </button>
            <button
              type="button"
              className={`emoji-cat-btn ${emojiCategory === 'kaomoji' ? 'active' : ''}`}
              onClick={() => setEmojiCategory('kaomoji')}
            >
              <MessageSquareQuote size={13} />
              <span>Kaomoji ({KAOMOJI_ITEMS.length})</span>
            </button>
          </div>

          {/* Emoji Tiles Grid */}
          {emojiCategory === 'reactions' && (
            <div className="emoji-grid">
              {EMOJI_REACTIONS.map((item, idx) => (
                <div
                  key={idx}
                  className="emoji-tile"
                  onClick={() => handleEmojiSelect(item)}
                  title={`${item.emoji} ${item.name} — Click to bind`}
                >
                  <span className="emoji-char">{item.emoji}</span>
                  <span className="emoji-name">{item.name}</span>
                </div>
              ))}
            </div>
          )}

          {emojiCategory === 'work' && (
            <div className="emoji-grid">
              {EMOJI_WORK.map((item, idx) => (
                <div
                  key={idx}
                  className="emoji-tile"
                  onClick={() => handleEmojiSelect(item)}
                  title={`${item.emoji} ${item.name} — Click to bind`}
                >
                  <span className="emoji-char">{item.emoji}</span>
                  <span className="emoji-name">{item.name}</span>
                </div>
              ))}
            </div>
          )}

          {emojiCategory === 'kaomoji' && (
            <div className="kaomoji-grid">
              {KAOMOJI_ITEMS.map((item, idx) => (
                <div
                  key={idx}
                  className="kaomoji-tile"
                  onClick={() => handleKaomojiSelect(item)}
                  title={`Bind ${item.text}`}
                >
                  <span className="kaomoji-text">{item.text}</span>
                  <span className="kaomoji-label">{item.label}</span>
                </div>
              ))}
            </div>
          )}

          {/* Current Key Status */}
          <div
            style={{
              marginTop: '12px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'var(--bg-subtle)',
              padding: '8px 12px',
              borderRadius: '6px',
              border: '1px solid var(--border-color)',
            }}
          >
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Active Key Label:</span>
            <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-main)' }}>
              {currentLabel || 'No Label'}
            </span>
          </div>
        </div>
      )}
      {/* Macro Studio Tab */}
      {activeTab === 'macro' && (
        <div className="macro-studio-container">
          {/* Top Live Recorder Banner */}
          <div className={`macro-record-banner ${isRecordingMacro ? 'recording' : ''}`}>
            <div className="macro-record-left">
              <span className={`record-pulse-dot ${isRecordingMacro ? 'active' : ''}`} />
              <div className="macro-record-meta">
                <span className="macro-record-title">
                  {isRecordingMacro ? '🔴 Recording Keystrokes & Delays...' : 'Keystroke & Timing Recorder'}
                </span>
                <span className="macro-record-sub">
                  {isRecordingMacro
                    ? 'Press any keys on your keyboard (Esc, Tab, Caps, Enter, etc.). Delays are captured live!'
                    : `${macroSteps.filter((s) => s.type === 'action').length} action(s) · ${macroSteps.filter((s) => s.type === 'delay').length} delay(s)`}
                </span>
              </div>
            </div>

            <div className="macro-record-actions">
              {isRecordingMacro ? (
                <button
                  type="button"
                  className="macro-stop-btn danger"
                  onClick={handleStopMacroRecording}
                  title="Click to stop recording"
                >
                  <Square size={13} fill="currentColor" />
                  <span>Stop Recording</span>
                </button>
              ) : (
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    className="macro-start-btn primary"
                    onClick={() => handleStartMacroRecording(false)}
                    title="Start fresh recording (clears current steps)"
                  >
                    <CircleDot size={13} />
                    <span>Record Fresh</span>
                  </button>
                  {macroSteps.length > 0 && (
                    <button
                      type="button"
                      className="macro-append-btn"
                      onClick={() => handleStartMacroRecording(true)}
                      title="Append additional keystrokes to current sequence"
                    >
                      <Plus size={13} />
                      <span>Append</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Timing Mode Bar & Toolbar */}
          <div className="macro-toolbar-row">
            <div className="macro-timing-modes">
              <span className="macro-toolbar-label">Timing:</span>
              <button
                type="button"
                className={`macro-mode-pill ${macroTimingMode === 'recorded' ? 'active' : ''}`}
                onClick={() => setMacroTimingMode('recorded')}
                title="Captures exact milliseconds between keystrokes"
              >
                <Zap size={11} />
                <span>Real Timings</span>
              </button>
              <button
                type="button"
                className={`macro-mode-pill ${macroTimingMode === '50' ? 'active' : ''}`}
                onClick={() => setMacroTimingMode('50')}
                title="50ms fixed delay between all keystrokes"
              >
                <Timer size={11} />
                <span>Fast 50ms</span>
              </button>
              <button
                type="button"
                className={`macro-mode-pill ${macroTimingMode === '100' ? 'active' : ''}`}
                onClick={() => setMacroTimingMode('100')}
                title="100ms fixed delay between all keystrokes"
              >
                <Clock size={11} />
                <span>Normal 100ms</span>
              </button>
            </div>

            {macroSteps.length > 0 && (
              <div className="macro-normalize-tools">
                <span className="macro-toolbar-label">Normalize:</span>
                <button
                  type="button"
                  className="macro-tool-btn"
                  onClick={() => handleNormalizeDelays(50)}
                  title="Set all delays in this macro to 50ms"
                >
                  All 50ms
                </button>
                <button
                  type="button"
                  className="macro-tool-btn"
                  onClick={() => handleNormalizeDelays(100)}
                  title="Set all delays in this macro to 100ms"
                >
                  All 100ms
                </button>
                <button
                  type="button"
                  className="macro-tool-btn danger"
                  onClick={handleClearMacro}
                  title="Clear all steps in this macro"
                >
                  <Trash2 size={11} />
                  <span>Clear</span>
                </button>
              </div>
            )}
          </div>

          {/* Visual Interactive Timeline */}
          <div className="macro-timeline-box">
            <div className="macro-timeline-header">
              <span className="macro-timeline-title">
                <Layers size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: '5px' }} />
                Execution Flow Timeline
              </span>
              <span className="macro-timeline-count">
                {macroSteps.length === 0 ? 'Empty' : `${macroSteps.length} Steps`}
              </span>
            </div>

            {macroSteps.length === 0 ? (
              <div className="macro-empty-timeline">
                <CircleDot size={26} color="var(--accent)" style={{ opacity: 0.6 }} />
                <p className="macro-empty-text">
                  No steps recorded yet. Click <strong>Record Fresh</strong> above and type any keys, or choose a preset below.
                </p>
                <div className="macro-quick-pills">
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginRight: '4px' }}>Quick Add:</span>
                  {QUICK_MACRO_KEYS.map((k) => (
                    <button
                      key={k.code}
                      type="button"
                      className="macro-quick-pill"
                      onClick={() => handleQuickAddKey(k.code, k.label)}
                    >
                      +{k.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="macro-timeline-flow">
                {macroSteps.map((step, idx) => {
                  if (step.type === 'action') {
                    return (
                      <div key={step.id} className="macro-step-card">
                        <div className="macro-step-card-top">
                          <select
                            className="macro-step-action-select"
                            value={step.action || 'TAP'}
                            onChange={(e) => handleUpdateStepAction(step.id, e.target.value)}
                          >
                            <option value="TAP">TAP</option>
                            <option value="PRESS">PRESS</option>
                            <option value="RELEASE">RELEASE</option>
                          </select>
                          <button
                            type="button"
                            className="macro-step-del-btn"
                            onClick={() => handleDeleteStep(step.id)}
                            title="Remove step"
                          >
                            ✕
                          </button>
                        </div>
                        <div className="macro-step-keycap">
                          <span className="macro-step-code">{step.key}</span>
                        </div>
                        {step.label && step.label !== step.key && (
                          <span className="macro-step-sublabel">{step.label}</span>
                        )}
                      </div>
                    );
                  } else {
                    return (
                      <div key={step.id} className="macro-delay-node">
                        <div className="macro-delay-connector" />
                        <div className="macro-delay-badge" title="Delay duration in milliseconds">
                          <Clock size={11} color="var(--accent)" />
                          <input
                            type="number"
                            min="0"
                            max="10000"
                            step="5"
                            value={step.ms !== undefined && step.ms !== null ? step.ms : ''}
                            onChange={(e) => handleUpdateStepDelay(step.id, e.target.value)}
                            onBlur={() => handleBlurStepDelay(step.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.currentTarget.blur();
                              }
                            }}
                            className="macro-delay-input"
                          />
                          <span className="macro-delay-unit">ms</span>
                          <button
                            type="button"
                            className="macro-delay-del-btn"
                            onClick={() => handleDeleteStep(step.id)}
                            title="Remove delay"
                          >
                            ✕
                          </button>
                        </div>
                        <div className="macro-delay-connector" />
                        <ChevronRight size={14} className="macro-delay-arrow" />
                      </div>
                    );
                  }
                })}
              </div>
            )}

            {/* Quick Add Bar below timeline if steps exist */}
            {macroSteps.length > 0 && (
              <div className="macro-timeline-footer">
                <div className="macro-quick-pills">
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginRight: '4px' }}>Append Key:</span>
                  {QUICK_MACRO_KEYS.map((k) => (
                    <button
                      key={k.code}
                      type="button"
                      className="macro-quick-pill"
                      onClick={() => handleQuickAddKey(k.code, k.label)}
                    >
                      +{k.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="macro-quick-pill delay-pill"
                    onClick={() => handleAddDelayManual(100)}
                    title="Append a 100ms pause"
                  >
                    +100ms Delay
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Macro Presets Shelf */}
          <div className="macro-presets-section">
            <span className="form-label">
              <Sparkles size={13} style={{ display: 'inline', verticalAlign: '-1px', marginRight: '5px' }} />
              Quick Multi-Key Macro Presets
            </span>
            <div className="macro-presets-grid">
              {MACRO_PRESETS.map((p, idx) => (
                <div
                  key={idx}
                  className="macro-preset-card"
                  onClick={() => handleApplyPreset(p)}
                  title={`Load ${p.name}`}
                >
                  <div className="macro-preset-card-title">{p.name}</div>
                  <div className="macro-preset-card-desc">{p.desc}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Keycap Label & Raw Format Inspection */}
          <div className="key-editor-grid" style={{ marginTop: '14px' }}>
            <div className="form-field">
              <label className="form-label">Keycap Label (Max 16 chars)</label>
              <input
                type="text"
                maxLength={16}
                value={currentLabel || ''}
                onChange={(e) => onChangeKey(e.target.value, currentCode)}
                placeholder="e.g. Esc Tab Enter"
              />
            </div>
            <div className="form-field">
              <label className="form-label">Device KMK Code (Auto-generated)</label>
              <input
                type="text"
                readOnly
                value={currentCode || 'MACRO()'}
                style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem', color: 'var(--accent)' }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
