"""
Profiles Configuration and Dynamic JSON Loader for 3x3 Mini Macro-Pad.

Features:
- Dynamically loads 3x3 profiles from hardware NVRAM (microcontroller.nvm) or /profiles.json.
- Factory default fallback profiles in Python memory.
- RGB indicator colors per profile and OS mode.
- Fast keycode parser supporting modifiers, media keys, text, and macros.
- Full parity with Mac and Windows hotkey translation.
"""

import json
from kmk.keys import KC

# Register Consumer/Media keys (VOLU, VOLD, MUTE, MPLY, etc.) and Macros onto KC immediately
try:
    from kmk.extensions.media_keys import MediaKeys
    MediaKeys()
except Exception:
    pass

try:
    from kmk.modules.macros import Macros, Press, Release, Tap
    macros = Macros()
except Exception:
    macros = None

MAX_PROFILES = 5

# -----------------------------------------------------------------------------
# Factory Default 3x3 Profiles (Dual OS Layers: Mac & Windows)
# Lazy loaded to preserve 15+ KB of RAM when NVRAM profiles exist!
# -----------------------------------------------------------------------------
def get_default_3x3_profiles():
    return [
    {
        "name": "General",
        "color": "#FF0000",  # Pure Red
        "encoder_label": "System Volume",
        "raw_encoder_mac": ["VOL-", "VOL+", "MUTE"],
        "raw_encoder_win": ["VOL-", "VOL+", "MUTE"],
        "raw_keymap_mac": [
            "CMD+C", "CMD+V", "CMD+A",
            "CMD+Z", "CMD+SHIFT+Z", "CMD+TAB",
            "CMD+SHIFT+4", "CMD+SPACE", "CTRL+CMD+Q"
        ],
        "raw_keymap_win": [
            "CTRL+C", "CTRL+V", "CTRL+A",
            "CTRL+Z", "CTRL+Y", "ALT+TAB",
            "WIN+SHIFT+S", "CTRL+SPACE", "WIN+L"
        ],
        "key_labels": [
            "Copy", "Paste", "Select All",
            "Undo", "Redo", "App Switch",
            "Snip / Screen", "Search", "Lock Mac"
        ]
    },
    {
        "name": "Numpad",
        "color": "#00FF00",  # Pure Green
        "encoder_label": "Back / Enter",
        "raw_encoder_mac": ["BACKSPACE", "ENTER", "0"],
        "raw_encoder_win": ["BACKSPACE", "ENTER", "0"],
        "raw_keymap_mac": [
            "7", "8", "9",
            "4", "5", "6",
            "1", "2", "3"
        ],
        "raw_keymap_win": [
            "7", "8", "9",
            "4", "5", "6",
            "1", "2", "3"
        ],
        "key_labels": [
            "7", "8", "9",
            "4", "5", "6",
            "1", "2", "3"
        ]
    },
    {
        "name": "Media",
        "color": "#9D4EDD",  # Vibrant Purple
        "encoder_label": "Master Volume",
        "raw_encoder_mac": ["VOL-", "VOL+", "MUTE"],
        "raw_encoder_win": ["VOL-", "VOL+", "MUTE"],
        "raw_keymap_mac": [
            "MPRV", "MPLY", "MNXT",
            "VOLD", "MUTE", "VOLU",
            "CMD+SHIFT+A", "CMD+SHIFT+V", "SPACE"
        ],
        "raw_keymap_win": [
            "MPRV", "MPLY", "MNXT",
            "VOLD", "MUTE", "VOLU",
            "CTRL+SHIFT+A", "CTRL+SHIFT+V", "SPACE"
        ],
        "key_labels": [
            "Prev", "Play/Pause", "Next",
            "Vol -", "Mute", "Vol +",
            "Mic Toggle", "Cam Toggle", "Push2Talk"
        ]
    },
    {
        "name": "Timeline",
        "color": "#FF9E00",  # Warm Amber
        "encoder_label": "Jog / Scrub",
        "raw_encoder_mac": ["LEFT", "RIGHT", "SPACE"],
        "raw_encoder_win": ["LEFT", "RIGHT", "SPACE"],
        "raw_keymap_mac": [
            "I", "O", "CMD+K",
            "V", "B", "CMD+Z",
            "J", "K", "L"
        ],
        "raw_keymap_win": [
            "I", "O", "CTRL+K",
            "V", "B", "CTRL+Z",
            "J", "K", "L"
        ],
        "key_labels": [
            "Mark In", "Mark Out", "Razor Cut",
            "Select (V)", "Blade (B)", "Undo",
            "Shuttle Rev", "Pause (K)", "Shuttle Fwd"
        ]
    },
    {
        "name": "Gaming",
        "color": "#0000FF",  # Pure Blue
        "encoder_label": "Game Volume",
        "raw_encoder_mac": ["VOL-", "VOL+", "MUTE"],
        "raw_encoder_win": ["VOL-", "VOL+", "MUTE"],
        "raw_keymap_mac": [
            "CTRL+SHIFT+M", "CTRL+SHIFT+D", "ALT+Z",
            "F1", "F2", "F3",
            "WIN+G", "WIN+D", "ALT+TAB"
        ],
        "raw_keymap_win": [
            "CTRL+SHIFT+M", "CTRL+SHIFT+D", "ALT+Z",
            "F1", "F2", "F3",
            "WIN+G", "WIN+D", "ALT+TAB"
        ],
        "key_labels": [
            "Discord Mute", "Discord Deafen", "Overlay",
            "Quick Ping", "Quick Chat", "Scoreboard",
            "Game Bar", "Show Desktop", "Alt+Tab"
        ]
    }
]

