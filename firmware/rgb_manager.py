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
    def __init__(self, rgb_pin, brightness=0.10):
        self.pin = rgb_pin
        self.brightness = brightness
        self.pixels = None
        self.os_mode = "win"
        self.os_colors = dict(DEFAULT_OS_COLORS)
        self.current_os_color = self.os_colors["win"]
        self.current_profile_color = DEFAULT_PROFILE_COLORS[0]

        # Flash animation state: (target_led, flash_color, restore_color, end_ms)
        self.active_flash = None

        self._init_hardware()

    def _init_hardware(self):
        """Initialize Adafruit NeoPixel driver on GP10 with auto_write=False."""
        try:
            import neopixel
            self.pixels = neopixel.NeoPixel(
                self.pin,
                2,
                brightness=self.brightness,
                auto_write=False,
                pixel_order=neopixel.GRB,
            )
            self.apply_colors()
            print("[RGB] WS2812B dual-LED driver initialized on GP10 (atomic write mode).")
        except Exception as e:
            print(f"[RGB] NeoPixel hardware init note: {e}")
            self.pixels = None

    def set_os_mode(self, mode, custom_color_hex=None):
        """Update active OS mode and set LED #0 color."""
        self.os_mode = str(mode).lower()
        if custom_color_hex:
            self.os_colors[self.os_mode] = hex_to_rgb(custom_color_hex, DEFAULT_OS_COLORS.get(self.os_mode, (0, 120, 212)))
        self.current_os_color = self.os_colors.get(self.os_mode, (0, 120, 212))
        self.apply_colors()

    def set_profile_color(self, color_hex, slot_idx=0):
        """Update active profile color for LED #1."""
        default_color = DEFAULT_PROFILE_COLORS[slot_idx % len(DEFAULT_PROFILE_COLORS)]
        self.current_profile_color = hex_to_rgb(color_hex, default_color)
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
                self.pixels.show()
        except Exception as e:
            pass

    def apply_colors(self):
        """Push current colors to physical LEDs in a single atomic transmission."""
        if not self.pixels:
            return
        try:
            # LED 0: Power & OS
            self.pixels[0] = self.current_os_color
            # LED 1: Active Profile
            self.pixels[1] = self.current_profile_color
            self.pixels.show()
        except Exception:
            pass

    def flash_feedback(self, led_idx, flash_color=(255, 255, 255), duration_ms=250):
        """Trigger an instant non-blocking visual flash on an LED."""
        if not self.pixels or led_idx not in (0, 1):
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

    def tick(self, now_ms=None):
        """Non-blocking tick to restore colors after flash duration expires."""
        if not self.active_flash or not self.pixels:
            return
        if now_ms is None:
            now_ms = supervisor.ticks_ms()
        if now_ms >= self.active_flash["end_ms"]:
            led = self.active_flash["led"]
            try:
                self.pixels[led] = self.active_flash["restore"]
                self.pixels.show()
            except Exception:
                pass
            self.active_flash = None
