import { describe, expect, it, vi } from 'vitest';
import { createRemoteLoader, RemoteLoadError, type Manifest } from './remote-loader';

const manifest: Manifest = {
  environment: 'test',
  remotes: {
    catalog: { entry: 'http://cdn/catalog.js', styles: ['http://cdn/catalog.css'] },
    cart: { entry: 'http://cdn/cart.js' },
    account: { entry: 'http://cdn/account.js' },
  },
};

const validModule = {
  name: 'catalog',
  version: '1.2.3',
  mount: () => ({ update() {}, unmount() {} }),
};

function setup(importer: (url: string) => Promise<unknown>, timeoutMs = 50) {
  const fetcher = vi.fn(async () => new Response(JSON.stringify(manifest), { status: 200 }));
  const styleInjector = vi.fn();
  const loader = createRemoteLoader({
    manifestUrl: '/mfe-manifest.json',
    importer,
    fetcher: fetcher as unknown as typeof fetch,
    styleInjector,
    timeoutMs,
  });
  return { loader, fetcher, styleInjector };
}

describe('createRemoteLoader', () => {
  it('carga un remoto válido, inyecta estilos y registra salud', async () => {
    const importer = vi.fn(async () => validModule);
    const { loader, styleInjector } = setup(importer);

    const mod = await loader.load('catalog');

    expect(mod.version).toBe('1.2.3');
    expect(importer).toHaveBeenCalledWith('http://cdn/catalog.js');
    expect(styleInjector).toHaveBeenCalledWith('http://cdn/catalog.css');
    expect(loader.getHealth()).toEqual([
      expect.objectContaining({ name: 'catalog', status: 'ready', version: '1.2.3' }),
    ]);
  });

  it('memoiza: una sola descarga por remoto y un solo fetch del manifiesto', async () => {
    const importer = vi.fn(async () => validModule);
    const { loader, fetcher } = setup(importer);

    await Promise.all([loader.load('catalog'), loader.load('catalog')]);
    await loader.load('cart').catch(() => {});

    expect(importer).toHaveBeenCalledTimes(2);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('acepta módulos exportados como default', async () => {
    const { loader } = setup(async () => ({ default: validModule }));
    await expect(loader.load('catalog')).resolves.toMatchObject({ name: 'catalog' });
  });

  it('rechaza módulos que no cumplen el contrato', async () => {
    const { loader } = setup(async () => ({ foo: 'bar' }));
    await expect(loader.load('cart')).rejects.toBeInstanceOf(RemoteLoadError);
    expect(loader.getHealth()[0]).toMatchObject({ status: 'error' });
  });

  it('aplica timeout cuando el remoto no responde', async () => {
    const { loader } = setup(() => new Promise(() => {}), 20);
    await expect(loader.load('account')).rejects.toThrow(/Tiempo de espera/);
  });

  it('permite reintentar después de un fallo', async () => {
    const importer = vi
      .fn<(url: string) => Promise<unknown>>()
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce(validModule);
    const { loader } = setup(importer);

    await expect(loader.load('catalog')).rejects.toThrow(/No se pudo descargar/);
    await expect(loader.load('catalog')).resolves.toMatchObject({ version: '1.2.3' });
  });

  it('resuelve entradas relativas respecto al manifiesto (despliegue bajo sub-ruta)', async () => {
    const relative: Manifest = {
      environment: 'github-pages',
      remotes: {
        ...manifest.remotes,
        catalog: { entry: 'mfe/catalog/remoteEntry.js', styles: ['mfe/catalog/remoteEntry.css'] },
      },
    };
    const importer = vi.fn(async () => validModule);
    const styleInjector = vi.fn();
    const loader = createRemoteLoader({
      manifestUrl: 'https://tienda.example/app/mfe-manifest.json',
      importer,
      fetcher: (async () => new Response(JSON.stringify(relative))) as unknown as typeof fetch,
      styleInjector,
    });

    await loader.load('catalog');

    expect(importer).toHaveBeenCalledWith('https://tienda.example/app/mfe/catalog/remoteEntry.js');
    expect(styleInjector).toHaveBeenCalledWith(
      'https://tienda.example/app/mfe/catalog/remoteEntry.css',
    );
  });
});
