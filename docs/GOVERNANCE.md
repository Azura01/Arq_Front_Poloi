# Gobernanza de la plataforma de microfrontends

> La autonomía sin reglas termina en fragmentación; las reglas sin automatización terminan ignoradas.
> Por eso cada regla de este documento indica **cómo se verifica**.

## 1. Modelo de equipos y propiedad

| Pieza                    | Equipo dueño (CODEOWNERS) | Tipo de equipo (Team Topologies)               |
| ------------------------ | ------------------------- | ---------------------------------------------- |
| `apps/mfe-catalog`       | `@novamarket/catalogo`    | _Stream-aligned_                               |
| `apps/mfe-cart`          | `@novamarket/checkout`    | _Stream-aligned_                               |
| `apps/mfe-account`       | `@novamarket/clientes`    | _Stream-aligned_                               |
| `apps/shell`, `packages` | `@novamarket/plataforma`  | _Platform_ (habilita, no decide por los demás) |
| `.github/`               | `@novamarket/plataforma`  | Pipelines y reglas comunes                     |

Cada PR requiere la aprobación del dueño de las carpetas que toca ([`.github/CODEOWNERS`](../.github/CODEOWNERS)).

### Matriz de decisiones (RACI resumida)

| Decisión                                  | Responsable         | Aprueba                   | Consultados        |
| ----------------------------------------- | ------------------- | ------------------------- | ------------------ |
| Cambio interno de un dominio (UI, lógica) | Equipo del dominio  | Equipo del dominio        | —                  |
| Nuevo evento o campo opcional (_minor_)   | Equipo emisor       | Plataforma                | Consumidores       |
| Cambio incompatible de contrato (_major_) | Equipo emisor       | Plataforma + consumidores | Todos (ADR)        |
| Nuevo framework o dependencia transversal | Equipo solicitante  | Plataforma (ADR)          | Todos              |
| Nuevo token de diseño                     | Diseño / Plataforma | Plataforma                | Equipos de dominio |

## 2. Reglas y su verificación automática

| #   | Regla                                                                                                                                                                                    | Verificación                                                         |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| R1  | **Fronteras:** prohibido importar código de otra app; solo se comparten `contracts` y `design-tokens`.                                                                                   | `npm run fitness` (F1), en CI global y en el pipeline de cada remoto |
| R2  | **Contratos:** todo remoto cumple `RemoteModule`; `unmount` idempotente; widgets comprometidos.                                                                                          | Prueba de contrato por remoto + validación en runtime del Shell      |
| R3  | **Comunicación:** solo eventos de [`CONTRACTS.md`](CONTRACTS.md); el dueño de un comando confirma su resultado.                                                                          | Tipos compartidos (`EventMap`) + pruebas del bus + E2E               |
| R4  | **Consistencia visual:** colores, tipografía y espaciado solo desde `--nm-*`.                                                                                                            | `npm run fitness` (F2): 0 colores literales fuera de tokens          |
| R5  | **Encapsulamiento de CSS:** Vue `scoped`, Svelte por componente, Lit Shadow DOM; clases del Shell con prefijo `shell-`. Prohibidos los selectores globales de elementos fuera del Shell. | Revisión por CODEOWNERS + E2E visual del flujo                       |
| R6  | **Rendimiento:** `remoteEntry.js` ≤ 50 kB gzip por remoto; Shell ≤ 100 kB.                                                                                                               | `npm run fitness:budget` (F3) y paso de presupuesto por remoto       |
| R7  | **Calidad:** TypeScript estricto, ESLint + Prettier, pruebas verdes.                                                                                                                     | `npm run verify` (CI, bloquea el merge)                              |
| R8  | **Resiliencia:** ningún remoto puede tumbar la página: Error Boundary, timeout y reintento.                                                                                              | E2E "resiliencia" (simula la caída del remoto Carrito)               |
| R9  | **Accesibilidad:** HTML semántico, roles ARIA, foco visible, `prefers-reduced-motion`.                                                                                                   | Pruebas E2E por rol (`getByRole`) + revisión                         |

## 3. Versionado y evolución de contratos

- `CONTRACT_VERSION` (SemVer) viaja en cada _envelope_ y se muestra en `/estado`.
- **Minor:** agregar un evento o un campo opcional. Los consumidores existentes no cambian.
- **Major:** renombrar/eliminar/cambiar tipo. Requiere ADR, período de convivencia (el emisor publica
  ambas versiones) y fecha de retiro acordada con los consumidores.
- Cada remoto declara su propia `version` (SemVer), independiente de la de los demás.

## 4. Ciclo de despliegue independiente

1. PR en la carpeta del dominio → se ejecuta **solo** su pipeline (`remote-<dominio>.yml`) más el CI global.
2. El pipeline reutilizable aplica los mismos _quality gates_ a todos: typecheck, fitness, pruebas
   (incluida la de contrato), build y presupuesto.
3. Se publica un **artefacto inmutable** por commit (`<dominio>-<sha>`).
4. **Promoción:** se actualiza la URL del dominio en el `mfe-manifest.json` del ambiente
   (local → github-pages/staging → producción). El Shell no se recompila.
5. **Rollback:** se vuelve a apuntar el manifiesto a la URL del artefacto anterior (minutos, sin build).
6. Encabezados: `remoteEntry.js` con `Cache-Control: no-cache` (siempre la versión vigente); CORS habilitado.

## 5. Observabilidad y respuesta a incidentes

- **`/estado`:** ambiente, versión de contratos y, por remoto: dominio, equipo, framework, versión,
  estado (`loading/ready/error`) y tiempo de carga.
- Errores registrados con prefijo de dominio (`[shell]`, `[catalog]`, `[event-bus]`) para enrutar la
  alerta al equipo dueño.
- Indicadores objetivo (ver documento, Tabla 2): despliegue diario por equipo, MTTR < 1 hora,
  0 incidentes por contrato.

## 6. Incorporar un nuevo microfrontend (checklist)

- [ ] ADR que justifique el dominio (capacidad de negocio, dueño, datos propios, ritmo de cambio).
- [ ] Carpeta `apps/mfe-<dominio>` con `domain/`, `components/`, `services.ts`, `remoteEntry.ts`, `standalone.ts`.
- [ ] `remoteEntry.contract.test.ts` usando `@novamarket/contracts/testing`.
- [ ] Eventos nuevos agregados a `EventMap` y a `CONTRACTS.md` (versión _minor_).
- [ ] Entrada en `CODEOWNERS`, workflow `remote-<dominio>.yml` y presupuesto en `scripts/fitness.mjs`.
- [ ] Entrada en el `mfe-manifest.json` de cada ambiente y ruta de primer nivel en el Shell.
