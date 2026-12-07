import { inject, ref, watch, type Ref } from 'vue';
import type { Product, ProductQuery } from '../domain/product';
import { PRODUCT_REPOSITORY_KEY, productRepository } from '../services';
import type { ProductRepository } from '../data/product-repository';

/** Composable de lectura: encapsula estado de carga, error y descarte de respuestas obsoletas. */
export function useProducts(query: Ref<ProductQuery>) {
  const repo = inject<ProductRepository>(PRODUCT_REPOSITORY_KEY, productRepository);
  const products = ref<Product[]>([]);
  const loading = ref(true);
  const error = ref<string | null>(null);
  let requestId = 0;

  watch(
    query,
    async (q) => {
      const current = ++requestId;
      loading.value = true;
      error.value = null;
      try {
        const result = await repo.findAll(q);
        if (current === requestId) products.value = result;
      } catch (e) {
        if (current === requestId) error.value = e instanceof Error ? e.message : String(e);
      } finally {
        if (current === requestId) loading.value = false;
      }
    },
    { immediate: true, deep: true },
  );

  return { products, loading, error };
}

export function useProduct(id: Ref<string>) {
  const repo = inject<ProductRepository>(PRODUCT_REPOSITORY_KEY, productRepository);
  const product = ref<Product | undefined>();
  const loading = ref(true);

  watch(
    id,
    async (value) => {
      loading.value = true;
      product.value = await repo.findById(value);
      loading.value = false;
    },
    { immediate: true },
  );

  return { product, loading };
}
