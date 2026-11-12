import { useState, useEffect, useRef, useCallback } from 'react';

export function useWebSerial(onProfilesReceived, onOsModeReceived, onDeviceEvent, onDisconnect) {
  const [isConnected, setIsConnected] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const [statusMessage, setStatusMessage] = useState('Disconnected');
  const [logs, setLogs] = useState([]);
  const [activePortInfo, setActivePortInfo] = useState(null);

  const portRef = useRef(null);
  const readerRef = useRef(null);
  const writerRef = useRef(null);
  const isReadingRef = useRef(false);
  const receivedFirstConfigRef = useRef(false);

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

  const send = useCallback(async (command) => {
    if (!writerRef.current) {
      appendLog('ERR', 'Cannot send: Serial port not connected');
      return false;
    }
    try {
      appendLog('TX', command.length > 80 ? command.slice(0, 80) + '...' : command);
      const fullCmd = command.endsWith('\n') ? command : (command + '\n');

      if (fullCmd.length > 64) {
        const chunkSize = 64;
        for (let i = 0; i < fullCmd.length; i += chunkSize) {
          const slice = fullCmd.slice(i, i + chunkSize);
          await writerRef.current.write(slice);
          await new Promise((resolve) => setTimeout(resolve, 8));
        }
      } else {
        await writerRef.current.write(fullCmd);
      }
      return true;
    } catch (err) {
      appendLog('ERR', `Write failed: ${err.message}`);
      return false;
    }
  }, [appendLog]);

  const disconnect = useCallback(async () => {
    const wasConnected = isConnected || isReadingRef.current || Boolean(portRef.current);
    isReadingRef.current = false;
    try {
      if (readerRef.current) {
        try {
          await readerRef.current.cancel();
        } catch (_) {}
        readerRef.current = null;
      }
      if (writerRef.current) {
        try {
          await writerRef.current.close();
        } catch (_) {}
        writerRef.current = null;
      }
      if (portRef.current) {
        try {
          await portRef.current.close();
        } catch (_) {}
        portRef.current = null;
      }
    } catch (err) {
      console.warn('Disconnect error:', err);
    } finally {
      setIsConnected(false);
      setActivePortInfo(null);
      setStatusMessage('Disconnected');
      appendLog('SYS', 'Serial connection closed');
      if (wasConnected && onDisconnectRef.current) {
        onDisconnectRef.current();
      }
    }
  }, [appendLog, isConnected]);

  useEffect(() => {
    if (!('serial' in navigator)) return;

    const handleHardwareDisconnect = (event) => {
      if (!portRef.current || event.target === portRef.current) {
        appendLog('SYS', 'Device physically unplugged (USB disconnect event detected)');
        disconnect();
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
      setStatusMessage('Requesting USB Serial device...');
      appendLog('SYS', 'Requesting serial port picker...');
      const port = await navigator.serial.requestPort({});

      appendLog('SYS', 'Opening COM port at 115200 baud...');
      await port.open({ baudRate: 115200 });
      portRef.current = port;

      const info = port.getInfo();
      setActivePortInfo(info);
      setIsConnected(true);
      setStatusMessage('Connected (115200 baud)');
      appendLog('SYS', `Connected: USB PID 0x${(info.usbProductId || 0).toString(16)} VID 0x${(info.usbVendorId || 0).toString(16)}`);

      const textEncoder = new TextEncoderStream();
      textEncoder.readable.pipeTo(port.writable);
      writerRef.current = textEncoder.writable.getWriter();

      const textDecoder = new TextDecoderStream();
      port.readable.pipeTo(textDecoder.writable);
      const reader = textDecoder.readable.getReader();
      readerRef.current = reader;
      isReadingRef.current = true;

      (async () => {
        let rxBuffer = '';
        let isBufferingJson = false;
        let jsonBuffer = '';

        try {
          while (isReadingRef.current) {
            const { value, done } = await reader.read();
            if (done) break;
            if (value) {
              rxBuffer += value;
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
                if (trimmed === 'EV:TOP_BTN:DOWN') {
                  if (onDeviceEvent) onDeviceEvent({ type: 'top_button', pressed: true });
                  continue;
                }
                if (trimmed === 'EV:TOP_BTN:UP') {
                  if (onDeviceEvent) onDeviceEvent({ type: 'top_button', pressed: false });
                  continue;
                }

                appendLog('RX', trimmed.length > 80 ? trimmed.slice(0, 80) + '...' : trimmed);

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
                  continue;
                }

                if (isBufferingJson) {
                  jsonBuffer += line + '\n';
                  continue;
                }

                if (trimmed === 'PONG') {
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
          if (isReadingRef.current) {
            appendLog('SYS', 'Serial reader stream ended (device disconnected)');
            disconnect();
          }
        }
      })();

      setTimeout(async () => {
        try {
          if (writerRef.current) {
            appendLog('TX', 'GET_PROFILES');
            await writerRef.current.write('GET_PROFILES\n');
          }
        } catch (e) {
          console.warn('Auto GET_PROFILES failed:', e);
        }
      }, 400);

      setTimeout(async () => {
        try {
          if (writerRef.current && !receivedFirstConfigRef.current) {
            appendLog('TX', 'GET_PROFILES (auto-retry)');
            await writerRef.current.write('GET_PROFILES\n');
          }
        } catch (e) {}
      }, 1200);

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
  }, [appendLog, onProfilesReceived, onOsModeReceived, disconnect, onDeviceEvent]);

  const requestProfiles = useCallback(() => send('GET_PROFILES'), [send]);
  const syncProfiles = useCallback((configObject) => send(`SET_PROFILES ${JSON.stringify(configObject)}`), [send]);
  const ping = useCallback(() => send('PING'), [send]);
  const setActiveProfileOnDevice = useCallback((index) => send(`SET_ACTIVE ${index}`), [send]);
  const setOsModeOnDevice = useCallback((mode) => send(`SET_OS ${mode}`), [send]);
  const requestOsMode = useCallback(() => send('GET_OS'), [send]);

  return {
    isConnected,
    isSupported,
    statusMessage,
    logs,
    activePortInfo,
    connect,
    disconnect,
    requestProfiles,
    syncProfiles,
    ping,
    setActiveProfileOnDevice,
    setOsModeOnDevice,
    requestOsMode,
    send,
    clearLogs: () => setLogs([]),
  };
}
