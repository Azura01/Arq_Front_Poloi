import { useCallback, useState } from 'react';
import type { NotificationLevel } from '@novamarket/contracts';
import { useBusEvent } from '../hooks/useBusEvent';

interface Toast {
  id: number;
  level: NotificationLevel;
  message: string;
}

let nextId = 1;
const TOAST_MS = 3500;

/** Servicio transversal del Shell: cualquier MFE publica `ui:notify` y aquí se muestra. */
export function Toaster() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((t) => t.id !== id));
  }, []);

  useBusEvent('ui:notify', ({ level, message }) => {
    const id = nextId++;
    setToasts((current) => [...current.slice(-3), { id, level, message }]);
    setTimeout(() => dismiss(id), TOAST_MS);
  });

  return (
    <div className="shell-toaster" aria-live="polite" aria-atomic="false">
      {toasts.map((t) => (
        <div key={t.id} className={`shell-toast shell-toast--${t.level}`} role="status">
          <span>{t.message}</span>
          <button type="button" aria-label="Cerrar notificación" onClick={() => dismiss(t.id)}>
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
