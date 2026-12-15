import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const firmwareDir = path.resolve(__dirname, '../../firmware');
const libDir = path.join(firmwareDir, 'lib');
const kmkDir = path.join(libDir, 'kmk');
const neopixelPath = path.join(libDir, 'neopixel.py');

const hasKmk = fs.existsSync(path.join(kmkDir, 'kmk_keyboard.py'));
const hasNeopixel = fs.existsSync(neopixelPath);

if (hasKmk && hasNeopixel) {
  process.exit(0);
}

fs.mkdirSync(libDir, { recursive: true });

if (!hasKmk) {
  const tempDir = path.join(libDir, 'kmk_temp');
  fs.rmSync(tempDir, { recursive: true, force: true });
  console.log('[prebuild] Cloning KMK firmware library into firmware/lib/kmk...');
  execFileSync('git', ['clone', '--depth', '1', 'https://github.com/KMKfw/kmk_firmware.git', tempDir], {
    stdio: 'inherit',
  });
  fs.rmSync(kmkDir, { recursive: true, force: true });
  fs.renameSync(path.join(tempDir, 'kmk'), kmkDir);
  fs.rmSync(tempDir, { recursive: true, force: true });
}

if (!hasNeopixel) {
  console.log('[prebuild] Downloading CircuitPython neopixel.py into firmware/lib/...');
  const res = await fetch(
    'https://raw.githubusercontent.com/adafruit/Adafruit_CircuitPython_NeoPixel/main/neopixel.py',
  );
  if (!res.ok) {
    throw new Error(`Failed to fetch neopixel.py (${res.status} ${res.statusText})`);
  }
  const code = await res.text();
  fs.writeFileSync(neopixelPath, code, 'utf8');
}
