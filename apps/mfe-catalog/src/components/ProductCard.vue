<script setup lang="ts">
import { formatCurrency } from '@novamarket/contracts';
import type { Product } from '../domain/product';
import { useCart } from '../composables/useCart';

defineProps<{ product: Product }>();
const emit = defineEmits<{ open: [] }>();
const { addToCart } = useCart();
</script>

<template>
  <article class="card" :data-testid="`product-${product.id}`">
    <button
      type="button"
      class="media"
      :aria-label="`Ver detalle de ${product.name}`"
      @click="emit('open')"
    >
      <span aria-hidden="true">{{ product.emoji }}</span>
    </button>
    <div class="body">
      <span class="category">{{ product.category }}</span>
      <h2 class="name">
        <a href="#" @click.prevent="emit('open')">{{ product.name }}</a>
      </h2>
      <p class="rating" :aria-label="`Calificación ${product.rating} de 5`">
        ★ {{ product.rating.toFixed(1) }}
      </p>
      <div class="card-actions">
        <strong class="price">{{ formatCurrency(product.price) }}</strong>
        <button type="button" class="add" @click="addToCart(product)">Agregar</button>
      </div>
    </div>
  </article>
</template>

<style scoped>
.card {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--nm-color-surface);
  border: 1px solid var(--nm-color-border);
  border-radius: var(--nm-radius-lg);
  overflow: hidden;
  transition:
    box-shadow var(--nm-transition),
    transform var(--nm-transition);
}
.card:hover {
  box-shadow: var(--nm-shadow-md);
  transform: translateY(-2px);
}
.media {
  all: unset;
  cursor: pointer;
  display: grid;
  place-items: center;
  height: 140px;
  font-size: 4rem;
  background: linear-gradient(135deg, var(--nm-color-surface-alt), var(--nm-color-primary-tint));
}
.media:focus-visible {
  outline: 3px solid var(--nm-color-focus);
  outline-offset: -3px;
}
.body {
  display: flex;
  flex-direction: column;
  flex: 1;
  padding: var(--nm-space-4);
  gap: var(--nm-space-1);
}
.category {
  font-size: var(--nm-font-size-sm);
  color: var(--nm-color-primary);
  font-weight: 600;
}
.name {
  margin: 0;
  font-size: var(--nm-font-size-md);
  line-height: 1.3;
}
.name a {
  color: inherit;
  text-decoration: none;
}
.name a:hover {
  text-decoration: underline;
}
.rating {
  margin: 0;
  color: var(--nm-color-accent);
  font-size: var(--nm-font-size-sm);
}
.card-actions {
  margin-top: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: var(--nm-space-3);
}
.price {
  font-size: var(--nm-font-size-lg);
}
.add {
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  border: none;
  border-radius: var(--nm-radius-sm);
  padding: var(--nm-space-2) var(--nm-space-4);
  background: var(--nm-color-primary);
  color: var(--nm-color-primary-contrast);
}
.add:hover {
  background: var(--nm-color-primary-hover);
}
</style>
