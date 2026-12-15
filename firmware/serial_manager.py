"""
Serial Command Manager for 3x3 Mini Macro-Pad.
Enables real-time Web Serial bidirectional communication with the web customizer:
- PING -> PONG
- GET_PROFILES -> Streams active JSON configuration (with model: '3x3_mini' and RGB colors)
- SET_PROFILES <json> -> Updates profiles in flash/NVRAM and reloads layers live
- GET_STATUS -> Returns active profile, model ('3x3_mini'), and device state
- SET_ACTIVE <idx> -> Switches active profile remotely
- SET_OS <mode> -> Switches OS mode remotely
"""

import sys
import time
import supervisor
import json
from kmk.extensions import Extension
from kmk.keys import KC
from rgb_manager import rgb_to_hex

try:
    import microcontroller
except ImportError:
    microcontroller = None

try:
    from version import FW_VERSION, FW_MODEL
except ImportError:
    FW_VERSION = "0.0.9"
    FW_MODEL = "3x3_mini"

def _split_cmd_tokens(arg_str, fixed_count):
    """Split up to `fixed_count` whitespace-delimited tokens, respecting (...) grouping for macros/text."""
    tokens = []
    n = len(arg_str)
    i = 0
    while i < n and len(tokens) < fixed_count:
        while i < n and arg_str[i] in (" ", "\t"):
            i += 1
        if i >= n:
            break
        start = i
        depth = 0
        while i < n:
            ch = arg_str[i]
            if ch == "(":
                depth += 1
            elif ch == ")" and depth > 0:
                depth -= 1
            elif ch in (" ", "\t") and depth == 0:
                break
            i += 1
        tokens.append(arg_str[start:i])
    while i < n and arg_str[i] in (" ", "\t"):
        i += 1
    if i < n:
        tokens.append(arg_str[i:].strip())
    return tokens

