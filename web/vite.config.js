import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIRMWARE_DIR = path.resolve(__dirname, '../firmware');
// Ordered so core OTA transport + version.py apply last
const FIRMWARE_FILES = [
  'boot.py',
  'kb.py',
  'rgb_manager.py',
  'profiles.py',
  'settings_manager.py',
  'code.py',
  'ota_helper.py',
  'serial_manager.py',
  'version.py',
];

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32Hex(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return ((crc ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0');
}

function walkDirFiles(rootDir, currentDir = rootDir) {
  if (!fs.existsSync(currentDir)) return [];
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    if (entry.name === '.DS_Store' || entry.name === '__pycache__' || entry.name.startsWith('.git')) {
      continue;
    }
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkDirFiles(rootDir, fullPath));
    } else if (entry.isFile()) {
      const relPath = path.relative(rootDir, fullPath).split(path.sep).join('/');
      results.push({ relPath, fullPath });
    }
  }
  return results;
}

function firmwareBundlePlugin() {
  const virtualId = 'virtual:firmware-bundle';
  const resolvedId = '\0' + virtualId;
  const virtualDriveId = 'virtual:firmware-drive-bundle';
  const resolvedDriveId = '\0' + virtualDriveId;

  return {
    name: 'macropad-firmware-bundle',
    resolveId(id) {
      if (id === virtualId) return resolvedId;
      if (id === virtualDriveId) return resolvedDriveId;
    },
    load(id) {
      if (id === resolvedDriveId) {
        const libDir = path.join(FIRMWARE_DIR, 'lib');
        const libFiles = walkDirFiles(libDir).map(({ relPath, fullPath }) => {
          this.addWatchFile(fullPath);
          const buf = fs.readFileSync(fullPath);
          return {
            path: `lib/${relPath}`,
            size: buf.length,
            base64: buf.toString('base64'),
          };
        });

        const profilesPath = path.join(FIRMWARE_DIR, 'profiles.json');
        let defaultProfiles = null;
        if (fs.existsSync(profilesPath)) {
          this.addWatchFile(profilesPath);
          const buf = fs.readFileSync(profilesPath);
          defaultProfiles = {
            path: 'profiles.json',
            size: buf.length,
            base64: buf.toString('base64'),
          };
        }

        return `export const FIRMWARE_DRIVE_ASSETS = ${JSON.stringify({
          libFiles,
          defaultProfiles,
        })};`;
      }

      if (id !== resolvedId) return;
      const versionSrc = fs.readFileSync(path.join(FIRMWARE_DIR, 'version.py'), 'utf8');
      const version = versionSrc.match(/FW_VERSION\s*=\s*["']([^"']+)["']/)?.[1] || '0.0.0';
      const model = versionSrc.match(/FW_MODEL\s*=\s*["']([^"']+)["']/)?.[1] || '3x3_mini';
      const productName = versionSrc.match(/PRODUCT_NAME\s*=\s*["']([^"']+)["']/)?.[1] || 'hmehkhep-mini';

      const files = FIRMWARE_FILES.map((name) => {
        const filePath = path.join(FIRMWARE_DIR, name);
        this.addWatchFile(filePath);
        const buf = fs.readFileSync(filePath);
        return {
          name,
          size: buf.length,
          crc32: crc32Hex(buf),
          base64: buf.toString('base64'),
        };
      });

      const crcMap = Object.fromEntries(files.map((f) => [f.name, f.crc32]));
      const bundleHash = crc32Hex(
        Buffer.from(files.map((f) => `${f.name}:${f.crc32}`).join('|'), 'utf8'),
      );

      return `export const FIRMWARE_BUNDLE = ${JSON.stringify({
        version,
        model,
        productName,
        bundleHash,
        crcMap,
        files,
      })};`;
    },
    handleHotUpdate({ file, server }) {
      if (file.startsWith(FIRMWARE_DIR)) {
        const mod = server.moduleGraph.getModuleById(resolvedId);
        const driveMod = server.moduleGraph.getModuleById(resolvedDriveId);
        if (mod) server.moduleGraph.invalidateModule(mod);
        if (driveMod) server.moduleGraph.invalidateModule(driveMod);
        if (mod || driveMod) {
          server.ws.send({ type: 'full-reload' });
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), firmwareBundlePlugin()],
  server: {
    port: 3000,
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          'three-vendor': ['three'],
          'icons-vendor': ['lucide-react'],
        },
      },
    },
  },
});
