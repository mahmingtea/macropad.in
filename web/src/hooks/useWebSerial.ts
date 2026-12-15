import { useState, useEffect, useRef, useCallback } from 'react';
import { computeFirmwareDiff } from '../utils/firmwareOta';
import type { FirmwareFile } from 'virtual:firmware-bundle';
import type {
  DeviceConfig,
  DeviceEvent,
  FirmwareDiffResult,
  FirmwareProgress,
  SerialLogDirection,
  SerialLogEntry,
  SerialSyncPayload,
} from '../types/macropad';

const OTA_CHUNK_B64_CHARS = 192; // Multiple of 4 chars -> exact 144 raw bytes per chunk

interface SerialWaiter {
  matcher: (line: string) => boolean;
  resolve: (line: string) => void;
  reject: (err: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

export function useWebSerial(
  onProfilesReceived?: (config: DeviceConfig) => void,
  onOsModeReceived?: (mode: string) => void,
  onDeviceEvent?: (event: DeviceEvent) => void,
  onDisconnect?: (isManual: boolean) => void
) {
  const [isConnected, setIsConnected] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const [statusMessage, setStatusMessage] = useState('Disconnected');
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [logs, setLogs] = useState<SerialLogEntry[]>([]);
  const [activePortInfo, setActivePortInfo] = useState<{ usbVendorId?: number; usbProductId?: number } | null>(null);
  const [firmwareDiff, setFirmwareDiff] = useState<FirmwareDiffResult | null>(null);
  const [isCheckingFirmware, setIsCheckingFirmware] = useState(false);

  const portRef = useRef<SerialPort | null>(null);
  const readerRef = useRef<ReadableStreamDefaultReader<string> | null>(null);
  const writerRef = useRef<WritableStreamDefaultWriter<string> | null>(null);
  const readableStreamClosedRef = useRef<Promise<void> | null>(null);
  const writableStreamClosedRef = useRef<Promise<void> | null>(null);
  const isReadingRef = useRef(false);
  const receivedFirstConfigRef = useRef(false);
  const receivedFwInfoRef = useRef(false);
  const pendingWaitersRef = useRef<SerialWaiter[]>([]);
  const otaBusyRef = useRef(false);

  const onDisconnectRef = useRef(onDisconnect);
  useEffect(() => {
    onDisconnectRef.current = onDisconnect;
  }, [onDisconnect]);

  useEffect(() => {
    if (!('serial' in navigator)) {
      setIsSupported(false);
      setStatusMessage('Web Serial API is not supported in this browser. Please use Chrome, Edge, or Arc.');
    }
  }, []);

  const appendLog = useCallback((direction: SerialLogDirection, text: string) => {
    const time = new Date().toLocaleTimeString('en-US', { hour12: false });
    setLogs((prev) => [...prev.slice(-150), { direction, text, time }]);
  }, []);

  const writeSerialCommand = useCallback(async (command: string, quiet = false) => {
    if (!writerRef.current) {
      if (!quiet) appendLog('ERR', 'Cannot send: Serial port not connected');
      return false;
    }
    try {
      if (!quiet) {
        appendLog('TX', command.length > 80 ? command.slice(0, 80) + '...' : command);
      }
      const fullCmd = command.endsWith('\n') ? command : (command + '\n');

      if (fullCmd.length > 32) {
        // Gentle USB CDC pacing so RP2040 sys.stdin never drops bytes on large SET_PROFILES JSON
        const chunkSize = 32;
        for (let i = 0; i < fullCmd.length; i += chunkSize) {
          if (!isReadingRef.current || !writerRef.current) break;
          const slice = fullCmd.slice(i, i + chunkSize);
          await writerRef.current.write(slice);
          await new Promise((resolve) => setTimeout(resolve, quiet ? 10 : 18));
        }
      } else {
        await writerRef.current.write(fullCmd);
      }
      return true;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      appendLog('ERR', `Write failed: ${msg}`);
      return false;
    }
  }, [appendLog]);

  const send = useCallback((command: string) => writeSerialCommand(command, false), [writeSerialCommand]);

  const sendAndWait = useCallback(async (command: string, matcher: (line: string) => boolean, { timeoutMs = 4000, quiet = false } = {}): Promise<string> => {
    if (!writerRef.current) {
      throw new Error('Serial port not connected');
    }
    let waiterObj!: SerialWaiter;
    const responsePromise = new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => {
        pendingWaitersRef.current = pendingWaitersRef.current.filter((w) => w !== waiterObj);
        reject(new Error(`Command timeout waiting for response to ${command.split(' ')[0]}`));
      }, timeoutMs);
      waiterObj = { matcher, resolve, reject, timer };
      pendingWaitersRef.current.push(waiterObj);
    });

    const ok = await writeSerialCommand(command, quiet);
    if (!ok) {
      clearTimeout(waiterObj.timer);
      pendingWaitersRef.current = pendingWaitersRef.current.filter((w) => w !== waiterObj);
      throw new Error('Failed to write command to serial port');
    }
    return responsePromise;
  }, [writeSerialCommand]);

  const disconnect = useCallback(async (isManual = false) => {
    const wasConnected = isConnected || isReadingRef.current || Boolean(portRef.current);
    isReadingRef.current = false;
    otaBusyRef.current = false;
    const waiters = pendingWaitersRef.current.splice(0);
    for (const w of waiters) {
      clearTimeout(w.timer);
      w.reject(new Error('Device disconnected'));
    }

    try {
      // 1. Cancel the reader so reader.read() resolves { done: true }
      if (readerRef.current) {
        try {
          await readerRef.current.cancel();
        } catch (_) {}
        readerRef.current = null;
      }
      // Await readable pipeTo closure to guarantee port.readable lock is released
      if (readableStreamClosedRef.current) {
        try {
          await readableStreamClosedRef.current;
        } catch (_) {}
        readableStreamClosedRef.current = null;
      }

      // 2. Close writer and await writable pipeTo closure to guarantee port.writable lock is released
      if (writerRef.current) {
        try {
          await writerRef.current.close();
        } catch (_) {}
        writerRef.current = null;
      }
      if (writableStreamClosedRef.current) {
        try {
          await writableStreamClosedRef.current;
        } catch (_) {}
        writableStreamClosedRef.current = null;
      }

      // 3. Both stream pipes are completely closed & unlocked: close port safely
      if (portRef.current) {
        try {
          await portRef.current.close();
        } catch (closeErr) {
          console.warn('Port close error:', closeErr);
        }
        portRef.current = null;
      }
    } catch (err) {
      console.warn('Disconnect error:', err);
    } finally {
      setIsConnected(false);
      setActivePortInfo(null);
      setFirmwareDiff(null);
      setIsCheckingFirmware(false);
      setStatusMessage('Disconnected');
      appendLog('SYS', 'Serial connection closed');
      if (wasConnected && onDisconnectRef.current) {
        onDisconnectRef.current(Boolean(isManual));
      }
    }
  }, [appendLog, isConnected]);

  useEffect(() => {
    if (!('serial' in navigator)) return;

    const handleHardwareDisconnect = (event: Event) => {
      if (!portRef.current || event.target === portRef.current) {
        appendLog('SYS', 'Device physically unplugged (USB disconnect event detected)');
        disconnect(false);
      }
    };

    navigator.serial.addEventListener('disconnect', handleHardwareDisconnect);
    return () => {
      navigator.serial.removeEventListener('disconnect', handleHardwareDisconnect);
    };
  }, [appendLog, disconnect]);

  const connect = useCallback(async () => {
    if (!('serial' in navigator)) {
      alert('Web Serial is only supported in Chromium browsers (Chrome, Edge, Brave, Arc).');
      return;
    }

    try {
      receivedFirstConfigRef.current = false;
      receivedFwInfoRef.current = false;
      setFirmwareDiff(null);
      setConnectionError(null);
      setStatusMessage('Requesting USB Serial device...');
      appendLog('SYS', 'Requesting serial port picker...');
      const port = await navigator.serial.requestPort({});

      // If the port was left open from a prior unclosed session, try closing it cleanly first
      if (port.readable || port.writable) {
        try {
          await port.close();
        } catch (_) {}
      }

      if (!port.readable && !port.writable) {
        appendLog('SYS', 'Opening COM port at 115200 baud...');
        await port.open({ baudRate: 115200 });
      } else {
        appendLog('SYS', 'Reusing already-open COM port (115200 baud)...');
      }
      // Assert DTR so Linux cdc_acm / CircuitPython USB CDC streams reliably
      if (typeof port.setSignals === 'function') {
        await port.setSignals({ dataTerminalReady: true }).catch(() => {});
      }
      portRef.current = port;

      const info = port.getInfo();
      setActivePortInfo(info);
      setIsConnected(true);
      setStatusMessage('Connected (115200 baud)');
      appendLog('SYS', `Connected: USB PID 0x${(info.usbProductId || 0).toString(16)} VID 0x${(info.usbVendorId || 0).toString(16)}`);

      // Track stream promises to properly await pipeTo closures on disconnect
      const textEncoder = new TextEncoderStream();
      if (port.writable) {
        writableStreamClosedRef.current = textEncoder.readable.pipeTo(
          port.writable as unknown as WritableStream<Uint8Array<ArrayBuffer>>
        );
      }
      writerRef.current = textEncoder.writable.getWriter();

      const textDecoder = new TextDecoderStream();
      if (port.readable) {
        readableStreamClosedRef.current = port.readable.pipeTo(
          textDecoder.writable as unknown as WritableStream<Uint8Array<ArrayBuffer>>
        );
      }
      const reader = textDecoder.readable.getReader();
      readerRef.current = reader;
      isReadingRef.current = true;

      (async () => {
        let rxBuffer = '';
        let isBufferingJson = false;
        let jsonBuffer = '';
        let jsonBufferTimer: ReturnType<typeof setTimeout> | null = null;

        try {
          while (isReadingRef.current) {
            const { value, done } = await reader.read();
            if (done) break;
            if (value) {
              rxBuffer += value;
              const lines = rxBuffer.split('\n');
              rxBuffer = lines.pop();

              for (const line of lines) {
                // Strip CircuitPython OSC terminal title bars (e.g. ]0;🐍code.py | 10.3.2\) and ANSI escape codes
                const trimmed = line
                  .replace(/\x1b\][^\x07\x1b\\]*[\x07\x1b\\]/g, '')
                  .replace(/\]0;[^\\]*\\/g, '')
                  .replace(/\x1b\[[0-9;]*[a-zA-Z]/g, '')
                  .trim();
                if (!trimmed) continue;

                // Live hardware telemetry
                if (trimmed.startsWith('EV:K:P:')) {
                  const idx = parseInt(trimmed.slice(7), 10);
                  if (!isNaN(idx) && onDeviceEvent) {
                    onDeviceEvent({ type: 'key_press', keyIdx: idx });
                  }
                  continue;
                }
                if (trimmed.startsWith('EV:K:R:')) {
                  const idx = parseInt(trimmed.slice(7), 10);
                  if (!isNaN(idx) && onDeviceEvent) {
                    onDeviceEvent({ type: 'key_release', keyIdx: idx });
                  }
                  continue;
                }
                if (trimmed === 'EV:KNOB:CCW' || trimmed === 'EV:ENC:CCW') {
                  if (onDeviceEvent) onDeviceEvent({ type: 'knob_turn', direction: 'ccw' });
                  continue;
                }
                if (trimmed === 'EV:KNOB:CW' || trimmed === 'EV:ENC:CW') {
                  if (onDeviceEvent) onDeviceEvent({ type: 'knob_turn', direction: 'cw' });
                  continue;
                }
                if (trimmed === 'EV:KNOB:CLICK') {
                  if (onDeviceEvent) onDeviceEvent({ type: 'knob_click' });
                  continue;
                }
                if (trimmed === 'EV:KNOB:DOWN') {
                  if (onDeviceEvent) onDeviceEvent({ type: 'knob_press', pressed: true });
                  continue;
                }
                if (trimmed === 'EV:KNOB:UP') {
                  if (onDeviceEvent) onDeviceEvent({ type: 'knob_press', pressed: false });
                  continue;
                }
                if (trimmed.startsWith('BRIGHTNESS:')) {
                  const bVal = parseInt(trimmed.slice(11), 10);
                  if (!isNaN(bVal) && onDeviceEvent) {
                    onDeviceEvent({ type: 'brightness', brightness: bVal });
                  }
                  continue;
                }
                if (trimmed.startsWith('EV:OS:')) {
                  const mode = trimmed.slice(6).toLowerCase();
                  if (onOsModeReceived) onOsModeReceived(mode);
                  if (onDeviceEvent) onDeviceEvent({ type: 'os_mode', mode });
                  continue;
                }
                if (trimmed.startsWith('ACTIVE:') || trimmed.startsWith('EV:PROFILE:')) {
                  const prefixLen = trimmed.startsWith('ACTIVE:') ? 7 : 11;
                  const pIdx = parseInt(trimmed.slice(prefixLen), 10);
                  if (!isNaN(pIdx) && onDeviceEvent) {
                    onDeviceEvent({ type: 'profile_switch', profileIdx: pIdx });
                  }
                  continue;
                }
                if (trimmed.startsWith('EV:LED_SLEEP:')) {
                  const parts = trimmed.slice(13).split(':');
                  const mode = parts[0] || 'timeout';
                  const timeoutSec = parts[1] ? parseInt(parts[1], 10) : 300;
                  if (onDeviceEvent) {
                    onDeviceEvent({ type: 'led_sleep', mode, timeoutSec });
                  }
                  continue;
                }
                if (trimmed === 'EV:TOP_BTN:DOWN') {
                  if (onDeviceEvent) onDeviceEvent({ type: 'top_button', pressed: true });
                  continue;
                }
                if (trimmed === 'EV:TOP_BTN:UP') {
                  if (onDeviceEvent) onDeviceEvent({ type: 'top_button', pressed: false });
                  continue;
                }

                // Cancel JSON buffering immediately if an error occurs
                if (trimmed.includes('[Serial]') || trimmed.includes('error') || trimmed.includes('MemoryError') || trimmed.includes('PROFILES_ERR')) {
                  if (jsonBufferTimer) clearTimeout(jsonBufferTimer);
                  isBufferingJson = false;
                  jsonBuffer = '';
                }

                if (!(otaBusyRef.current && trimmed === 'OTA_DATA_OK')) {
                  appendLog('RX', trimmed.length > 80 ? trimmed.slice(0, 80) + '...' : trimmed);
                }

                if (trimmed.includes('JSON_START')) {
                  isBufferingJson = true;
                  jsonBuffer = '';
                  if (jsonBufferTimer) clearTimeout(jsonBufferTimer);
                  jsonBufferTimer = setTimeout(() => {
                    isBufferingJson = false;
                    jsonBuffer = '';
                  }, 3000);
                  continue;
                }

                if (trimmed.includes('JSON_END')) {
                  if (jsonBufferTimer) clearTimeout(jsonBufferTimer);
                  isBufferingJson = false;
                  try {
                    const parsed = JSON.parse(jsonBuffer);
                    if (parsed.profiles && Array.isArray(parsed.profiles)) {
                      receivedFirstConfigRef.current = true;
                      appendLog('SYS', `Successfully received ${parsed.profiles.length} profiles from device (OS: ${parsed.os_mode || 'unknown'})`);
                      if (onProfilesReceived) {
                        onProfilesReceived(parsed);
                      }
                      // Instant zero-delay firmware version verification
                      if (parsed.fw_version) {
                        const diff = computeFirmwareDiff({
                          version: parsed.fw_version,
                          model: parsed.model || '3x3_mini',
                          writable: true,
                        });
                        setFirmwareDiff(diff);
                        receivedFwInfoRef.current = true;
                        if (diff.status === 'up_to_date') {
                          appendLog('SYS', `Firmware v${diff.deviceVersion} verified: up to date`);
                        } else {
                          appendLog('SYS', `Firmware update available: v${diff.deviceVersion} -> v${diff.webVersion}`);
                        }
                      }
                    }
                  } catch (e) {
                    appendLog('ERR', `Failed to parse received profiles JSON: ${e.message}`);
                  }
                  jsonBuffer = '';
                  continue;
                }

                // Resolve waiting command promise FIRST before JSON buffering
                if (pendingWaitersRef.current.length > 0) {
                  const idx = pendingWaitersRef.current.findIndex((w) => w.matcher(trimmed));
                  if (idx !== -1) {
                    const [waiter] = pendingWaitersRef.current.splice(idx, 1);
                    clearTimeout(waiter.timer);
                    waiter.resolve(trimmed);
                    continue;
                  }
                }

                if (isBufferingJson) {
                  jsonBuffer += line + '\n';
                  continue;
                }

                if (trimmed.includes('FW_INFO:')) {
                  receivedFwInfoRef.current = true;
                  setIsCheckingFirmware(false);
                  try {
                    const jsonPart = trimmed.slice(trimmed.indexOf('FW_INFO:') + 8);
                    const fwParsed = JSON.parse(jsonPart);
                    const diff = computeFirmwareDiff(fwParsed);
                    setFirmwareDiff(diff);
                    if (diff.status === 'up_to_date') {
                      appendLog('SYS', `Firmware v${diff.deviceVersion} verified: up to date`);
                      if (!receivedFirstConfigRef.current && writerRef.current) {
                        setTimeout(() => {
                          if (writerRef.current) {
                            writeSerialCommand('GET_PROFILES', false).catch(() => {});
                            writeSerialCommand('GET_ACTIVE', true).catch(() => {});
                          }
                        }, 100);
                      }
                    } else {
                      appendLog('SYS', `Firmware update available: v${diff.deviceVersion} -> v${diff.webVersion}`);
                    }
                  } catch (e) {
                    appendLog('ERR', `Failed to parse FW_INFO JSON: ${e.message}`);
                  }
                } else if (trimmed.includes('FW_VER:')) {
                  receivedFwInfoRef.current = true;
                  setIsCheckingFirmware(false);
                  const ver = trimmed.slice(trimmed.indexOf('FW_VER:') + 7).trim();
                  const diff = computeFirmwareDiff({
                    version: ver,
                    model: '3x3_mini',
                    writable: true,
                  });
                  setFirmwareDiff(diff);
                  if (diff.status === 'up_to_date') {
                    appendLog('SYS', `Firmware v${diff.deviceVersion} verified: up to date`);
                    if (!receivedFirstConfigRef.current && writerRef.current) {
                      setTimeout(() => {
                        if (writerRef.current) {
                          writeSerialCommand('GET_PROFILES', false).catch(() => {});
                          writeSerialCommand('GET_ACTIVE', true).catch(() => {});
                        }
                      }, 100);
                    }
                  } else {
                    appendLog('SYS', `Firmware update available: v${diff.deviceVersion} -> v${diff.webVersion}`);
                  }
                } else if (trimmed === 'UNKNOWN_CMD' && !receivedFwInfoRef.current) {
                  receivedFwInfoRef.current = true;
                  setIsCheckingFirmware(false);
                  setFirmwareDiff(computeFirmwareDiff(null));
                  appendLog('SYS', 'Legacy firmware detected (pre-OTA); Web Serial OTA requires one-time USB deploy');
                } else if (trimmed === 'PONG') {
                  appendLog('SYS', 'Device Heartbeat: PONG received');
                } else if (
                  trimmed.includes('Press any key to enter the REPL') ||
                  trimmed.includes('Use CTRL-D to reload') ||
                  trimmed.includes('Adafruit CircuitPython')
                ) {
                  appendLog('SYS', 'Device at REPL prompt. Sending soft-reboot (CTRL-D) to launch code.py...');
                  if (writerRef.current) {
                    writerRef.current.write('\r\x04').catch(() => {});
                  }
                } else if (trimmed.startsWith('OS:')) {
                  const mode = trimmed.slice(3).toLowerCase();
                  appendLog('SYS', `Device OS Mode is: ${mode === 'mac' ? 'macOS ' : 'Windows ⊞'}`);
                  if (onOsModeReceived) {
                    onOsModeReceived(mode);
                  }
                } else if (trimmed.startsWith('OS_OK:')) {
                  appendLog('SYS', `Device confirmed OS change: ${trimmed.slice(6)}`);
                } else if (trimmed === 'SET_OK') {
                  appendLog('SYS', 'Device confirmed: Profiles permanently saved to hardware NVRAM & flash');
                } else if (trimmed === 'SET_OK_MEM_ONLY') {
                  appendLog('SYS', 'Device confirmed: Profiles reloaded in memory (NVRAM/flash locked)');
                }
              }
            }
          }
        } catch (readErr) {
          if (isReadingRef.current) {
            appendLog('ERR', `Read error (device unplugged): ${readErr.message}`);
          }
        } finally {
          if (isReadingRef.current) {
            appendLog('SYS', 'Serial reader stream ended (device disconnected)');
            disconnect(false);
          }
        }
      })();

      // 1. Initial handshake: send GET_FW_VER at 350ms
      setTimeout(() => {
        if (writerRef.current && !receivedFwInfoRef.current) {
          writeSerialCommand('GET_FW_VER', false).catch(() => {});
        }
      }, 350);

      // 2. Retry GET_FW_VER at 1200ms in case KMK modules are still loading from flash
      setTimeout(() => {
        if (writerRef.current && !receivedFwInfoRef.current) {
          writeSerialCommand('GET_FW_VER', true).catch(() => {});
        }
      }, 1200);

      // 3. Second retry at 2200ms
      setTimeout(() => {
        if (writerRef.current && !receivedFwInfoRef.current) {
          writeSerialCommand('GET_FW_VER', true).catch(() => {});
        }
      }, 2200);

      // 4. Graceful legacy fallback after 3500ms
      setTimeout(() => {
        if (writerRef.current && !receivedFwInfoRef.current) {
          receivedFwInfoRef.current = true;
          const diff = computeFirmwareDiff(null);
          setFirmwareDiff(diff);
          appendLog('SYS', 'Legacy device detected (pre-OTA); Web firmware update ready');
        }
      }, 3500);

    } catch (err) {
      const e = err as { name?: string; message?: string };
      if (e?.name !== 'NotFoundError') {
        const msg = e?.message || String(err);
        console.error(err);
        appendLog('ERR', `Connection failed: ${msg}`);
        setStatusMessage(`Connection failed: ${msg}`);
        setConnectionError(msg);
      } else {
        setStatusMessage('Port selection canceled');
      }
      setIsConnected(false);
    }
  }, [appendLog, onProfilesReceived, onOsModeReceived, disconnect, onDeviceEvent, writeSerialCommand]);

  const checkFirmwareStatus = useCallback(async (options?: { preserveOnTimeout?: boolean }) => {
    if (!writerRef.current) return null;
    setIsCheckingFirmware(true);
    try {
      let resp = null;
      let timedOut = false;
      // Step 1: Try lightweight GET_FW_VER first (<1ms, no heap allocation, supported on v0.0.7+)
      try {
        resp = await sendAndWait(
          'GET_FW_VER',
          (line) => line.includes('FW_VER:') || line.includes('UNKNOWN_CMD'),
          { timeoutMs: 2000 },
        );
      } catch (_) {
        // Step 2: Try GET_FW_INFO if GET_FW_VER timed out
        try {
          resp = await sendAndWait(
            'GET_FW_INFO',
            (line) => line.includes('FW_INFO:') || line.includes('FW_VER:') || line.includes('UNKNOWN_CMD') || line.includes('OTA_ERR:'),
            { timeoutMs: 2500 },
          );
        } catch (_) {
          // Device did not respond in time (e.g. still booting KMK after soft reboot)
          timedOut = true;
          resp = 'UNKNOWN_CMD';
        }
      }

      if (resp && resp.includes('FW_INFO:')) {
        const diff = computeFirmwareDiff(JSON.parse(resp.slice(resp.indexOf('FW_INFO:') + 8)));
        setFirmwareDiff(diff);
        return diff;
      }
      if (resp && resp.includes('FW_VER:')) {
        const ver = resp.slice(resp.indexOf('FW_VER:') + 7).trim();
        const diff = computeFirmwareDiff({ version: ver, model: '3x3_mini', writable: true });
        setFirmwareDiff(diff);
        return diff;
      }
      if (timedOut && options?.preserveOnTimeout) {
        return null;
      }
      // If UNKNOWN_CMD or initial-connect timeout: gracefully mark as legacy pre-OTA firmware
      const diff = computeFirmwareDiff(null);
      setFirmwareDiff(diff);
      return diff;
    } finally {
      setIsCheckingFirmware(false);
    }
  }, [sendAndWait]);

  const flashFirmwareOta = useCallback(
    async (filesToFlash: FirmwareFile[], onProgress?: (progress: FirmwareProgress) => void) => {
      if (!filesToFlash || filesToFlash.length === 0) return;
      if (!writerRef.current) throw new Error('Device not connected');
      if (otaBusyRef.current) throw new Error('Firmware update already in progress');

      otaBusyRef.current = true;
      const totalBytes = filesToFlash.reduce((acc: number, f: FirmwareFile) => acc + f.size, 0);
    let sentBytesTotal = 0;

    try {
      if (onProgress) {
        onProgress({ phase: 'starting', fileIndex: 0, totalFiles: filesToFlash.length, fileName: '', percent: 0 });
      }
      const startResp = await sendAndWait(
        'OTA_START',
        (line) => line.includes('OTA_READY') || line.includes('OTA_ERR:'),
        { timeoutMs: 5000 },
      );
      if (startResp.includes('OTA_ERR:READONLY_FS')) {
        throw new Error('Device flash is read-only (USB Edit Mode). Unplug and replug normally without holding the encoder knob, or update via CIRCUITPY Drive.');
      }
      if (!startResp.includes('OTA_READY')) {
        throw new Error(`OTA start failed: ${startResp}`);
      }

      for (let i = 0; i < filesToFlash.length; i++) {
        const file = filesToFlash[i];
        if (onProgress) {
          onProgress({
            phase: 'uploading',
            fileIndex: i,
            totalFiles: filesToFlash.length,
            fileName: file.name,
            percent: Math.round((sentBytesTotal / Math.max(totalBytes, 1)) * 100),
          });
        }

        const beginResp = await sendAndWait(
          `OTA_BEGIN ${file.name} ${file.size}`,
          (line) => line.includes('OTA_BEGIN_OK') || line.includes('OTA_ERR:'),
          { timeoutMs: 4000 },
        );
        if (!beginResp.includes('OTA_BEGIN_OK')) {
          throw new Error(`Failed opening ${file.name}: ${beginResp}`);
        }

        const b64 = file.base64;
        for (let offset = 0; offset < b64.length; offset += OTA_CHUNK_B64_CHARS) {
          const slice = b64.slice(offset, offset + OTA_CHUNK_B64_CHARS);
          const dataResp = await sendAndWait(
            `OTA_DATA ${slice}`,
            (line) => line.includes('OTA_DATA_OK') || line.includes('OTA_ERR:'),
            { timeoutMs: 4000, quiet: true },
          );
          if (!dataResp.includes('OTA_DATA_OK')) {
            throw new Error(`Transfer error on ${file.name}: ${dataResp}`);
          }
          const approxBytes = Math.min(file.size, Math.round(((offset + slice.length) / Math.max(b64.length, 1)) * file.size));
          if (onProgress) {
            onProgress({
              phase: 'uploading',
              fileIndex: i,
              totalFiles: filesToFlash.length,
              fileName: file.name,
              percent: Math.min(99, Math.round(((sentBytesTotal + approxBytes) / Math.max(totalBytes, 1)) * 100)),
            });
          }
        }

        const endResp = await sendAndWait(
          `OTA_END ${file.crc32} ${file.size}`,
          (line) => line.includes('OTA_FILE_OK:') || line.includes('OTA_ERR:'),
          { timeoutMs: 10000 },
        );
        if (!endResp.includes('OTA_FILE_OK:')) {
          throw new Error(`Verification failed for ${file.name}: ${endResp}`);
        }
        sentBytesTotal += file.size;
        appendLog('SYS', `OTA verified ${file.name} (${file.crc32})`);
      }

      if (onProgress) {
        onProgress({ phase: 'rebooting', fileIndex: filesToFlash.length, totalFiles: filesToFlash.length, fileName: '', percent: 100 });
      }

      try {
        await sendAndWait(
          'OTA_REBOOT',
          (line) => line.includes('OTA_REBOOTING') || line.includes('OTA_ERR:'),
          { timeoutMs: 2000 },
        );
      } catch (rebootErr) {
        const msg = String(rebootErr.message || '');
        if (!msg.includes('disconnected') && !msg.includes('timeout')) {
          throw rebootErr;
        }
      }

      appendLog('SYS', 'OTA firmware update complete! Device is rebooting...');
    } finally {
      otaBusyRef.current = false;
    }
  }, [appendLog, sendAndWait]);

  const requestProfiles = useCallback(() => send('GET_PROFILES'), [send]);
  const syncProfiles = useCallback(async (configObject: SerialSyncPayload) => {
    try {
      const resp = await sendAndWait(
        `SET_PROFILES ${JSON.stringify(configObject)}`,
        (line) => line === 'SET_OK' || line === 'SET_OK_MEM_ONLY' || line.startsWith('PROFILES_ERR:'),
        { timeoutMs: 10000 }
      );
      if (resp.startsWith('PROFILES_ERR:')) {
        appendLog('ERR', `Device rejected profiles: ${resp}`);
        return false;
      }
      return true;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      appendLog('ERR', `Sync profiles failed: ${msg}`);
      return false;
    }
  }, [sendAndWait, appendLog]);

  const saveKeyOnDevice = useCallback(
    async (pIdx: number, kIdx: number, macKey: string, winKey: string, label = '') => {
      return sendAndWait(
        `SET_KEY ${pIdx} ${kIdx} ${macKey} ${winKey} ${label || ''}`,
        (line) => line.includes('KEY_OK:') || line.includes('KEY_ERR:') || line.includes('UNKNOWN_CMD'),
        { timeoutMs: 3000 }
      );
    },
    [sendAndWait]
  );

  const saveEncoderOnDevice = useCallback(
    async (
      pIdx: number,
      ccwMac: string,
      cwMac: string,
      prMac: string,
      ccwWin: string,
      cwWin: string,
      prWin: string,
      label = ''
    ) => {
      return sendAndWait(
        `SET_ENC ${pIdx} ${ccwMac} ${cwMac} ${prMac} ${ccwWin} ${cwWin} ${prWin} ${label || ''}`,
        (line) => line.includes('ENC_OK:') || line.includes('ENC_ERR:') || line.includes('UNKNOWN_CMD'),
        { timeoutMs: 3000 }
      );
    },
    [sendAndWait]
  );

  const saveColorOnDevice = useCallback(
    async (pIdx: number, hexColor: string) => {
      return sendAndWait(
        `SET_COLOR ${pIdx} ${hexColor}`,
        (line) => line.includes('COLOR_OK:') || line.includes('COLOR_ERR:') || line.includes('UNKNOWN_CMD'),
        { timeoutMs: 3000 }
      );
    },
    [sendAndWait]
  );

  const saveNameOnDevice = useCallback(
    async (pIdx: number, name: string) => {
      return sendAndWait(
        `SET_NAME ${pIdx} ${name}`,
        (line) => line.includes('NAME_OK:') || line.includes('NAME_ERR:') || line.includes('UNKNOWN_CMD'),
        { timeoutMs: 3000 }
      );
    },
    [sendAndWait]
  );

  const commitNvmOnDevice = useCallback(async () => {
    return sendAndWait(
      'SAVE_NVM',
      (line) => line.includes('SAVE_OK') || line.includes('SAVE_ERR:') || line.includes('UNKNOWN_CMD'),
      { timeoutMs: 6000 }
    );
  }, [sendAndWait]);

  const ping = useCallback(() => send('PING'), [send]);
  const setActiveProfileOnDevice = useCallback((index: number) => send(`SET_ACTIVE ${index}`), [send]);
  const requestActiveProfile = useCallback(() => send('GET_ACTIVE'), [send]);
  const setOsModeOnDevice = useCallback((mode: string) => send(`SET_OS ${mode}`), [send]);
  const requestOsMode = useCallback(() => send('GET_OS'), [send]);
  const setBrightnessOnDevice = useCallback((pct: number) => send(`SET_BRIGHTNESS ${Math.round(pct)}`), [send]);
  const requestBrightness = useCallback(() => send('GET_BRIGHTNESS'), [send]);
  const setLedSleepOnDevice = useCallback(
    (mode: string, timeoutSec = 300) => send(`SET_LED_SLEEP ${mode} ${Math.round(timeoutSec)}`),
    [send]
  );
  const requestLedSleep = useCallback(() => send('GET_LED_SLEEP'), [send]);

  const softReboot = useCallback(() => {
    if (writerRef.current) {
      appendLog('SYS', 'Sending reboot signal to device...');
      writerRef.current.write('REBOOT\n').catch(() => {});
      // Auto-refresh firmware status after reboot completes
      setTimeout(() => {
        if (writerRef.current) {
          checkFirmwareStatus({ preserveOnTimeout: true }).catch(() => {});
        }
      }, 2800);
    }
  }, [appendLog, checkFirmwareStatus]);

  return {
    isConnected,
    isSupported,
    statusMessage,
    connectionError,
    logs,
    activePortInfo,
    firmwareDiff,
    isCheckingFirmware,
    connect,
    disconnect,
    requestProfiles,
    syncProfiles,
    saveKeyOnDevice,
    saveEncoderOnDevice,
    saveColorOnDevice,
    saveNameOnDevice,
    commitNvmOnDevice,
    ping,
    setActiveProfileOnDevice,
    requestActiveProfile,
    setOsModeOnDevice,
    requestOsMode,
    setBrightnessOnDevice,
    requestBrightness,
    setLedSleepOnDevice,
    requestLedSleep,
    checkFirmwareStatus,
    flashFirmwareOta,
    softReboot,
    send,
    clearLogs: () => setLogs([]),
  };
}
