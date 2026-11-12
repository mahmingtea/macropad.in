#!/usr/bin/env bash
# =============================================================================
# Helper Script: Download KMK Firmware & NeoPixel Libraries for 3x3 Mini
# Run this on your Mac:
#   chmod +x install_libs.sh
#   ./install_libs.sh
# =============================================================================

set -e

LIB_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib"
mkdir -p "$LIB_DIR"

echo "==> Setting up CircuitPython libraries for 3x3 Mini in $LIB_DIR..."

# 1. Download KMK Firmware
if [ -d "$LIB_DIR/kmk" ]; then
    echo "==> KMK directory already exists in lib/. Updating..."
    cd "$LIB_DIR/kmk" && git pull || true
else
    echo "==> Cloning KMK Firmware..."
    git clone --depth 1 https://github.com/KMKfw/kmk_firmware.git "$LIB_DIR/kmk_temp"
    mv "$LIB_DIR/kmk_temp/kmk" "$LIB_DIR/kmk"
    rm -rf "$LIB_DIR/kmk_temp"
fi

# 2. Fetch neopixel library (if not already built into CircuitPython)
echo "==> Fetching neopixel driver..."
curl -fsSL https://raw.githubusercontent.com/adafruit/Adafruit_CircuitPython_NeoPixel/main/neopixel.py \
    -o "$LIB_DIR/neopixel.py" || true

echo "==> Done! All libraries installed into $LIB_DIR:"
ls -la "$LIB_DIR"
