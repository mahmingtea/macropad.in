import { FIRMWARE_BUNDLE } from 'virtual:firmware-bundle';
import type {
  FirmwareDeviceInfo,
  FirmwareDiffResult,
  FirmwareDiffStatus,
  FirmwareFileDiff,
  FirmwareProgress,
} from '../types/macropad';

export { FIRMWARE_BUNDLE };

/**
 * Diff device version & files against bundled ../firmware/ files.
 * Uses lightweight string version comparison (<0.1ms).
 * Only queues files when version differs or per-file CRC diff is present.
 */
export function computeFirmwareDiff(deviceInfo: FirmwareDeviceInfo | null | undefined): FirmwareDiffResult {
  const webVersion = FIRMWARE_BUNDLE.version;
  const webFiles = FIRMWARE_BUNDLE.files;

  if (!deviceInfo) {
    return {
      status: 'legacy_unknown',
      deviceVersion: null,
      deviceModel: FIRMWARE_BUNDLE.model,
      webVersion,
      modelMatch: true,
      writable: null,
      changedFiles: webFiles.map((f): FirmwareFileDiff => ({ ...f, deviceCrc: null, changeType: 'unknown' })),
      unchangedFiles: [],
      totalChangedBytes: webFiles.reduce((acc, f) => acc + f.size, 0),
    };
  }

  const devVersion = deviceInfo.version || 'unknown';
  const isUpToDate = devVersion === webVersion;
  const hasFilesMap = deviceInfo.files && typeof deviceInfo.files === 'object' && Object.keys(deviceInfo.files).length > 0;

  const changedFiles: FirmwareFileDiff[] = [];
  const unchangedFiles: FirmwareFileDiff[] = [];

  if (hasFilesMap) {
    // If device provides per-file CRC map (e.g. legacy firmware)
    const deviceFiles = deviceInfo.files!;
    for (const f of webFiles) {
      const devCrc = deviceFiles[f.name] ? String(deviceFiles[f.name]).toLowerCase() : null;
      if (!devCrc || devCrc !== f.crc32.toLowerCase()) {
        changedFiles.push({
          ...f,
          deviceCrc: devCrc,
          changeType: devCrc ? 'modified' : 'new',
        });
      } else {
        unchangedFiles.push({ ...f, deviceCrc: devCrc, changeType: 'same' });
      }
    }
  } else if (!isUpToDate) {
    // Version differs: queue files for OTA transfer
    for (const f of webFiles) {
      changedFiles.push({
        ...f,
        deviceCrc: null,
        changeType: 'modified',
      });
    }
  } else {
    // Version matches: all files up to date!
    for (const f of webFiles) {
      unchangedFiles.push({ ...f, deviceCrc: f.crc32, changeType: 'same' });
    }
  }

  // Upload version.py very last so interrupted updates remain detectable
  changedFiles.sort((a, b) => (a.name === 'version.py' ? 1 : b.name === 'version.py' ? -1 : 0));

  const status: FirmwareDiffStatus =
    isUpToDate && changedFiles.length === 0 ? 'up_to_date' : 'update_available';
  const modelMatch = !deviceInfo.model || deviceInfo.model === FIRMWARE_BUNDLE.model;

  return {
    status,
    deviceVersion: devVersion,
    deviceModel: deviceInfo.model || FIRMWARE_BUNDLE.model,
    webVersion,
    modelMatch,
    writable: deviceInfo.writable !== false,
    changedFiles,
    unchangedFiles,
    totalChangedBytes: changedFiles.reduce((acc, f) => acc + f.size, 0),
  };
}

function decodeBase64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const binStr = atob(base64);
  const bytes = new Uint8Array(binStr.length);
  for (let j = 0; j < binStr.length; j++) {
    bytes[j] = binStr.charCodeAt(j);
  }
  return bytes;
}

async function writeRelativeFile(
  rootHandle: FileSystemDirectoryHandle,
  relPath: string,
  base64: string,
) {
  const parts = relPath.split('/').filter(Boolean);
  const fileName = parts.pop();
  if (!fileName) return;

  let currentDir = rootHandle;
  for (const folder of parts) {
    currentDir = await currentDir.getDirectoryHandle(folder, { create: true });
  }

  const fileHandle = await currentDir.getFileHandle(fileName, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(decodeBase64ToBytes(base64));
  await writable.close();
}

/**
 * Flash all firmware bundle files, required libraries (lib/kmk, lib/neopixel.py),
 * and default profiles.json (if absent) directly to a user-selected CIRCUITPY drive
 * via the native Web File System Access API (window.showDirectoryPicker).
 * Requires zero terminal commands and runs 100% in the web browser.
 */
export async function flashViaFileSystemAccess(
  onProgress?: (progress: FirmwareProgress) => void
): Promise<boolean> {
  if (!('showDirectoryPicker' in window)) {
    throw new Error('Web File System Access is not supported in this browser. Please use Google Chrome or Microsoft Edge.');
  }

  const dirHandle = await window.showDirectoryPicker({
    id: 'circuitpy-firmware-deploy',
    mode: 'readwrite',
  });

  const { FIRMWARE_DRIVE_ASSETS } = await import('virtual:firmware-drive-bundle');
  const libFiles = FIRMWARE_DRIVE_ASSETS?.libFiles || [];
  const defaultProfiles = FIRMWARE_DRIVE_ASSETS?.defaultProfiles || null;

  // Write libraries first, then optional default profiles.json, then firmware scripts
  // (with code.py and version.py last so CircuitPython auto-reload runs after lib/ is ready)
  const rootFirmwareFiles = [...FIRMWARE_BUNDLE.files].sort((a, b) => {
    const order = (name: string) => (name === 'version.py' ? 2 : name === 'code.py' ? 1 : 0);
    return order(a.name) - order(b.name);
  });

  let installDefaultProfiles = false;
  if (defaultProfiles) {
    try {
      await dirHandle.getFileHandle(defaultProfiles.path);
    } catch {
      installDefaultProfiles = true;
    }
  }

  const writeQueue = [
    ...libFiles.map((f) => ({ path: f.path, base64: f.base64 })),
    ...(installDefaultProfiles && defaultProfiles
      ? [{ path: defaultProfiles.path, base64: defaultProfiles.base64 }]
      : []),
    ...rootFirmwareFiles.map((f) => ({ path: f.name, base64: f.base64 })),
  ];

  const total = writeQueue.length;
  for (let i = 0; i < total; i++) {
    const item = writeQueue[i];
    if (onProgress) {
      onProgress({
        phase: 'writing',
        fileName: item.path,
        fileIndex: i,
        totalFiles: total,
        percent: Math.round((i / total) * 100),
      });
    }

    await writeRelativeFile(dirHandle, item.path, item.base64);
  }

  if (onProgress) {
    onProgress({
      phase: 'complete',
      fileName: '',
      fileIndex: total,
      totalFiles: total,
      percent: 100,
    });
  }

  return true;
}