# -----------------------------------------------------------------------------
# Key Parser Dictionaries & Aliases
# -----------------------------------------------------------------------------
ALIAS_MAP = {
    # Whitespace & Control
    "ENTER": "ENT",
    "RETURN": "ENT",
    "ENT": "ENT",
    "ESCAPE": "ESC",
    "ESC": "ESC",
    "BACKSPACE": "BSPC",
    "BSPC": "BSPC",
    "SPACE": "SPACE",
    "SPC": "SPACE",
    "TAB": "TAB",
    "CAPS": "CAPS",
    "CAPSLOCK": "CAPS",
    "CAPS_LOCK": "CAPS",
    "EMOJI": "EMOJI_PICKER",
    "EMOJI_PICKER": "EMOJI_PICKER",
    "DELETE": "DEL",
    "DEL": "DEL",
    "INSERT": "INS",
    "INS": "INS",

    # Navigation
    "RIGHT": "RGHT",
    "RGHT": "RGHT",
    "UP": "UP",
    "DOWN": "DOWN",
    "LEFT": "LEFT",
    "PAGEUP": "PGUP",
    "PAGE_UP": "PGUP",
    "PGUP": "PGUP",
    "PAGEDOWN": "PGDN",
    "PAGE_DOWN": "PGDN",
    "PGDN": "PGDN",
    "HOME": "HOME",
    "END": "END",

    # Symbols
    "-": "MINS",
    "MINUS": "MINS",
    "=": "EQL",
    "EQUAL": "EQL",
    "EQUALS": "EQL",
    "[": "LBRC",
    "]": "RBRC",
    "\\": "BSLS",
    ";": "SCLN",
    "SEMICOLON": "SCLN",
    "'": "QUOT",
    "QUOTE": "QUOT",
    "`": "GRAVE",
    "GRAVE": "GRAVE",
    ",": "COMM",
    "COMMA": "COMM",
    ".": "DOT",
    "DOT": "DOT",
    "/": "SLSH",
    "SLASH": "SLSH",
    "+": "PLUS",
    "*": "ASTR",

    # Media / Audio
    "VOL+": "VOLU",
    "VOL-": "VOLD",
    "VOLUME_UP": "VOLU",
    "VOLUME_DOWN": "VOLD",
    "MUTE": "MUTE",
    "NEXT": "MNXT",
    "MNXT": "MNXT",
    "MEDIA_NEXT_TRACK": "MNXT",
    "PREV": "MPRV",
    "PREVIOUS": "MPRV",
    "MPRV": "MPRV",
    "MEDIA_PREV_TRACK": "MPRV",
    "PLAY": "MPLY",
    "PAUSE": "MPLY",
    "PLAY_PAUSE": "MPLY",
    "PLAYPAUSE": "MPLY",
    "MPLY": "MPLY",
    "MEDIA_PLAY_PAUSE": "MPLY",
    "STOP": "MSTP",
    "MSTP": "MSTP",
    "MEDIA_STOP": "MSTP",

    # System / Hardware
    "PRINTSCREEN": "PSCR",
    "PRINT_SCREEN": "PSCR",
    "PRINT": "PSCR",
    "SNAPSHOT": "PSCR",
    "PSCR": "PSCR",
    "SCROLLLOCK": "SLCK",
    "SCROLL_LOCK": "SLCK",
    "PAUSE_BREAK": "PAUS",
    "BREAK": "PAUS",

    # Modifiers standalone
    "CTRL": "LCTRL",
    "CONTROL": "LCTRL",
    "LCTRL": "LCTRL",
    "RCTRL": "RCTRL",
    "SHIFT": "LSHIFT",
    "LSHIFT": "LSHIFT",
    "RSHIFT": "RSHIFT",
    "ALT": "LALT",
    "LALT": "LALT",
    "RALT": "RALT",
    "OPT": "LALT",
    "OPTION": "LALT",
    "CMD": "LGUI",
    "COMMAND": "LGUI",
    "WIN": "LGUI",
    "WINDOWS": "LGUI",
    "GUI": "LGUI",
    "SUPER": "LGUI",
    "LGUI": "LGUI",
    "RGUI": "RGUI",
    "META": "LGUI",

    # None
    "NO": "NO",
    "NONE": "NO",
    "": "NO",
}

