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

# Import Macro action primitives
try:
    from kmk.modules.macros import Press, Release, Tap
except Exception:
    Press = Release = Tap = None

MAX_PROFILES = 4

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
            "Snip / Screen", "Search", "Lock Screen"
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
        "color": "#0000FF",  # Pure Blue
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
    if resolved == "NO":
        return KC.NO
    kc = KC.get(resolved)
    if kc and kc is not KC.NO:
        return kc
    if len(s) == 1 and s.isalpha():
        return KC.get(s, KC.NO)
    return KC.NO

def parse_key(key_str, os_mode="win"):
    """Parse key combination string (e.g. 'CTRL+C', 'CMD+SHIFT+P', 'VOLU', 'MACRO(...)')."""
    if not key_str or not isinstance(key_str, str):
        return KC.NO
    clean_str = key_str.strip()
    upper = clean_str.upper()
    is_mac = str(os_mode).lower().startswith("m")

    # EMOJI Picker macro
    if upper == "EMOJI_PICKER" or upper == "EMOJI":
        if is_mac:
            return KC.LCTRL(KC.LGUI(KC.SPACE))
        return KC.LGUI(KC.DOT)

    # Cross-OS Screenshot / PrintScreen handling
    if upper in ("SCREENSHOT", "SNIP"):
        if is_mac:
            return KC.LGUI(KC.LSHIFT(KC.N4))
        return KC.LGUI(KC.LSHIFT(KC.S))

    if upper in ("PSCR", "PRINTSCREEN", "PRINT_SCREEN", "PRINT", "SNAPSHOT") and is_mac:
        return KC.LGUI(KC.LSHIFT(KC.N4))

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

    # Multi-modifier combinations (support trailing '+' literal key, e.g. 'CMD++')
    if "+" in clean_str:
        normalized = clean_str
        if normalized.endswith("++"):
            normalized = normalized[:-1] + "PLUS"
        parts = [p.strip() for p in normalized.split("+") if p.strip()]
        if not parts:
            return KC.NO
        base_str = parts[-1]
        mod_strs = parts[:-1]
        kc = parse_single_key(base_str)
        for mod in reversed(mod_strs):
            mod_upper = mod.upper()
            if mod_upper == "MOD":
                mod_fn_name = "LGUI" if is_mac else "LCTRL"
            else:
                mod_fn_name = MOD_MAP.get(mod_upper, mod_upper)
            mod_key = KC.get(mod_fn_name)
            if mod_key and mod_key is not KC.NO and callable(mod_key):
                kc = mod_key(kc)
        return kc

    return parse_single_key(clean_str)

def build_profile_keymaps(profiles, os_mode="mac"):
    """Regenerate KMK 3x3 keymaps and encoder bindings for all profiles according to active OS mode."""
    active_is_win = str(os_mode).lower().startswith("w")
    all_keymaps = []
    for p in profiles:
        if active_is_win:
            if not p.get("keymap_win"):
                raw = p.get("raw_keymap_win", ["NO"] * 9)
                p["keymap_win"] = [parse_key(raw[i], "win") for i in range(9)]
            if not p.get("encoder_win"):
                raw_e = p.get("raw_encoder_win", ["VOL-", "VOL+", "MUTE"])
                while len(raw_e) < 3: raw_e.append("NO")
                p["encoder_win"] = (parse_key(raw_e[0], "win"), parse_key(raw_e[1], "win"), parse_key(raw_e[2], "win"))
            km = p["keymap_win"]
            p["keymap"] = km
            p["encoder"] = p["encoder_win"]
        else:
            if not p.get("keymap_mac"):
                raw = p.get("raw_keymap_mac", ["NO"] * 9)
                p["keymap_mac"] = [parse_key(raw[i], "mac") for i in range(9)]
            if not p.get("encoder_mac"):
                raw_e = p.get("raw_encoder_mac", ["VOL-", "VOL+", "MUTE"])
                while len(raw_e) < 3: raw_e.append("NO")
                p["encoder_mac"] = (parse_key(raw_e[0], "mac"), parse_key(raw_e[1], "mac"), parse_key(raw_e[2], "mac"))
            km = p["keymap_mac"]
            p["keymap"] = km
            p["encoder"] = p["encoder_mac"]
        all_keymaps.append(km)
    return all_keymaps

def build_10_layers(profiles):
    """Backward compatible alias returning active single-OS keymaps."""
    return build_profile_keymaps(profiles, "win")

def build_10_encoder_maps(profiles):
    """Backward compatible alias returning dummy encoder map."""
    return [((KC.NO, KC.NO, KC.NO),)] * len(profiles)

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

            # nvm[10..11]: Persisted LED brightness percentage (10..100) with 0x5A valid marker
            brightness_pct = None
            if len(nvm) > 11 and nvm[11] == 0x5A:
                b_raw = int(nvm[10])
                if 10 <= b_raw <= 100:
                    brightness_pct = b_raw

            return {
                "os_mode": os_mode,
                "active_profile": active_profile,
                "led_sleep_mode": sleep_mode,
                "sleep_timeout_sec": timeout_sec,
                "brightness": brightness_pct,
            }
    except Exception:
        pass
    return None

