"""
Dual WS2812B NeoPixel RGB LED Manager for 3x3 Mini Macro-Pad.

Physical Configuration:
- Data Pin: GP10
- Total LEDs: 2
- Hole 1 (Left): Power & OS indicator (Mac vs. Windows)
- Hole 2 (Right): Active Profile / Layer indicator (Customizable per profile)

Features:
- Real-time color updates from Web Serial
- Flash / pulse visual feedback on OS toggle or profile cycle
- Non-blocking animation timers
"""

import supervisor

# Sleep Mode Constants
SLEEP_MODE_TIMEOUT = "timeout"       # Turn off after idle timeout (default: 5 min)
SLEEP_MODE_ALWAYS_ON = "always_on"   # Never sleep
SLEEP_MODE_ALWAYS_OFF = "always_off" # Always off; lights up momentarily on mode/OS change

def hex_to_rgb(hex_str, default=(0, 0, 0)):
    """Convert hex color string ('#FF3366' or 'FF3366') to (R, G, B) tuple."""
    if not hex_str or not isinstance(hex_str, str):
        return default
    s = hex_str.strip().lstrip("#")
    if len(s) == 3:
        s = "".join([c * 2 for c in s])
    if len(s) != 6:
        return default
    try:
        r = int(s[0:2], 16)
        g = int(s[2:4], 16)
        b = int(s[4:6], 16)
        return (r, g, b)
    except Exception:
        return default

def rgb_to_hex(r, g, b):
    """Convert (R, G, B) integers to '#RRGGBB' hex string."""
    return f"#{r:02x}{g:02x}{b:02x}".upper()

# Default color mappings
DEFAULT_OS_COLORS = {
    "mac": (255, 255, 255),  # #FFFFFF Pure White
    "win": (0, 120, 212),    # #0078D4 Windows Azure
}

DEFAULT_PROFILE_COLORS = [
    (255, 0, 0),      # Slot 1 (General): #FF0000 Red
    (0, 255, 0),      # Slot 2 (Numpad): #00FF00 Green
    (157, 78, 221),   # Slot 3 (Media): #9D4EDD Vibrant Purple
    (255, 158, 0),    # Slot 4 (Timeline): #FF9E00 Warm Amber
    (0, 0, 255),      # Slot 5 (Gaming): #0000FF Blue
]

