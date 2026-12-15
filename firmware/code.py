"""
KMK Firmware runtime for 3x3 Mini Macro-Pad.
Waveshare RP2040-Zero + 3x3 Switch Matrix + Dedicated Mode Key + Rotary Encoder + Dual-RGB Indicator LEDs.
"""

import gc
import sys

gc.collect()

def main():
    rgb = None
    try:
        # -------------------------------------------------------------------------
        # 1. Custom Firmware Modules FIRST on 100% clean, virgin heap!
        # Large application modules (profiles, serial_manager, settings_manager, rgb_manager)
        # compile into bytecode on the maximum contiguous free heap before any fragmentation.
        # -------------------------------------------------------------------------
        from profiles import (
            load_boot_config,
            build_profile_keymaps,
        )
        from serial_manager import SerialManager
        from settings_manager import HeadlessSettingsManager
        from rgb_manager import DualRgbManager
        from ota_helper import OtaManager
        gc.collect()

        # -------------------------------------------------------------------------
        # 2. Hardware Abstraction & KMK Core Modules
        # -------------------------------------------------------------------------
        import board
        from kb import MacroPad3x3
        from kmk.keys import KC
        from kmk.modules.layers import Layers
        from kmk.modules.encoder import EncoderHandler
        from kmk.modules.holdtap import HoldTap
        from kmk.modules.macros import Macros
        from kmk.extensions.media_keys import MediaKeys
        gc.collect()

        # -------------------------------------------------------------------------
        # 3. Hardware Abstraction & KMK Extensions/Modules FIRST
        # Register MediaKeys & Macros on KC before load_boot_config() parses keymaps!
        # -------------------------------------------------------------------------
        keyboard = MacroPad3x3()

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

        # -------------------------------------------------------------------------
        # 4. Saved Configuration Load (safe now that MediaKeys & Macros are on KC)
        # -------------------------------------------------------------------------
        (
            profiles,
            saved_os_mode,
            saved_active_profile,
            saved_led_sleep,
            saved_brightness,
            saved_os_colors,
        ) = load_boot_config()

        rgb = DualRgbManager(
            rgb_pin=keyboard.rgb_pin,
            brightness=saved_brightness / 100.0,
            sleep_mode=saved_led_sleep.get("mode", "timeout"),
            sleep_timeout_sec=saved_led_sleep.get("timeout_sec", 300),
        )
        if saved_os_colors:
            rgb.set_custom_os_colors(
                saved_os_colors.get("mac"),
                saved_os_colors.get("win"),
            )

        # -------------------------------------------------------------------------
        # 5. Apply LED Sleep Mode (config already loaded cleanly above)
        # -------------------------------------------------------------------------
        if rgb:
            rgb.set_sleep_config(
                saved_led_sleep.get("mode", "timeout"),
                saved_led_sleep.get("timeout_sec", 300),
                flash_feedback=False,
            )

        # -------------------------------------------------------------------------
        # 6. Instantiate OTA Manager, Settings Manager & Serial Manager
        # -------------------------------------------------------------------------
        ota_manager = OtaManager()

        settings_manager = HeadlessSettingsManager(
            profiles=profiles,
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

        # -------------------------------------------------------------------------
        # 7. Rotary Encoder Hardware & Action Routing
        # -------------------------------------------------------------------------
        encoder_handler.pins = (
            (keyboard.encoder_a, keyboard.encoder_b, None, False),
        )
        encoder_handler.map = [((KC.NO, KC.NO, KC.NO),)] * len(profiles)

        def on_encoder_move(kb, encoder_id, state):
            direction = state["direction"]  # -1 for CCW, 1 for CW
            settings_manager.on_encoder_turn(direction)

        encoder_handler.on_move_do = on_encoder_move

        # -------------------------------------------------------------------------
        # 8. Keymaps from Profiles (Single-OS lean architecture: only 3 layers in RAM)
        # -------------------------------------------------------------------------
        keyboard.keymap = build_profile_keymaps(profiles, saved_os_mode)

        gc.collect()

        # -------------------------------------------------------------------------
        # 9. Start KMK Engine (calls during_bootup which executes rgb.boot_ready())
        # -------------------------------------------------------------------------
        try:
            from version import PRODUCT_NAME
            print(f"[{PRODUCT_NAME}] Starting KMK Engine...")
        except ImportError:
            print("[macropad.in] Starting KMK Engine...")

        keyboard.go()

    except Exception as e:
        print(f"[FATAL] Boot exception: {e}")
        try:
            sys.print_exception(e)
        except Exception:
            pass
        try:
            with open("/crash.log", "w") as f:
                sys.print_exception(e, f)
        except Exception:
            pass
        # Flash both LEDs in RED 5 times to visibly signal crash
        try:
            if rgb and rgb.pixels:
                import time
                for _ in range(5):
                    rgb.pixels[0] = (255, 0, 0)
                    rgb.pixels[1] = (255, 0, 0)
                    rgb.pixels.show()
                    time.sleep(0.12)
                    rgb.pixels[0] = (0, 0, 0)
                    rgb.pixels[1] = (0, 0, 0)
                    rgb.pixels.show()
                    time.sleep(0.10)
        except Exception:
            pass
        raise e

if __name__ == '__main__':
    main()
