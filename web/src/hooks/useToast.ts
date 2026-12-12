import { useState, useCallback, useRef, useEffect } from 'react';

export interface ToastState {
  message: string;
  isError: boolean;
}

/**
 * Manages transient status toast notifications with automatic timeout cleanup.
 */
export function useToast(durationMs = 3200) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const showToast = useCallback(
    (message: string, isError = false) => {
      setToast({ message, isError });
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setToast(null);
        timerRef.current = null;
      }, durationMs);
    },
    [durationMs]
  );

  return { toast, showToast };
}
