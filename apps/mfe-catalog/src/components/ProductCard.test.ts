import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { __resetRetainedEvents, createEventBus } from '@novamarket/contracts';
import ProductCard from './ProductCard.vue';
import { PRODUCTS } from '../data/products.data';

describe('ProductCard', () => {
  afterEach(() => __resetRetainedEvents());

  it('publica cart:add-item con el contrato público (sin filtrar el modelo interno)', async () => {
    const handler = vi.fn();
    const off = createEventBus('test').subscribe('cart:add-item', handler);
    const product = PRODUCTS[0]!;

    const wrapper = mount(ProductCard, { props: { product } });
    await wrapper.get('button.add').trigger('click');

    expect(handler).toHaveBeenCalledWith(
      { product: { id: product.id, name: product.name, price: product.price }, quantity: 1 },
      expect.objectContaining({ source: 'catalog' }),
    );
    off();
  });

  it('emite "open" al hacer clic en la imagen', async () => {
    const wrapper = mount(ProductCard, { props: { product: PRODUCTS[1]! } });
    await wrapper.get('button.media').trigger('click');
    expect(wrapper.emitted('open')).toHaveLength(1);
  });
});
