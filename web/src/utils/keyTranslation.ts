/**
 * Translates keybinding strings between macOS and Windows representations for the Studio UI.
 */
export function translateKeyStrForUi(keyStr: string, targetOs: 'mac' | 'win' | string = 'mac'): string {
  if (!keyStr || typeof keyStr !== 'string') return keyStr;
  const s = keyStr.trim();
  const upper = s.toUpperCase();

  if (upper === 'VOLD' || upper === 'VOLUME_DOWN') return 'VOL-';
  if (upper === 'VOLU' || upper === 'VOLUME_UP') return 'VOL+';
  if (upper.startsWith('TEXT(') || upper.startsWith('MACRO(')) return s;

  if (upper === 'CMD+CMD+Q' || upper === 'CTRL+CMD+Q') return 'CTRL+CMD+Q';

  if (targetOs === 'mac') {
    const macMap: Record<string, string> = {
      'CTRL+C': 'CMD+C',
      'CTRL+V': 'CMD+V',
      'CTRL+X': 'CMD+X',
      'CTRL+A': 'CMD+A',
      'CTRL+Z': 'CMD+Z',
      'CTRL+Y': 'CMD+SHIFT+Z',
      'CTRL+S': 'CMD+S',
      'CTRL+F': 'CMD+F',
      'CTRL+P': 'CMD+P',
      'CTRL+W': 'CMD+W',
      'CTRL+/': 'CMD+/',
      'CTRL+B': 'CMD+B',
      'CTRL+K': 'CMD+K',
      'CTRL+D': 'CMD+D',
      'CTRL+R': 'CMD+R',
      'CTRL+N': 'CMD+N',
      'CTRL+T': 'CMD+T',
      'CTRL+SPACE': 'CMD+SPACE',
      'CTRL+SHIFT+A': 'CMD+SHIFT+A',
      'CTRL+SHIFT+V': 'CMD+SHIFT+V',
      'ALT+TAB': 'CMD+TAB',
      'WIN+SHIFT+S': 'CMD+SHIFT+4',
      PSCR: 'CMD+SHIFT+4',
      PRINTSCREEN: 'CMD+SHIFT+4',
      'WIN+L': 'CTRL+CMD+Q',
      'CTRL+CMD+Q': 'CTRL+CMD+Q',
      'WIN+.': 'CTRL+CMD+SPACE',
      'WIN+;': 'CTRL+CMD+SPACE',
      'CTRL+CMD+SPACE': 'CTRL+CMD+SPACE',
      EMOJI_PICKER: 'CTRL+CMD+SPACE',
      EMOJI: 'CTRL+CMD+SPACE',
    };
    if (macMap[upper]) return macMap[upper];
    const res = upper.startsWith('MOD+') ? 'CMD+' + s.slice(4) : s;
    return res.replace(/\bALT\b/g, 'OPT').replace(/\bLALT\b/g, 'OPT').replace(/\bRALT\b/g, 'OPT');
  }

  if (targetOs === 'win') {
    const winMap: Record<string, string> = {
      'CMD+C': 'CTRL+C',
      'CMD+V': 'CTRL+V',
      'CMD+X': 'CTRL+X',
      'CMD+A': 'CTRL+A',
      'CMD+Z': 'CTRL+Z',
      'CMD+SHIFT+Z': 'CTRL+Y',
      'CMD+S': 'CTRL+S',
      'CMD+F': 'CTRL+F',
      'CMD+P': 'CTRL+P',
      'CMD+W': 'CTRL+W',
      'CMD+/': 'CTRL+/',
      'CMD+B': 'CTRL+B',
      'CMD+K': 'CTRL+K',
      'CMD+D': 'CTRL+D',
      'CMD+R': 'CTRL+R',
      'CMD+N': 'CTRL+N',
      'CMD+T': 'CTRL+T',
      'CMD+SPACE': 'CTRL+SPACE',
      'CMD+SHIFT+A': 'CTRL+SHIFT+A',
      'CMD+SHIFT+V': 'CTRL+SHIFT+V',
      'CMD+TAB': 'ALT+TAB',
      'CMD+SHIFT+4': 'WIN+SHIFT+S',
      'WIN+SHIFT+S': 'WIN+SHIFT+S',
      'CTRL+CMD+Q': 'WIN+L',
      'CMD+CMD+Q': 'WIN+L',
      'WIN+L': 'WIN+L',
      'CMD+SHIFT+P': 'CTRL+SHIFT+P',
      'CTRL+CMD+SPACE': 'WIN+.',
      'WIN+.': 'WIN+.',
      EMOJI_PICKER: 'WIN+.',
      EMOJI: 'WIN+.',
    };
    if (winMap[upper]) return winMap[upper];
    const res = upper.startsWith('MOD+')
      ? 'CTRL+' + s.slice(4)
      : upper.startsWith('CMD+')
      ? 'CTRL+' + s.slice(4)
      : s;
    return res
      .replace(/\bOPT\b/g, 'ALT')
      .replace(/\bOPTION\b/g, 'ALT')
      .replace(/\bLOPT\b/g, 'ALT')
      .replace(/\bROPT\b/g, 'ALT');
  }

  return s;
}
