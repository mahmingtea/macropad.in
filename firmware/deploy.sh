#!/usr/bin/env bash
# =============================================================================
# Deploy Script for 3x3 Mini Macro-Pad Firmware
# Copies all 3x3 Mini firmware files to /Volumes/CIRCUITPY or /Volumes/MACROPAD
# Usage:
#   chmod +x deploy.sh
#   ./deploy.sh           # preserves existing profiles.json on device
#   ./deploy.sh --force   # overwrites profiles.json on device
# =============================================================================

set -e

SOURCE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FW_DIR="$SOURCE_DIR"

# Detect drive mount point
TARGET_DIR=""
if [ -d "/Volumes/CIRCUITPY" ]; then
    TARGET_DIR="/Volumes/CIRCUITPY"
elif [ -d "/Volumes/MACROPAD" ]; then
    TARGET_DIR="/Volumes/MACROPAD"
else
    echo "Error: Could not find /Volumes/CIRCUITPY or /Volumes/MACROPAD."
    echo "Tip: Hold down the rotary encoder knob (GP9) while plugging in USB to mount CIRCUITPY drive."
    exit 1
fi

PRODUCT_NAME=$(sed -n 's/^PRODUCT_NAME[[:space:]]*=[[:space:]]*"\([^"]*\)".*/\1/p' "$FW_DIR/version.py" 2>/dev/null)
PRODUCT_NAME="${PRODUCT_NAME:-hmehkhep-mini}"

echo "==> Deploying $PRODUCT_NAME Firmware from $FW_DIR to $TARGET_DIR..."

# Copy Python scripts
[ -f "$FW_DIR/boot.py" ] && cp "$FW_DIR/boot.py" "$TARGET_DIR/" || true
cp "$FW_DIR/kb.py" "$TARGET_DIR/"
cp "$FW_DIR/rgb_manager.py" "$TARGET_DIR/"
cp "$FW_DIR/profiles.py" "$TARGET_DIR/"
cp "$FW_DIR/settings_manager.py" "$TARGET_DIR/"
cp "$FW_DIR/serial_manager.py" "$TARGET_DIR/"
cp "$FW_DIR/ota_helper.py" "$TARGET_DIR/"
cp "$FW_DIR/version.py" "$TARGET_DIR/"
cp "$FW_DIR/code.py" "$TARGET_DIR/"
[ -f "$FW_DIR/PINOUT.md" ] && cp "$FW_DIR/PINOUT.md" "$TARGET_DIR/" || true

# Remove obsolete 4x4 files if migrating from 4x4
rm -f "$TARGET_DIR/display_helper.py" "$TARGET_DIR/ui_graphics.py" 2>/dev/null || true

# Copy profiles.json
if [ ! -f "$TARGET_DIR/profiles.json" ] || [ "$1" == "--force" ]; then
    echo "==> Installing 3x3 default profiles.json..."
    cp "$FW_DIR/profiles.json" "$TARGET_DIR/"
    if [ "$1" == "--force" ]; then
        echo "==> Forcing factory profiles & clearing NVRAM..."
        printf "%08x" $(date +%s) > "$TARGET_DIR/.force_reset"
        for p in /dev/cu.usbmodem*; do
            [ -e "$p" ] && echo "RESET_PROFILES" > "$p" 2>/dev/null || true
        done
    fi
else
    echo "==> profiles.json already exists on device (user profiles preserved). Use --force to overwrite."
fi

# Copy lib folder if present
if [ -d "$FW_DIR/lib" ]; then
    echo "==> Syncing lib/ directory..."
    mkdir -p "$TARGET_DIR/lib"
    cp -r "$FW_DIR/lib/"* "$TARGET_DIR/lib/"
fi

# Clean macOS metadata
rm -f "$TARGET_DIR"/._* 2>/dev/null || true
dot_clean "$TARGET_DIR" 2>/dev/null || true

sync

echo "==> $PRODUCT_NAME Firmware successfully deployed to $TARGET_DIR!"
echo "==> Done! RP2040-Zero will reload automatically."
