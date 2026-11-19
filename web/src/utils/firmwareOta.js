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
