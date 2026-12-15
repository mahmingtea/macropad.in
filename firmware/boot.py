"""
CircuitPython Boot Configuration for RP2040-Zero 3x3 Mini Macro-Pad.

- Custom USB identification: Shows as "MacroPad 3x3 Mini" on all operating systems.
- Normal plug-in: USB mass-storage drive is DISABLED (stealth keyboard mode).
- Plug-in while holding Rotary Encoder Knob (GP9): USB drive mounts as 'CIRCUITPY'
  for updating firmware and files.
- Settings & profile persistence uses RP2040 hardware NVM (microcontroller.nvm).
"""

import time
import board
import digitalio
import storage
import supervisor
import usb_cdc
import usb_hid

try:
    from version import PRODUCT_MANUFACTURER, PRODUCT_NAME
except ImportError:
    PRODUCT_MANUFACTURER = "macropad.in"
    PRODUCT_NAME = "macropad.in"

# 1. Custom USB Identification
try:
    supervisor.set_usb_identification(
        manufacturer=PRODUCT_MANUFACTURER,
        product=PRODUCT_NAME,
    )
except Exception as e:
    print(f"[BOOT] USB identification note: {e}")

# 2. Suppress CircuitPython status bar text across restarts
try:
    supervisor.runtime.display_status_bar = False
except Exception:
    pass

# 3. Always keep standard USB HID enabled (Keyboard, Mouse, Consumer Control)
usb_hid.enable(
    (
        usb_hid.Device.KEYBOARD,
        usb_hid.Device.MOUSE,
        usb_hid.Device.CONSUMER_CONTROL,
    )
)

# 4. Keep CDC serial console enabled for Web Serial & REPL
try:
    usb_cdc.enable(console=True, data=False)
except Exception:
    pass

# 5. Check Rotary Encoder Knob button (GP9 on 3x3 Mini, active LOW with internal pull-up)
try:
    btn = digitalio.DigitalInOut(board.GP9)
    btn.direction = digitalio.Direction.INPUT
    btn.pull = digitalio.Pull.UP
    time.sleep(0.02)  # Settle time for pull-up

    # If btn.value is True, knob is NOT pressed -> Hide USB mass storage (stealth) & enable Python flash writes
    if btn.value:
        try:
            storage.disable_usb_drive()
            storage.remount("/", readonly=False)
        except Exception as e:
            print(f"[BOOT] Disable USB drive note: {e}")
    else:
        print("[BOOT] Knob held at boot: Mounting CIRCUITPY drive.")

    btn.deinit()
except Exception as e:
    print(f"[BOOT] Knob button check note: {e}")
