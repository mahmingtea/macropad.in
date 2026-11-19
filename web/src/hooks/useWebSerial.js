import { useState, useEffect, useRef, useCallback } from 'react';
import { computeFirmwareDiff } from '../utils/firmwareOta';

const OTA_CHUNK_B64_CHARS = 192; // Multiple of 4 chars -> exact 144 raw bytes per chunk

export function useWebSerial(onProfilesReceived, onOsModeReceived, onDeviceEvent, onDisconnect) {
  const [isConnected, setIsConnected] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const [statusMessage, setStatusMessage] = useState('Disconnected');
  const [logs, setLogs] = useState([]);
  const [activePortInfo, setActivePortInfo] = useState(null);
  const [firmwareDiff, setFirmwareDiff] = useState(null);
  const [isCheckingFirmware, setIsCheckingFirmware] = useState(false);

  const portRef = useRef(null);
  const readerRef = useRef(null);
  const readerClosedPromiseRef = useRef(null);
  const writeQueueRef = useRef(Promise.resolve());
  const isReadingRef = useRef(false);
  const receivedFirstConfigRef = useRef(false);
  const receivedFwInfoRef = useRef(false);
  const pendingWaitersRef = useRef([]);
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

  const appendLog = useCallback((direction, text) => {
    const time = new Date().toLocaleTimeString('en-US', { hour12: false });
    setLogs((prev) => [...prev.slice(-150), { direction, text, time }]);
  }, []);

  // Serialized non-piping writer: acquires writer on demand, sends chunks, releases lock in finally
  const writeSerialCommand = useCallback((command, quiet = false) => {
    const runWrite = async () => {
      if (!portRef.current || !portRef.current.writable) {
        if (!quiet) appendLog('ERR', 'Cannot send: Serial port not connected');
        return false;
      }

      let writer;
      try {
        writer = portRef.current.writable.getWriter();
      } catch (err) {
        if (!quiet) appendLog('ERR', `Cannot acquire writer: ${err.message}`);
        return false;
      }

      try {
        if (!quiet) {
          appendLog('TX', command.length > 80 ? command.slice(0, 80) + '...' : command);
        }
        const fullCmd = command.endsWith('\n') ? command : (command + '\n');
        const encoder = new TextEncoder();

        if (fullCmd.length > 64) {
          const chunkSize = 64;
          for (let i = 0; i < fullCmd.length; i += chunkSize) {
            if (!isReadingRef.current) break;
            const slice = fullCmd.slice(i, i + chunkSize);
            await writer.write(encoder.encode(slice));
            await new Promise((resolve) => setTimeout(resolve, quiet ? 6 : 8));
          }
        } else {
          await writer.write(encoder.encode(fullCmd));
        }
        return true;
      } catch (err) {
        appendLog('ERR', `Write failed: ${err.message}`);
        return false;
      } finally {
        try {
          writer.releaseLock();
        } catch (_) {}
      }
    };

    const nextPromise = writeQueueRef.current.then(runWrite, runWrite);
    writeQueueRef.current = nextPromise;
    return nextPromise;
  }, [appendLog]);

  const send = useCallback((command) => writeSerialCommand(command, false), [writeSerialCommand]);

  const sendAndWait = useCallback(async (command, matcher, { timeoutMs = 4000, quiet = false } = {}) => {
    if (!portRef.current || !portRef.current.writable) {
      throw new Error('Serial port not connected');
    }
    let waiterObj;
    const responsePromise = new Promise((resolve, reject) => {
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
      // 1. Cancel the reader so any active read unblocks immediately
      if (readerRef.current) {
        try {
          await readerRef.current.cancel();
        } catch (_) {}
      }

      // 2. Wait for the reader loop to exit and release its lock
      if (readerClosedPromiseRef.current) {
        try {
          await readerClosedPromiseRef.current;
        } catch (_) {}
        readerClosedPromiseRef.current = null;
      }

      // 3. Wait for any in-flight queued writes to complete and release lock
      try {
        await writeQueueRef.current;
      } catch (_) {}

      // 4. Port is now completely unlocked on both readable and writable streams: close safely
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

    const handleHardwareDisconnect = (event) => {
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
      setStatusMessage('Requesting USB Serial device...');
      appendLog('SYS', 'Requesting serial port picker...');
      const port = await navigator.serial.requestPort({});

      // If the port was left open from a prior unclosed session, try closing it cleanly first
      if (port.readable || port.writable) {
        try {
          await port.close();
        } catch (_) {}
      }

      appendLog('SYS', 'Opening COM port at 115200 baud...');
      await port.open({ baudRate: 115200 });
      portRef.current = port;

      const info = port.getInfo();
      setActivePortInfo(info);
      setIsConnected(true);
      setStatusMessage('Connected (115200 baud)');
      appendLog('SYS', `Connected: USB PID 0x${(info.usbProductId || 0).toString(16)} VID 0x${(info.usbVendorId || 0).toString(16)}`);

      isReadingRef.current = true;

      let readerDoneResolve;
      readerClosedPromiseRef.current = new Promise((resolve) => {
        readerDoneResolve = resolve;
      });

      // Direct reader loop without pipeTo
      (async () => {
        let rxBuffer = '';
        let isBufferingJson = false;
        let jsonBuffer = '';
        const textDecoder = new TextDecoder();

        try {
          while (port.readable && isReadingRef.current) {
            const reader = port.readable.getReader();
            readerRef.current = reader;

            try {
              while (isReadingRef.current) {
                const { value, done } = await reader.read();
                if (done) break;
                if (value) {
                  rxBuffer += textDecoder.decode(value, { stream: true });
                  const lines = rxBuffer.split('\n');
                  rxBuffer = lines.pop();

                  for (const line of lines) {
                    const trimmed = line.trim();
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
                    if (trimmed.startsWith('EV:PROFILE:')) {
                      const pIdx = parseInt(trimmed.slice(11), 10);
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

                    if (!(otaBusyRef.current && trimmed === 'OTA_DATA_OK')) {
                      appendLog('RX', trimmed.length > 80 ? trimmed.slice(0, 80) + '...' : trimmed);
                    }

                    if (trimmed === 'JSON_START') {
                      isBufferingJson = true;
                      jsonBuffer = '';
                      continue;
                    }

                    if (trimmed === 'JSON_END') {
                      isBufferingJson = false;
                      try {
                        const parsed = JSON.parse(jsonBuffer);
                        if (parsed.profiles && Array.isArray(parsed.profiles)) {
                          receivedFirstConfigRef.current = true;
                          appendLog('SYS', `Successfully received ${parsed.profiles.length} profiles from device (OS: ${parsed.os_mode || 'unknown'})`);
                          if (onProfilesReceived) {
                            onProfilesReceived(parsed);
                          }
                        }
                      } catch (e) {
                        appendLog('ERR', `Failed to parse received profiles JSON: ${e.message}`);
                      }
                      jsonBuffer = '';
                      if (!receivedFwInfoRef.current && isReadingRef.current) {
                        setIsCheckingFirmware(true);
                        writeSerialCommand('GET_FW_INFO', false).catch(() => {});
                      }
                      continue;
                    }

                    if (isBufferingJson) {
                      jsonBuffer += line + '\n';
                      continue;
                    }

                    // Resolve waiting command promise if matched
                    if (pendingWaitersRef.current.length > 0) {
                      const idx = pendingWaitersRef.current.findIndex((w) => w.matcher(trimmed));
                      if (idx !== -1) {
                        const [waiter] = pendingWaitersRef.current.splice(idx, 1);
                        clearTimeout(waiter.timer);
                        waiter.resolve(trimmed);
                      }
                    }

                    if (trimmed.startsWith('FW_INFO:')) {
                      receivedFwInfoRef.current = true;
                      setIsCheckingFirmware(false);
                      try {
                        const fwParsed = JSON.parse(trimmed.slice(8));
                        const diff = computeFirmwareDiff(fwParsed);
                        setFirmwareDiff(diff);
                        if (diff.status === 'up_to_date') {
                          appendLog('SYS', `Firmware v${diff.deviceVersion} verified: all files up to date`);
                        } else {
                          appendLog('SYS', `Firmware update available: ${diff.changedFiles.length} file(s) differ from web bundle v${diff.webVersion}`);
                        }
                      } catch (e) {
                        appendLog('ERR', `Failed to parse FW_INFO JSON: ${e.message}`);
                      }
                    } else if (trimmed === 'UNKNOWN_CMD' && !receivedFwInfoRef.current) {
                      receivedFwInfoRef.current = true;
                      setIsCheckingFirmware(false);
                      setFirmwareDiff(computeFirmwareDiff(null));
                      appendLog('SYS', 'Legacy firmware detected (pre-OTA); Web Serial OTA requires one-time USB deploy');
                    } else if (trimmed === 'PONG') {
                      appendLog('SYS', 'Device Heartbeat: PONG received');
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
              try {
                reader.releaseLock();
              } catch (_) {}
              readerRef.current = null;
            }
          }
        } finally {
          if (readerDoneResolve) {
            readerDoneResolve();
          }
          if (isReadingRef.current) {
            appendLog('SYS', 'Serial reader stream ended (device disconnected)');
            disconnect(false);
          }
        }
      })();

      setTimeout(() => {
        if (isReadingRef.current) {
          appendLog('TX', 'GET_PROFILES');
          writeSerialCommand('GET_PROFILES\n', false).catch((e) => {
            console.warn('Auto GET_PROFILES failed:', e);
          });
        }
      }, 400);

      setTimeout(() => {
        if (isReadingRef.current && !receivedFirstConfigRef.current) {
          appendLog('TX', 'GET_PROFILES (auto-retry)');
          writeSerialCommand('GET_PROFILES\n', false).catch(() => {});
        }
      }, 1200);

      // Firmware check fallback if GET_PROFILES didn't trigger it
      setTimeout(() => {
        if (isReadingRef.current && !receivedFwInfoRef.current) {
          setIsCheckingFirmware(true);
          writeSerialCommand('GET_FW_INFO', false).catch(() => {
            setIsCheckingFirmware(false);
          });
        }
      }, 1900);

    } catch (err) {
      if (err.name !== 'NotFoundError') {
        console.error(err);
        appendLog('ERR', `Connection failed: ${err.message}`);
        setStatusMessage(`Connection failed: ${err.message}`);
      } else {
        setStatusMessage('Port selection canceled');
      }
      setIsConnected(false);
    }
  }, [appendLog, onProfilesReceived, onOsModeReceived, disconnect, onDeviceEvent, writeSerialCommand]);

  const checkFirmwareStatus = useCallback(async () => {
    if (!portRef.current) return null;
    setIsCheckingFirmware(true);
    try {
      const resp = await sendAndWait(
        'GET_FW_INFO',
        (line) => line.startsWith('FW_INFO:') || line === 'UNKNOWN_CMD' || line.startsWith('OTA_ERR:'),
        { timeoutMs: 2500 },
      );
      if (resp.startsWith('FW_INFO:')) {
        const diff = computeFirmwareDiff(JSON.parse(resp.slice(8)));
        setFirmwareDiff(diff);
        return diff;
      }
      if (resp === 'UNKNOWN_CMD') {
        const diff = computeFirmwareDiff(null);
        setFirmwareDiff(diff);
        return diff;
      }
      throw new Error(resp);
    } finally {
      setIsCheckingFirmware(false);
    }
  }, [sendAndWait]);

  const flashFirmwareOta = useCallback(async (filesToFlash, onProgress) => {
    if (!filesToFlash || filesToFlash.length === 0) return;
    if (!portRef.current) throw new Error('Device not connected');
    if (otaBusyRef.current) throw new Error('Firmware update already in progress');

    otaBusyRef.current = true;
    const totalBytes = filesToFlash.reduce((acc, f) => acc + f.size, 0);
    let sentBytesTotal = 0;

    try {
      if (onProgress) {
        onProgress({ phase: 'starting', fileIndex: 0, totalFiles: filesToFlash.length, fileName: '', percent: 0 });
      }
      const startResp = await sendAndWait(
        'OTA_START',
        (line) => line === 'OTA_READY' || line.startsWith('OTA_ERR:'),
        { timeoutMs: 3000 },
      );
      if (startResp === 'OTA_ERR:READONLY_FS') {
        throw new Error('Device flash is read-only (USB Edit Mode). Unplug and replug normally without holding the encoder knob, or update via CIRCUITPY Drive.');
      }
      if (startResp !== 'OTA_READY') {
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
          (line) => line === 'OTA_BEGIN_OK' || line.startsWith('OTA_ERR:'),
          { timeoutMs: 3000 },
        );
        if (beginResp !== 'OTA_BEGIN_OK') {
          throw new Error(`Failed opening ${file.name}: ${beginResp}`);
        }

        const b64 = file.base64;
        for (let offset = 0; offset < b64.length; offset += OTA_CHUNK_B64_CHARS) {
          const slice = b64.slice(offset, offset + OTA_CHUNK_B64_CHARS);
          const dataResp = await sendAndWait(
            `OTA_DATA ${slice}`,
            (line) => line === 'OTA_DATA_OK' || line.startsWith('OTA_ERR:'),
            { timeoutMs: 4000, quiet: true },
          );
          if (dataResp !== 'OTA_DATA_OK') {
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
          (line) => line.startsWith('OTA_FILE_OK:') || line.startsWith('OTA_ERR:'),
          { timeoutMs: 6000 },
        );
        if (!endResp.startsWith('OTA_FILE_OK:')) {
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
          (line) => line === 'OTA_REBOOTING' || line.startsWith('OTA_ERR:'),
          { timeoutMs: 1500 },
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
  const syncProfiles = useCallback(async (configObject) => {
    try {
      const resp = await sendAndWait(
        `SET_PROFILES ${JSON.stringify(configObject)}`,
        (line) => line === 'SET_OK' || line === 'SET_OK_MEM_ONLY' || line.startsWith('PROFILES_ERR:'),
        { timeoutMs: 5000 }
      );
      if (resp.startsWith('PROFILES_ERR:')) {
        appendLog('ERR', `Device rejected profiles: ${resp}`);
        return false;
      }
      return true;
    } catch (err) {
      appendLog('ERR', `Sync profiles failed: ${err.message}`);
      return false;
    }
  }, [sendAndWait, appendLog]);

  const ping = useCallback(() => send('PING'), [send]);
  const setActiveProfileOnDevice = useCallback((index) => send(`SET_ACTIVE ${index}`), [send]);
  const setOsModeOnDevice = useCallback((mode) => send(`SET_OS ${mode}`), [send]);
  const requestOsMode = useCallback(() => send('GET_OS'), [send]);
  const setBrightnessOnDevice = useCallback((pct) => send(`SET_BRIGHTNESS ${Math.round(pct)}`), [send]);
  const requestBrightness = useCallback(() => send('GET_BRIGHTNESS'), [send]);
  const setLedSleepOnDevice = useCallback((mode, timeoutSec = 300) => send(`SET_LED_SLEEP ${mode} ${Math.round(timeoutSec)}`), [send]);
  const requestLedSleep = useCallback(() => send('GET_LED_SLEEP'), [send]);

  return {
    isConnected,
    isSupported,
    statusMessage,
    logs,
    activePortInfo,
    firmwareDiff,
    isCheckingFirmware,
    connect,
    disconnect,
    requestProfiles,
    syncProfiles,
    ping,
    setActiveProfileOnDevice,
    setOsModeOnDevice,
    requestOsMode,
    setBrightnessOnDevice,
    requestBrightness,
    setLedSleepOnDevice,
    requestLedSleep,
    checkFirmwareStatus,
    flashFirmwareOta,
    send,
    clearLogs: () => setLogs([]),
  };
}