def save_nvm_settings(
    os_mode,
    active_profile,
    led_sleep_mode="timeout",
    sleep_timeout_sec=300,
    brightness_pct=None,
):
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

            if brightness_pct is not None and len(nvm) > 11:
                nvm[10] = max(10, min(100, int(round(brightness_pct))))
                nvm[11] = 0x5A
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

def load_boot_config(filepath="/profiles.json"):
    """
    Load all configuration (profiles, os_mode, active_profile, led_sleep, brightness, os_colors) in one pass.
    Priority: Hardware NVRAM -> /profiles.json -> Default fallback.
    """
    import gc
    gc.collect()

    # Check for force reset token
    try:
        with open("/.force_reset", "r") as f:
            token = f.read().strip()
        if token:
            import microcontroller
            nvm = getattr(microcontroller, "nvm", None)
            if nvm and len(nvm) >= 10:
                last_token = "".join(["%02x" % nvm[i] for i in range(6, 10)])
                if token != last_token:
                    print(f"[Profiles] Force reset token detected ({token} != {last_token}). Clearing NVRAM...")
                    clear_nvm_profiles()
                    try:
                        token_clean = (token + "00000000")[:8]
                        for i in range(4):
                            nvm[6 + i] = int(token_clean[i * 2 : (i + 1) * 2], 16)
                    except Exception as e:
                        pass
    except Exception:
        pass

    # 1. Load preferences from NVM settings (fastest, 8 bytes)
    nvm_settings = load_nvm_settings()
    saved_os = nvm_settings.get("os_mode") if nvm_settings else None
    saved_active = nvm_settings.get("active_profile") if nvm_settings else None
    saved_sleep = {
        "mode": nvm_settings.get("led_sleep_mode", "timeout"),
        "timeout_sec": nvm_settings.get("sleep_timeout_sec", 300),
    } if nvm_settings else None

    # 2. Load profiles data (NVRAM first, then /profiles.json)
    raw_data = load_nvm_profiles()
    if raw_data:
        print("[Profiles] Loaded configuration from hardware NVRAM.")
    else:
        try:
            with open(filepath, "r") as f:
                raw_data = json.load(f)
            print(f"[Profiles] Loaded configuration from {filepath}")
        except Exception as e:
            print(f"[Profiles] File load note ({filepath}): {e}. Using defaults.")
            raw_data = None

    if not raw_data or not isinstance(raw_data, dict):
        raw_data = {}

    # Resolve OS mode
    if not saved_os:
        saved_os = str(raw_data.get("os_mode", "win")).lower()
    if saved_os not in ("mac", "win"):
        saved_os = "win"

    # Resolve active profile
    if saved_active is None:
        try:
            saved_active = int(raw_data.get("active_profile", 0))
        except Exception:
            saved_active = 0
    saved_active = max(0, min(saved_active, MAX_PROFILES - 1))

    # Resolve LED sleep settings
    if not saved_sleep:
        ls = raw_data.get("led_sleep")
        if isinstance(ls, dict):
            s_mode = ls.get("mode", "timeout")
            s_sec = int(ls.get("timeout_sec", 300))
            saved_sleep = {
                "mode": s_mode if s_mode in ("timeout", "always_on", "always_off") else "timeout",
                "timeout_sec": max(10, min(86400, s_sec)),
            }
        else:
            saved_sleep = {"mode": "timeout", "timeout_sec": 300}

    # Resolve LED brightness (10..100%)
    saved_brightness = nvm_settings.get("brightness") if nvm_settings else None
    if saved_brightness is None:
        try:
            saved_brightness = int(round(float(raw_data.get("brightness", 10))))
        except Exception:
            saved_brightness = 10
    saved_brightness = max(10, min(100, int(saved_brightness)))

    # Resolve custom OS LED colors
    saved_os_colors = None
    raw_os_colors = raw_data.get("os_colors")
    if isinstance(raw_os_colors, dict):
        saved_os_colors = {
            "mac": raw_os_colors.get("mac"),
            "win": raw_os_colors.get("win"),
        }

    # Parse profiles for active OS mode
    raw_profiles = raw_data.get("profiles", [])
    if not raw_profiles:
        raw_profiles = get_default_3x3_profiles()

    profiles = parse_profiles_list(raw_profiles, saved_os)
    gc.collect()

    return profiles, saved_os, saved_active, saved_sleep, saved_brightness, saved_os_colors