MOD_MAP = {
    "CTRL": "LCTRL",
    "LCTRL": "LCTRL",
    "RCTRL": "RCTRL",
    "CONTROL": "LCTRL",
    "CMD": "LGUI",
    "COMMAND": "LGUI",
    "WIN": "LGUI",
    "WINDOWS": "LGUI",
    "GUI": "LGUI",
    "SUPER": "LGUI",
    "LGUI": "LGUI",
    "RGUI": "RGUI",
    "ALT": "LALT",
    "LALT": "LALT",
    "RALT": "RALT",
    "OPT": "LALT",
    "OPTION": "LALT",
    "SHIFT": "LSHIFT",
    "LSHIFT": "LSHIFT",
    "RSHIFT": "RSHIFT",
}

# Add 0-9 and F1-F24 mapping
for i in range(10):
    ALIAS_MAP[str(i)] = f"N{i}"
for i in range(1, 25):
    ALIAS_MAP[f"F{i}"] = f"F{i}"

def parse_single_key(key_str):
    """Parse a single key token without modifier prefixes."""
    if not key_str or not isinstance(key_str, str):
        return KC.NO
    s = key_str.strip().upper()
    resolved = ALIAS_MAP.get(s, s)
    if hasattr(KC, resolved):
        return getattr(KC, resolved)
    if len(s) == 1 and s.isalpha() and hasattr(KC, s):
        return getattr(KC, s)
    return KC.NO

def parse_key(key_str, os_mode="win"):
    """Parse key combination string (e.g. 'CTRL+C', 'CMD+SHIFT+P', 'VOLU', 'MACRO(...)')."""
    if not key_str or not isinstance(key_str, str):
        return KC.NO
    clean_str = key_str.strip()
    upper = clean_str.upper()

    # EMOJI Picker macro
    if upper == "EMOJI_PICKER" or upper == "EMOJI":
        if os_mode == "mac":
            return KC.LCTRL(KC.LGUI(KC.SPACE))
        return KC.LGUI(KC.DOT)

    # Defensive repair for legacy CMD+CMD+Q (Lock Screen)
    if upper == "CMD+CMD+Q":
        return KC.LCTRL(KC.LGUI(KC.Q))

    # TEXT(...) macro
    if upper.startswith("TEXT(") and clean_str.endswith(")"):
        text_content = clean_str[5:-1]
        try:
            return KC.MACRO(text_content)
        except Exception:
            return KC.NO

    # Full Recorded Macro Sequence with Timings: MACRO(TAP:ESC, 85, TAP:TAB, 120, TAP:ENT)
    if upper.startswith("MACRO(") and clean_str.endswith(")"):
        inner = clean_str[6:-1].strip()
        tokens = [t.strip() for t in inner.split(",") if t.strip()]
        macro_items = []
        for token in tokens:
            t_upper = token.upper()
            if token.isdigit():
                macro_items.append(max(0, min(int(token), 10000)))
            elif t_upper.startswith("PRESS:"):
                k = parse_key(token[6:].strip(), os_mode)
                if k != KC.NO:
                    macro_items.append(Press(k))
            elif t_upper.startswith("RELEASE:"):
                k = parse_key(token[8:].strip(), os_mode)
                if k != KC.NO:
                    macro_items.append(Release(k))
            elif t_upper.startswith("TAP:"):
                k = parse_key(token[4:].strip(), os_mode)
                if k != KC.NO:
                    macro_items.append(Tap(k))
            else:
                k = parse_key(token, os_mode)
                if k != KC.NO:
                    macro_items.append(Tap(k))
        try:
            return KC.MACRO(*macro_items)
        except Exception as e:
            print(f"[Profiles] Error creating MACRO key: {e}")
            return KC.NO

    # Standalone single keys or aliases with '+' (e.g. VOL+)
    if upper in ALIAS_MAP:
        return parse_single_key(upper)

    # Multi-modifier combinations
    if "+" in clean_str:
        parts = [p.strip() for p in clean_str.split("+") if p.strip()]
        if not parts:
            return KC.NO
        base_str = parts[-1]
        mod_strs = parts[:-1]
        kc = parse_single_key(base_str)
        for mod in reversed(mod_strs):
            mod_fn_name = MOD_MAP.get(mod.upper(), mod.upper())
            if hasattr(KC, mod_fn_name):
                kc = getattr(KC, mod_fn_name)(kc)
        return kc

    return parse_single_key(clean_str)

