<script setup lang="ts">
import { computed, ref } from 'vue';
import { CATEGORIES, type ProductQuery } from '../domain/product';
import { useProducts } from '../composables/useProducts';
import ProductCard from './ProductCard.vue';

const emit = defineEmits<{ open: [id: string] }>();

const search = ref('');
const category = ref<ProductQuery['category']>('Todas');
const sort = ref<ProductQuery['sort']>('relevance');

const query = computed<ProductQuery>(() => ({
  search: search.value,
  category: category.value,
  sort: sort.value,
}));

const { products, loading, error } = useProducts(query);
</script>

<template>
  <section aria-labelledby="catalog-title">
    <header class="toolbar">
      <div>
        <h1 id="catalog-title">Catálogo</h1>
        <p class="subtitle">Productos seleccionados para tu casa y tu escritorio.</p>
      </div>
      <div class="filters" role="search">
        <label class="field">
          <span class="sr-only">Buscar productos</span>
          <input
            v-model="search"
            type="search"
            placeholder="Buscar productos…"
            data-testid="search"
          />
        </label>
        <label class="field">
          <span class="sr-only">Ordenar</span>
          <select v-model="sort">
            <option value="relevance">Relevancia</option>
            <option value="price-asc">Precio: menor a mayor</option>
            <option value="price-desc">Precio: mayor a menor</option>
          </select>
        </label>
      </div>
    </header>

    <div class="chips" role="group" aria-label="Filtrar por categoría">
      <button
        v-for="c in ['Todas', ...CATEGORIES] as const"
        :key="c"
        type="button"
        class="chip"
        :aria-pressed="category === c"
        @click="category = c"
      >
        {{ c }}
      </button>
    </div>

    <p v-if="error" role="alert" class="state state--error">
      No pudimos cargar productos: {{ error }}
    </p>
    <div v-else-if="loading" class="grid" aria-busy="true" aria-label="Cargando productos">
      <div v-for="n in 8" :key="n" class="skeleton" />
    </div>
    <p v-else-if="products.length === 0" class="state">
      No hay productos que coincidan con tu búsqueda.
    </p>
    <ul v-else class="grid" aria-live="polite">
      <li v-for="product in products" :key="product.id">
        <ProductCard :product="product" @open="emit('open', product.id)" />
      </li>
    </ul>
  </section>
</template>

<style scoped>
.toolbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: var(--nm-space-4);
  margin-bottom: var(--nm-space-4);
}
h1 {
  margin: 0;
  font-size: var(--nm-font-size-xl);
}
.subtitle {
  margin: var(--nm-space-1) 0 0;
  color: var(--nm-color-text-muted);
}
.filters {
  display: flex;
  gap: var(--nm-space-2);
  flex-wrap: wrap;
}
input,
select {
  font: inherit;
  padding: var(--nm-space-2) var(--nm-space-3);
  border: 1px solid var(--nm-color-border);
  border-radius: var(--nm-radius-sm);
  background: var(--nm-color-surface);
  min-width: 200px;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--nm-space-2);
  margin-bottom: var(--nm-space-6);
}
.chip {
  font: inherit;
  cursor: pointer;
  padding: var(--nm-space-1) var(--nm-space-4);
  border-radius: 999px;
  border: 1px solid var(--nm-color-border);
  background: var(--nm-color-surface);
  color: var(--nm-color-text-muted);
  transition: all var(--nm-transition);
}
.chip[aria-pressed='true'] {
  background: var(--nm-color-primary);
  border-color: var(--nm-color-primary);
  color: var(--nm-color-primary-contrast);
}
.grid {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: var(--nm-space-4);
}
.skeleton {
  height: 290px;
  border-radius: var(--nm-radius-lg);
  background: linear-gradient(
    90deg,
    var(--nm-color-skeleton-base) 25%,
    var(--nm-color-skeleton-highlight) 50%,
    var(--nm-color-skeleton-base) 75%
  );
  background-size: 200% 100%;
  animation: shimmer 1.2s infinite;
}
@keyframes shimmer {
  to {
    background-position: -200% 0;
  }
}
.state {
  padding: var(--nm-space-8);
  text-align: center;
  color: var(--nm-color-text-muted);
}
.state--error {
  color: var(--nm-color-danger);
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
</style>
