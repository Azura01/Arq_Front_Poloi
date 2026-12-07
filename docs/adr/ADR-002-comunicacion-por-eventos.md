# ADR-002: Comunicar los dominios mediante eventos tipados y versionados

- Estado: Aceptado
- Fecha: 2026-11-21 · Decisores: Plataforma, Catálogo, Checkout, Clientes

## Contexto

Los dominios necesitan colaborar (agregar al carrito, conocer la sesión, registrar pedidos) sin
reintroducir el acoplamiento del monolito. Corren en frameworks distintos y cada uno empaqueta sus
propias dependencias, por lo que no pueden compartir una instancia en memoria (store global).

## Opciones

1. **Store global compartido** (Redux/Pinia expuesto por el Shell): rápido, pero acopla todos los
   dominios a un modelo de estado y a un framework. Rechazada.
2. **Props/callbacks desde el Shell:** el Shell se vuelve un orquestador que conoce reglas de negocio
   de todos los dominios. Rechazada.
3. **Llamadas directas** (un MFE importa funciones de otro): acoplamiento de compilación y despliegue.
   Rechazada (y bloqueada por la regla F1).
4. **Eventos del navegador (`CustomEvent`) con contrato tipado**: estándar, agnóstico de framework. Elegida.

## Decisión

- Bus Pub/Sub sobre `window` (`packages/contracts/src/event-bus.ts`), nombres `<dominio>:<acción>`.
- Se distinguen **comandos** (imperativo: `cart:add-item`, `nav:navigate`, `ui:notify`) de **eventos**
  (hechos: `order:placed`) y de **eventos de estado retenidos** (`cart:updated`, `auth:changed`), cuyo
  último valor se entrega a suscriptores tardíos.
- Cada mensaje viaja en un _envelope_ con `source`, `version` y `timestamp`.
- **El dueño de un comando confirma su resultado**: Carrito publica `ui:notify` al procesar
  `cart:add-item`; el emisor (Catálogo) no asume el éxito.
- Evolución con SemVer (`CONTRACT_VERSION`): agregar = _minor_; romper = _major_ + convivencia.

## Consecuencias

- ✅ Ningún dominio conoce a otro; solo conoce el contrato.
- ✅ Errores de un suscriptor aislados (try/catch por manejador).
- ⚠️ Los comandos son _fire-and-forget_: si el dominio receptor no está cargado, el comando se pierde.
  Mitigación: confirmación por el dueño (no hay falsos positivos) y widgets del dueño siempre montados.
- ⚠️ Sin compilador entre dominios: la red de seguridad son los tipos compartidos, la validación en
  runtime y las pruebas E2E.

## Cumplimiento

- Tipos de `EventMap` compartidos; pruebas del bus (`event-bus.test.ts`).
- Regla F1 (`scripts/fitness.mjs`): ningún import entre aplicaciones.
- Catálogo de contratos: [`docs/CONTRACTS.md`](../CONTRACTS.md).