# -----------------------------------------------------------------------------
# OS Mode Hotkey Translation
# -----------------------------------------------------------------------------
MAC_HOTKEYS_MAP = {
    "CTRL+C": "CMD+C",
    "CTRL+V": "CMD+V",
    "CTRL+X": "CMD+X",
    "CTRL+Z": "CMD+Z",
    "CTRL+Y": "CMD+SHIFT+Z",
    "CTRL+A": "CMD+A",
    "CTRL+S": "CMD+S",
    "CTRL+F": "CMD+F",
    "CTRL+P": "CMD+P",
    "CTRL+W": "CMD+W",
    "CTRL+/": "CMD+/",
    "CTRL+B": "CMD+B",
    "CTRL+K": "CMD+K",
    "CTRL+D": "CMD+D",
    "CTRL+R": "CMD+R",
    "CTRL+N": "CMD+N",
    "CTRL+T": "CMD+T",
    "CTRL+SPACE": "CMD+SPACE",
    "CTRL+SHIFT+A": "CMD+SHIFT+A",
    "CTRL+SHIFT+V": "CMD+SHIFT+V",
    "ALT+TAB": "CMD+TAB",
    "WIN+D": "F11",
    "WIN+SHIFT+S": "CMD+SHIFT+4",
    "CMD+SHIFT+4": "CMD+SHIFT+4",
    "WIN+L": "CTRL+CMD+Q",
    "CTRL+CMD+Q": "CTRL+CMD+Q",
    "CMD+CMD+Q": "CTRL+CMD+Q",
    "CTRL+SHIFT+P": "CMD+SHIFT+P",
    "WIN+.": "CTRL+CMD+SPACE",
    "WIN+;": "CTRL+CMD+SPACE",
    "CTRL+CMD+SPACE": "CTRL+CMD+SPACE",
    "EMOJI_PICKER": "CTRL+CMD+SPACE",
    "EMOJI": "CTRL+CMD+SPACE",
}

WIN_HOTKEYS_MAP = {
    "CMD+C": "CTRL+C",
    "CMD+V": "CTRL+V",
    "CMD+X": "CTRL+X",
    "CMD+Z": "CTRL+Z",
    "CMD+SHIFT+Z": "CTRL+Y",
    "CMD+A": "CTRL+A",
    "CMD+S": "CTRL+S",
    "CMD+F": "CTRL+F",
    "CMD+P": "CTRL+P",
    "CMD+W": "CTRL+W",
    "CMD+/": "CTRL+/",
    "CMD+B": "CTRL+B",
    "CMD+K": "CTRL+K",
    "CMD+D": "CTRL+D",
    "CMD+R": "CTRL+R",
    "CMD+N": "CTRL+N",
    "CMD+T": "CTRL+T",
    "CMD+SPACE": "CTRL+SPACE",
    "CMD+SHIFT+A": "CTRL+SHIFT+A",
    "CMD+SHIFT+V": "CTRL+SHIFT+V",
    "CMD+TAB": "ALT+TAB",
    "CMD+SHIFT+4": "WIN+SHIFT+S",
    "WIN+SHIFT+S": "WIN+SHIFT+S",
    "CTRL+CMD+Q": "WIN+L",
    "CMD+CMD+Q": "WIN+L",
    "WIN+L": "WIN+L",
    "CMD+SHIFT+P": "CTRL+SHIFT+P",
    "CTRL+CMD+SPACE": "WIN+.",
    "WIN+.": "WIN+.",
    "EMOJI_PICKER": "WIN+.",
    "EMOJI": "WIN+.",
}

