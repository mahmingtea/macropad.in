export type CustomFirmwareTarget = 'kmk' | 'qmk';

const HARDWARE_PINOUT_BLOCK = `Hardware: 3x3 Mini Macro-Pad (10 Switches + Rotary Encoder + 2 Status LEDs)
MCU: Waveshare RP2040-Zero (RP2040, USB-C, RPI-RP2 UF2 bootloader)

Matrix (3x3 = 9 Keys, 1N4148 diodes):
- Row pins (Row 0..2): GP0, GP1, GP2
- Col pins (Col 0..2): GP3, GP4, GP5
- Diode direction: COL2ROW (cathode black stripe connects to Row wires GP0-GP2; current flows Col -> Row)
- Front key layout:
  [K1 (R0,C0), K2 (R0,C1), K3 (R0,C2)]
  [K4 (R1,C0), K5 (R1,C1), K6 (R1,C2)]
  [K7 (R2,C0), K8 (R2,C1), K9 (R2,C2)]

Dedicated Mode Switch (Standalone, NO diode):
- Pin: GP6 (Active LOW with internal pull-up; other terminal wired to common GND)

Rotary Encoder (EC11 / HW-040 module, 3.3V pull-ups):
- CLK (Phase A): GP7
- DT  (Phase B): GP8
- SW  (Push button): GP9 (Active LOW with internal pull-up; other terminal to common GND)

Status RGB LEDs (2x WS2812B powered by 5V USB rail):
- Data pin: GP10 (2 LEDs total; LED 0 DOUT -> LED 1 DIN)
- LED 0: Left status window (recommended for OS / layer status)
- LED 1: Right status window (recommended for active profile color)
- Note: RP2040-Zero onboard NeoPixel is GP16 (separate from the 2 faceplate LEDs)`;

/**
 * Generates a self-contained hardware pinout prompt builders can paste into an AI coding agent
 * to generate custom KMK (CircuitPython) or QMK firmware from scratch.
 */
export function buildCustomFirmwarePrompt(target: CustomFirmwareTarget): string {
  if (target === 'qmk') {
    return `Create a complete QMK firmware configuration (info.json / keyboard.json, config.h, rules.mk, keymap.c) for my custom RP2040-Zero 3x3 macro pad using the exact pinout below.

${HARDWARE_PINOUT_BLOCK}

QMK Implementation Notes:
- Use QMK RP2040 support (processor: RP2040, bootloader: rp2040).
- Configure the 3x3 matrix with COL2ROW diode direction on rows [GP0, GP1, GP2] and cols [GP3, GP4, GP5].
- Handle the standalone Mode switch on GP6 (active LOW, direct to GND, not in the diode matrix — e.g., layer cycle or OS swap).
- Configure the rotary encoder on GP7 (pad_a) / GP8 (pad_b) and handle its push button GP9 (active LOW, direct to GND).
- Configure WS2812B LEDs on GP10 with 2 LEDs (rgblight or rgb_matrix) to indicate active layer/OS state.
- Enable BOOTMAGIC (e.g. hold K1 at R0,C0 while plugging in USB) and/or a QK_BOOT key/combo so the board can re-enter RPI-RP2 bootloader mode without unscrewing the closed enclosure.`;
  }

  return `Create clean CircuitPython + KMK firmware (boot.py, kb.py, code.py) for my custom Waveshare RP2040-Zero 3x3 macro pad using the exact pinout below.

${HARDWARE_PINOUT_BLOCK}

KMK Implementation Notes:
- Subclass KMKKeyboard with row_pins=(board.GP0, board.GP1, board.GP2), col_pins=(board.GP3, board.GP4, board.GP5), and DiodeOrientation.COL2ROW.
- Read the standalone Mode key on board.GP6 (digitalio Pull.UP, active LOW — not part of the diode matrix) to cycle layers/profiles.
- Add EncoderHandler on ((board.GP7, board.GP8, board.GP9),) for rotation and knob click actions.
- Configure 2 NeoPixel / WS2812B LEDs on board.GP10 (num_pixels=2) for OS / active layer feedback.
- Optionally check GP9 (active LOW) in boot.py on USB plug-in to toggle CIRCUITPY storage visibility.`;
}
