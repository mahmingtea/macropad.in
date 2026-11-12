import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  CheckCircle2,
  ArrowUpCircle,
  RefreshCw,
  HardDrive,
  AlertTriangle,
  Cpu,
  Usb,
  ShieldCheck,
} from 'lucide-react';
import { FIRMWARE_BUNDLE, flashViaCircuitPyDirectory } from '../utils/firmwareOta';

export function FirmwareUpdateModal({
  isOpen,
  onClose,
  isConnected,
  firmwareDiff,
  isCheckingFirmware,
  onCheckFirmware,
  onInstallOta,
  onReconnect,
}) {
  const dialogRef = useRef(null);
  const [progress, setProgress] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [usbStatus, setUsbStatus] = useState(null);

  const isBusy = progress?.phase === 'starting' || progress?.phase === 'uploading' || progress?.phase === 'writing' || progress?.phase === 'rebooting';
  const hasRebooted = progress?.phase === 'rebooted';

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  useEffect(() => {
    if (isConnected && hasRebooted) {
      setProgress(null);
      setErrorMsg(null);
    }
  }, [isConnected, hasRebooted]);

  const handleClose = () => {
    if (isBusy) return;
    setErrorMsg(null);
    if (!isBusy && progress?.phase === 'done') setProgress(null);
    onClose();
  };

  const handleDialogClick = (event) => {
    if (isBusy) return;
    if ('closedBy' in HTMLDialogElement.prototype) return;
    const dialog = dialogRef.current;
    if (!dialog || event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    const inside =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;
    if (!inside) {
      handleClose();
    }
  };

  const handleInstallOtaClick = async () => {
    if (!firmwareDiff?.changedFiles?.length) return;
    setErrorMsg(null);
    setUsbStatus(null);
    try {
      await onInstallOta(firmwareDiff.changedFiles, (p) => setProgress(p));
      setProgress({ phase: 'rebooted', percent: 100 });
    } catch (err) {
      setErrorMsg(err.message || 'Firmware OTA update failed');
      setProgress(null);
    }
  };

  const handleUsbDriveFlash = async () => {
    if (!('showDirectoryPicker' in window)) {
      setErrorMsg('Your browser does not support File System Access (showDirectoryPicker). Please use Chrome or Edge, or run ./deploy.sh.');
      return;
    }
    setErrorMsg(null);
    setUsbStatus(null);
    try {
      const dirHandle = await window.showDirectoryPicker({ mode: 'readwrite' });
      const filesToWrite =
        firmwareDiff?.status === 'update_available' && firmwareDiff.changedFiles.length > 0
          ? firmwareDiff.changedFiles
          : FIRMWARE_BUNDLE.files;

      await flashViaCircuitPyDirectory(dirHandle, filesToWrite, (p) => setProgress(p));
      setUsbStatus(`Wrote ${filesToWrite.length} firmware file(s) to "${dirHandle.name}". CircuitPython will reload automatically (user profiles preserved).`);
    } catch (err) {
      if (err.name !== 'AbortError') {
        setErrorMsg(err.message || 'Failed writing to CIRCUITPY drive');
      }
      setProgress(null);
    }
  };

  const status = firmwareDiff?.status;
  const isUpToDate = isConnected && status === 'up_to_date';
  const hasUpdate = isConnected && status === 'update_available';
  const isLegacy = isConnected && status === 'legacy_unknown';

  return (
    <dialog
      ref={dialogRef}
      className="fw-modal-dialog"
      closedby={isBusy ? 'none' : 'any'}
      aria-labelledby="fw-modal-title"
      onCancel={(e) => {
        if (isBusy) {
          e.preventDefault();
        } else {
          handleClose();
        }
      }}
      onClick={handleDialogClick}
    >
      <div className="fw-modal-surface">
        <div className="fw-modal-header">
          <div className="fw-modal-title-group">
            <Cpu size={18} className="fw-modal-icon" />
            <div>
              <h2 id="fw-modal-title" className="fw-modal-title">Firmware Update Center</h2>
              <p className="fw-modal-subtitle">
                Web bundle v{FIRMWARE_BUNDLE.version} &bull; Incremental CRC32 verification
              </p>
            </div>
          </div>
          <button
            type="button"
            className="ghost fw-modal-close"
            onClick={handleClose}
            disabled={isBusy}
            aria-label="Close firmware update dialog"
          >
            <X size={17} />
          </button>
        </div>

        <div className="fw-modal-body">
          {/* Status Summary Banner */}
          {hasRebooted ? (
            <div className="fw-status-box success">
              <CheckCircle2 size={18} />
              <div>
                <strong>Firmware Updated! Device is rebooting...</strong>
                <p>Wait ~2 seconds for USB enumeration, then reconnect to confirm everything is up to date.</p>
              </div>
            </div>
          ) : isUpToDate ? (
            <div className="fw-status-box success">
              <ShieldCheck size={18} />
              <div>
                <strong>Up to Date (v{firmwareDiff.deviceVersion})</strong>
                <p>Every file on your MacroPad 3×3 matches the latest firmware CRC32 checksum. No flashing needed.</p>
              </div>
            </div>
          ) : hasUpdate ? (
            <div className="fw-status-box warning">
              <ArrowUpCircle size={18} />
              <div>
                <strong>Update Available: v{firmwareDiff.webVersion}</strong>
                <p>
                  Device reports v{firmwareDiff.deviceVersion}. Only the {firmwareDiff.changedFiles.length} modified file(s) below will be updated — your <code>profiles.json</code> is untouched.
                </p>
              </div>
            </div>
          ) : isLegacy ? (
            <div className="fw-status-box info">
              <AlertTriangle size={18} />
              <div>
                <strong>Pre-OTA Firmware Detected</strong>
                <p>
                  Your device is running older firmware without Web Serial OTA support. Do a one-time install via USB Drive (<code>CIRCUITPY</code>) below to enable future one-click web updates.
                </p>
              </div>
            </div>
          ) : (
            <div className="fw-status-box neutral">
              <Usb size={18} />
              <div>
                <strong>{isConnected ? 'Checking device firmware...' : 'Device Not Connected'}</strong>
                <p>
                  {isConnected
                    ? 'Click Check Now if automatic inspection did not complete.'
                    : 'Connect your MacroPad 3×3 via Web Serial to check for updates automatically, or install directly to a mounted CIRCUITPY drive below.'}
                </p>
              </div>
            </div>
          )}

          {/* Read-only Flash Notice */}
          {isConnected && firmwareDiff && firmwareDiff.writable === false && (
            <div className="fw-status-box warning">
              <AlertTriangle size={18} />
              <div>
                <strong>Device Flash is Read-Only (USB Edit Mode)</strong>
                <p>
                  Your MacroPad booted with the <code>CIRCUITPY</code> drive mounted, which locks flash writes from Python. Either unplug &amp; replug normally (without holding the rotary knob) for Web Serial OTA, or use the <code>CIRCUITPY</code> Drive button below.
                </p>
              </div>
            </div>
          )}

          {/* Error & USB messages */}
          {errorMsg && (
            <div className="fw-status-box danger">
              <AlertTriangle size={18} />
              <div>
                <strong>Update Error</strong>
                <p>{errorMsg}</p>
              </div>
            </div>
          )}

          {usbStatus && (
            <div className="fw-status-box success">
              <CheckCircle2 size={18} />
              <div>
                <strong>USB Drive Updated</strong>
                <p>{usbStatus}</p>
              </div>
            </div>
          )}

          {/* Progress Bar */}
          {isBusy && progress && (
            <div className="fw-progress-card">
              <div className="fw-progress-meta">
                <span>
                  {progress.phase === 'starting' && 'Preparing RP2040 flash...'}
                  {progress.phase === 'uploading' && `Updating ${progress.fileName} (${progress.fileIndex + 1}/${progress.totalFiles})`}
                  {progress.phase === 'writing' && `Writing ${progress.fileName} (${progress.fileIndex + 1}/${progress.totalFiles})`}
                  {progress.phase === 'rebooting' && 'Rebooting device...'}
                </span>
                <strong>{progress.percent ?? 0}%</strong>
              </div>
              <div className="fw-progress-track">
                <div className="fw-progress-fill" style={{ width: `${progress.percent ?? 0}%` }} />
              </div>
            </div>
          )}

          {/* Changed Files List */}
          {hasUpdate && (
            <div className="fw-file-list-wrap">
              <div className="fw-file-list-header">
                <span>Files to Update ({firmwareDiff.changedFiles.length})</span>
                <span className="fw-muted-note">
                  {firmwareDiff.unchangedFiles.length} unchanged skipped &bull; {Math.ceil(firmwareDiff.totalChangedBytes / 1024)} KB total
                </span>
              </div>
              <ul className="fw-file-list">
                {firmwareDiff.changedFiles.map((f) => (
                  <li key={f.name} className="fw-file-row">
                    <code>{f.name}</code>
                    <div className="fw-file-meta">
                      <span className={`fw-change-tag ${f.changeType}`}>
                        {f.changeType === 'new' ? 'New' : 'Modified'}
                      </span>
                      <span className="fw-crc-pill" title={`Device: ${f.deviceCrc || 'missing'} -> Web: ${f.crc32}`}>
                        {f.crc32}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Initial / USB Drive Fallback */}
          {(!isUpToDate || !isConnected) && (
            <div className="fw-usb-card">
              <div className="fw-usb-info">
                <HardDrive size={16} />
                <div>
                  <div className="fw-usb-title">USB Drive Fallback (CIRCUITPY)</div>
                  <div className="fw-usb-desc">
                    Hold rotary knob while plugging in USB to mount <code>CIRCUITPY</code>, then select that drive to copy firmware without touching <code>profiles.json</code> or <code>lib/</code>.
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="ghost"
                onClick={handleUsbDriveFlash}
                disabled={isBusy}
              >
                <HardDrive size={14} />
                <span>Flash CIRCUITPY</span>
              </button>
            </div>
          )}
        </div>

        <div className="fw-modal-footer">
          <div className="fw-footer-left">
            {isConnected && (
              <button
                type="button"
                className="ghost"
                onClick={onCheckFirmware}
                disabled={isBusy || isCheckingFirmware}
              >
                <RefreshCw size={14} className={isCheckingFirmware ? 'spin' : ''} />
                <span>{isCheckingFirmware ? 'Checking...' : 'Check for Updates'}</span>
              </button>
            )}
          </div>

          <div className="fw-footer-right">
            <button type="button" className="ghost" onClick={handleClose} disabled={isBusy}>
              Close
            </button>

            {hasRebooted && (
              <button
                type="button"
                className="primary"
                onClick={() => {
                  onReconnect();
                }}
              >
                <Usb size={15} />
                <span>Reconnect Device</span>
              </button>
            )}

            {hasUpdate && firmwareDiff.writable !== false && !hasRebooted && (
              <button
                type="button"
                className="primary"
                onClick={handleInstallOtaClick}
                disabled={isBusy}
                autofocus
              >
                <ArrowUpCircle size={15} />
                <span>
                  {isBusy ? 'Updating...' : `Install Update (${firmwareDiff.changedFiles.length})`}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