def translate_key_str(key_str, os_mode="win"):
    if not isinstance(key_str, str):
        return key_str
    key_upper = key_str.strip().upper()
    if key_upper.startswith("EMOJI(") or key_upper.startswith("TEXT(") or key_upper.startswith("MACRO("):
        return key_str

    if os_mode == "mac":
        if key_upper in MAC_HOTKEYS_MAP:
            return MAC_HOTKEYS_MAP[key_upper]
        if "CMD" in key_upper:
            return key_str
        if key_upper.startswith("MOD+"):
            return "CMD+" + key_str[4:]
        # Preserve general CTRL+... shortcuts on Mac (e.g. CTRL+UP, CTRL+TAB, CTRL+`)
        return key_str
    else:
        if key_upper in WIN_HOTKEYS_MAP:
            return WIN_HOTKEYS_MAP[key_upper]
        if "WIN" in key_upper and "CMD" not in key_upper:
            return key_str
        if key_upper.startswith("MOD+"):
            return "CTRL+" + key_str[4:]
        if key_upper.startswith("CMD+"):
            return "CTRL+" + key_str[4:]

    return key_str

def build_10_layers(profiles):
    """
    Build KMK 10-layer list for keyboard.keymap:
    Layers 0..4: Mac layers for Profiles 0..4
    Layers 5..9: Windows layers for Profiles 0..4
    """
    layers_mac = [p.get("keymap_mac", p.get("keymap", [])) for p in profiles]
    layers_win = [p.get("keymap_win", p.get("keymap", [])) for p in profiles]
    return layers_mac + layers_win

def build_10_encoder_maps(profiles):
    """
    Build 10-layer tuple list for encoder_handler.map:
    Layers 0..4: Mac encoder actions
    Layers 5..9: Windows encoder actions
    """
    enc_mac = [((p.get("encoder_mac", p.get("encoder"))[0], p.get("encoder_mac", p.get("encoder"))[1], p.get("encoder_mac", p.get("encoder"))[2]),) for p in profiles]
    enc_win = [((p.get("encoder_win", p.get("encoder"))[0], p.get("encoder_win", p.get("encoder"))[1], p.get("encoder_win", p.get("encoder"))[2]),) for p in profiles]
    return enc_mac + enc_win

def build_profile_keymaps(profiles, os_mode="mac"):
    """Regenerate KMK 3x3 keymaps and encoder bindings for all profiles according to active OS mode."""
    active_is_win = str(os_mode).lower().startswith("w")
    all_keymaps = []
    for p in profiles:
        km = p.get("keymap_win" if active_is_win else "keymap_mac", p.get("keymap", []))
        p["keymap"] = km
        enc = p.get("encoder_win" if active_is_win else "encoder_mac", p.get("encoder"))
        p["encoder"] = enc
        all_keymaps.append(km)
    return all_keymaps

# -----------------------------------------------------------------------------
# Hardware NVM Settings & Profiles Persistence (RP2040 4KB Onboard NVRAM)
# -----------------------------------------------------------------------------
NVM_MAGIC = 0xA5
NVM_PROFILES_MAGIC = 0xAE
NVM_PAYLOAD_OFFSET = 20
NVM_MAX_PAYLOAD = 4096 - NVM_PAYLOAD_OFFSET

def calculate_checksum(data_bytes):
    chk = 0
    for b in data_bytes:
        chk = (chk + b) & 0xFF
    return chk

def load_nvm_settings():
    """Read persisted user preferences from microcontroller.nvm if valid."""
    try:
        import microcontroller
        nvm = getattr(microcontroller, "nvm", None)
        if nvm and len(nvm) >= 8 and nvm[0] == NVM_MAGIC:
            os_mode = "win" if nvm[1] == 1 else "mac"
            active_profile = int(nvm[2])

            # nvm[3]: Sleep Mode (0 = timeout, 1 = always_on, 2 = always_off)
            raw_sleep_mode = int(nvm[3]) if len(nvm) > 3 else 0
            if raw_sleep_mode == 1:
                sleep_mode = "always_on"
            elif raw_sleep_mode == 2:
                sleep_mode = "always_off"
            else:
                sleep_mode = "timeout"

            # nvm[4..5]: Timeout duration in seconds (big-endian 16-bit uint)
            timeout_sec = ((int(nvm[4]) << 8) | int(nvm[5])) if len(nvm) > 5 else 300
            if timeout_sec <= 0 or timeout_sec > 86400:
                timeout_sec = 300

            return {
                "os_mode": os_mode,
                "active_profile": active_profile,
                "led_sleep_mode": sleep_mode,
                "sleep_timeout_sec": timeout_sec,
            }
    except Exception:
        pass
    return None

