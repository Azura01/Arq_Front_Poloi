<script lang="ts">
  import { formatCurrency, type MountProps } from '@novamarket/contracts';
  import { FREE_SHIPPING_FROM } from '../domain/cart';
  import { bus, getCartStore } from '../services';

  let { navigate }: MountProps = $props();
  const cart = getCartStore();

  const lines = $derived($cart.state.lines);
  const totals = $derived($cart.totals);
  const user = $derived($cart.user);
  const missingForFreeShipping = $derived(Math.max(0, FREE_SHIPPING_FROM - totals.subtotal));

  function checkout() {
    const result = cart.checkout();
    if (result.ok) {
      bus.publish('ui:notify', {
        level: 'success',
        message: `Pedido ${result.order.id} confirmado 🎉`,
      });
      navigate('/cuenta/pedidos');
    } else if (result.reason === 'unauthenticated') {
      bus.publish('ui:notify', {
        level: 'info',
        message: 'Inicia sesión para finalizar tu compra',
      });
      navigate('/cuenta');
    }
  }
</script>

<section class="nm-cart" aria-labelledby="cart-title">
  <h1 id="cart-title">Tu carrito</h1>

  {#if lines.length === 0}
    <div class="empty" data-testid="cart-empty">
      <p class="emoji" aria-hidden="true">🛒</p>
      <p>Tu carrito está vacío.</p>
      <button type="button" class="btn" onclick={() => navigate('/catalogo')}
        >Explorar el catálogo</button
      >
    </div>
  {:else}
    <div class="layout">
      <ul class="lines" aria-label="Productos en el carrito">
        {#each lines as line (line.productId)}
          <li class="line" data-testid={`cart-line-${line.productId}`}>
            <div class="info">
              <strong>{line.name}</strong>
              <span class="muted">{formatCurrency(line.unitPrice)} c/u</span>
            </div>
            <div class="qty" role="group" aria-label={`Cantidad de ${line.name}`}>
              <button
                type="button"
                aria-label="Disminuir"
                onclick={() => cart.setQuantity(line.productId, line.quantity - 1)}>−</button
              >
              <output aria-live="polite">{line.quantity}</output>
              <button
                type="button"
                aria-label="Aumentar"
                onclick={() => cart.setQuantity(line.productId, line.quantity + 1)}>+</button
              >
            </div>
            <strong class="subtotal">{formatCurrency(line.unitPrice * line.quantity)}</strong>
            <button
              type="button"
              class="remove"
              aria-label={`Eliminar ${line.name}`}
              onclick={() => cart.remove(line.productId)}>✕</button
            >
          </li>
        {/each}
      </ul>

      <aside class="summary" aria-label="Resumen del pedido">
        <h2>Resumen</h2>
        <dl>
          <dt>Productos ({totals.itemCount})</dt>
          <dd>{formatCurrency(totals.subtotal)}</dd>
          <dt>Envío</dt>
          <dd>{totals.shipping === 0 ? 'Gratis' : formatCurrency(totals.shipping)}</dd>
          <dt class="total">Total</dt>
          <dd class="total" data-testid="cart-total">{formatCurrency(totals.total)}</dd>
        </dl>
        {#if missingForFreeShipping > 0}
          <p class="hint">
            Agrega {formatCurrency(missingForFreeShipping)} más y el envío es gratis.
          </p>
        {/if}
        <button type="button" class="btn btn--block" data-testid="checkout" onclick={checkout}>
          {user ? 'Confirmar pedido' : 'Iniciar sesión para pagar'}
        </button>
        {#if user}
          <p class="muted small">Comprando como <strong>{user.name}</strong></p>
        {/if}
        <button type="button" class="link" onclick={() => cart.clear()}>Vaciar carrito</button>
      </aside>
    </div>
  {/if}
</section>

<style>
  .nm-cart {
    font-family: var(--nm-font-family);
    color: var(--nm-color-text);
  }
  h1 {
    margin-top: 0;
    font-size: var(--nm-font-size-xl);
  }
  .layout {
    display: grid;
    grid-template-columns: 1fr 320px;
    gap: var(--nm-space-6);
    align-items: start;
  }
  @media (max-width: 820px) {
    .layout {
      grid-template-columns: 1fr;
    }
  }
  .lines {
    list-style: none;
    margin: 0;
    padding: 0;
    background: var(--nm-color-surface);
    border: 1px solid var(--nm-color-border);
    border-radius: var(--nm-radius-lg);
  }
  .line {
    display: grid;
    grid-template-columns: 1fr auto 120px auto;
    align-items: center;
    gap: var(--nm-space-4);
    padding: var(--nm-space-4);
    border-bottom: 1px solid var(--nm-color-border);
  }
  .line:last-child {
    border-bottom: none;
  }
  .info {
    display: flex;
    flex-direction: column;
  }
  .muted {
    color: var(--nm-color-text-muted);
    font-size: var(--nm-font-size-sm);
  }
  .qty {
    display: inline-flex;
    align-items: center;
    border: 1px solid var(--nm-color-border);
    border-radius: var(--nm-radius-sm);
  }
  .qty button {
    font: inherit;
    width: 2rem;
    height: 2rem;
    border: none;
    background: none;
    cursor: pointer;
  }
  .qty output {
    min-width: 2rem;
    text-align: center;
  }
  .subtotal {
    text-align: right;
  }
  .remove {
    border: none;
    background: none;
    cursor: pointer;
    color: var(--nm-color-text-muted);
    font-size: 1rem;
  }
  .remove:hover {
    color: var(--nm-color-danger);
  }
  .summary {
    background: var(--nm-color-surface);
    border: 1px solid var(--nm-color-border);
    border-radius: var(--nm-radius-lg);
    padding: var(--nm-space-6);
    position: sticky;
    top: 5rem;
  }
  .summary h2 {
    margin-top: 0;
    font-size: var(--nm-font-size-lg);
  }
  dl {
    display: grid;
    grid-template-columns: 1fr auto;
    row-gap: var(--nm-space-2);
    column-gap: 0;
    margin: 0 0 var(--nm-space-4);
  }
  dd {
    margin: 0;
    text-align: right;
  }
  .total {
    font-weight: var(--nm-font-weight-bold);
    font-size: var(--nm-font-size-lg);
    border-top: 1px solid var(--nm-color-border);
    padding-top: var(--nm-space-2);
  }
  .hint {
    background: var(--nm-color-warning-surface);
    color: var(--nm-color-warning-text);
    padding: var(--nm-space-2) var(--nm-space-3);
    border-radius: var(--nm-radius-sm);
    font-size: var(--nm-font-size-sm);
  }
  .btn {
    font: inherit;
    font-weight: 600;
    cursor: pointer;
    border: none;
    border-radius: var(--nm-radius-sm);
    padding: var(--nm-space-3) var(--nm-space-6);
    background: var(--nm-color-primary);
    color: var(--nm-color-primary-contrast);
  }
  .btn:hover {
    background: var(--nm-color-primary-hover);
  }
  .btn--block {
    width: 100%;
  }
  .small {
    text-align: center;
  }
  .link {
    display: block;
    margin: var(--nm-space-3) auto 0;
    font: inherit;
    font-size: var(--nm-font-size-sm);
    background: none;
    border: none;
    color: var(--nm-color-text-muted);
    text-decoration: underline;
    cursor: pointer;
  }
  .empty {
    text-align: center;
    padding: var(--nm-space-8);
    background: var(--nm-color-surface);
    border: 1px dashed var(--nm-color-border);
    border-radius: var(--nm-radius-lg);
  }
  .emoji {
    font-size: 3rem;
    margin: 0;
  }
</style>
