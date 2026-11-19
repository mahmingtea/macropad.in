"""
KMK Firmware runtime for 3x3 Mini Macro-Pad.
Waveshare RP2040-Zero + 3x3 Switch Matrix + Dedicated Mode Key + Rotary Encoder + Dual-RGB Indicator LEDs.
"""

import sys

def run():
    import gc
    gc.collect()

    import board
    from kb import MacroPad3x3
    from rgb_manager import DualRgbManager

    # 1. Hardware Abstraction & Early Boot Flash
    keyboard = MacroPad3x3()
    rgb = DualRgbManager(
        rgb_pin=keyboard.rgb_pin,
        brightness=0.10,
        sleep_mode="timeout",
        sleep_timeout_sec=300,
    )
    if rgb:
        rgb.start_boot_flash()

    # 2. KMK Core Imports & Modules (FIRST! Heavy KMK modules need 100% clean heap)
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

    # 3. Early OTA Manager (Instantiate on unfragmented heap)
    try:
        from ota_helper import OtaManager
        ota_manager = OtaManager()
    except Exception as e:
        print(f"[BOOT] OTA early init note: {e}")
        ota_manager = None

    from settings_manager import HeadlessSettingsManager
    from serial_manager import SerialManager
    if rgb:
        rgb.boot_step()
    gc.collect()

    # 4. Load Saved State & Profiles
    from profiles import (
        PROFILES,
        get_saved_os_mode,
        get_saved_active_profile,
        get_saved_led_sleep,
        build_10_layers,
        build_10_encoder_maps,
    )
    if rgb:
        rgb.boot_step()
    gc.collect()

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

    # 5. Headless Settings Manager & Serial Manager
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
        ota_manager=ota_manager,
    )
    keyboard.extensions.append(serial_manager)
    if rgb:
        rgb.boot_step()
    gc.collect()

    # 6. Rotary Encoder Handler
    encoder_handler.pins = (
        (keyboard.encoder_a, keyboard.encoder_b, None, False),
    )
    encoder_handler.map = build_10_encoder_maps(PROFILES)

    def on_encoder_move(kb, encoder_id, state):
        direction = state["direction"]
        settings_manager.on_encoder_turn(direction)

    encoder_handler.on_move_do = on_encoder_move
    if rgb:
        rgb.boot_step()

    # 7. Keymaps from Profiles
    keyboard.keymap = build_10_layers(PROFILES)
    if rgb:
        rgb.boot_step()
    gc.collect()

    # 8. Start KMK Engine
    try:
        from version import PRODUCT_NAME
        print(f"[{PRODUCT_NAME}] Starting KMK Engine...")
    except ImportError:
        print("[hmehkhep-mini] Starting KMK Engine...")
    keyboard.go()

try:
    run()
except BaseException as e:
    try:
        with open("/crash.log", "w") as f:
            sys.print_exception(e, f)
    except Exception:
        pass
    raise
