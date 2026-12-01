import { useCallback, useRef, useState } from 'react';
import type { ToastMessage, ToastType } from '../types/translator';

export function useToast() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const timersRef = useRef<Record<string, number>>({});

  const dismissToast = useCallback((id: string) => {
    if (timersRef.current[id]) {
      window.clearTimeout(timersRef.current[id]);
      delete timersRef.current[id];
    }
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback(
    (title: string, options?: { type?: ToastType; description?: string; duration?: number }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const type = options?.type || 'info';
      const duration = options?.duration ?? 3600;

      setToasts((prev) => [...prev.slice(-3), { id, type, title, description: options?.description }]);

      timersRef.current[id] = window.setTimeout(() => {
        dismissToast(id);
      }, duration);

      return id;
    },
    [dismissToast]
  );

  return { toasts, showToast, dismissToast };
}
