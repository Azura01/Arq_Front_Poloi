import { isRemoteModule, type RemoteModule } from '@novamarket/contracts';

export type RemoteName = 'catalog' | 'cart' | 'account';

export interface RemoteDescriptor {
  entry: string;
  styles?: string[];
  framework?: string;
}

export interface Manifest {
  environment: string;
  remotes: Record<RemoteName, RemoteDescriptor>;
}

export type RemoteStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface RemoteHealth {
  name: RemoteName;
  status: RemoteStatus;
  framework?: string;
  entry?: string;
  version?: string;
  loadTimeMs?: number;
  error?: string;
}

export interface RemoteLoaderOptions {
  manifestUrl: string;
  timeoutMs?: number;
  /** Inyectables para pruebas (Dependency Injection). */
  importer?: (url: string) => Promise<unknown>;
  fetcher?: typeof fetch;
  styleInjector?: (href: string) => void;
}

export class RemoteLoadError extends Error {
  constructor(
    public readonly remote: RemoteName,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(`[${remote}] ${message}`, options);
    this.name = 'RemoteLoadError';
  }
}

const defaultImporter = (url: string) => import(/* @vite-ignore */ url);

function defaultStyleInjector(href: string): void {
  if (document.querySelector(`link[data-remote-style="${CSS.escape(href)}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  link.dataset.remoteStyle = href;
  document.head.append(link);
}

/**
 * Resuelve las URL del manifiesto relativas a la ubicación del propio manifiesto, de modo que
 * cada ambiente puede declarar rutas absolutas (CDN de cada equipo) o relativas (mismo origen).
 */
function resolveAgainst(url: string, manifestUrl: string): string {
  try {
    const base = new URL(manifestUrl, globalThis.location?.href);
    return new URL(url, base).href;
  } catch {
    return url; // entorno sin location (pruebas): se usa la URL tal cual
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number, onTimeout: () => Error): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(onTimeout()), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/**
 * Cargador de microfrontends en tiempo de ejecución.
 *
 * - Lee un manifiesto JSON (configuración por ambiente, sin recompilar el Shell).
 * - Importa dinámicamente el `remoteEntry.js` (ES Module nativo) de cada remoto.
 * - Memoiza cada carga (una sola petición por remoto) y la invalida si falla (reintento).
 * - Aplica timeout y valida el contrato en runtime (fail fast ante remotos incompatibles).
 * - Expone salud/telemetría para la página de estado.
 */
export function createRemoteLoader(options: RemoteLoaderOptions) {
  const {
    manifestUrl,
    timeoutMs = 8000,
    importer = defaultImporter,
    fetcher = (...args: Parameters<typeof fetch>) => fetch(...args),
    styleInjector = defaultStyleInjector,
  } = options;

  let manifestPromise: Promise<Manifest> | null = null;
  const modules = new Map<RemoteName, Promise<RemoteModule>>();
  const health = new Map<RemoteName, RemoteHealth>();
  const listeners = new Set<() => void>();

  const setHealth = (name: RemoteName, patch: Partial<RemoteHealth>) => {
    health.set(name, { ...(health.get(name) ?? { name, status: 'idle' }), ...patch, name });
    listeners.forEach((l) => l());
  };

  function getManifest(): Promise<Manifest> {
    manifestPromise ??= fetcher(manifestUrl, { cache: 'no-store' })
      .then((res) => {
        if (!res.ok) throw new Error(`Manifiesto no disponible (HTTP ${res.status})`);
        return res.json() as Promise<Manifest>;
      })
      .catch((error: unknown) => {
        manifestPromise = null;
        throw error;
      });
    return manifestPromise;
  }

  async function doLoad(name: RemoteName): Promise<RemoteModule> {
    const started = performance.now();
    setHealth(name, { status: 'loading', error: undefined });

    const manifest = await getManifest();
    const descriptor = manifest.remotes[name];
    if (!descriptor) throw new RemoteLoadError(name, 'No está registrado en el manifiesto.');
    setHealth(name, { entry: descriptor.entry, framework: descriptor.framework });

    const entry = resolveAgainst(descriptor.entry, manifestUrl);
    setHealth(name, { entry });
    descriptor.styles?.forEach((href) => styleInjector(resolveAgainst(href, manifestUrl)));

    const imported = await withTimeout(
      importer(entry),
      timeoutMs,
      () => new RemoteLoadError(name, `Tiempo de espera agotado (${timeoutMs} ms).`),
    ).catch((error: unknown) => {
      if (error instanceof RemoteLoadError) throw error;
      throw new RemoteLoadError(name, 'No se pudo descargar el módulo remoto.', { cause: error });
    });

    const candidate = (imported as { default?: unknown }).default ?? imported;
    if (!isRemoteModule(candidate)) {
      throw new RemoteLoadError(name, 'El módulo no cumple el contrato RemoteModule.');
    }

    setHealth(name, {
      status: 'ready',
      version: candidate.version,
      loadTimeMs: Math.round(performance.now() - started),
    });
    return candidate;
  }

  return {
    getManifest,

    load(name: RemoteName): Promise<RemoteModule> {
      let pending = modules.get(name);
      if (!pending) {
        pending = doLoad(name).catch((error: unknown) => {
          modules.delete(name); // permite reintentar
          setHealth(name, {
            status: 'error',
            error: error instanceof Error ? error.message : String(error),
          });
          throw error;
        });
        modules.set(name, pending);
      }
      return pending;
    },

    getHealth(): RemoteHealth[] {
      return [...health.values()];
    },

    onHealthChange(listener: () => void): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export type RemoteLoader = ReturnType<typeof createRemoteLoader>;