class DualRgbManager:
    def __init__(self, rgb_pin, brightness=0.10, sleep_mode=SLEEP_MODE_TIMEOUT, sleep_timeout_sec=300):
        self.pin = rgb_pin
        self.brightness = brightness
        self.pixels = None
        self.os_mode = "win"
        self.os_colors = dict(DEFAULT_OS_COLORS)
        self.current_os_color = self.os_colors["win"]
        self.current_profile_color = DEFAULT_PROFILE_COLORS[0]

        # Early check for saved OS mode & profile in NVRAM so boot colors match active OS
        try:
            import microcontroller
            nvm = getattr(microcontroller, "nvm", None)
            if nvm and len(nvm) >= 8 and nvm[0] == 0xA5:
                self.os_mode = "win" if nvm[1] == 1 else "mac"
                self.current_os_color = self.os_colors.get(self.os_mode, self.os_colors["win"])
                saved_p_idx = int(nvm[2])
                if 0 <= saved_p_idx < len(DEFAULT_PROFILE_COLORS):
                    self.current_profile_color = DEFAULT_PROFILE_COLORS[saved_p_idx]
        except Exception:
            pass

        # Boot animation tracking
        self.is_booting = True
        self.boot_step_count = 0

        # Sleep state management
        valid_modes = (SLEEP_MODE_TIMEOUT, SLEEP_MODE_ALWAYS_ON, SLEEP_MODE_ALWAYS_OFF)
        self.sleep_mode = sleep_mode if sleep_mode in valid_modes else SLEEP_MODE_TIMEOUT
        self.sleep_timeout_sec = max(10, min(86400, int(sleep_timeout_sec)))
        self.is_asleep = False
        self.last_activity_ms = supervisor.ticks_ms()
        self.momentary_wake_end_ms = 0

        # Flash animation state: (target_led, flash_color, restore_color, end_ms)
        self.active_flash = None

        self._init_hardware()

    def _init_hardware(self):
        """Initialize Adafruit NeoPixel driver on GP10 with auto_write=False."""
        if self.pixels is not None:
            return True
        try:
            import gc
            gc.collect()
            import neopixel
            self.pixels = neopixel.NeoPixel(
                self.pin,
                2,
                brightness=self.brightness,
                auto_write=False,
                pixel_order=neopixel.GRB,
            )
            # Start dark; boot animation explicitly controls early lighting
            self.pixels[0] = (0, 0, 0)
            self.pixels[1] = (0, 0, 0)
            self.pixels.show()
            print(f"[RGB] WS2812B dual-LED driver initialized on GP10 (sleep_mode={self.sleep_mode}, timeout={self.sleep_timeout_sec}s).")
            return True
        except Exception as e:
            print(f"[RGB] NeoPixel hardware init note: {e}")
            self.pixels = None
            return False

    def start_boot_flash(self, cycles=3, step_delay=0.18):
        """Play a smooth alternating ping-pong boot pulse between Left (OS) and Right (Profile) LEDs until ready."""
        if not self.pixels:
            if not self._init_hardware():
                return
        try:
            import time
            # Alternating pulse: Left (OS) ON -> Right (Profile) ON -> repeat
            for _ in range(cycles):
                self.pixels[0] = self.current_os_color
                self.pixels[1] = (0, 0, 0)
                self.pixels.show()
                time.sleep(step_delay)
                self.pixels[0] = (0, 0, 0)
                self.pixels[1] = self.current_profile_color
                self.pixels.show()
                time.sleep(step_delay)
            # Brief clean pause before ready confirmation
            self.pixels[0] = (0, 0, 0)
            self.pixels[1] = (0, 0, 0)
            self.pixels.show()
            time.sleep(0.06)
        except Exception:
            pass

    def boot_step(self):
        """Advance boot loading animation between heavy import/compilation stages."""
        if not self.pixels or not getattr(self, "is_booting", False):
            return
        self.boot_step_count = getattr(self, "boot_step_count", 0) + 1
        try:
            if self.boot_step_count % 2 == 1:
                # Alternating step 1: Left LED (OS) on, Right LED off
                self.pixels[0] = self.current_os_color
                self.pixels[1] = (0, 0, 0)
            else:
                # Alternating step 2: Left LED off, Right LED (Profile) on
                self.pixels[0] = (0, 0, 0)
                self.pixels[1] = self.current_profile_color
            self.pixels.show()
        except Exception:
            pass

    def boot_ready(self, os_mode=None, profile_color=None, profile_idx=0):
        """Signal that KMK engine is initialized and ready for user input."""
        self.is_booting = False
        if os_mode is not None:
            self.os_mode = str(os_mode).lower()
            self.current_os_color = self.os_colors.get(self.os_mode, self.os_colors["win"])
        if profile_color is not None:
            default_color = DEFAULT_PROFILE_COLORS[profile_idx % len(DEFAULT_PROFILE_COLORS)]
            self.current_profile_color = hex_to_rgb(profile_color, default_color)

        if not self.pixels:
            return
        try:
            import time
            # Quick dip then bright confirmation flash before locking solid
            self.pixels[0] = (0, 0, 0)
            self.pixels[1] = (0, 0, 0)
            self.pixels.show()
            time.sleep(0.05)
            self.pixels[0] = (255, 255, 255)
            self.pixels[1] = (255, 255, 255)
            self.pixels.show()
            time.sleep(0.12)
        except Exception:
            pass
        self.apply_colors()

    def set_sleep_config(self, mode, timeout_sec=None, flash_feedback=True):
        """Update LED sleep mode and optional timeout duration."""
        mode = str(mode).lower()
        if mode in (SLEEP_MODE_TIMEOUT, SLEEP_MODE_ALWAYS_ON, SLEEP_MODE_ALWAYS_OFF):
            self.sleep_mode = mode
        if timeout_sec is not None:
            self.sleep_timeout_sec = max(10, min(86400, int(timeout_sec)))

        now = supervisor.ticks_ms()
        self.last_activity_ms = now

        if self.sleep_mode == SLEEP_MODE_ALWAYS_OFF:
            if flash_feedback:
                # Orange/Amber double-flash feedback, then stay off
                self.flash_both((255, 120, 0), duration_ms=250)
            self.momentary_wake_end_ms = now + 1500
        elif self.sleep_mode == SLEEP_MODE_ALWAYS_ON:
            # Green feedback flash, stay awake
            self.is_asleep = False
            if flash_feedback:
                self.flash_both((0, 255, 120), duration_ms=250)
            else:
                self.apply_colors()
        else: # SLEEP_MODE_TIMEOUT
            # Azure/Cyan feedback flash, awake with timeout
            self.is_asleep = False
            if flash_feedback:
                self.flash_both((0, 160, 255), duration_ms=250)
            else:
                self.apply_colors()

    def wake(self, now_ms=None):
        """User activity detected (matrix key, knob turn/click, mode tap). Reset idle timer."""
        if now_ms is None:
            now_ms = supervisor.ticks_ms()
        self.last_activity_ms = now_ms

        # In timeout mode, wake up the LEDs if currently asleep
        if self.sleep_mode == SLEEP_MODE_TIMEOUT and self.is_asleep:
            self.is_asleep = False
            self.apply_colors()

    def trigger_momentary_wake(self, duration_ms=2500, now_ms=None):
        """Temporarily light up LEDs (e.g. when mode or OS changes in always_off mode)."""
        if now_ms is None:
            now_ms = supervisor.ticks_ms()
        self.last_activity_ms = now_ms
        self.momentary_wake_end_ms = now_ms + duration_ms
        self.is_asleep = False
        self.apply_colors()

    def set_os_mode(self, mode, custom_color_hex=None):
        """Update active OS mode and set LED #0 color."""
        self.os_mode = str(mode).lower()
        if custom_color_hex:
            self.os_colors[self.os_mode] = hex_to_rgb(custom_color_hex, DEFAULT_OS_COLORS.get(self.os_mode, (0, 120, 212)))
        self.current_os_color = self.os_colors.get(self.os_mode, (0, 120, 212))

        if self.sleep_mode == SLEEP_MODE_ALWAYS_OFF:
            self.trigger_momentary_wake(2500)
        else:
            self.wake()
            self.apply_colors()

    def set_profile_color(self, color_hex, slot_idx=0):
        """Update active profile color for LED #1."""
        default_color = DEFAULT_PROFILE_COLORS[slot_idx % len(DEFAULT_PROFILE_COLORS)]
        self.current_profile_color = hex_to_rgb(color_hex, default_color)

        if self.sleep_mode == SLEEP_MODE_ALWAYS_OFF:
            self.trigger_momentary_wake(2500)
        else:
            self.wake()
            self.apply_colors()

    def set_custom_os_colors(self, mac_hex=None, win_hex=None):
        """Configure custom hex colors for Mac and Windows."""
        if mac_hex:
            self.os_colors["mac"] = hex_to_rgb(mac_hex, DEFAULT_OS_COLORS["mac"])
        if win_hex:
            self.os_colors["win"] = hex_to_rgb(win_hex, DEFAULT_OS_COLORS["win"])
        self.current_os_color = self.os_colors.get(self.os_mode, self.os_colors["win"])
        self.apply_colors()

    def set_brightness(self, val):
        """Update physical LED brightness (clamped to safe 0.10 - 1.0 range) and push once."""
        try:
            # Floor at 0.10 (10%) to prevent narrow-pulse PWM current spikes and rail brownout
            b = max(0.10, min(1.0, float(val)))
            self.brightness = b
            if self.pixels:
                self.pixels.brightness = b
                if not self.is_asleep:
                    self.pixels.show()
        except Exception as e:
            pass

    def apply_colors(self):
        """Push current colors to physical LEDs in a single atomic transmission."""
        if getattr(self, "is_booting", False):
            return
        if not self.pixels:
            if not self._init_hardware():
                return
        try:
            now = supervisor.ticks_ms()
            if self.sleep_mode == SLEEP_MODE_ALWAYS_OFF:
                if now < self.momentary_wake_end_ms:
                    self.pixels[0] = self.current_os_color
                    self.pixels[1] = self.current_profile_color
                else:
                    self.pixels[0] = (0, 0, 0)
                    self.pixels[1] = (0, 0, 0)
            elif self.is_asleep and self.sleep_mode == SLEEP_MODE_TIMEOUT:
                self.pixels[0] = (0, 0, 0)
                self.pixels[1] = (0, 0, 0)
            else:
                # LED 0: Power & OS
                self.pixels[0] = self.current_os_color
                # LED 1: Active Profile
                self.pixels[1] = self.current_profile_color
            self.pixels.show()
        except Exception:
            pass

    def flash_feedback(self, led_idx, flash_color=(255, 255, 255), duration_ms=250):
        """Trigger an instant non-blocking visual flash on an LED."""
        if not self.pixels:
            if not self._init_hardware():
                return
        if led_idx not in (0, 1):
            return
        restore = self.current_os_color if led_idx == 0 else self.current_profile_color
        try:
            self.pixels[led_idx] = flash_color
            self.pixels.show()
        except Exception:
            pass
        now = supervisor.ticks_ms()
        self.active_flash = {
            "led": led_idx,
            "restore": restore,
            "end_ms": now + duration_ms,
        }

    def flash_both(self, flash_color=(255, 255, 255), duration_ms=250):
        """Trigger an instant visual flash on BOTH LEDs simultaneously for mode confirmations."""
        if not self.pixels:
            if not self._init_hardware():
                return
        try:
            self.pixels[0] = flash_color
            self.pixels[1] = flash_color
            self.pixels.show()
        except Exception:
            pass
        now = supervisor.ticks_ms()
        self.active_flash = {
            "led": "both",
            "end_ms": now + duration_ms,
        }

    def tick(self, now_ms=None):
        """Non-blocking tick to manage flash restores and sleep blanking/wake transitions."""
        if not self.pixels:
            if not self._init_hardware():
                return
        if now_ms is None:
            now_ms = supervisor.ticks_ms()

        # Handle active flash expiration
        if self.active_flash:
            if now_ms >= self.active_flash["end_ms"]:
                self.active_flash = None
                self.apply_colors()
            return

        # Sleep state machine
        if self.sleep_mode == SLEEP_MODE_ALWAYS_OFF:
            if now_ms < self.momentary_wake_end_ms:
                if self.is_asleep:
                    self.is_asleep = False
                    self.apply_colors()
            else:
                if not self.is_asleep:
                    self.is_asleep = True
                    try:
                        self.pixels[0] = (0, 0, 0)
                        self.pixels[1] = (0, 0, 0)
                        self.pixels.show()
                    except Exception:
                        pass
        elif self.sleep_mode == SLEEP_MODE_TIMEOUT:
            timeout_ms = self.sleep_timeout_sec * 1000
            elapsed = now_ms - self.last_activity_ms
            if elapsed < 0:
                self.last_activity_ms = now_ms
                elapsed = 0
            if elapsed >= timeout_ms:
                if not self.is_asleep:
                    self.is_asleep = True
                    try:
                        self.pixels[0] = (0, 0, 0)
                        self.pixels[1] = (0, 0, 0)
                        self.pixels.show()
                    except Exception:
                        pass
            else:
                if self.is_asleep:
                    self.is_asleep = False
                    self.apply_colors()
        elif self.sleep_mode == SLEEP_MODE_ALWAYS_ON:
            if self.is_asleep:
                self.is_asleep = False
                self.apply_colors()
