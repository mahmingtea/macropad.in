# macropad.in

Open-source no-PCB macro pad hardware powered by **Waveshare RP2040-Zero**, [KMK Firmware](http://kmkfw.io/), a 3D-printable enclosure, and the **React + Vite Web Studio** hosted at [**macropad.in**](https://macropad.in) ([`github.com/mahmingtea/macropad.in`](https://github.com/mahmingtea/macropad.in)).

Currently includes the **3x3 Mini Macro-Pad (Dual-RGB, Headless)** built on the **Waveshare RP2040-Zero**, a dedicated **Mode switch**, an **EC11 rotary encoder**, and **dual WS2812B indicator LEDs** visible through two casing holes directly beneath the Mode key.

---

## Features

* **3x3 Mechanical Matrix (9 Keys) + Top Mechanical Mode Key (10 Switches Total):** Ultra-compact layout with 4 hardware profile slots stored cleanly in flash / NVRAM.
* **Dual Indicator LEDs:**
  * **OS Indicator (Left hole):** Lights white (`#FFFFFF`) on macOS or blue (`#0078D4`) on Windows (fully customizable via Web Studio).
  * **Profile Indicator (Right hole):** Shows each profile's assigned color (Coral, Mint, Purple, Amber, Blue, or custom hex).
* **Zero-Menu Combos:**
  * **Tap Mode Key:** Cycles through active profiles `#1`–`#4`.
  * **Hold Mode Key + Click Knob:** Toggles OS mode (`macOS <-> Windows`) and automatically switches shortcuts (`CMD <-> CTRL`).
  * **Hold Mode Key + Twist Knob:** Adjusts LED brightness (`10%–100%` in `5%` steps).
  * **Hold Mode Key + K1 / K2 / K3:** Switches LED sleep mode (`5 min timeout` / `Always On` / `Always Off`).
- **Web Studio Configurator ([`macropad.in`](https://macropad.in) / [`web/`](web/)):** Live browser configurator over **Web Serial API** (`navigator.serial`) featuring keystroke recording (for both keys and rotary knob directions/press), quick 2-color LED popover, downloadable `.json` presets, and live key/knob telemetry.
* **Stealth Mode vs. Edit Mode:** Normal plug-in boots as a clean USB HID keyboard + Web Serial device; hold the rotary knob button while plugging in USB to mount `CIRCUITPY`.

---

## Hardware Pinout Quick Reference

Full wiring diagrams are in [**`PINOUT.md`**](PINOUT.md).

| Component | Pin Function | RP2040-Zero GPIO | Notes |
|:---|:---|:---|:---|
| **Matrix Rows** | Row 0 – Row 2 | `GP0`, `GP1`, `GP2` | Diode cathode (`COL2ROW`) |
| **Matrix Cols** | Col 0 – Col 2 | `GP3`, `GP4`, `GP5` | Active HIGH scan |
| **Mode Button** | Top-Left Switch | `GP6` | Active LOW with internal pull-up |
| **Rotary Encoder** | A (CLK), B (DT), SW | `GP7`, `GP8`, `GP9` | SW active LOW (Hold at boot to mount `CIRCUITPY`) |
| **Dual RGB LEDs** | 2x WS2812B DIN | `GP10` | LED 0 = OS, LED 1 = Active Profile |
| **Onboard RGB** | Built-in NeoPixel | `GP16` | RP2040-Zero onboard LED |

---

## React + Vite Web App (`web/`)

### Running Locally
```bash
git clone https://github.com/mahmingtea/macropad.in.git
cd macropad.in/web
npm install
npm run dev
# Opens at http://localhost:3000
```

### Deploying to Cloudflare Pages (Git Integration)
Connect this repository to **Cloudflare Pages** with:
* **Root directory:** `web`
* **Build command:** `npm run build`
* **Build output directory:** `dist`
* **Build watch paths (Include):** `web/*`

Or deploy manually via Wrangler:
```bash
cd web
npm run build
npx wrangler pages deploy dist --project-name macropad-in
```

---

## Firmware Setup & Deployment (`firmware/`)

### Option A: Browser Setup (Fresh Board)
1. Hold **BOOT** on the Waveshare RP2040-Zero while plugging in USB (or hold **BOOT** + tap **RESET**) to mount `RPI-RP2`.
2. Drag [`web/public/firmware/circuitpython-rp2040-zero.uf2`](web/public/firmware/circuitpython-rp2040-zero.uf2) onto `RPI-RP2` and wait for `CIRCUITPY` to mount.
3. In the Web Studio (**Build Guide -> Firmware**), click **flash via CIRCUITPY drive** and select `CIRCUITPY` (copies `lib/`, default `profiles.json`, and all firmware scripts).
4. Unplug and replug USB (without holding `GP9`) so `boot.py` runs in stealth HID mode.

### Option B: CLI Deployment
1. Flash [`web/public/firmware/circuitpython-rp2040-zero.uf2`](web/public/firmware/circuitpython-rp2040-zero.uf2) onto your Waveshare RP2040-Zero.
2. Hold the **rotary knob button (`GP9`)** while plugging in USB to mount `/Volumes/CIRCUITPY`.
3. Download KMK & NeoPixel libraries into `firmware/lib/` (if not already present):
   ```bash
   cd firmware && ./install_libs.sh
   ```
4. Deploy firmware from the repository root:
   ```bash
   ./deploy.sh
   ```

---

## Repository Structure

```text
macropad.in/
├── .github/            # GitHub sponsor / funding metadata
├── firmware/           # CircuitPython & KMK firmware (code.py, kb.py, rgb_manager.py, settings_manager.py, etc.)
├── web/                # React 18 + Vite Web Studio (Web Serial, Knob Keystroke Recorder, Dual-LED Quick Picker)
├── case3dfile/         # 3D-printable mini case STL files (base.stl, cover.stl, side.stl, led.stl, knob.stl, knob-long.stl, keycap.stl)
├── deploy.sh           # Root firmware deploy helper script
├── PINOUT.md           # Hardware pinout & wiring diagram
└── README.md           # Project documentation
```

---

## License

This repository's hardware files, 3D STL models, firmware code, and Web Studio source are released under the **MIT License** — see [`LICENSE`](LICENSE).

Third-party components bundled or fetched during setup keep their upstream licenses:
- [KMK Firmware](https://github.com/KMKfw/kmk_firmware) — GPL-3.0
- [Adafruit CircuitPython NeoPixel](https://github.com/adafruit/Adafruit_CircuitPython_NeoPixel) — MIT
- CircuitPython RP2040 firmware (`.uf2`) — MIT (via CircuitPython)

---

## Support

All firmware, 3D case STL files, and Web Studio tools are open-source and free to use. If this project helped you build your macropad or saved you time, you can support future updates here:

- [Support me](https://razorpay.me/@mahmingtea)
