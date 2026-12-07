import type { Product, ProductQuery } from '../domain/product';
import { PRODUCTS } from './products.data';

/**
 * Patrón Repository: la UI depende de esta abstracción, no del origen de datos.
 * Reemplazar el mock por una API REST/GraphQL solo requiere otra implementación.
 */
export interface ProductRepository {
  findAll(query?: ProductQuery): Promise<Product[]>;
  findById(id: string): Promise<Product | undefined>;
}

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

export class InMemoryProductRepository implements ProductRepository {
  constructor(
    private readonly products: readonly Product[] = PRODUCTS,
    private readonly latencyMs = 150,
  ) {}

  private delay(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, this.latencyMs));
  }

  async findAll({ search = '', category = 'Todas', sort = 'relevance' }: ProductQuery = {}) {
    await this.delay();
    const term = normalize(search.trim());

    const result = this.products.filter((p) => {
      const matchesCategory = category === 'Todas' || p.category === category;
      const matchesSearch = term === '' || normalize(`${p.name} ${p.description}`).includes(term);
      return matchesCategory && matchesSearch;
    });

    if (sort === 'price-asc') return [...result].sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') return [...result].sort((a, b) => b.price - a.price);
    return [...result];
  }

  async findById(id: string) {
    await this.delay();
    return this.products.find((p) => p.id === id);
  }
}
