import { FIRMWARE_BUNDLE } from 'virtual:firmware-bundle';

export { FIRMWARE_BUNDLE };

/**
 * Diff device FW_INFO response against bundled ../firmware/ files.
 * Only differing CRC32 files are queued for OTA transfer.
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

  const deviceFiles = deviceInfo.files || {};
  const changedFiles = [];
  const unchangedFiles = [];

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

  // Upload version.py very last so interrupted updates remain detectable
  changedFiles.sort((a, b) => (a.name === 'version.py' ? 1 : b.name === 'version.py' ? -1 : 0));

  const status = changedFiles.length === 0 ? 'up_to_date' : 'update_available';
  const modelMatch = !deviceInfo.model || deviceInfo.model === FIRMWARE_BUNDLE.model;

  return {
    status,
    deviceVersion: deviceInfo.version || 'unknown',
    deviceModel: deviceInfo.model || FIRMWARE_BUNDLE.model,
    webVersion,
    modelMatch,
    writable: deviceInfo.writable !== false,
    changedFiles,
    unchangedFiles,
    totalChangedBytes: changedFiles.reduce((acc, f) => acc + f.size, 0),
  };
}
