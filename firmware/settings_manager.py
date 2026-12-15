"""
Headless Settings and Profile State Manager for 3x3 Mini Macro-Pad.

Features:
- Dedicated Top-Left Mode Key (GP6):
  - Standalone Tap (< 500ms): Cycles profiles (1 -> 2 -> ... -> N -> 1).
  - Profile indicator LED #1 updates to matching profile color.
- Top Key + Knob Click Combo:
  - Toggles OS mode (Mac  ↔ Windows ⊞) in real-time.
  - OS indicator LED #0 flashes white and updates to active OS color.
- Standalone Knob Click (GP9):
  - Executes active profile's encoder click action (e.g. Mute, Play/Pause, Enter).
- Real-time Web Serial telemetry streaming for web app simulation.
"""

import sys
import supervisor
import digitalio
from kmk.extensions import Extension
from kmk.keys import KC
from rgb_manager import SLEEP_MODE_ALWAYS_OFF, _ticks_diff

COMBO_HOLD_WINDOW_MS = 600

class HeadlessSettingsManager(Extension):
    def __init__(
        self,
        profiles,
        rgb_manager,
        top_button_pin,
        encoder_button_pin,
        initial_os_mode="win",
        initial_active_profile=0,
    ):
        self.profiles = profiles
        self.rgb = rgb_manager
        self.top_btn_pin = top_button_pin
        self.knob_btn_pin = encoder_button_pin

        self.os_mode = initial_os_mode  # "mac" or "win"
        self.active_profile_idx = max(0, min(initial_active_profile, len(self.profiles) - 1)) if self.profiles else 0

        # Hardware IO pins
        self.top_io = None
        self.knob_io = None

        # Button state tracking
        self.top_down = False
        self.top_press_start = 0
        self.last_top_time = -1000
        self.combo_fired = False

        self.knob_down = False
        self.knob_press_start = 0
        self.last_knob_time = -1000

        # Swallowed matrix keys (for holding Mode + K1/K2/K3 combos)
        self.swallowed_keys = set()
        self.brightness_dirty = False

        self.keyboard = None

    def _save_current_settings(self, sleep_mode_override=None, timeout_override=None):
        """Persist active OS, profile, LED sleep mode, and brightness to RP2040 NVRAM."""
        from profiles import save_nvm_settings
        mode = sleep_mode_override if sleep_mode_override is not None else (self.rgb.sleep_mode if self.rgb else "timeout")
        timeout_sec = timeout_override if timeout_override is not None else (self.rgb.sleep_timeout_sec if self.rgb else 300)
        b_pct = int(round(self.rgb.brightness * 100)) if self.rgb else 10
        save_nvm_settings(
            self.os_mode,
            self.active_profile_idx,
            mode,
            timeout_sec,
            brightness_pct=b_pct,
        )

    def get_hardware_layer(self):
        """Calculate KMK hardware layer (Profiles 0..N-1)."""
        safe_idx = max(0, min(self.active_profile_idx, len(self.profiles) - 1)) if self.profiles else 0
        return safe_idx

    def during_bootup(self, keyboard):
        self.keyboard = keyboard

        # Configure Top Mode Switch Button (GP6)
        try:
            self.top_io = digitalio.DigitalInOut(self.top_btn_pin)
            self.top_io.direction = digitalio.Direction.INPUT
            self.top_io.pull = digitalio.Pull.UP
        except Exception as e:
            print(f"[Settings] Error configuring top button pin GP6: {e}")

        # Configure Rotary Encoder Button (GP9)
        try:
            self.knob_io = digitalio.DigitalInOut(self.knob_btn_pin)
            self.knob_io.direction = digitalio.Direction.INPUT
            self.knob_io.pull = digitalio.Pull.UP
        except Exception as e:
            print(f"[Settings] Error configuring knob button pin GP9: {e}")

        # Activate initial KMK hardware layer (0..4 Mac, 5..9 Windows)
        if self.keyboard:
            try:
                self.keyboard.active_layers = [self.get_hardware_layer()]
            except Exception as e:
                print(f"[Settings] Boot active layer note: {e}")

        # Synchronize dual-RGB LEDs on boot and signal boot complete
        if self.rgb:
            self.rgb.set_os_mode(self.os_mode)
            cur_p = self.profiles[self.active_profile_idx] if self.profiles else {}
            self.rgb.set_profile_color(cur_p.get("color", "#FF3366"), self.active_profile_idx)
            self.rgb.boot_ready()

    def on_runtime_enable(self, sandbox):
        return

    def on_runtime_disable(self, sandbox):
        return

    def before_matrix_scan(self, sandbox):
        now = supervisor.ticks_ms()

        # Tick RGB animations (flash restores)
        if self.rgb:
            self.rgb.tick(now)

        # ---------------------------------------------------------------------
        # Non-Blocking Button & Combo Detection
        # ---------------------------------------------------------------------
        top_pressed = not self.top_io.value if self.top_io else False
        knob_pressed = not self.knob_io.value if self.knob_io else False

        # 1. Top Mode Button Transition (Debounced)
        if top_pressed:
            if not self.top_down:
                if _ticks_diff(now, self.last_top_time) >= 50:
                    self.top_down = True
                    self.top_press_start = now
                    self.last_top_time = now
                    self.combo_fired = False
                    if self.rgb:
                        self.rgb.wake(now)
                    try:
                        sys.stdout.write("EV:TOP_BTN:DOWN\n")
                    except Exception:
                        pass
        else:
            if self.top_down:
                if _ticks_diff(now, self.last_top_time) >= 50:
                    self.top_down = False
                    self.last_top_time = now
                    elapsed = _ticks_diff(now, self.top_press_start)
                    try:
                        sys.stdout.write("EV:TOP_BTN:UP\n")
                    except Exception:
                        pass

                    if self.brightness_dirty:
                        self.brightness_dirty = False
                        self._save_current_settings()

                    # If combo did NOT fire and tap duration is < 600ms -> Cycle Profile!
                    if not self.combo_fired and elapsed < 600:
                        self.cycle_profile()
                    self.combo_fired = False

        # 2. Rotary Encoder Knob Button Transition (Debounced)
        if knob_pressed:
            if not self.knob_down:
                if _ticks_diff(now, self.last_knob_time) >= 60:
                    self.knob_down = True
                    self.knob_press_start = now
                    self.last_knob_time = now
                    if self.rgb:
                        self.rgb.wake(now)
                    try:
                        sys.stdout.write("EV:KNOB:DOWN\n")
                    except Exception:
                        pass

                    if self.top_down:
                        # Top Mode button is held: each knob click toggles OS mode!
                        self.combo_fired = True
                        self.on_os_toggle_combo()
                    else:
                        # Normal standalone knob click
                        self.trigger_knob_click()
        else:
            if self.knob_down:
                if _ticks_diff(now, self.last_knob_time) >= 60:
                    self.knob_down = False
                    self.last_knob_time = now
                    try:
                        sys.stdout.write("EV:KNOB:UP\n")
                    except Exception:
                        pass

        return sandbox

    def after_matrix_scan(self, sandbox):
        # Activity detected on 3x3 matrix
        if sandbox.matrix_update:
            if self.rgb:
                self.rgb.wake()

            key_num = sandbox.matrix_update.key_number
            is_pressed = sandbox.matrix_update.pressed

            # -----------------------------------------------------------------
            # Hardware Combos: Mode Button (GP6) Held Down + Matrix Keys:
            # - Mode + K1 (Key 0): Idle Timeout (5 min / 300s default)
            # - Mode + K2 (Key 1): Always On (never sleep)
            # - Mode + K3 (Key 2): Always Off (momentary 2.5s wake on OS/mode change)
            # -----------------------------------------------------------------
            if self.top_down and key_num in (0, 1, 2):
                if is_pressed:
                    self.combo_fired = True
                    self.swallowed_keys.add(key_num)
                    if key_num == 0:
                        self.set_led_sleep_mode("timeout", 300)
                    elif key_num == 1:
                        self.set_led_sleep_mode("always_on")
                    elif key_num == 2:
                        self.set_led_sleep_mode("always_off")

                if key_num in self.swallowed_keys:
                    if not is_pressed:
                        self.swallowed_keys.discard(key_num)
                    # Swallow matrix event completely to prevent sending HID keystroke
                    if self.keyboard:
                        self.keyboard.matrix_update = None
                    sandbox.matrix_update = None
                    return sandbox

            # Swallow key release of any combo key if released after mode button
            if key_num in self.swallowed_keys:
                if not is_pressed:
                    self.swallowed_keys.discard(key_num)
                if self.keyboard:
                    self.keyboard.matrix_update = None
                sandbox.matrix_update = None
                return sandbox

            # Stream normal key events to Web Serial for real-time canvas animation
            try:
                if is_pressed:
                    sys.stdout.write(f"EV:K:P:{key_num}\n")
                else:
                    sys.stdout.write(f"EV:K:R:{key_num}\n")
            except Exception:
                pass

        return sandbox

    def before_hid_send(self, sandbox):
        return sandbox

    def after_hid_send(self, sandbox):
        return sandbox

    def on_os_toggle_combo(self):
        """Toggle OS Mode between 'mac' and 'win'."""
        new_mode = "win" if self.os_mode == "mac" else "mac"
        self.set_os_mode(new_mode)
        print(f"[OS] Mode toggled to: {self.os_mode.upper()}")

        # Distinct blink on LED #0 (OS indicator) to confirm toggle
        if self.rgb:
            self.rgb.flash_feedback(0, (0, 0, 0), 140)

        # Broadcast telemetry
        try:
            sys.stdout.write(f"EV:OS:{self.os_mode}\n")
        except Exception:
            pass

    def cycle_profile(self):
        """Cycle to the next profile slot."""
        if not self.profiles:
            return
        next_idx = (self.active_profile_idx + 1) % len(self.profiles)
        self.set_active_profile(next_idx)
        print(f"[Profile] Cycled to slot {self.active_profile_idx + 1}: {self.profiles[self.active_profile_idx]['name']}")

        # Flash LED #1 (Profile indicator) briefly
        if self.rgb:
            self.rgb.flash_feedback(1, (0, 0, 0), 140)

        # Broadcast telemetry
        try:
            sys.stdout.write(f"EV:PROFILE:{self.active_profile_idx}\n")
        except Exception:
            pass

    def set_active_profile(self, index):
        """Activate a profile slot (0..N-1) and update KMK layer and RGB color."""
        if not self.profiles:
            return
        self.active_profile_idx = max(0, min(int(index), len(self.profiles) - 1))

        if self.keyboard:
            try:
                self.keyboard.active_layers = [self.get_hardware_layer()]
            except Exception as e:
                print(f"[Settings] Error setting active layer: {e}")

        # Update Profile LED color
        if self.rgb:
            cur_p = self.profiles[self.active_profile_idx]
            self.rgb.set_profile_color(cur_p.get("color", "#FF3366"), self.active_profile_idx)

        # Save to hardware NVRAM
        self._save_current_settings()

    def set_os_mode(self, new_mode):
        """Switch OS mode ('mac' or 'win') and rebuild keymaps."""
        self.os_mode = "mac" if str(new_mode).lower().startswith("m") else "win"

        # Update OS LED color
        if self.rgb:
            self.rgb.set_os_mode(self.os_mode)

        # Rebuild keymaps with active OS shortcuts
        if self.keyboard and self.profiles:
            try:
                from profiles import build_profile_keymaps
                new_keymaps = build_profile_keymaps(self.profiles, self.os_mode)
                self.keyboard.keymap = new_keymaps
                self.keyboard.active_layers = [self.get_hardware_layer()]
            except Exception as e:
                print(f"[Settings] Error updating OS layer: {e}")

        # Save to hardware NVRAM
        self._save_current_settings()

    def set_led_sleep_mode(self, mode, timeout_sec=None, persist=True, flash_feedback=True, broadcast=True):
        """Configure LED sleep mode ('timeout', 'always_on', 'always_off') and timeout duration."""
        mode = str(mode).lower()
        if mode not in ("timeout", "always_on", "always_off"):
            mode = "timeout"
        if timeout_sec is None:
            timeout_sec = self.rgb.sleep_timeout_sec if self.rgb else 300
        else:
            timeout_sec = max(10, min(86400, int(timeout_sec)))

        if self.rgb:
            self.rgb.set_sleep_config(mode, timeout_sec, flash_feedback=flash_feedback)

        if persist:
            self._save_current_settings(sleep_mode_override=mode, timeout_override=timeout_sec)

        if broadcast:
            try:
                sys.stdout.write(f"EV:LED_SLEEP:{mode}:{timeout_sec}\n")
            except Exception:
                pass
        print(f"[RGB] LED sleep mode set to: {mode} ({timeout_sec}s)")

    def _tap_key(self, target_key):
        """Dispatch a brief press/release through KMK modules so macros and system shortcuts work."""
        if target_key and target_key != KC.NO and self.keyboard:
            self.keyboard.pre_process_key(target_key, True)
            self.keyboard.set_timeout(10, lambda k=target_key: self.keyboard.pre_process_key(k, False))

    def trigger_knob_click(self):
        """Execute active profile's encoder click action for current OS."""
        if not self.profiles:
            return
        cur_p = self.profiles[self.active_profile_idx]
        is_win = (self.os_mode == "win")
        encoder_keys = cur_p.get("encoder_win" if is_win else "encoder_mac") or cur_p.get("encoder")
        if encoder_keys and len(encoder_keys) >= 3:
            click_key = encoder_keys[2]
            if click_key and click_key != KC.NO and self.keyboard:
                try:
                    self._tap_key(click_key)
                except Exception as e:
                    print(f"[Settings] Knob click execute note: {e}")
        try:
            sys.stdout.write("EV:KNOB:CLICK\n")
        except Exception:
            pass

    def on_encoder_turn(self, direction):
        """Execute active profile's encoder turn action for current OS (direction: -1 CCW, 1 CW)."""
        # Wake LED on knob activity
        if self.rgb:
            self.rgb.wake()

        # Mode button held down + knob turn -> Adjust LED Brightness live!
        if self.top_down:
            self.combo_fired = True
            if self.rgb:
                if self.rgb.sleep_mode == SLEEP_MODE_ALWAYS_OFF:
                    self.rgb.trigger_momentary_wake(2500)
                cur_pct = int(round(self.rgb.brightness * 100))
                step = 5
                # Floor clamped to 10% to eliminate narrow-pulse PWM brownout
                new_pct = max(10, min(100, cur_pct + (step if direction > 0 else -step)))
                if new_pct != cur_pct:
                    self.rgb.set_brightness(new_pct / 100.0)
                    self.brightness_dirty = True
                    try:
                        sys.stdout.write(f"BRIGHTNESS:{new_pct}\n")
                    except Exception:
                        pass
            return

        if not self.profiles:
            return
        cur_p = self.profiles[self.active_profile_idx]
        is_win = (self.os_mode == "win")
        encoder_keys = cur_p.get("encoder_win" if is_win else "encoder_mac") or cur_p.get("encoder")
        if not encoder_keys or len(encoder_keys) < 2 or not self.keyboard:
            return

        target_key = encoder_keys[0] if direction < 0 else encoder_keys[1]
        if target_key and target_key != KC.NO:
            try:
                self._tap_key(target_key)
            except Exception as e:
                print(f"[Settings] Encoder turn execute note: {e}")

        try:
            dir_str = "CCW" if direction < 0 else "CW"
            sys.stdout.write(f"EV:ENC:{dir_str}\n")
        except Exception:
            pass
