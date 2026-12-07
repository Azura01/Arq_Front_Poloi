# ADR-004: Fronteras de dominio y propiedad de los datos

- Estado: Aceptado
- Fecha: 2026-11-22 · Decisores: Catálogo, Checkout, Clientes, Plataforma

## Contexto

Una frontera mal trazada se convierte en una dependencia permanente entre equipos (Ley de Conway).
Hubo tres casos ambiguos durante el diseño.

## Decisiones

1. **Carrito y Checkout forman un solo dominio.** Comparten la misma transacción y cambian juntos;
   separarlos exigiría comunicación sincrónica en cada paso del pago.
2. **El historial de pedidos pertenece a Cuenta.** Carrito solo anuncia el hecho `order:placed`;
   Cuenta lo registra. Así Clientes evoluciona la postventa (devoluciones, facturas) sin tocar el checkout.
3. **Los fragmentos del header pertenecen al dueño del dato.** El Shell es dueño del layout, pero el
   contador del carrito es un _widget_ de Carrito y el menú de usuario un _widget_ de Cuenta.
4. **Un único dueño por dato persistido.** Cada dominio usa su propio espacio de nombres en
   `localStorage` (`novamarket.cart.*`, `novamarket.session.*`, `novamarket.orders.*`) y nadie lee el de otro.
5. **Capa anticorrupción en Catálogo.** `Product` (modelo interno rico) se traduce a `ProductRef`
   (`id`, `name`, `price`) antes de publicarse.

## Consecuencias

- ✅ Cada dominio puede desplegarse, probarse y ejecutarse en modo aislado (`dev:standalone`).
- ⚠️ Datos duplicados por diseño (nombre y precio en la línea del carrito): es una instantánea del
  momento de la compra, no una referencia viva; es el comportamiento esperado en comercio electrónico.

## Cumplimiento

- Regla F1 (sin imports entre apps), CODEOWNERS por carpeta y pruebas de contrato por remoto.
- Mapa de contexto: [`docs/DOMAINS.md`](../DOMAINS.md).
