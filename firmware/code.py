"""
KMK Firmware runtime for 3x3 Mini Macro-Pad.
Waveshare RP2040-Zero + 3x3 Switch Matrix + Dedicated Mode Key + Rotary Encoder + Dual-RGB Indicator LEDs.
"""

import gc
gc.collect()

import board
from kb import MacroPad3x3
from rgb_manager import DualRgbManager

# -----------------------------------------------------------------------------
# 1. Hardware Abstraction & Early Boot Flash
# -----------------------------------------------------------------------------
keyboard = MacroPad3x3()
rgb = DualRgbManager(
    rgb_pin=keyboard.rgb_pin,
    brightness=0.10,
    sleep_mode="timeout",
    sleep_timeout_sec=300,
)
if rgb:
    rgb.start_boot_flash()

# -----------------------------------------------------------------------------
# 2. KMK Core Imports & Modules
# -----------------------------------------------------------------------------
from kmk.keys import KC
from kmk.modules.layers import Layers
from kmk.modules.encoder import EncoderHandler
from kmk.modules.holdtap import HoldTap
from kmk.modules.macros import Macros
from kmk.extensions.media_keys import MediaKeys

media_keys = MediaKeys()
keyboard.extensions.append(media_keys)

layers = Layers()
holdtap = HoldTap()
encoder_handler = EncoderHandler()
macros = Macros()

keyboard.modules.append(layers)
keyboard.modules.append(holdtap)
keyboard.modules.append(encoder_handler)
keyboard.modules.append(macros)

if rgb:
    rgb.boot_step()
gc.collect()

# -----------------------------------------------------------------------------
# 3. Load Saved State & Profiles (Single-OS lean architecture)
# -----------------------------------------------------------------------------
from profiles import (
    PROFILES,
    get_saved_os_mode,
    get_saved_active_profile,
    get_saved_led_sleep,
    build_profile_keymaps,
)
saved_os_mode = get_saved_os_mode()
saved_active_profile = get_saved_active_profile()
saved_led_sleep = get_saved_led_sleep()

if rgb:
    rgb.set_sleep_config(
        saved_led_sleep.get("mode", "timeout"),
        saved_led_sleep.get("timeout_sec", 300),
        flash_feedback=False,
    )
    rgb.boot_step()
gc.collect()

# -----------------------------------------------------------------------------
# 4. Settings Manager & Serial Manager
# -----------------------------------------------------------------------------
from settings_manager import HeadlessSettingsManager
from serial_manager import SerialManager

settings_manager = HeadlessSettingsManager(
    profiles=PROFILES,
    rgb_manager=rgb,
    top_button_pin=keyboard.top_btn_pin,
    encoder_button_pin=keyboard.encoder_btn,
    initial_os_mode=saved_os_mode,
    initial_active_profile=saved_active_profile,
)
keyboard.extensions.append(settings_manager)

serial_manager = SerialManager(
    settings_manager=settings_manager,
    rgb_manager=rgb,
    encoder_handler=encoder_handler,
)
keyboard.extensions.append(serial_manager)
if rgb:
    rgb.boot_step()
gc.collect()

# -----------------------------------------------------------------------------
# 5. Rotary Encoder Handler
# -----------------------------------------------------------------------------
encoder_handler.pins = (
    (keyboard.encoder_a, keyboard.encoder_b, None, False),
)
encoder_handler.map = [((KC.NO, KC.NO, KC.NO),)] * len(PROFILES)

def on_encoder_move(kb, encoder_id, state):
    direction = state["direction"]  # -1 for CCW, 1 for CW
    settings_manager.on_encoder_turn(direction)

encoder_handler.on_move_do = on_encoder_move

# -----------------------------------------------------------------------------
# 6. Keymaps from Profiles (Synchronized with saved OS mode)
# -----------------------------------------------------------------------------
keyboard.keymap = build_profile_keymaps(PROFILES, saved_os_mode)
if rgb:
    rgb.boot_step()
gc.collect()

# -----------------------------------------------------------------------------
# 7. Start KMK Engine
# -----------------------------------------------------------------------------
if __name__ == '__main__':
    try:
        from version import PRODUCT_NAME
        print(f"[{PRODUCT_NAME}] Starting KMK Engine...")
    except ImportError:
        print("[hmehkhep-mini] Starting KMK Engine...")
    keyboard.go()
