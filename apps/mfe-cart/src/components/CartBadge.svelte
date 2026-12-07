<script lang="ts">
  import { formatCurrency, type MountProps } from '@novamarket/contracts';
  import { getCartStore } from '../services';

  let { basePath, navigate }: MountProps = $props();
  const cart = getCartStore();
  const count = $derived($cart.totals.itemCount);
</script>

<button
  type="button"
  class="badge"
  data-testid="cart-badge"
  aria-label={`Carrito: ${count} productos, ${formatCurrency($cart.totals.total)}`}
  onclick={() => navigate(basePath)}
>
  <span aria-hidden="true">🛒</span>
  {#key count}
    <span class="count" class:empty={count === 0}>{count}</span>
  {/key}
</button>

<style>
  .badge {
    font: inherit;
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    cursor: pointer;
    border: 1px solid var(--nm-color-border);
    background: var(--nm-color-surface);
    border-radius: 999px;
    padding: 0.3rem 0.8rem;
    font-size: 1.1rem;
  }
  .badge:hover {
    background: var(--nm-color-surface-alt);
  }
  .count {
    min-width: 1.4rem;
    text-align: center;
    font-size: var(--nm-font-size-sm);
    font-weight: 700;
    border-radius: 999px;
    background: var(--nm-color-accent);
    color: var(--nm-color-on-accent);
    animation: pop 250ms ease;
  }
  .count.empty {
    background: var(--nm-color-border);
    color: var(--nm-color-text-muted);
  }
  @keyframes pop {
    50% {
      transform: scale(1.35);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .count {
      animation: none;
    }
  }
</style>
