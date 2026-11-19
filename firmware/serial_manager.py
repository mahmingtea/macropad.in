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
from rgb_manager import rgb_to_hex

try:
    from version import FW_VERSION, FW_MODEL
except ImportError:
    FW_VERSION = "0.0.8"
    FW_MODEL = "3x3_mini"

class SerialManager(Extension):
    def __init__(self, settings_manager, rgb_manager, encoder_handler=None):
        self.settings = settings_manager
        self.rgb = rgb_manager
        self.encoder_handler = encoder_handler
        self.keyboard = None
        self.rx_buffer = ""
        self.rx_chunks = []
        self.cached_profiles_data = None
        self._ota = None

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

    def on_runtime_enable(self, sandbox):
        return

    def on_runtime_disable(self, sandbox):
        return

    def before_matrix_scan(self, sandbox):
        # Non-blocking check for incoming serial data from Web Serial
        try:
            available = supervisor.runtime.serial_bytes_available
            if available > 0:
                chunk = sys.stdin.read(available)
                if chunk:
                    self.rx_chunks.append(chunk)

            if self.rx_chunks and "\n" in self.rx_chunks[-1]:
                full_str = "".join(self.rx_chunks)
                self.rx_chunks = []
                lines = full_str.split("\n")
                if lines[-1]:
                    self.rx_chunks.append(lines[-1])
                for line in lines[:-1]:
                    cmd = line.strip()
                    if cmd:
                        self.handle_command(cmd)
                import gc
                gc.collect()
        except Exception as e:
            print(f"[Serial] RX error: {e}")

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

        if cmd_line == "OTA_START":
            self.reply(self.ota.start() + "\n")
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
            except Exception:
                pass
            self.reply("OTA_REBOOTING\n")
            time.sleep(0.15)
            self.ota.reboot()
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
            meta = {
                "model": "3x3_mini",
                "version": 1,
                "fw_version": FW_VERSION,
                "max_profiles": 5,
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

    def apply_new_profiles(self, json_payload):
        """Parse incoming JSON profiles payload, apply to KMK layers and NVRAM."""
        try:
            import gc
            gc.collect()
            from profiles import (
                parse_profiles_list,
                build_10_layers,
                build_10_encoder_maps,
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

            self.settings.profiles = parsed

            # Update 10-layer keymaps & encoder maps
            if self.keyboard:
                self.keyboard.keymap = build_10_layers(self.settings.profiles)
                if self.encoder_handler:
                    self.encoder_handler.map = build_10_encoder_maps(self.settings.profiles)
                safe_active = max(0, min(self.settings.active_profile_idx, len(self.settings.profiles) - 1))
                self.settings.active_profile_idx = safe_active
                self.keyboard.active_layers = [self.settings.get_hardware_layer()]

            # Update RGB colors
            if self.rgb:
                self.rgb.set_os_mode(self.settings.os_mode)
                cur_p = self.settings.profiles[self.settings.active_profile_idx]
                self.rgb.set_profile_color(cur_p.get("color", "#FF3366"), self.settings.active_profile_idx)
                self.rgb.flash_feedback(1, (255, 255, 255), 250)

            # Persist to Hardware NVRAM
            gc.collect()
            self.cached_profiles_data = data
            save_nvm_profiles(json_payload)
            save_nvm_settings(
                self.settings.os_mode,
                self.settings.active_profile_idx,
                self.rgb.sleep_mode if self.rgb else "timeout",
                self.rgb.sleep_timeout_sec if self.rgb else 300,
            )
            gc.collect()

            self.reply("SET_OK\n")
            self.reply("PROFILES_OK\n")
        except Exception as e:
            self.reply(f"PROFILES_ERR:{e}\n")
