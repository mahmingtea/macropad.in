import { useState, useRef, useCallback, type RefObject } from 'react';
import { TOTAL_KEYS, formatLedSleepLabel } from '../utils/profileUtils';
import { STORAGE_KEYS } from '../utils/storage';
import type { DeviceEvent, KnobDirection, LedSleepConfig } from '../types/macropad';

interface UseHardwareTelemetryParams {
  ledSleepRef: RefObject<LedSleepConfig>;
  onProfileSwitch: (profileIdx: number) => void;
  onSelectKey: (keyIdx: number) => void;
  onLedSleepUpdate: (ledSleep: LedSleepConfig) => void;
  onBrightnessUpdate: (brightness: number) => void;
  showToast: (message: string, isError?: boolean) => void;
}

/**
 * Tracks transient live hardware telemetry (active key presses, knob twist angle/direction/click)
 * and dispatches non-key hardware state events (profile switch, brightness, LED sleep).
 */
export function useHardwareTelemetry({
  ledSleepRef,
  onProfileSwitch,
  onSelectKey,
  onLedSleepUpdate,
  onBrightnessUpdate,
  showToast,
}: UseHardwareTelemetryParams) {
  const [pressedKeys, setPressedKeys] = useState<Set<number>>(() => new Set<number>());
  const [knobRotationDeg, setKnobRotationDeg] = useState(0);
  const [isKnobTwisting, setIsKnobTwisting] = useState<KnobDirection | null>(null);
  const [isKnobPressed, setIsKnobPressed] = useState(false);

  const knobTwistTimeoutRef = useRef<number | null>(null);
  const knobClickTimeoutRef = useRef<number | null>(null);

  const resetTelemetry = useCallback(() => {
    setPressedKeys(new Set());
    setIsKnobTwisting(null);
    setIsKnobPressed(false);
  }, []);

  const handleDeviceEvent = useCallback(
    (event: DeviceEvent) => {
      if (event.type === 'key_press') {
        const idx = event.keyIdx;
        setPressedKeys((prev) => {
          const next = new Set(prev);
          next.add(idx);
          return next;
        });

        const activeEl = document.activeElement;
        const isTyping = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA');
        const isRecording = Boolean(
          document.querySelector(
            '.record-keystroke-btn.recording, .record-inline-btn.recording, .macro-record-banner.recording'
          )
        );
        if (!isTyping && !isRecording && idx >= 0 && idx < TOTAL_KEYS) {
          onSelectKey(idx);
        }

        window.setTimeout(() => {
          setPressedKeys((prev) => {
            if (!prev.has(idx)) return prev;
            const next = new Set(prev);
            next.delete(idx);
            return next;
          });
        }, 200);
      } else if (event.type === 'key_release') {
        const idx = event.keyIdx;
        setPressedKeys((prev) => {
          if (!prev.has(idx)) return prev;
          const next = new Set(prev);
          next.delete(idx);
          return next;
        });
      } else if (event.type === 'knob_turn') {
        const delta = event.direction === 'cw' ? 24 : -24;
        setKnobRotationDeg((prev) => prev + delta);
        setIsKnobTwisting(event.direction);
        if (knobTwistTimeoutRef.current !== null) {
          window.clearTimeout(knobTwistTimeoutRef.current);
        }
        knobTwistTimeoutRef.current = window.setTimeout(() => {
          setIsKnobTwisting(null);
        }, 250);
      } else if (event.type === 'knob_click') {
        setIsKnobPressed(true);
        if (knobClickTimeoutRef.current !== null) {
          window.clearTimeout(knobClickTimeoutRef.current);
        }
        knobClickTimeoutRef.current = window.setTimeout(() => {
          setIsKnobPressed(false);
        }, 200);
      } else if (event.type === 'profile_switch') {
        onProfileSwitch(event.profileIdx);
      } else if (event.type === 'led_sleep') {
        const mode = event.mode || 'timeout';
        const sec = Number(event.timeoutSec) || 300;
        const prev = ledSleepRef.current;
        const hasChanged = !prev || prev.mode !== mode || prev.timeoutSec !== sec;
        const lsObj = { mode, timeoutSec: sec };
        ledSleepRef.current = lsObj;
        onLedSleepUpdate(lsObj);
        localStorage.setItem(STORAGE_KEYS.LED_SLEEP, JSON.stringify(lsObj));
        if (hasChanged) {
          showToast(`LED Sleep: ${formatLedSleepLabel(mode, sec)}`);
        }
      } else if (event.type === 'brightness' && typeof event.brightness === 'number') {
        onBrightnessUpdate(event.brightness);
      }
    },
    [ledSleepRef, onBrightnessUpdate, onLedSleepUpdate, onProfileSwitch, onSelectKey, showToast]
  );

  return {
    pressedKeys,
    knobRotationDeg,
    isKnobTwisting,
    isKnobPressed,
    resetTelemetry,
    handleDeviceEvent,
  };
}