class SerialManager(Extension):
    def __init__(self, settings_manager, rgb_manager, encoder_handler=None, ota_manager=None):
        self.settings = settings_manager
        self.rgb = rgb_manager
        self.encoder_handler = encoder_handler
        self.keyboard = None
        self.rx_buffer = ""
        self.rx_chunks = []
        self.cached_profiles_data = None
        self._ota = ota_manager

    @property
    def ota(self):
        if self._ota is None:
            try:
                import gc
                gc.collect()
                from ota_helper import OtaManager
                self._ota = OtaManager()
            except Exception as e:
                print(f"[Serial] OTA init error: {e}")
        return self._ota

    def during_bootup(self, keyboard):
        self.keyboard = keyboard
        if self.encoder_handler is None and hasattr(keyboard, "modules"):
            for m in keyboard.modules:
                if hasattr(m, "map") and hasattr(m, "pins"):
                    self.encoder_handler = m
                    break
        try:
            self.reply(f"\nFW_VER:{FW_VERSION}\n")
        except Exception:
            pass

    def on_runtime_enable(self, sandbox):
        return

    def on_runtime_disable(self, sandbox):
        return

    def before_matrix_scan(self, sandbox):
        # Non-blocking drain of incoming serial data from Web Serial
        try:
            read_total = 0
            has_newline = False
            while supervisor.runtime.serial_bytes_available > 0 and read_total < 1024:
                available = supervisor.runtime.serial_bytes_available
                chunk = sys.stdin.read(min(available, 256))
                if not chunk:
                    break
                self.rx_chunks.append(chunk)
                read_total += len(chunk)
                if "\n" in chunk:
                    has_newline = True

            # Prevent runaway incomplete buffer from poisoning future commands
            if not has_newline and self.rx_chunks:
                buf_len = sum(len(c) for c in self.rx_chunks)
                if buf_len > 8192:
                    self.rx_chunks = []

            if has_newline and self.rx_chunks:
                chunks = self.rx_chunks
                self.rx_chunks = []
                try:
                    import gc
                    gc.collect()
                    full_str = "".join(chunks)
                    del chunks
                    lines = full_str.split("\n")
                    del full_str
                    if lines[-1]:
                        self.rx_chunks.append(lines[-1])
                    for line in lines[:-1]:
                        cmd = line.strip()
                        if cmd:
                            self.handle_command(cmd)
                    gc.collect()
                except Exception as e:
                    print(f"[Serial] RX error: {e}")
        except Exception:
            pass

        return sandbox

    def after_matrix_scan(self, sandbox):
        return sandbox

    def before_hid_send(self, sandbox):
        return sandbox

    def after_hid_send(self, sandbox):
        return sandbox

    def reply(self, msg):
        sys.stdout.write(msg)
        try:
            sys.stdout.flush()
        except Exception:
            pass

    def handle_command(self, cmd_line):
        """Process incoming Web Serial command."""
        if cmd_line == "PING":
            self.reply("PONG\n")
            return

        if cmd_line == "GET_PROFILES":
            self.send_profiles_json()
            return

        if cmd_line.startswith("SET_PROFILES "):
            json_payload = cmd_line[len("SET_PROFILES "):].strip()
            self.apply_new_profiles(json_payload)
            return

        if cmd_line.startswith("SET_KEY "):
            try:
                parts = _split_cmd_tokens(cmd_line[len("SET_KEY "):].strip(), 4)
                if len(parts) >= 4:
                    p_idx = int(parts[0])
                    k_idx = int(parts[1])
                    mac_key = parts[2]
                    win_key = parts[3]
                    label = parts[4] if len(parts) > 4 else None
                    if 0 <= p_idx < len(self.settings.profiles) and 0 <= k_idx < 9:
                        from profiles import parse_key
                        prof = self.settings.profiles[p_idx]
                        prof.setdefault("raw_keymap_mac", ["NO"] * 9)
                        prof.setdefault("raw_keymap_win", ["NO"] * 9)
                        prof.setdefault("key_labels", [f"Key {i+1}" for i in range(9)])
                        prof["raw_keymap_mac"][k_idx] = mac_key
                        prof["raw_keymap_win"][k_idx] = win_key
                        if label:
                            prof["key_labels"][k_idx] = label
                        k_mac = parse_key(mac_key, "mac")
                        k_win = parse_key(win_key, "win")
                        if prof.get("keymap_mac") is not None and k_idx < len(prof["keymap_mac"]):
                            prof["keymap_mac"][k_idx] = k_mac
                        if prof.get("keymap_win") is not None and k_idx < len(prof["keymap_win"]):
                            prof["keymap_win"][k_idx] = k_win
                        num_p = len(self.settings.profiles)
                        if self.keyboard and hasattr(self.keyboard, "keymap"):
                            if len(self.keyboard.keymap) >= (num_p * 2):
                                self.keyboard.keymap[p_idx][k_idx] = k_mac
                                self.keyboard.keymap[p_idx + num_p][k_idx] = k_win
                            elif p_idx < len(self.keyboard.keymap):
                                self.keyboard.keymap[p_idx][k_idx] = k_win if self.settings.os_mode == "win" else k_mac
                        self.reply(f"KEY_OK:{p_idx}:{k_idx}\n")
                        return
                self.reply("KEY_ERR:Invalid arguments\n")
            except Exception as e:
                self.reply(f"KEY_ERR:{e}\n")
            return

        if cmd_line.startswith("SET_ENC "):
            try:
                parts = _split_cmd_tokens(cmd_line[len("SET_ENC "):].strip(), 7)
                if len(parts) >= 7:
                    p_idx = int(parts[0])
                    ccw_mac, cw_mac, pr_mac = parts[1], parts[2], parts[3]
                    ccw_win, cw_win, pr_win = parts[4], parts[5], parts[6]
                    label = parts[7] if len(parts) > 7 else None
                    if 0 <= p_idx < len(self.settings.profiles):
                        from profiles import parse_key
                        prof = self.settings.profiles[p_idx]
                        k_ccw_mac = parse_key(ccw_mac, "mac")
                        k_cw_mac = parse_key(cw_mac, "mac")
                        k_pr_mac = parse_key(pr_mac, "mac")
                        k_ccw_win = parse_key(ccw_win, "win")
                        k_cw_win = parse_key(cw_win, "win")
                        k_pr_win = parse_key(pr_win, "win")

                        prof["raw_encoder_mac"] = [ccw_mac, cw_mac, pr_mac]
                        prof["raw_encoder_win"] = [ccw_win, cw_win, pr_win]
                        prof["encoder_mac"] = (k_ccw_mac, k_cw_mac, k_pr_mac)
                        prof["encoder_win"] = (k_ccw_win, k_cw_win, k_pr_win)
                        is_win = (self.settings.os_mode == "win")
                        prof["encoder"] = prof["encoder_win"] if is_win else prof["encoder_mac"]
                        prof["raw_encoder"] = prof["raw_encoder_win"] if is_win else prof["raw_encoder_mac"]

                        if label:
                            prof["encoder_label"] = label
                        num_p = len(self.settings.profiles)
                        if self.encoder_handler and hasattr(self.encoder_handler, "map") and len(self.encoder_handler.map) >= (num_p * 2):
                            self.encoder_handler.map[p_idx] = ((k_ccw_mac, k_cw_mac, k_pr_mac),)
                            self.encoder_handler.map[p_idx + num_p] = ((k_ccw_win, k_cw_win, k_pr_win),)
                        self.reply(f"ENC_OK:{p_idx}\n")
                        return
                self.reply("ENC_ERR:Invalid arguments\n")
            except Exception as e:
                self.reply(f"ENC_ERR:{e}\n")
            return

        if cmd_line.startswith("SET_COLOR "):
            try:
                parts = cmd_line[len("SET_COLOR "):].strip().split()
                if len(parts) >= 2:
                    p_idx = int(parts[0])
                    hex_col = parts[1]
                    if 0 <= p_idx < len(self.settings.profiles):
                        self.settings.profiles[p_idx]["color"] = hex_col
                        if self.rgb and p_idx == self.settings.active_profile_idx:
                            self.rgb.set_profile_color(hex_col, p_idx)
                        self.reply(f"COLOR_OK:{p_idx}\n")
                        return
                self.reply("COLOR_ERR:Invalid arguments\n")
            except Exception as e:
                self.reply(f"COLOR_ERR:{e}\n")
            return

        if cmd_line.startswith("SET_NAME "):
            try:
                parts = cmd_line[len("SET_NAME "):].strip().split(None, 1)
                if len(parts) >= 2:
                    p_idx = int(parts[0])
                    name = parts[1].strip()
                    if 0 <= p_idx < len(self.settings.profiles):
                        self.settings.profiles[p_idx]["name"] = name
                        self.reply(f"NAME_OK:{p_idx}\n")
                        return
                self.reply("NAME_ERR:Invalid arguments\n")
            except Exception as e:
                self.reply(f"NAME_ERR:{e}\n")
            return

        if cmd_line in ("SAVE_NVM", "COMMIT"):
            try:
                import gc
                gc.collect()
                from profiles import save_nvm_profiles, save_nvm_settings
                save_data, b_pct, ls_mode, ls_sec = self._build_compact_save_payload()
                save_nvm_profiles(save_data)
                del save_data
                save_nvm_settings(
                    self.settings.os_mode,
                    self.settings.active_profile_idx,
                    ls_mode,
                    ls_sec,
                    brightness_pct=b_pct,
                )
                gc.collect()
                if self.rgb:
                    self.rgb.flash_feedback(1, (255, 255, 255), 250)
                self.reply("SAVE_OK\n")
            except Exception as e:
                self.reply(f"SAVE_ERR:{e}\n")
            return

        if cmd_line == "GET_STATUS":
            status = {
                "status": "ok",
                "model": "3x3_mini",
                "fw_version": FW_VERSION,
                "active_profile": self.settings.active_profile_idx,
                "total_profiles": len(self.settings.profiles),
                "os_mode": self.settings.os_mode,
                "brightness": int(round(self.rgb.brightness * 100)) if self.rgb else 50,
                "os_colors": {
                    "mac": rgb_to_hex(*self.rgb.os_colors.get("mac", (255, 255, 255))) if self.rgb else "#FFFFFF",
                    "win": rgb_to_hex(*self.rgb.os_colors.get("win", (0, 120, 212))) if self.rgb else "#0078D4",
                },
                "led_sleep": {
                    "mode": self.rgb.sleep_mode if self.rgb else "timeout",
                    "timeout_sec": self.rgb.sleep_timeout_sec if self.rgb else 300,
                }
            }
            self.reply("STATUS:" + json.dumps(status) + "\n")
            return

        if cmd_line == "GET_LED_SLEEP":
            mode = self.rgb.sleep_mode if self.rgb else "timeout"
            sec = self.rgb.sleep_timeout_sec if self.rgb else 300
            self.reply(f"LED_SLEEP:{mode}:{sec}\n")
            return

        if cmd_line.startswith("SET_LED_SLEEP "):
            parts = cmd_line[len("SET_LED_SLEEP "):].strip().split()
            mode = parts[0].lower()
            sec = int(parts[1]) if len(parts) > 1 and parts[1].isdigit() else (self.rgb.sleep_timeout_sec if self.rgb else 300)
            self.settings.set_led_sleep_mode(mode, sec, broadcast=False)
            self.reply(f"LED_SLEEP_OK:{mode}:{sec}\n")
            return

        if cmd_line == "GET_BRIGHTNESS":
            pct = int(round(self.rgb.brightness * 100)) if self.rgb else 50
            self.reply(f"BRIGHTNESS:{pct}\n")
            return

        if cmd_line.startswith("SET_BRIGHTNESS "):
            try:
                val_str = cmd_line[len("SET_BRIGHTNESS "):].strip()
                pct = max(10, min(100, int(float(val_str))))
                if self.rgb:
                    self.rgb.set_brightness(pct / 100.0)
                from profiles import save_nvm_settings
                save_nvm_settings(
                    self.settings.os_mode,
                    self.settings.active_profile_idx,
                    self.rgb.sleep_mode if self.rgb else "timeout",
                    self.rgb.sleep_timeout_sec if self.rgb else 300,
                    brightness_pct=pct,
                )
                self.reply(f"BRIGHTNESS_OK:{pct}\n")
            except Exception as e:
                self.reply(f"BRIGHTNESS_ERR:{e}\n")
            return

        if cmd_line == "GET_OS":
            self.reply(f"OS:{self.settings.os_mode}\n")
            return

        if cmd_line == "GET_PINS":
            top_val = int(self.settings.top_io.value) if self.settings.top_io else -1
            knob_val = int(self.settings.knob_io.value) if self.settings.knob_io else -1
            self.reply(f"PINS:TOP={top_val}:KNOB={knob_val}\n")
            return

        if cmd_line.startswith("SET_OS "):
            mode = cmd_line[len("SET_OS "):].strip().lower()
            self.settings.set_os_mode(mode)
            self.reply(f"OS_OK:{self.settings.os_mode}\n")
            return

        if cmd_line == "GET_ACTIVE":
            self.reply(f"ACTIVE:{self.settings.active_profile_idx}\n")
            return

        if cmd_line.startswith("SET_ACTIVE "):
            try:
                idx = int(cmd_line[len("SET_ACTIVE "):].strip())
                self.settings.set_active_profile(idx)
                self.reply("ACTIVE_OK\n")
            except Exception as e:
                self.reply(f"ACTIVE_ERR:{e}\n")
            return

        if cmd_line in ("CLEAR_NVM", "RESET_PROFILES"):
            try:
                from profiles import clear_nvm_profiles
                clear_nvm_profiles()
                self.cached_profiles_data = None
                self.reply("CLEAR_OK\n")
            except Exception as e:
                self.reply(f"CLEAR_ERR:{e}\n")
            return

        if cmd_line == "GET_FW_VER":
            self.reply(f"FW_VER:{FW_VERSION}\n")
            return

        if cmd_line == "GET_FW_INFO":
            try:
                info = self.ota.get_fw_info_dict()
                self.reply(f"FW_INFO:{json.dumps(info)}\n")
            except Exception as e:
                self.reply(f"OTA_ERR:{e}\n")
            return

        if cmd_line in ("REBOOT", "RESET"):
            self.reply("REBOOTING\n")
            try:
                time.sleep(0.05)
                try:
                    if supervisor:
                        supervisor.reload()
                except Exception:
                    pass
                if microcontroller:
                    microcontroller.reset()
            except Exception:
                pass
            return

        if cmd_line == "RELOAD":
            self.reply("RELOADING\n")
            try:
                time.sleep(0.05)
                if supervisor:
                    supervisor.reload()
                elif microcontroller:
                    microcontroller.reset()
            except Exception:
                pass
            return

        if cmd_line == "OTA_START":
            # 1. Visual indicator for firmware update mode (Amber)
            if self.rgb and self.rgb.pixels:
                try:
                    self.rgb.pixels[0] = (255, 100, 0)
                    self.rgb.pixels[1] = (255, 100, 0)
                    self.rgb.pixels.show()
                except Exception:
                    pass

            # 2. Free KMK layers, encoder maps, and profiles to release maximum contiguous RAM
            try:
                if self.keyboard:
                    self.keyboard.keymap = []
                if self.encoder_handler:
                    self.encoder_handler.map = []
                if self.settings:
                    self.settings.profiles = []
            except Exception as e:
                print(f"[OTA] Teardown note: {e}")

            # 3. Aggressive GC pass to defragment the heap
            import gc
            gc.collect()
            gc.collect()

            # 4. Initialize and start OTA manager with clean heap
            ota_mgr = self.ota
            if ota_mgr:
                self.reply(ota_mgr.start() + "\n")
            else:
                self.reply("OTA_ERR:Failed to initialize OTA subsystem\n")
            return

        if cmd_line.startswith("OTA_BEGIN "):
            self.reply(self.ota.begin_file(cmd_line[10:]) + "\n")
            return

        if cmd_line.startswith("OTA_DATA "):
            self.reply(self.ota.write_data(cmd_line[9:]) + "\n")
            return

        if cmd_line.startswith("OTA_END "):
            self.reply(self.ota.end_file(cmd_line[8:]) + "\n")
            return

        if cmd_line == "OTA_REBOOT":
            try:
                if self.rgb and self.rgb.pixels:
                    self.rgb.pixels[0] = (0, 230, 118)
                    self.rgb.pixels[1] = (0, 230, 118)
                    self.rgb.pixels.show()
            except Exception:
                pass
            self.reply("OTA_REBOOTING\n")
            try:
                time.sleep(0.05)
            except Exception:
                pass
            try:
                self.ota.reboot()
            except Exception:
                try:
                    if supervisor:
                        supervisor.reload()
                except Exception:
                    pass
                if microcontroller:
                    microcontroller.reset()
            return

        self.reply("UNKNOWN_CMD\n")

    def send_profiles_json(self):
        """Send profiles JSON bracketed by markers using streaming chunk output (zero large allocations)."""
        try:
            import gc
            gc.collect()

            mac_col = rgb_to_hex(*self.rgb.os_colors.get("mac", (255, 255, 255))) if self.rgb else "#FFFFFF"
            win_col = rgb_to_hex(*self.rgb.os_colors.get("win", (0, 120, 212))) if self.rgb else "#0078D4"
            b_pct = int(round(self.rgb.brightness * 100)) if self.rgb else 50
            ls_mode = self.rgb.sleep_mode if self.rgb else "timeout"
            ls_sec = self.rgb.sleep_timeout_sec if self.rgb else 300

            self.reply("JSON_START\n")

            # Stream top-level object header
            from profiles import MAX_PROFILES
            meta = {
                "model": "3x3_mini",
                "version": 1,
                "fw_version": FW_VERSION,
                "max_profiles": MAX_PROFILES,
                "os_mode": self.settings.os_mode,
                "os_colors": {"mac": mac_col, "win": win_col},
                "active_profile": self.settings.active_profile_idx,
                "brightness": b_pct,
                "led_sleep": {
                    "mode": ls_mode,
                    "timeout_sec": ls_sec,
                },
            }
            meta_str = json.dumps(meta)
            del meta
            self.reply(meta_str[:-1] + ',"profiles":[\n')
            del meta_str
            gc.collect()

            # Stream profiles individually (~350 bytes each, immediately collected)
            profiles = self.settings.profiles or []
            for i, p in enumerate(profiles):
                km_mac = p.get("raw_keymap_mac", p.get("raw_keymap", ["NO"] * 9))
                km_win = p.get("raw_keymap_win", p.get("raw_keymap", ["NO"] * 9))
                enc_mac = p.get("raw_encoder_mac", p.get("raw_encoder", ["VOLD", "VOLU", "MUTE"]))
                enc_win = p.get("raw_encoder_win", p.get("raw_encoder", ["VOLD", "VOLU", "MUTE"]))
                is_win = (self.settings.os_mode == "win")
                p_dict = {
                    "name": p.get("name", f"Profile {i + 1}"),
                    "color": p.get("color", "#FF3366"),
                    "encoder_label": p.get("encoder_label", "System Volume"),
                    "keymap_mac": km_mac,
                    "encoder_mac": enc_mac,
                    "keymap_win": km_win,
                    "encoder_win": enc_win,
                    "encoder": enc_win if is_win else enc_mac,
                    "keymap": km_win if is_win else km_mac,
                    "key_labels": p.get("key_labels", [f"Key {j + 1}" for j in range(9)]),
                }
                p_json = json.dumps(p_dict)
                del p_dict
                if i > 0:
                    self.reply(",\n")
                self.reply(p_json)
                del p_json
                gc.collect()

            self.reply("\n]}\n")
            self.reply("JSON_END\n")
            self.reply(f"OS:{self.settings.os_mode}\n")
            self.reply(f"ACTIVE:{self.settings.active_profile_idx}\n")
        except Exception as e:
            print(f"[Serial] Error in send_profiles_json: {e}")

    def _build_compact_save_payload(self):
        """Build compact NVRAM-ready dictionary from active settings without redundant keys."""
        from profiles import MAX_PROFILES
        compact_profiles = []
        for i, p in enumerate(self.settings.profiles):
            compact_profiles.append({
                "name": p.get("name", f"Profile {i + 1}"),
                "color": p.get("color", "#FF3366"),
                "encoder_label": p.get("encoder_label", "System Volume"),
                "keymap_mac": p.get("raw_keymap_mac", ["NO"] * 9),
                "keymap_win": p.get("raw_keymap_win", ["NO"] * 9),
                "encoder_mac": p.get("raw_encoder_mac", ["VOL-", "VOL+", "MUTE"]),
                "encoder_win": p.get("raw_encoder_win", ["VOL-", "VOL+", "MUTE"]),
                "key_labels": p.get("key_labels", [f"Key {j + 1}" for j in range(9)]),
            })
        b_pct = int(round(self.rgb.brightness * 100)) if self.rgb else 10
        mac_col = rgb_to_hex(*self.rgb.os_colors.get("mac", (255, 255, 255))) if self.rgb else "#FFFFFF"
        win_col = rgb_to_hex(*self.rgb.os_colors.get("win", (0, 120, 212))) if self.rgb else "#0078D4"
        ls_mode = self.rgb.sleep_mode if self.rgb else "timeout"
        ls_sec = self.rgb.sleep_timeout_sec if self.rgb else 300
        save_data = {
            "model": "3x3_mini",
            "version": 1,
            "max_profiles": MAX_PROFILES,
            "os_mode": self.settings.os_mode,
            "active_profile": self.settings.active_profile_idx,
            "brightness": b_pct,
            "os_colors": {"mac": mac_col, "win": win_col},
            "led_sleep": {"mode": ls_mode, "timeout_sec": ls_sec},
            "profiles": compact_profiles,
        }
        return save_data, b_pct, ls_mode, ls_sec

    def apply_new_profiles(self, json_payload):
        """Parse incoming JSON profiles payload, apply to KMK layers and NVRAM."""
        try:
            import gc
            gc.collect()
            from profiles import (
                parse_profiles_list,
                build_profile_keymaps,
                save_nvm_profiles,
                save_nvm_settings,
            )
            data = json.loads(json_payload)
            if not isinstance(data, dict) or "profiles" not in data:
                self.reply("PROFILES_ERR:Invalid JSON structure\n")
                return

            new_os_mode = data.get("os_mode", self.settings.os_mode).lower()
            if new_os_mode in ("mac", "win"):
                self.settings.os_mode = new_os_mode

            # Update active_profile from incoming payload if present
            if "active_profile" in data:
                try:
                    target_active = int(data["active_profile"])
                    self.settings.active_profile_idx = max(0, min(target_active, len(data["profiles"]) - 1))
                except Exception:
                    pass

            # Update brightness if present
            if self.rgb and "brightness" in data:
                try:
                    self.rgb.set_brightness(float(data["brightness"]) / 100.0)
                except Exception as e:
                    print(f"[Serial] Apply brightness note: {e}")

            # Update OS colors if present
            if self.rgb and "os_colors" in data and isinstance(data["os_colors"], dict):
                mac_c = data["os_colors"].get("mac")
                win_c = data["os_colors"].get("win")
                self.rgb.set_custom_os_colors(mac_c, win_c)

            # Update LED sleep config if present (silent update without visual flash or serial echo)
            if "led_sleep" in data and isinstance(data["led_sleep"], dict):
                ls = data["led_sleep"]
                ls_mode = ls.get("mode", "timeout")
                ls_sec = int(ls.get("timeout_sec", 300))
                self.settings.set_led_sleep_mode(ls_mode, ls_sec, persist=False, flash_feedback=False, broadcast=False)

            # Parse new profiles
            parsed = parse_profiles_list(data["profiles"], self.settings.os_mode)
            if not parsed:
                self.reply("PROFILES_ERR:Parsed profiles empty\n")
                return

            # Build KMK keymaps before committing active profile state
            new_keymaps = build_profile_keymaps(parsed, self.settings.os_mode)
            self.settings.profiles = parsed
            safe_active = max(0, min(self.settings.active_profile_idx, len(self.settings.profiles) - 1))
            self.settings.active_profile_idx = safe_active

            # Update active single-OS keymaps & dummy encoder maps
            if self.keyboard:
                self.keyboard.keymap = new_keymaps
                if self.encoder_handler:
                    self.encoder_handler.map = [((KC.NO, KC.NO, KC.NO),)] * len(self.settings.profiles)
                self.keyboard.active_layers = [self.settings.get_hardware_layer()]

            # Update RGB colors to reflect active layer immediately
            if self.rgb:
                self.rgb.set_os_mode(self.settings.os_mode)
                cur_p = self.settings.profiles[self.settings.active_profile_idx]
                self.rgb.set_profile_color(cur_p.get("color", "#FF3366"), self.settings.active_profile_idx)
                self.rgb.flash_feedback(1, (255, 255, 255), 250)

            # Persist compact schema to Hardware NVRAM (avoids 4KB overflow on large payloads)
            gc.collect()
            save_data, b_pct, ls_mode, ls_sec = self._build_compact_save_payload()
            self.cached_profiles_data = save_data
            save_nvm_profiles(save_data)
            del save_data
            save_nvm_settings(
                self.settings.os_mode,
                self.settings.active_profile_idx,
                ls_mode,
                ls_sec,
                brightness_pct=b_pct,
            )
            gc.collect()

            self.reply(f"ACTIVE:{self.settings.active_profile_idx}\n")
            self.reply("SET_OK\n")
            self.reply("PROFILES_OK\n")
        except Exception as e:
            self.reply(f"PROFILES_ERR:{e}\n")
