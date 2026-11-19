# RP2040-Zero 3x3 Mini Macro-Pad Hardware Pinout & Wiring Guide

This document outlines the complete hardware design, pin mapping, diode orientation, and electrical connections for the **3x3 Mini Headless Macro-Pad** powered by the **Waveshare RP2040-Zero** microcontroller and KMK firmware.

---

## 1. Physical Layout Overview

The 3x3 Mini is designed for an ultra-compact desktop footprint without an OLED screen, using dual surface-mount RGB LEDs visible through **two small holes in a row** to communicate active OS and profile states.

```
+-------------------------------------------------------+
|  [ TOP BTN ]    ( O ) ( O )            ( ROTARY KNOB) |
|     (GP6)      LED 0  LED 1              (GP7,8,9)    |
|               (OS/Pwr)(Layer)                         |
|                                                       |
|   +---------------+ +---------------+ +---------------+
|   |     KEY 1     | |     KEY 2     | |     KEY 3     |
|   |  (Row0, Col0) | |  (Row0, Col1) | |  (Row0, Col2) |
|   +---------------+ +---------------+ +---------------+
|                                                       |
|   +---------------+ +---------------+ +---------------+
|   |     KEY 4     | |     KEY 5     | |     KEY 6     |
|   |  (Row1, Col0) | |  (Row1, Col1) | |  (Row1, Col2) |
|   +---------------+ +---------------+ +---------------+
|                                                       |
|   +---------------+ +---------------+ +---------------+
|   |     KEY 7     | |     KEY 8     | |     KEY 9     |
|   |  (Row2, Col0) | |  (Row2, Col1) | |  (Row2, Col2) |
|   +---------------+ +---------------+ +---------------+
|                                                       |
|              RP2040-ZERO // MACROPAD 3x3 MINI         |
+-------------------------------------------------------+
```

---

## 2. Pin Mapping Table (Waveshare RP2040-Zero)

| RP2040 Pin | Function | Hardware Component | Circuit Details |
| :--- | :--- | :--- | :--- |
| **GP0** | Row 0 | Matrix Row 0 (Keys 1, 2, 3) | Input with Pull-Down (KMK driven) |
| **GP1** | Row 1 | Matrix Row 1 (Keys 4, 5, 6) | Input with Pull-Down (KMK driven) |
| **GP2** | Row 2 | Matrix Row 2 (Keys 7, 8, 9) | Input with Pull-Down (KMK driven) |
| **GP3** | Col 0 | Matrix Col 0 (Keys 1, 4, 7) | Output (Active High scan) |
| **GP4** | Col 1 | Matrix Col 1 (Keys 2, 5, 8) | Output (Active High scan) |
| **GP5** | Col 2 | Matrix Col 2 (Keys 3, 6, 9) | Output (Active High scan) |
| **GP6** | Mode Switch | Top-Left Push Button | Active LOW (Internal Pull-Up enabled) |
| **GP7** | Encoder A | EC11 Rotary Encoder Pin A / CLK | Quadrature Input A |
| **GP8** | Encoder B | EC11 Rotary Encoder Pin B / DT | Quadrature Input B |
| **GP9** | Encoder Push | EC11 Rotary Push Switch | Active LOW (Internal Pull-Up enabled) |
| **GP10** | NeoPixel Data | 2x WS2812B RGB LEDs Data In | 800 kHz Serial Data Line |
| **GP16** | Onboard LED | RP2040-Zero Onboard RGB LED | Internal status (optional) |
| **3V3 / 5V** | Power | WS2812B LEDs VCC, Matrix | 3.3V Logic & Power |
| **GND** | Ground | Common Ground | Connected to Switches, Encoder, LEDs |

---

## 3. WS2812B NeoPixel Indicator LEDs (2 Surface-Mount LEDs)

The design places two WS2812B LEDs directly beneath **two small round holes in a row** situated between the top button and Key 1:

