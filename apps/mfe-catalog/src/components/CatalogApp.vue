<script setup lang="ts">
import { computed } from 'vue';
import { relativePath } from '@novamarket/contracts';
import ProductList from './ProductList.vue';
import ProductDetail from './ProductDetail.vue';

const props = defineProps<{
  basePath: string;
  pathname: string;
  navigate: (to: string) => void;
}>();

/** Enrutador interno mínimo: el Shell entrega la ruta, el Catálogo resuelve su vista. */
const route = computed(() => {
  const sub = relativePath(props.basePath, props.pathname);
  const match = sub.match(/^\/([\w-]+)\/?$/);
  return match ? { view: 'detail' as const, id: match[1]! } : { view: 'list' as const };
});

const go = (path: string) => props.navigate(`${props.basePath}${path}`);
</script>

<template>
  <div class="nm-catalog">
    <ProductDetail v-if="route.view === 'detail'" :id="route.id" @back="go('')" />
    <ProductList v-else @open="(id: string) => go(`/${id}`)" />
  </div>
</template>

<style scoped>
.nm-catalog {
  font-family: var(--nm-font-family);
  color: var(--nm-color-text);
}
</style>
