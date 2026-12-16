import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import type { FirmwareFile } from 'virtual:firmware-bundle';
import type { FirmwareDiffResult, FirmwareProgress } from '../types/macropad';
import {
  X,
  CheckCircle2,
  ArrowUpCircle,
  RefreshCw,
  AlertTriangle,
  Cpu,
  Usb,
  ShieldCheck,
  History,
  ChevronDown,
  ChevronUp,
  HardDrive,
} from 'lucide-react';
import { FIRMWARE_BUNDLE, flashViaFileSystemAccess } from '../utils/firmwareOta';
import { FIRMWARE_CHANGELOG } from '../config/changelog';

export interface FirmwareUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  isConnected: boolean;
  firmwareDiff: FirmwareDiffResult | null;
  isCheckingFirmware: boolean;
  onCheckFirmware?: (options?: { preserveOnTimeout?: boolean }) => Promise<FirmwareDiffResult | null>;
  onInstallOta: (files: FirmwareFile[], onProgress: (p: FirmwareProgress) => void) => Promise<void>;
  onReconnect: () => void;
  onSoftReboot?: () => void;
}

const waitMs = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function FirmwareUpdateModal({
  isOpen,
  onClose,
  isConnected,
  firmwareDiff,
  isCheckingFirmware,
  onCheckFirmware,
  onInstallOta,
  onReconnect,
  onSoftReboot,
}: FirmwareUpdateModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  useBodyScrollLock(Boolean(isOpen));
  const prevConnectedRef = useRef(isConnected);
  const isConnectedRef = useRef(isConnected);
  isConnectedRef.current = isConnected;
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;

  const [progress, setProgress] = useState<FirmwareProgress | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [justUpdatedVersion, setJustUpdatedVersion] = useState<string | null>(null);
  const [showAllVersions, setShowAllVersions] = useState(false);

  const isBusy =
    progress?.phase === 'starting' ||
    progress?.phase === 'uploading' ||
    progress?.phase === 'rebooting';

  // Prompt before closing/reloading/leaving page while flashing
  useEffect(() => {
    if (!isBusy) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isBusy]);

  // Reflect live firmware progress in the browser tab title while busy
  const savedTitleRef = useRef<string | null>(null);
  useEffect(() => {
    if (isBusy) {
      if (savedTitleRef.current === null) {
        savedTitleRef.current = document.title;
      }
      const pct = progress?.percent ?? 0;
      document.title = `Updating Firmware (${pct}%) — Stay on page`;
    } else if (savedTitleRef.current !== null) {
      document.title = savedTitleRef.current;
      savedTitleRef.current = null;
    }
  }, [isBusy, progress?.percent]);

  useEffect(() => {
    return () => {
      if (savedTitleRef.current !== null) {
        document.title = savedTitleRef.current;
        savedTitleRef.current = null;
      }
    };
  }, []);

  // Close dialog automatically on unexpected unplug, but keep it open during or right after an update
  useEffect(() => {
    if (prevConnectedRef.current && !isConnected && isOpen && !isBusy && !justUpdatedVersion) {
      setProgress(null);
      setErrorMsg(null);
      onClose();
    }
    prevConnectedRef.current = isConnected;
  }, [isConnected, isOpen, isBusy, justUpdatedVersion, onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
      if (isConnected && !firmwareDiff && !isCheckingFirmware && !isBusy && !justUpdatedVersion && onCheckFirmware) {
        onCheckFirmware();
      }
    } else {
      if (dialog.open) {
        dialog.close();
      }
      setProgress(null);
      setErrorMsg(null);
      setJustUpdatedVersion(null);
    }
  }, [isOpen, isConnected, firmwareDiff, isCheckingFirmware, isBusy, justUpdatedVersion, onCheckFirmware]);

  const handleClose = () => {
    if (isBusy) return;
    setErrorMsg(null);
    setProgress(null);
    setJustUpdatedVersion(null);
    onClose();
  };

  const handleDialogClick = (event: React.MouseEvent<HTMLDialogElement>) => {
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

  const verifyFirmwareAfterReboot = async (initialDelayMs: number) => {
    setProgress({ phase: 'rebooting', percent: 100, fileName: 'Restarting device & verifying update...' });
    await waitMs(initialDelayMs);

    if (onCheckFirmware) {
      for (let attempt = 0; attempt < 5; attempt++) {
        if (!isOpenRef.current || !isConnectedRef.current) break;
        try {
          const diff = await onCheckFirmware({ preserveOnTimeout: true });
          if (diff?.status === 'up_to_date') {
            break;
          }
        } catch (_) {}
        if (attempt < 4 && isOpenRef.current && isConnectedRef.current) {
          await waitMs(1100);
        }
      }
    }

    if (!isOpenRef.current) return;
    setProgress(null);
    setJustUpdatedVersion(FIRMWARE_BUNDLE.version);
  };

  const handleInstallOtaClick = async () => {
    const files = (firmwareDiff?.changedFiles?.length)
      ? firmwareDiff.changedFiles
      : FIRMWARE_BUNDLE.files;
    if (!files || files.length === 0) return;
    setErrorMsg(null);
    setJustUpdatedVersion(null);
    try {
      await onInstallOta(files, (p) => setProgress(p));
      await verifyFirmwareAfterReboot(2200);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(msg || 'Firmware update failed');
      setProgress(null);
    }
  };

  const handleFlashDriveClick = async () => {
    setErrorMsg(null);
    setJustUpdatedVersion(null);
    try {
      setProgress({ phase: 'starting', percent: 0, fileName: 'Select CIRCUITPY folder' });
      await flashViaFileSystemAccess((p) => {
        setProgress({
          phase: 'uploading',
          fileName: p.fileName,
          percent: p.percent,
        });
      });
      if (isConnectedRef.current && onSoftReboot) {
        onSoftReboot();
        await verifyFirmwareAfterReboot(2500);
      } else {
        setProgress(null);
        setJustUpdatedVersion(FIRMWARE_BUNDLE.version);
      }
    } catch (err) {
      const e = err as { name?: string; message?: string };
      if (e?.name !== 'AbortError') {
        setErrorMsg(e?.message || 'Drive update failed');
      }
      setProgress(null);
    }
  };

  const status = firmwareDiff?.status;
  const isUpToDate = isConnected && status === 'up_to_date';
  const isUpdateFinished = Boolean(justUpdatedVersion);
  const hasUpdate = isConnected && status === 'update_available' && !isUpdateFinished;
  const isLegacy = isConnected && status === 'legacy_unknown' && !isUpdateFinished;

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
              <h2 id="fw-modal-title" className="fw-modal-title">Firmware Update</h2>
              <p className="fw-modal-subtitle">
                Latest version: v{FIRMWARE_BUNDLE.version}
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
          {isUpdateFinished ? (
            <div className="fw-status-box success">
              <CheckCircle2 size={18} />
              <div>
                <strong>
                  {isUpToDate
                    ? `Firmware Updated & Up to Date (v${firmwareDiff?.deviceVersion || justUpdatedVersion})`
                    : `Firmware Update Finished (v${justUpdatedVersion})`}
                </strong>
                <p>
                  {isUpToDate
                    ? `Update finished cleanly. Your device is now running the latest firmware (v${firmwareDiff?.deviceVersion || justUpdatedVersion}).`
                    : isConnected
                      ? `All v${justUpdatedVersion} firmware files were installed and the device restarted. Click Check Now below if it is still finishing boot.`
                      : `All v${justUpdatedVersion} firmware files were installed. Your device has restarted — reconnect whenever you are ready to confirm live telemetry.`}
                </p>
              </div>
            </div>
          ) : isUpToDate ? (
            <div className="fw-status-box success">
              <ShieldCheck size={18} />
              <div>
                <strong>Up to Date (v{firmwareDiff.deviceVersion})</strong>
                <p>
                  Your device is already on the latest firmware.{' '}
                  {'showDirectoryPicker' in window && (
                    <>
                      Need a clean reinstall?{' '}
                      <button
                        type="button"
                        className="fw-status-link"
                        onClick={handleFlashDriveClick}
                        disabled={isBusy}
                      >
                        <HardDrive size={13} />
                        <span>Flash via CIRCUITPY drive</span>
                      </button>
                      .
                    </>
                  )}
                </p>
              </div>
            </div>
          ) : hasUpdate ? (
            <div className="fw-status-box warning">
              <ArrowUpCircle size={18} />
              <div>
                <strong>Update Available: v{firmwareDiff.webVersion}</strong>
                <p>
                  Installed: v{firmwareDiff.deviceVersion}. Click <strong>Install Firmware</strong> below to update over Web Serial, or{' '}
                  {'showDirectoryPicker' in window && (
                    <button
                      type="button"
                      className="fw-status-link"
                      onClick={handleFlashDriveClick}
                      disabled={isBusy}
                    >
                      <HardDrive size={13} />
                      <span>flash via CIRCUITPY drive</span>
                    </button>
                  )}
                  .
                </p>
              </div>
            </div>
          ) : isLegacy ? (
            <div className="fw-status-box info">
              <AlertTriangle size={18} />
              <div>
                <strong>Older Firmware Detected</strong>
                <p>
                  This device is running an earlier firmware version that does not report version telemetry. Update over Web Serial below, or{' '}
                  {'showDirectoryPicker' in window && (
                    <button
                      type="button"
                      className="fw-status-link"
                      onClick={handleFlashDriveClick}
                      disabled={isBusy}
                    >
                      <HardDrive size={13} />
                      <span>flash via CIRCUITPY drive</span>
                    </button>
                  )}
                  .
                </p>
              </div>
            </div>
          ) : (
            <div className="fw-status-box neutral">
              <Usb size={18} />
              <div>
                <strong>{isConnected ? 'Checking device firmware...' : 'Device Not Connected'}</strong>
                <p>
                  {isConnected ? (
                    'Click Check Now if the automatic check did not complete.'
                  ) : (
                    <>
                      Connect your device to check for updates, or{' '}
                      {'showDirectoryPicker' in window && (
                        <button
                          type="button"
                          className="fw-status-link"
                          onClick={handleFlashDriveClick}
                          disabled={isBusy}
                        >
                          <HardDrive size={13} />
                          <span>flash via mounted CIRCUITPY drive</span>
                        </button>
                      )}
                      .
                    </>
                  )}
                </p>
              </div>
            </div>
          )}

          {isConnected && firmwareDiff && firmwareDiff.writable === false && (
            <div className="fw-status-box warning">
              <AlertTriangle size={18} />
              <div>
                <strong>Device Flash is Read-Only (USB Edit Mode)</strong>
                <p>
                  Unplug and replug without holding the knob to install over Web Serial, or{' '}
                  {'showDirectoryPicker' in window && (
                    <button
                      type="button"
                      className="fw-status-link"
                      onClick={handleFlashDriveClick}
                      disabled={isBusy}
                    >
                      <HardDrive size={13} />
                      <span>flash directly to the mounted CIRCUITPY drive</span>
                    </button>
                  )}
                  .
                </p>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="fw-status-box danger">
              <AlertTriangle size={18} />
              <div>
                <strong>Update Error</strong>
                <p>{errorMsg}</p>
              </div>
            </div>
          )}

          {isBusy && progress && (
            <>
              <div className="fw-status-box warning" role="alert" aria-live="assertive">
                <AlertTriangle size={18} />
                <div>
                  <strong>Stay on this page — Firmware update in progress</strong>
                  <p>
                    Keep this tab open and active until the update completes. Leaving, refreshing, closing this tab, or unplugging your macropad will cause the update to fail.
                  </p>
                </div>
              </div>
              <div className="fw-progress-card">
                <div className="fw-progress-meta">
                  <span>
                    {progress.phase === 'starting' && 'Preparing update...'}
                    {progress.phase === 'uploading' &&
                      (progress.fileName ? `Installing ${progress.fileName}...` : 'Installing firmware update...')}
                    {progress.phase === 'rebooting' && (progress.fileName || 'Rebooting device & verifying...')}
                  </span>
                  <strong>{progress.percent ?? 0}%</strong>
                </div>
                <div className="fw-progress-track">
                  <div className="fw-progress-fill" style={{ width: `${progress.percent ?? 0}%` }} />
                </div>
              </div>
            </>
          )}

          {/* Changelog Section */}
          <div className="fw-changelog-section">
            <div className="fw-changelog-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <History size={16} style={{ color: 'var(--accent)' }} />
                <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>Firmware Changelog</span>
              </div>
              <button
                type="button"
                className="ghost"
                onClick={() => setShowAllVersions((prev) => !prev)}
                style={{ fontSize: '0.74rem', padding: '3px 8px', display: 'flex', alignItems: 'center', gap: '4px' }}
              >
                <span>{showAllVersions ? 'Show Latest Only' : 'All Versions'}</span>
                {showAllVersions ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
            </div>

            {(showAllVersions ? FIRMWARE_CHANGELOG : FIRMWARE_CHANGELOG.slice(0, 1)).map((entry) => (
              <div key={entry.version} className="fw-changelog-card">
                <div className="fw-changelog-version-bar">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="fw-changelog-badge-v">v{entry.version}</span>
                    {entry.isLatest && <span className="fw-changelog-badge-latest">Latest</span>}
                    <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>{entry.title}</span>
                  </div>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{entry.date}</span>
                </div>

                <ul className="fw-changelog-list">
                  {entry.changes.map((item, idx) => (
                    <li key={idx} className="fw-changelog-item">
                      <span className={`fw-changelog-tag tag-${item.type}`}>
                        {item.type === 'feat' ? 'Feature' : item.type === 'fix' ? 'Fix' : 'Note'}
                      </span>
                      <div className="fw-changelog-item-content">
                        <strong>{item.title}</strong>: <span>{item.description}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="fw-modal-footer">
          <div className="fw-footer-left">
            {isConnected && (
              <button
                type="button"
                className="ghost"
                onClick={() => {
                  setErrorMsg(null);
                  onCheckFirmware?.();
                }}
                disabled={isBusy || isCheckingFirmware}
              >
                <RefreshCw size={14} className={isCheckingFirmware ? 'spin' : ''} />
                <span>{isCheckingFirmware ? 'Checking...' : 'Check Now'}</span>
              </button>
            )}
          </div>

          <div className="fw-footer-right">
            {isUpdateFinished && !isConnected && (
              <button type="button" className="ghost" onClick={onReconnect}>
                <Usb size={15} />
                <span>Reconnect Device</span>
              </button>
            )}

            <button
              type="button"
              className={isUpdateFinished || isUpToDate ? 'primary' : 'ghost'}
              onClick={handleClose}
              disabled={isBusy}
            >
              {isUpdateFinished ? 'Done' : 'Close'}
            </button>

            {isConnected && !isUpToDate && !isUpdateFinished && (
              <button
                type="button"
                className="primary"
                onClick={handleInstallOtaClick}
                disabled={isBusy}
                autoFocus
              >
                <ArrowUpCircle size={15} />
                <span>{isBusy ? 'Updating...' : `Install Firmware v${FIRMWARE_BUNDLE.version}`}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
