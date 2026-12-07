import { describe, expect, it } from 'vitest';
import { InMemoryProductRepository } from './product-repository';

const repo = new InMemoryProductRepository(undefined, 0);

describe('InMemoryProductRepository', () => {
  it('devuelve todos los productos sin filtros', async () => {
    expect(await repo.findAll()).toHaveLength(12);
  });

  it('filtra por categoría', async () => {
    const result = await repo.findAll({ category: 'Libros' });
    expect(result.every((p) => p.category === 'Libros')).toBe(true);
    expect(result).toHaveLength(3);
  });

  it('busca sin distinguir mayúsculas ni tildes', async () => {
    const result = await repo.findAll({ search: 'LAMPARA' });
    expect(result.map((p) => p.id)).toEqual(['p-007']);
  });

  it('ordena por precio ascendente y descendente', async () => {
    const asc = await repo.findAll({ sort: 'price-asc' });
    const desc = await repo.findAll({ sort: 'price-desc' });
    expect(asc[0]!.price).toBeLessThanOrEqual(asc.at(-1)!.price);
    expect(desc[0]!.price).toBeGreaterThanOrEqual(desc.at(-1)!.price);
  });

  it('busca por id', async () => {
    expect((await repo.findById('p-004'))?.name).toMatch(/Audífonos/);
    expect(await repo.findById('no-existe')).toBeUndefined();
  });
});
