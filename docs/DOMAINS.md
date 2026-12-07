# Dominios funcionales y mapa de contexto

## Método

1. **Inventario de capacidades de negocio** de la tienda y de su ritmo de cambio esperado.
2. **Agrupación por cohesión:** lo que cambia junto y comparte datos vive junto.
3. **Validación con principios de desacoplamiento:** división vertical (no por capas técnicas), un
   único dueño por dato, comunicación solo por contratos públicos asíncronos.
4. **Prueba de autonomía:** cada dominio debe poder construirse, probarse, ejecutarse
   (`dev:standalone`) y desplegarse sin los demás.

## Dominios (bounded contexts)

| Dominio                     | Capacidad de negocio                                            | Datos propios              | Ritmo de cambio                     | Equipo · stack        |
| --------------------------- | --------------------------------------------------------------- | -------------------------- | ----------------------------------- | --------------------- |
| Catálogo                    | Descubrir productos: listado, búsqueda, filtros, detalle        | Producto, categoría, stock | Alto (campañas, merchandising, SEO) | Catálogo · Vue 3      |
| Carrito y Checkout          | Intención de compra: líneas, totales, envío, confirmación       | Carrito, pedido en curso   | Medio (pagos, reglas de envío)      | Checkout · Svelte 5   |
| Cuenta                      | Identidad y postventa: sesión, perfil, historial                | Usuario, sesión, pedidos   | Bajo–medio (seguridad, postventa)   | Clientes · Lit 3      |
| App Shell _(no es dominio)_ | Layout, ruteo de primer nivel, carga de remotos, notificaciones | Ninguno de negocio         | Bajo                                | Plataforma · React 19 |

## Mapa de contexto (relaciones DDD)

| Relación             | Upstream → Downstream   | Patrón DDD                                                       | Contrato                       |
| -------------------- | ----------------------- | ---------------------------------------------------------------- | ------------------------------ |
| Agregar al carrito   | Catálogo → Carrito      | _Published Language_ + _Anticorruption Layer_ en Catálogo        | `cart:add-item` (`ProductRef`) |
| Sesión del comprador | Cuenta → Carrito, Shell | _Open Host Service_ (evento retenido); consumidores _Conformist_ | `auth:changed`                 |
| Pedido confirmado    | Carrito → Cuenta        | _Customer/Supplier_ (Cuenta pidió el hecho)                      | `order:placed`                 |
| Resumen del carrito  | Carrito → Shell         | _Open Host Service_ (evento retenido)                            | `cart:updated`                 |
| Navegación y avisos  | Cualquiera → Shell      | Servicio de plataforma                                           | `nav:navigate`, `ui:notify`    |

## Evolución prevista (24 meses)

| Capacidad futura          | Ubicación propuesta                                      | Motivo                                                    |
| ------------------------- | -------------------------------------------------------- | --------------------------------------------------------- |
| Promociones               | Dentro de Catálogo (precio mostrado) + regla en Checkout | Se muestran al descubrir y se aplican al pagar            |
| Pagos                     | Dentro de Carrito y Checkout                             | Misma transacción; separarlo crearía llamadas sincrónicas |
| Marketplace de vendedores | **Nuevo dominio** (portal del vendedor)                  | Otro usuario, otros datos, otro ritmo de cambio           |
| Fidelización (puntos)     | **Nuevo dominio**; consume `order:placed`                | Reacciona a hechos de compra sin acoplarse al checkout    |

Las capacidades nuevas se integran **sin modificar a los dominios existentes**: solo se suscriben a
eventos públicos ya disponibles, que es la prueba práctica de que las fronteras están bien trazadas.