1. **Hole 1 (Left LED #0) - Power & Active OS Mode**:
   - **Mac Mode**: Pure White (`#FFFFFF`)
   - **Windows Mode**: Azure Blue (`#0078D4`)
   - **Feedback**: Flashes white (`#FFFFFF`) for 250ms when OS mode is toggled.
2. **Hole 2 (Right LED #1) - Active Profile / Layer**:
   - **Slot 1 (Dev)**: Neon Coral (`#FF3366`)
   - **Slot 2 (Numpad)**: Neon Mint (`#00E676`)
   - **Slot 3 (Media)**: Vibrant Purple (`#9D4EDD`)
   - **Slot 4 (Timeline)**: Warm Amber (`#FF9E00`)
   - **Slot 5 (Gaming)**: Ocean Blue (`#00B4D8`)
   - **Feedback**: Pulses white for 200ms when cycling to a new profile.
   - **Customizable**: Color can be chosen in the Web Serial Customizer and stored to NVRAM.

### LED Electrical Connections:
- `VCC` -> **5V (VBUS pin)** *(Strongly Recommended)* or 3.3V with 10uF-100uF decoupling capacitor.
  > **Crucial Electrical Note**: Connect WS2812B `VCC` to the RP2040-Zero **5V (VBUS)** pin. WS2812B LEDs are natively 5V devices. Powering them from the 3.3V pin forces the tiny onboard 3.3V LDO regulator to carry all LED current (up to 120mA on mixed colors like Purple `#9D4EDD` or White `#FFFFFF`). Powering from `5V` completely isolates the RP2040 3.3V core from LED current draw and PWM switching noise, preventing brownout resets.
- `GND` -> Common GND
- `DIN` of LED #0 -> RP2040 **GP10**
- `DOUT` of LED #0 -> `DIN` of LED #1

---

## 4. 3x3 Key Matrix & Diode Orientation

- **Orientation**: `DiodeOrientation.COL2ROW`
- **Diode Type**: 1N4148 switching diodes (9 total)
- **Wiring**:
  - One switch pin connects to the Column wire (`GP3`, `GP4`, or `GP5`).
  - The other switch pin connects to the **Anode** of the diode.
  - The **Cathode** (striped black band) of the diode connects to the Row wire (`GP0`, `GP1`, or `GP2`).

### Matrix Grid Layout:

| | Col 0 (`GP3`) | Col 1 (`GP4`) | Col 2 (`GP5`) |
| :--- | :--- | :--- | :--- |
| **Row 0 (`GP0`)** | **Key 1** (Index 0) | **Key 2** (Index 1) | **Key 3** (Index 2) |
| **Row 1 (`GP1`)** | **Key 4** (Index 3) | **Key 5** (Index 4) | **Key 6** (Index 5) |
| **Row 2 (`GP2`)** | **Key 7** (Index 6) | **Key 8** (Index 7) | **Key 9** (Index 8) |

---

## 5. Control Interactions & Hotkey Combos

| Action | Physical Gesture | Feedback / Result |
| :--- | :--- | :--- |
| **Cycle Profile** | Quick tap on Top-Left Mode Button (`GP6` < 600ms) | Cycles to next profile (1..5). LED #1 changes to matching profile color. |
| **Toggle OS Mode** | **Hold Top Mode Button (`GP6`) + Click Rotary Knob (`GP9`)** | Toggles between Mac  and Windows ⊞. LED #0 blinks and switches color (Mac White / Win Blue). |
| **Adjust LED Brightness** | **Hold Top Mode Button (`GP6`) + Rotate Knob CW / CCW** | Steps indicator LED brightness up (+5%) or down (-5%). |
| **LED Sleep: Idle Timeout** | **Hold Top Mode Button (`GP6`) + Press Key 1 (`GP0`+`GP3`)** | Switches LED sleep to Idle Timeout (default 5 min). Wakes on any activity. |
| **LED Sleep: Always On** | **Hold Top Mode Button (`GP6`) + Press Key 2 (`GP0`+`GP4`)** | Switches LED sleep to Always On (never sleep). |
| **LED Sleep: Always Off** | **Hold Top Mode Button (`GP6`) + Press Key 3 (`GP0`+`GP5`)** | Switches LED sleep to Always Off (normally dark; lights up 2.5s on profile/OS change). |
| **Rotary Turn** | Rotate EC11 Knob CCW / CW | Triggers Volume Up/Down, Jog/Scrub, or custom shortcut. |
| **Knob Push** | Push Rotary Knob down (alone) | Triggers active profile encoder click (Mute, Play/Pause, 0). |
| **Firmware Update Mount** | Hold Knob down while plugging in USB cable | Mounts `CIRCUITPY` mass-storage drive on host computer. |
