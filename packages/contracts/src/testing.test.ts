import { describe, expect, it } from 'vitest';
import type { MountFn } from './lifecycle';
import { verifyRemoteContract } from './testing';

/** MountFn mínima y correcta, usada como "doble" de un microfrontend. */
const goodMount: MountFn = (container) => {
  const el = document.createElement('span');
  el.textContent = 'ok';
  container.append(el);
  return { update() {}, unmount: () => el.remove() };
};

describe('verifyRemoteContract (kit de pruebas de contrato)', () => {
  it('acepta un remoto que cumple el contrato, incluidos sus widgets', async () => {
    const remote = {
      name: 'cart',
      version: '1.2.0',
      mount: goodMount,
      widgets: { badge: goodMount },
    };
    await expect(
      verifyRemoteContract(remote, { expectedName: 'cart', expectedWidgets: ['badge'] }),
    ).resolves.toBe(remote);
  });

  it('rechaza un nombre de dominio distinto o una versión que no es SemVer', async () => {
    await expect(
      verifyRemoteContract(
        { name: 'x', version: '1.0.0', mount: goodMount },
        { expectedName: 'cart' },
      ),
    ).rejects.toThrow('name debe ser "cart"');
    await expect(
      verifyRemoteContract(
        { name: 'cart', version: 'v1', mount: goodMount },
        { expectedName: 'cart' },
      ),
    ).rejects.toThrow('SemVer');
  });

  it('detecta un widget comprometido que no se expone', async () => {
    await expect(
      verifyRemoteContract(
        { name: 'cart', version: '1.0.0', mount: goodMount },
        { expectedName: 'cart', expectedWidgets: ['badge'] },
      ),
    ).rejects.toThrow('falta el widget comprometido "badge"');
  });

  it('detecta un unmount que no limpia el DOM', async () => {
    const leaky: MountFn = (container) => {
      container.append(document.createElement('div'));
      return { update() {}, unmount() {} };
    };
    await expect(
      verifyRemoteContract(
        { name: 'cart', version: '1.0.0', mount: leaky },
        { expectedName: 'cart' },
      ),
    ).rejects.toThrow('unmount() dejó 1 nodo');
  });

  it('detecta un mount que escribe fuera de su contenedor', async () => {
    const invasive: MountFn = (container) => {
      container.append(document.createElement('div'));
      (container.nextElementSibling as HTMLElement).textContent = 'intruso';
      return { update() {}, unmount: () => container.replaceChildren() };
    };
    await expect(
      verifyRemoteContract(
        { name: 'cart', version: '1.0.0', mount: invasive },
        { expectedName: 'cart' },
      ),
    ).rejects.toThrow('fuera de su contenedor');
  });
});
