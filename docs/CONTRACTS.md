# Contratos entre microfrontends

Fuente de verdad: [`packages/contracts`](../packages/contracts/src). Versión actual: **1.0.0**.

## 1. Ciclo de vida (`RemoteModule`)

Todo `remoteEntry.js` exporta por defecto:

| Campo     | Tipo                        | Descripción                                   |
| --------- | --------------------------- | --------------------------------------------- |
| `name`    | `string`                    | Dominio dueño (`catalog`, `cart`, `account`). |
| `version` | `string`                    | SemVer del MFE. Se muestra en `/estado`.      |
| `mount`   | `(el, props) => MountedApp` | Monta la app de página completa.              |
| `widgets` | `Record<string, MountFn>`   | Fragmentos que el Shell puede incrustar.      |

`MountProps`: `{ basePath, pathname, navigate(to) }`.
`MountedApp`: `{ update(props), unmount() }`. `unmount` debe ser idempotente y liberar suscripciones.

El Shell valida el módulo con `isRemoteModule()` antes de montarlo; si no cumple, muestra el
fallback del dominio y no afecta al resto.

## 2. Eventos

Formato del envelope:

```json
{
  "type": "cart:add-item",
  "payload": {},
  "source": "catalog",
  "version": "1.0.0",
  "timestamp": 1765000000000
}
```

| Evento          | Tipo    | Payload                                               | Retenido |
| --------------- | ------- | ----------------------------------------------------- | -------- |
| `cart:add-item` | Comando | `{ product: { id, name, price }, quantity }`          | No       |
| `cart:updated`  | Evento  | `{ itemCount, total }`                                | **Sí**   |
| `auth:changed`  | Evento  | `{ user: { id, name, email } \| null }`               | **Sí**   |
| `order:placed`  | Evento  | `{ order: { id, userId, lines[], total, placedAt } }` | No       |
| `nav:navigate`  | Comando | `{ path }`                                            | No       |
| `ui:notify`     | Comando | `{ level: 'info' \| 'success' \| 'error', message }`  | No       |

## 3. Reglas de evolución

- **Agregar** un campo opcional o un evento nuevo → versión _minor_.
- **Renombrar/eliminar** un campo o cambiar su tipo → versión _major_ + período de convivencia
  en el que el emisor publica ambas versiones del evento.
- Ningún MFE puede leer el estado interno de otro (ni su `localStorage`): solo eventos públicos.
- Los nombres siguen `<dominio>:<acción>`; los comandos en imperativo, los eventos en pasado/estado.
- **El dueño de un comando confirma su resultado** (p. ej. Carrito publica `ui:notify` al procesar
  `cart:add-item`); el emisor nunca asume el éxito.

## 4. Verificación

- Tipos compartidos: `EventMap` y `RemoteModule` en `packages/contracts`.
- Validación en runtime del Shell (`isRemoteModule`) antes de montar cualquier remoto.
- Kit de pruebas de contrato `@novamarket/contracts/testing` (`verifyRemoteContract`): cada remoto lo
  ejecuta en su pipeline y comprueba forma, SemVer, widgets comprometidos, que `mount` no escribe fuera
  de su contenedor y que `unmount` es idempotente y no deja residuos.
