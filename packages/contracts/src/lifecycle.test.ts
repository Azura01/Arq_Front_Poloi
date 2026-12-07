import { describe, expect, it } from 'vitest';
import { isRemoteModule, relativePath } from './lifecycle';

describe('isRemoteModule', () => {
  const mount = () => ({ update() {}, unmount() {} });

  it('acepta un módulo que cumple el contrato', () => {
    expect(isRemoteModule({ name: 'cart', version: '1.0.0', mount })).toBe(true);
    expect(
      isRemoteModule({ name: 'cart', version: '1.0.0', mount, widgets: { badge: mount } }),
    ).toBe(true);
  });

  it.each([
    null,
    undefined,
    'cart',
    { name: 'cart', mount },
    { name: 'cart', version: '1.0.0' },
    { name: 'cart', version: '1.0.0', mount, widgets: { badge: 'no-fn' } },
  ])('rechaza módulos inválidos: %o', (value) => {
    expect(isRemoteModule(value)).toBe(false);
  });
});

describe('relativePath', () => {
  it.each([
    ['/catalogo', '/catalogo', '/'],
    ['/catalogo', '/catalogo/', '/'],
    ['/catalogo/', '/catalogo/p-1', '/p-1'],
    ['/cuenta', '/cuenta/pedidos', '/pedidos'],
    ['/catalogo', '/carrito', '/'],
  ])('(%s, %s) -> %s', (base, path, expected) => {
    expect(relativePath(base, path)).toBe(expected);
  });
});
