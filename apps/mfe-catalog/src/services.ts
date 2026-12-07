import { createEventBus } from '@novamarket/contracts';
import { InMemoryProductRepository, type ProductRepository } from './data/product-repository';

/** Composition root del dominio Catálogo. */
export const bus = createEventBus('catalog');
export const productRepository: ProductRepository = new InMemoryProductRepository();

export const PRODUCT_REPOSITORY_KEY = Symbol('ProductRepository');
