import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import type { MountedApp, MountProps } from '@novamarket/contracts';
import { remoteLoader } from '../infrastructure/platform';
import type { RemoteName } from '../infrastructure/remote-loader';
import { RemoteErrorBoundary } from './RemoteErrorBoundary';

interface RemoteMountProps {
  remote: RemoteName;
  /** Si se indica, monta un widget del remoto en lugar de su app de página completa. */
  widget?: string;
  basePath?: string;
  /** Vista compacta para widgets incrustados (no muestra mensajes grandes). */
  compact?: boolean;
  label: string;
}

type Status = 'loading' | 'ready' | 'error';

/**
 * Adapter React -> contrato agnóstico (mount/update/unmount).
 * React solo administra el contenedor; el DOM interno pertenece al microfrontend.
 */
function RemoteMountInner({ remote, widget, basePath = '/', compact, label }: RemoteMountProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<MountedApp | null>(null);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [status, setStatus] = useState<Status>('loading');
  const [error, setError] = useState<string>('');
  const [attempt, setAttempt] = useState(0);

  // Props estables para el remoto; navigate se lee siempre de la referencia más reciente.
  const navigateRef = useRef(navigate);
  const pathnameRef = useRef(pathname);
  useEffect(() => {
    navigateRef.current = navigate;
    pathnameRef.current = pathname;
  });

  const buildProps = useCallback(
    (): MountProps => ({
      basePath,
      pathname: pathnameRef.current,
      navigate: (to) => navigateRef.current(to),
    }),
    [basePath],
  );

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');

    remoteLoader
      .load(remote)
      .then((mod) => {
        if (cancelled || !containerRef.current) return;
        const mountFn = widget ? mod.widgets?.[widget] : mod.mount;
        if (!mountFn) throw new Error(`El remoto "${remote}" no expone el widget "${widget}".`);
        appRef.current = mountFn(containerRef.current, buildProps());
        setStatus('ready');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.error(`[shell] No se pudo montar ${remote}${widget ? `/${widget}` : ''}`, err);
        setError(err instanceof Error ? err.message : String(err));
        setStatus('error');
      });

    return () => {
      cancelled = true;
      appRef.current?.unmount();
      appRef.current = null;
    };
  }, [remote, widget, attempt, buildProps]);

  // Propaga cambios de ruta sin re-montar (el MFE decide su vista interna).
  useEffect(() => {
    appRef.current?.update(buildProps());
  }, [pathname, buildProps]);

  // Auto-recuperación: un widget compacto en error (sin botón visible) reintenta al navegar.
  const statusRef = useRef(status);
  useEffect(() => {
    statusRef.current = status;
  });
  useEffect(() => {
    if (compact && statusRef.current === 'error') setAttempt((n) => n + 1);
  }, [pathname, compact]);

  return (
    <section
      className={`shell-remote shell-remote--${remote}${compact ? ' shell-remote--compact' : ''}`}
      aria-label={label}
      aria-busy={status === 'loading'}
      data-remote={remote}
      data-status={status}
    >
      {status === 'loading' && !compact && (
        <div className="shell-remote__skeleton" role="status">
          <span className="shell-spinner" aria-hidden="true" /> Cargando {label}…
        </div>
      )}
      {status === 'error' &&
        (compact ? (
          <span className="shell-remote__compact-error" title={error}>
            ⚠️
          </span>
        ) : (
          <div className="shell-remote__error" role="alert">
            <h2>“{label}” no está disponible en este momento</h2>
            <p>El resto de la tienda sigue funcionando. Puedes intentarlo de nuevo.</p>
            <details>
              <summary>Detalle técnico</summary>
              <code>{error}</code>
            </details>
            <button className="shell-btn" type="button" onClick={() => setAttempt((n) => n + 1)}>
              Reintentar
            </button>
          </div>
        ))}
      <div ref={containerRef} className="shell-remote__host" hidden={status === 'error'} />
    </section>
  );
}

export function RemoteMount(props: RemoteMountProps) {
  return (
    <RemoteErrorBoundary
      name={props.remote}
      fallback={(error, reset) => (
        <div className="shell-remote__error" role="alert">
          <h2>Ocurrió un error inesperado en “{props.label}”</h2>
          <code>{error.message}</code>
          <button className="shell-btn" type="button" onClick={reset}>
            Reintentar
          </button>
        </div>
      )}
    >
      <RemoteMountInner {...props} />
    </RemoteErrorBoundary>
  );
}
