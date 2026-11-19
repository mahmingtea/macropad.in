import { FIRMWARE_BUNDLE } from 'virtual:firmware-bundle';

export { FIRMWARE_BUNDLE };

/**
 * Diff device version & files against bundled ../firmware/ files.
 * Uses lightweight string version comparison (<0.1ms).
 * Only queues files when version differs or per-file CRC diff is present.
 */
export function computeFirmwareDiff(deviceInfo) {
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
      changedFiles: webFiles.map((f) => ({ ...f, deviceCrc: null, changeType: 'unknown' })),
      unchangedFiles: [],
      totalChangedBytes: webFiles.reduce((acc, f) => acc + f.size, 0),
    };
  }

  const devVersion = deviceInfo.version || 'unknown';
  const isUpToDate = devVersion === webVersion;
  const hasFilesMap = deviceInfo.files && typeof deviceInfo.files === 'object' && Object.keys(deviceInfo.files).length > 0;

  const changedFiles = [];
  const unchangedFiles = [];

  if (hasFilesMap) {
    // If device provides per-file CRC map (e.g. legacy firmware)
    const deviceFiles = deviceInfo.files;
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

  const status = isUpToDate && changedFiles.length === 0 ? 'up_to_date' : 'update_available';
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

/**
 * Flash all firmware bundle files directly to a user-selected CIRCUITPY drive
 * via the native Web File System Access API (window.showDirectoryPicker).
 * Requires zero terminal commands and runs 100% in the web browser.
 */
export async function flashViaFileSystemAccess(onProgress) {
  if (!('showDirectoryPicker' in window)) {
    throw new Error('Web File System Access is not supported in this browser. Please use Google Chrome or Microsoft Edge.');
  }

  const dirHandle = await window.showDirectoryPicker({
    id: 'circuitpy-firmware-deploy',
    mode: 'readwrite',
  });

  const files = FIRMWARE_BUNDLE.files;
  const total = files.length;

  for (let i = 0; i < total; i++) {
    const f = files[i];
    if (onProgress) {
      onProgress({
        phase: 'writing',
        fileName: f.name,
        fileIndex: i,
        totalFiles: total,
        percent: Math.round((i / total) * 100),
      });
    }

    const fileHandle = await dirHandle.getFileHandle(f.name, { create: true });
    const writable = await fileHandle.createWritable();

    // Decode base64 to binary
    const binStr = atob(f.base64);
    const bytes = new Uint8Array(binStr.length);
    for (let j = 0; j < binStr.length; j++) {
      bytes[j] = binStr.charCodeAt(j);
    }

    await writable.write(bytes);
    await writable.close();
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
