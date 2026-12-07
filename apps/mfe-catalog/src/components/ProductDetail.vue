<script setup lang="ts">
import { ref, toRef } from 'vue';
import { formatCurrency } from '@novamarket/contracts';
import { useProduct } from '../composables/useProducts';
import { useCart } from '../composables/useCart';

const props = defineProps<{ id: string }>();
const emit = defineEmits<{ back: [] }>();

const { product, loading } = useProduct(toRef(props, 'id'));
const { addToCart } = useCart();
const quantity = ref(1);
</script>

<template>
  <section class="detail">
    <button type="button" class="back" @click="emit('back')">← Volver al catálogo</button>

    <p v-if="loading" aria-busy="true">Cargando producto…</p>
    <p v-else-if="!product" role="alert">El producto no existe o fue retirado.</p>

    <article v-else class="layout" data-testid="product-detail">
      <div class="media" aria-hidden="true">{{ product.emoji }}</div>
      <div class="info">
        <span class="category">{{ product.category }}</span>
        <h1>{{ product.name }}</h1>
        <p class="rating">★ {{ product.rating.toFixed(1) }} · {{ product.stock }} disponibles</p>
        <p class="description">{{ product.description }}</p>
        <p class="price">{{ formatCurrency(product.price) }}</p>

        <div class="buy">
          <label>
            Cantidad
            <input v-model.number="quantity" type="number" min="1" :max="product.stock" />
          </label>
          <button
            type="button"
            class="add"
            :disabled="quantity < 1 || quantity > product.stock"
            @click="addToCart(product, quantity)"
          >
            Agregar al carrito
          </button>
        </div>
      </div>
    </article>
  </section>
</template>

<style scoped>
.back {
  font: inherit;
  cursor: pointer;
  background: none;
  border: none;
  color: var(--nm-color-primary);
  padding: 0;
  margin-bottom: var(--nm-space-6);
  font-weight: 600;
}
.layout {
  display: grid;
  grid-template-columns: minmax(240px, 1fr) 1.3fr;
  gap: var(--nm-space-8);
  background: var(--nm-color-surface);
  border: 1px solid var(--nm-color-border);
  border-radius: var(--nm-radius-lg);
  padding: var(--nm-space-8);
}
@media (max-width: 720px) {
  .layout {
    grid-template-columns: 1fr;
  }
}
.media {
  display: grid;
  place-items: center;
  font-size: 8rem;
  min-height: 280px;
  border-radius: var(--nm-radius-md);
  background: linear-gradient(135deg, var(--nm-color-surface-alt), var(--nm-color-primary-tint));
}
.category {
  color: var(--nm-color-primary);
  font-weight: 600;
}
h1 {
  margin: var(--nm-space-1) 0;
}
.rating {
  color: var(--nm-color-text-muted);
}
.description {
  font-size: var(--nm-font-size-lg);
}
.price {
  font-size: var(--nm-font-size-xl);
  font-weight: var(--nm-font-weight-bold);
}
.buy {
  display: flex;
  align-items: flex-end;
  gap: var(--nm-space-4);
}
.buy label {
  display: flex;
  flex-direction: column;
  font-size: var(--nm-font-size-sm);
  color: var(--nm-color-text-muted);
}
.buy input {
  font: inherit;
  width: 90px;
  padding: var(--nm-space-2);
  border: 1px solid var(--nm-color-border);
  border-radius: var(--nm-radius-sm);
}
.add {
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  border: none;
  border-radius: var(--nm-radius-sm);
  padding: var(--nm-space-3) var(--nm-space-6);
  background: var(--nm-color-primary);
  color: var(--nm-color-primary-contrast);
}
.add:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
