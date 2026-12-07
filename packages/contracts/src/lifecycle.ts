/**
 * Contrato de ciclo de vida que todo microfrontend expone desde su `remoteEntry.js`.
 *
 * Es deliberadamente agnóstico de framework (patrón Adapter): cada MFE traduce
 * mount/update/unmount a las primitivas de React, Vue, Svelte o Lit.
 */

export interface MountProps {
  /** Ruta base asignada por el Shell, p. ej. "/catalogo". */
  basePath: string;
  /** Ruta actual completa del navegador, p. ej. "/catalogo/p-003". */
  pathname: string;
  /** Navegación delegada al Shell (dueño del router global). */
  navigate: (to: string) => void;
}

export interface MountedApp {
  /** Recibe nuevas props sin desmontar (p. ej. cambio de ruta interna). */
  update(props: MountProps): void;
  /** Libera listeners, suscripciones y nodos DOM. Debe ser idempotente. */
  unmount(): void;
}

export type MountFn = (container: HTMLElement, props: MountProps) => MountedApp;

export interface RemoteModule {
  /** Identificador del dominio dueño del MFE. */
  name: string;
  /** Versión SemVer del MFE (para observabilidad y compatibilidad). */
  version: string;
  /** Aplicación de página completa. */
  mount: MountFn;
  /** Fragmentos reutilizables que el Shell puede incrustar (p. ej. badge del carrito). */
  widgets?: Record<string, MountFn>;
}

/** Guard en tiempo de ejecución: valida que un módulo remoto cumpla el contrato. */
export function isRemoteModule(value: unknown): value is RemoteModule {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<RemoteModule>;
  const widgetsOk =
    candidate.widgets === undefined ||
    (typeof candidate.widgets === 'object' &&
      Object.values(candidate.widgets).every((w) => typeof w === 'function'));
  return (
    typeof candidate.name === 'string' &&
    typeof candidate.version === 'string' &&
    typeof candidate.mount === 'function' &&
    widgetsOk
  );
}

/** Calcula la sub-ruta interna de un MFE: ("/catalogo", "/catalogo/p-1") -> "/p-1". */
export function relativePath(basePath: string, pathname: string): string {
  const base = basePath.replace(/\/+$/, '');
  if (!pathname.startsWith(base)) return '/';
  const rest = pathname.slice(base.length);
  return rest === '' ? '/' : rest.startsWith('/') ? rest : `/${rest}`;
}
