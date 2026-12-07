import { isRemoteModule, type MountFn, type MountProps, type RemoteModule } from './lifecycle';

/**
 * Kit de pruebas de contrato (publicado por el equipo Plataforma).
 *
 * Cada microfrontend lo ejecuta en SU propio pipeline sobre su `remoteEntry`, de modo que un
 * equipo sabe ANTES de desplegar si rompería la integración con el Shell. Es independiente del
 * runner de pruebas: lanza errores descriptivos que Vitest, Jest o Playwright reportan igual.
 *
 * Verifica, para la app principal y para cada widget:
 *  1. Que el módulo cumple la forma de `RemoteModule` (la misma validación que hace el Shell).
 *  2. Que `mount` renderiza contenido dentro del contenedor recibido (y no fuera de él).
 *  3. Que `update` acepta nuevas props sin lanzar errores.
 *  4. Que `unmount` es idempotente y deja el contenedor vacío.
 */
export interface ContractCheckOptions {
  /** Nombre de dominio esperado (p. ej. 'cart'). */
  expectedName: string;
  /** Widgets que el dominio se compromete a exponer (p. ej. ['badge']). */
  expectedWidgets?: string[];
  /** Ruta base con la que se monta la app principal. */
  basePath?: string;
  /** Espera a que el framework renderice (Lit y Vue renderizan en microtareas). */
  flush?: () => Promise<void>;
}

const SEMVER = /^\d+\.\d+\.\d+(?:-[\w.]+)?$/;

const defaultFlush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

function fail(message: string): never {
  throw new Error(`[contract] ${message}`);
}

async function checkMountFn(
  label: string,
  mountFn: MountFn,
  basePath: string,
  flush: () => Promise<void>,
) {
  const container = document.createElement('div');
  const sibling = document.createElement('p');
  document.body.append(container, sibling);

  const props: MountProps = { basePath, pathname: basePath, navigate: () => {} };
  const app = mountFn(container, props);
  await flush();

  if (!app || typeof app.update !== 'function' || typeof app.unmount !== 'function') {
    fail(`${label}: mount() debe devolver { update, unmount }.`);
  }
  if (container.childNodes.length === 0) {
    fail(`${label}: mount() no renderizó nada dentro del contenedor.`);
  }
  if (sibling.childNodes.length > 0) {
    fail(`${label}: el microfrontend modificó DOM fuera de su contenedor.`);
  }

  app.update({ ...props, pathname: `${basePath.replace(/\/$/, '')}/otra-ruta` });
  await flush();

  app.unmount();
  app.unmount(); // idempotente
  await flush();

  const leftovers = [...container.childNodes].filter(
    (n) => n.nodeType === Node.ELEMENT_NODE || (n.textContent ?? '').trim() !== '',
  );
  if (leftovers.length > 0) {
    fail(`${label}: unmount() dejó ${leftovers.length} nodo(s) en el contenedor.`);
  }
  container.remove();
  sibling.remove();
}

export async function verifyRemoteContract(
  candidate: unknown,
  {
    expectedName,
    expectedWidgets = [],
    basePath = '/',
    flush = defaultFlush,
  }: ContractCheckOptions,
): Promise<RemoteModule> {
  if (!isRemoteModule(candidate)) {
    fail('el export por defecto no cumple la interfaz RemoteModule.');
  }
  if (candidate.name !== expectedName) {
    fail(`name debe ser "${expectedName}" y es "${candidate.name}".`);
  }
  if (!SEMVER.test(candidate.version)) {
    fail(`version "${candidate.version}" no es SemVer válido.`);
  }

  await checkMountFn(`${expectedName}.mount`, candidate.mount, basePath, flush);

  for (const widget of expectedWidgets) {
    const fn = candidate.widgets?.[widget];
    if (!fn) fail(`falta el widget comprometido "${widget}".`);
    await checkMountFn(`${expectedName}.widgets.${widget}`, fn, basePath, flush);
  }
  return candidate;
}