def save_nvm_settings(os_mode, active_profile, led_sleep_mode="timeout", sleep_timeout_sec=300):
    """Write persisted preferences to microcontroller.nvm."""
    try:
        import microcontroller
        nvm = getattr(microcontroller, "nvm", None)
        if nvm and len(nvm) >= 8:
            nvm[0] = NVM_MAGIC
            nvm[1] = 1 if str(os_mode).lower() in ("win", "windows", "1") else 0
            nvm[2] = max(0, min(int(active_profile), MAX_PROFILES - 1))

            mode_val = str(led_sleep_mode).lower()
            if mode_val == "always_on":
                nvm[3] = 1
            elif mode_val == "always_off":
                nvm[3] = 2
            else:
                nvm[3] = 0

            sec = max(10, min(86400, int(sleep_timeout_sec)))
            nvm[4] = (sec >> 8) & 0xFF
            nvm[5] = sec & 0xFF
    except Exception as e:
        print(f"[NVM] Save settings error: {e}")

def save_nvm_profiles(profiles_data):
    """Write complete profiles JSON payload directly into microcontroller.nvm."""
    try:
        import gc
        gc.collect()
        import microcontroller
        nvm = getattr(microcontroller, "nvm", None)
        if not nvm or len(nvm) < 128:
            return False

        if isinstance(profiles_data, str):
            json_str = profiles_data
        elif isinstance(profiles_data, dict):
            json_str = json.dumps(profiles_data)
        else:
            return False

        payload_bytes = json_str.encode("utf-8")
        payload_len = len(payload_bytes)

        if payload_len > NVM_MAX_PAYLOAD:
            print(f"[NVM] Warning: Profile payload too large ({payload_len} > {NVM_MAX_PAYLOAD} bytes)")
            return False

        chk = calculate_checksum(payload_bytes)

        # Header: Magic, 2-byte length, 1-byte checksum
        nvm[16] = NVM_PROFILES_MAGIC
        nvm[17] = (payload_len >> 8) & 0xFF
        nvm[18] = payload_len & 0xFF
        nvm[19] = chk

        # Payload
        try:
            nvm[NVM_PAYLOAD_OFFSET : NVM_PAYLOAD_OFFSET + payload_len] = payload_bytes
        except Exception:
            for i in range(payload_len):
                nvm[NVM_PAYLOAD_OFFSET + i] = payload_bytes[i]

        gc.collect()
        print(f"[NVM] Saved {payload_len} bytes to hardware NVRAM successfully.")
        return True
    except Exception as e:
        print(f"[NVM] Profile save error: {e}")
        return False

def load_nvm_profiles():
    """Read persisted profiles dictionary from microcontroller.nvm if valid."""
    try:
        import microcontroller
        nvm = getattr(microcontroller, "nvm", None)
        if not nvm or len(nvm) < 64:
            return None

        if nvm[16] != NVM_PROFILES_MAGIC:
            return None

        payload_len = (int(nvm[17]) << 8) | int(nvm[18])
        if payload_len <= 0 or payload_len > NVM_MAX_PAYLOAD:
            return None

        stored_chk = int(nvm[19])
        payload_bytes = bytes(nvm[NVM_PAYLOAD_OFFSET : NVM_PAYLOAD_OFFSET + payload_len])
        calc_chk = calculate_checksum(payload_bytes)
        if calc_chk != stored_chk:
            print(f"[NVM] Profile checksum mismatch ({calc_chk} != {stored_chk})")
            return None

        json_str = payload_bytes.decode("utf-8")
        del payload_bytes
        import gc
        gc.collect()
        parsed = json.loads(json_str)
        del json_str
        gc.collect()
        if isinstance(parsed, dict) and "profiles" in parsed:
            if parsed.get("model") and parsed.get("model") != "3x3_mini":
                print(f"[NVM] Stored profiles belong to '{parsed.get('model')}', ignoring for 3x3_mini.")
                return None
            print(f"[NVM] Loaded profiles from NVRAM ({payload_len} bytes)")
            return parsed
    except Exception as e:
        print(f"[NVM] Profile load error: {e}")
    return None

