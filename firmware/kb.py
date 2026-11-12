"""
Hardware definition for 3x3 Mini Macro-Pad with Waveshare RP2040-Zero.

This file defines the physical wiring (pins, 3x3 matrix, diode orientation,
mode switch button, rotary encoder, and dual-RGB indicator LEDs).
"""

import board
from kmk.kmk_keyboard import KMKKeyboard
from kmk.scanners import DiodeOrientation

class MacroPad3x3(KMKKeyboard):
    def __init__(self):
        super().__init__()

        # ---------------------------------------------------------------------
        # 3x3 Matrix Pin Definitions (9 Keys)
        # ---------------------------------------------------------------------
        # Rows: GP0, GP1, GP2
        self.row_pins = (
            board.GP0,
            board.GP1,
            board.GP2,
        )

        # Columns: GP3, GP4, GP5
        self.col_pins = (
            board.GP3,
            board.GP4,
            board.GP5,
        )

        # Diode Orientation:
        # COL2ROW: Current flows from Col -> Row. Diode cathode (striped band)
        # connects to the row wire.
        self.diode_orientation = DiodeOrientation.COL2ROW

        # High-rate matrix scanner (1000 Hz w/ debounce on CP >= 9.2, 500 Hz fallback)
        try:
            from kmk.scanners.keypad import MatrixScanner
            try:
                self.matrix = MatrixScanner(
                    column_pins=self.col_pins,
                    row_pins=self.row_pins,
                    columns_to_anodes=self.diode_orientation,
                    interval=0.001,
                    debounce_threshold=5,
                )
            except TypeError:
                self.matrix = MatrixScanner(
                    column_pins=self.col_pins,
                    row_pins=self.row_pins,
                    columns_to_anodes=self.diode_orientation,
                    interval=0.002,
                )
        except Exception as e:
            print(f"[KB] Custom MatrixScanner fallback to KMK default: {e}")

        # ---------------------------------------------------------------------
        # Top-Left Dedicated Mode Switch Button
        # ---------------------------------------------------------------------
        # Active LOW with internal pull-up.
        # Short tap (< 400ms): Cycles profiles (1 -> 2 -> 3 -> 4 -> 5 -> 1).
        # Top Button + Knob Click: Toggles OS mode (Mac ↔ Win).
        self.top_btn_pin = board.GP6

        # ---------------------------------------------------------------------
        # Rotary Encoder Pins (Quad A, Quad B, Push Button)
        # ---------------------------------------------------------------------
        self.encoder_a = board.GP7
        self.encoder_b = board.GP8
        self.encoder_btn = board.GP9

        # ---------------------------------------------------------------------
        # WS2812B NeoPixel RGB LEDs (2 Surface-Mount LEDs)
        # ---------------------------------------------------------------------
        # LED #0 (Left hole): Power & OS indicator (Mac color vs Win color)
        # LED #1 (Right hole): Active Profile / Layer indicator
        self.rgb_pin = board.GP10
        self.num_pixels = 2

        # RP2040-Zero Onboard RGB LED (GP16)
        self.onboard_rgb_pin = board.GP16