def load_all_config(filepath="/profiles.json"):
    """Backward-compatible 4-tuple loader (profiles, os_mode, active_profile, led_sleep)."""
    profiles, saved_os, saved_active, saved_sleep, _, _ = load_boot_config(filepath)
    return profiles, saved_os, saved_active, saved_sleep

def load_profiles_json(filepath="/profiles.json", os_mode=None):
    """Load profiles list directly, using load_all_config to avoid multi-file reads."""
    profiles, saved_os, _, _ = load_all_config(filepath)
    if os_mode and os_mode != saved_os:
        return build_profile_keymaps(profiles, os_mode)
    return profiles

def parse_profiles_list(raw_profiles_list, os_mode="mac"):
    """
    Parse list of raw profile dicts into KMK keymaps and 3x3 metadata.
    Only parses keys for the ACTIVE OS mode on boot to save massive RAM!
    Opposite OS keys are parsed lazily on demand when toggling OS.
    """
    if not raw_profiles_list or not isinstance(raw_profiles_list, list):
        raw_profiles_list = get_default_3x3_profiles()

    parsed_profiles = []
    default_colors = ["#FF0000", "#00FF00", "#0000FF", "#FF9E00"]
    active_is_win = str(os_mode).lower().startswith("w")

    for p_idx, p_data in enumerate(raw_profiles_list[:MAX_PROFILES]):
        name = p_data.get("name", f"Profile {p_idx + 1}")[:12]
        color = p_data.get("color", default_colors[p_idx % len(default_colors)])
        encoder_label = p_data.get("encoder_label", "System Volume")[:16]

        # 1. Keymaps (support keymap_mac/win, raw_keymap_mac/win, and legacy keymap)
        raw_km_mac = list(p_data.get("keymap_mac") or p_data.get("raw_keymap_mac") or p_data.get("keymap", []))
        while len(raw_km_mac) < 9: raw_km_mac.append("NO")

        raw_km_win = list(p_data.get("keymap_win") or p_data.get("raw_keymap_win") or p_data.get("keymap", []))
        while len(raw_km_win) < 9: raw_km_win.append("NO")

        # Parse only active OS keys on boot!
        if active_is_win:
            parsed_km_win = [parse_key(raw_km_win[i], "win") for i in range(9)]
            parsed_km_mac = None
            raw_enc_win = list(p_data.get("encoder_win") or p_data.get("raw_encoder_win") or p_data.get("encoder", ["VOL-", "VOL+", "MUTE"]))
            while len(raw_enc_win) < 3: raw_enc_win.append("NO")
            parsed_enc_win = (parse_key(raw_enc_win[0], "win"), parse_key(raw_enc_win[1], "win"), parse_key(raw_enc_win[2], "win"))
            raw_enc_mac = list(p_data.get("encoder_mac") or p_data.get("raw_encoder_mac") or p_data.get("encoder", ["VOL-", "VOL+", "MUTE"]))
            while len(raw_enc_mac) < 3: raw_enc_mac.append("NO")
            parsed_enc_mac = None
        else:
            parsed_km_mac = [parse_key(raw_km_mac[i], "mac") for i in range(9)]
            parsed_km_win = None
            raw_enc_mac = list(p_data.get("encoder_mac") or p_data.get("raw_encoder_mac") or p_data.get("encoder", ["VOL-", "VOL+", "MUTE"]))
            while len(raw_enc_mac) < 3: raw_enc_mac.append("NO")
            parsed_enc_mac = (parse_key(raw_enc_mac[0], "mac"), parse_key(raw_enc_mac[1], "mac"), parse_key(raw_enc_mac[2], "mac"))
            raw_enc_win = list(p_data.get("encoder_win") or p_data.get("raw_encoder_win") or p_data.get("encoder", ["VOL-", "VOL+", "MUTE"]))
            while len(raw_enc_win) < 3: raw_enc_win.append("NO")
            parsed_enc_win = None

        # 2. Key Labels
        raw_labels = p_data.get("key_labels", [])
        parsed_labels = [str(raw_labels[i])[:16] if i < len(raw_labels) else f"Key {i + 1}" for i in range(9)]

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
            "keymap": parsed_km_win if active_is_win else parsed_km_mac,
            "encoder": parsed_enc_win if active_is_win else parsed_enc_mac,
            "key_labels": parsed_labels,
        })

    if not parsed_profiles:
        return parse_profiles_list(get_default_3x3_profiles(), os_mode)

    return parsed_profiles

# Lazy singleton to prevent module-level memory allocation & fragmentation on import
_CACHED_PROFILES = None

def get_profiles():
    global _CACHED_PROFILES
    if _CACHED_PROFILES is None:
        _CACHED_PROFILES, _, _, _ = load_all_config()
    return _CACHED_PROFILES

class _LazyProfiles:
    def __iter__(self):
        return iter(get_profiles())
    def __len__(self):
        return len(get_profiles())
    def __getitem__(self, idx):
        return get_profiles()[idx]

PROFILES = _LazyProfiles()