def clear_nvm_profiles():
    """Clear NVM profile data, causing fallback to /profiles.json."""
    try:
        import microcontroller
        nvm = getattr(microcontroller, "nvm", None)
        if nvm and len(nvm) > 16:
            nvm[16] = 0x00
            nvm[17] = 0x00
            nvm[18] = 0x00
            nvm[19] = 0x00
            return True
    except Exception as e:
        print(f"[NVM] Clear error: {e}")
    return False

def get_saved_os_mode(filepath="/profiles.json"):
    """Read persisted OS mode ('win' or 'mac')."""
    nvm = load_nvm_settings()
    if nvm and "os_mode" in nvm:
        return nvm["os_mode"]
    nvm_prof = load_nvm_profiles()
    if nvm_prof and "os_mode" in nvm_prof and nvm_prof["os_mode"] in ("mac", "win"):
        return nvm_prof["os_mode"].lower()
    try:
        with open(filepath, "r") as f:
            data = json.load(f)
            if "os_mode" in data and data["os_mode"] in ("mac", "win"):
                return data["os_mode"].lower()
    except Exception:
        pass
    return "win"

def get_saved_active_profile(filepath="/profiles.json"):
    """Read persisted active profile index."""
    nvm = load_nvm_settings()
    if nvm and "active_profile" in nvm:
        return nvm["active_profile"]
    nvm_prof = load_nvm_profiles()
    if nvm_prof and "active_profile" in nvm_prof:
        return max(0, int(nvm_prof["active_profile"]))
    try:
        with open(filepath, "r") as f:
            data = json.load(f)
            if "active_profile" in data:
                return max(0, int(data["active_profile"]))
    except Exception:
        pass
    return 0

def get_saved_led_sleep(filepath="/profiles.json"):
    """Read persisted LED sleep settings: {'mode': 'timeout', 'timeout_sec': 300}."""
    nvm = load_nvm_settings()
    if nvm and "led_sleep_mode" in nvm and "sleep_timeout_sec" in nvm:
        return {
            "mode": nvm["led_sleep_mode"],
            "timeout_sec": nvm["sleep_timeout_sec"],
        }
    nvm_prof = load_nvm_profiles()
    if nvm_prof and "led_sleep" in nvm_prof and isinstance(nvm_prof["led_sleep"], dict):
        ls = nvm_prof["led_sleep"]
        mode = ls.get("mode", "timeout")
        sec = int(ls.get("timeout_sec", 300))
        return {
            "mode": mode if mode in ("timeout", "always_on", "always_off") else "timeout",
            "timeout_sec": max(10, min(86400, sec)),
        }
    try:
        with open(filepath, "r") as f:
            data = json.load(f)
            if "led_sleep" in data and isinstance(data["led_sleep"], dict):
                ls = data["led_sleep"]
                mode = ls.get("mode", "timeout")
                sec = int(ls.get("timeout_sec", 300))
                return {
                    "mode": mode if mode in ("timeout", "always_on", "always_off") else "timeout",
                    "timeout_sec": max(10, min(86400, sec)),
                }
    except Exception:
        pass
    return {"mode": "timeout", "timeout_sec": 300}

def load_profiles_json(filepath="/profiles.json", os_mode=None):
    """
    Load 3x3 profiles configuration.
    Priority: NVM -> /profiles.json -> DEFAULT_3X3_PROFILES.
    """
    raw_data = load_nvm_profiles()
    if raw_data:
        print("[Profiles] Successfully loaded configuration from hardware NVRAM.")
    else:
        try:
            with open(filepath, "r") as f:
                raw_data = json.load(f)
            print(f"[Profiles] Successfully loaded configuration from {filepath}")
        except OSError:
            print(f"[Profiles] {filepath} not found. Using default 3x3 profiles.")
        except Exception as e:
            print(f"[Profiles] Error parsing {filepath}: {e}. Using default profiles.")

    if not raw_data or "profiles" not in raw_data or not raw_data["profiles"]:
        raw_profiles = get_default_3x3_profiles()
    else:
        raw_profiles = raw_data.get("profiles", [])

    if os_mode is None:
        os_mode = get_saved_os_mode(filepath)

    return parse_profiles_list(raw_profiles, os_mode)

def parse_profiles_list(raw_profiles_list, os_mode="mac"):
    """
    Parse list of raw profile dicts into KMK keymaps and 3x3 metadata.
    Builds both Mac (Layers 0..4) and Windows (Layers 5..9) keymaps for every profile!
    """
    if not raw_profiles_list or not isinstance(raw_profiles_list, list):
        raw_profiles_list = get_default_3x3_profiles()

    parsed_profiles = []
    default_colors = ["#FF3366", "#00E676", "#9D4EDD", "#FF9E00", "#00B4D8"]

    for p_idx, p_data in enumerate(raw_profiles_list[:MAX_PROFILES]):
        name = p_data.get("name", f"Profile {p_idx + 1}")[:12]
        color = p_data.get("color", default_colors[p_idx % len(default_colors)])
        encoder_label = p_data.get("encoder_label", "System Volume")[:16]

        # 1. Keymap Resolution: Explicit Mac & Win maps with fallback translation
        if "keymap_mac" in p_data and isinstance(p_data["keymap_mac"], list):
            raw_km_mac = list(p_data["keymap_mac"])
        elif "keymap" in p_data and str(p_data.get("os_mode", os_mode)).lower() == "win":
            raw_km_mac = [translate_key_str(k, "mac") for k in p_data.get("keymap", [])]
        else:
            raw_km_mac = list(p_data.get("keymap", []))

        if "keymap_win" in p_data and isinstance(p_data["keymap_win"], list):
            raw_km_win = list(p_data["keymap_win"])
        else:
            raw_km_win = [translate_key_str(k, "win") for k in raw_km_mac]

        while len(raw_km_mac) < 9: raw_km_mac.append("NO")
        while len(raw_km_win) < 9: raw_km_win.append("NO")

        parsed_km_mac = [parse_key(raw_km_mac[i], "mac") for i in range(9)]
        parsed_km_win = [parse_key(raw_km_win[i], "win") for i in range(9)]

        # 2. Rotary Encoder Resolution: [ccw, cw, click]
        if "encoder_mac" in p_data and isinstance(p_data["encoder_mac"], list):
            raw_enc_mac = list(p_data["encoder_mac"])
        elif "raw_encoder_mac" in p_data and isinstance(p_data["raw_encoder_mac"], list):
            raw_enc_mac = list(p_data["raw_encoder_mac"])
        else:
            raw_enc_mac = list(p_data.get("encoder", ["VOL-", "VOL+", "MUTE"]))
        while len(raw_enc_mac) < 3: raw_enc_mac.append("NO")

        if "encoder_win" in p_data and isinstance(p_data["encoder_win"], list):
            raw_enc_win = list(p_data["encoder_win"])
        elif "raw_encoder_win" in p_data and isinstance(p_data["raw_encoder_win"], list):
            raw_enc_win = list(p_data["raw_encoder_win"])
        else:
            raw_enc_win = [translate_key_str(k, "win") for k in raw_enc_mac]
        while len(raw_enc_win) < 3: raw_enc_win.append("NO")

        parsed_enc_mac = (
            parse_key(raw_enc_mac[0], "mac"),
            parse_key(raw_enc_mac[1], "mac"),
            parse_key(raw_enc_mac[2], "mac"),
        )
        parsed_enc_win = (
            parse_key(raw_enc_win[0], "win"),
            parse_key(raw_enc_win[1], "win"),
            parse_key(raw_enc_win[2], "win"),
        )

        # 3. Key Labels
        raw_labels = p_data.get("key_labels", [])
        parsed_labels = []
        for i in range(9):
            if i < len(raw_labels):
                parsed_labels.append(str(raw_labels[i])[:16])
            else:
                parsed_labels.append(f"Key {i + 1}")

        active_is_win = str(os_mode).lower().startswith("w")
        parsed_profiles.append({
            "name": name,
            "color": color,
            "encoder_label": encoder_label,
            "raw_keymap_mac": raw_km_mac,
            "keymap_mac": parsed_km_mac,
            "raw_encoder_mac": raw_enc_mac,
            "encoder_mac": parsed_enc_mac,
            "raw_keymap_win": raw_km_win,
            "keymap_win": parsed_km_win,
            "raw_encoder_win": raw_enc_win,
            "encoder_win": parsed_enc_win,
            # Active OS aliases for backward compatibility
            "raw_keymap": raw_km_win if active_is_win else raw_km_mac,
            "keymap": parsed_km_win if active_is_win else parsed_km_mac,
            "raw_encoder": raw_enc_win if active_is_win else raw_enc_mac,
            "encoder": parsed_enc_win if active_is_win else parsed_enc_mac,
            "key_labels": parsed_labels,
        })
        try:
            import gc
            gc.collect()
        except Exception:
            pass

    if not parsed_profiles:
        return parse_profiles_list(get_default_3x3_profiles(), os_mode)

    try:
        import gc
        gc.collect()
    except Exception:
        pass

    return parsed_profiles

PROFILES = load_profiles_json()
