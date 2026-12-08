# 🛍️ NovaMarket · Arquitectura de microfrontends

Prototipo funcional de la **Entrega 3 — Evolución arquitectónica del Front-End hacia microfrontends**
(Módulo Arquitectura Front-End, Unidad 4).

[![CI](https://github.com/Azura01/Arq_Front_Poloi/actions/workflows/ci.yml/badge.svg)](https://github.com/Azura01/Arq_Front_Poloi/actions/workflows/ci.yml)
[![Demo](https://github.com/Azura01/Arq_Front_Poloi/actions/workflows/pages.yml/badge.svg)](https://azura01.github.io/Arq_Front_Poloi/)

**▶ Demo en línea:** <https://azura01.github.io/Arq_Front_Poloi/> (ambiente `github-pages`, sin instalar nada)

**🎬 Video de demostración:** <https://youtu.be/3WA8OvZS6tU>

NovaMarket es una tienda en línea cuyo front-end monolítico se divide en **tres dominios de negocio
independientes** más un **App Shell**. Cada uno usa un stack distinto, se compila y se despliega por
separado, y se integra **en el navegador, en tiempo de ejecución**, mediante un contrato común.

| Pieza                    | Dominio de negocio                                                   | Equipo dueño        | Stack                         | Puerto local |
| ------------------------ | -------------------------------------------------------------------- | ------------------- | ----------------------------- | ------------ |
| `apps/shell`             | Layout, enrutamiento global, composición y resiliencia               | Plataforma          | **React 19** + React Router 7 | 5173         |
| `apps/mfe-catalog`       | Descubrimiento de productos (listado, búsqueda, filtros, detalle)    | Catálogo            | **Vue 3** (Composition API)   | 5174         |
| `apps/mfe-cart`          | Compra y checkout (carrito, totales, pedido) + widget _badge_        | Checkout            | **Svelte 5** (runes)          | 5175         |
| `apps/mfe-account`       | Identidad y postventa (login, perfil, historial) + widget _userMenu_ | Clientes            | **Lit 3** (Web Components)    | 5176         |
| `packages/contracts`     | Contratos públicos: eventos tipados, bus, ciclo de vida              | Plataforma          | TypeScript sin dependencias   | —            |
| `packages/design-tokens` | Tokens visuales compartidos (CSS custom properties)                  | Plataforma / Diseño | CSS                           | —            |

---

## 🚀 Puesta en marcha

Requisitos: **Node.js ≥ 20.19** (recomendado 22, ver `.nvmrc`).

```bash
npm install          # instala todo el monorepo (npm workspaces)
npm run build        # compila los 4 despliegues
npm start            # sirve los 4 artefactos de producción → http://localhost:5173
```

Modo desarrollo (los remotos se recompilan al guardar y el Shell tiene HMR):

```bash
npm run dev          # → http://localhost:5173
```

Modo aislado de un solo microfrontend (el equipo trabaja sin depender del resto):

```bash
npm run dev:standalone -w @novamarket/mfe-catalog   # → http://localhost:5174
npm run dev:standalone -w @novamarket/mfe-cart      # → http://localhost:5175
npm run dev:standalone -w @novamarket/mfe-account   # → http://localhost:5176
```

> **Usuario de prueba:** cualquier correo válido y una contraseña de 6+ caracteres
> (por ejemplo `demo@novamarket.co` / `demo123`).

### Calidad

```bash
npm run lint         # ESLint + Prettier
npm run typecheck    # tsc, vue-tsc y svelte-check (modo estricto)
npm run fitness      # funciones de aptitud: fronteras entre apps y colores solo desde tokens
npm test             # 65 pruebas unitarias, de componentes y de contrato (Vitest)
npm run e2e          # 5 pruebas end-to-end en Firefox sobre los 4 despliegues
npm run verify       # lint + fitness + typecheck + test + build + presupuesto de tamaño
```

> Para el E2E, la primera vez ejecuta `npx playwright install firefox`. Playwright usa su propia versión de
> prueba de Firefox; no modifica el Firefox que ya tengas instalado.

---

## 🧭 Arquitectura

```mermaid
flowchart TB
  subgraph Browser["Navegador"]
    Shell["App Shell · React 19<br/>router global · RemoteLoader · ErrorBoundary · Toaster"]
    Bus(("Event Bus<br/>CustomEvent sobre window"))
    Cat["MFE Catálogo · Vue 3"]
    Cart["MFE Carrito · Svelte 5<br/>+ widget badge"]
    Acc["MFE Cuenta · Lit 3<br/>+ widget userMenu"]
  end
  Manifest[["mfe-manifest.json<br/>(config por ambiente)"]]
  CDN1[("CDN / servidor<br/>catalog/remoteEntry.js")]
  CDN2[("CDN / servidor<br/>cart/remoteEntry.js")]
  CDN3[("CDN / servidor<br/>account/remoteEntry.js")]

  Shell -- 1. fetch --> Manifest
  Shell -- "2. import() dinámico" --> CDN1 & CDN2 & CDN3
  CDN1 -.-> Cat
  CDN2 -.-> Cart
  CDN3 -.-> Acc
  Shell -- "3. mount / update / unmount" --> Cat & Cart & Acc
  Cat <--> Bus
  Cart <--> Bus
  Acc <--> Bus
  Shell <--> Bus
```

|                           Mapa de contexto                            |                                    Integración                                    |                           Secuencia de compra                            |
| :-------------------------------------------------------------------: | :-------------------------------------------------------------------------------: | :----------------------------------------------------------------------: |
| [![Dominios](docs/img/fig1-dominios.png)](docs/img/fig1-dominios.svg) | [![Arquitectura](docs/img/fig2-arquitectura.png)](docs/img/fig2-arquitectura.svg) | [![Secuencia](docs/img/fig3-secuencia.png)](docs/img/fig3-secuencia.svg) |

### Integración: del lado del cliente, en tiempo de ejecución

1. El Shell descarga `mfe-manifest.json`, donde cada ambiente declara la URL de cada remoto.
   **Cambiar de versión un MFE no requiere recompilar el Shell.**
2. Importa el `remoteEntry.js` de cada remoto con `import()` (ES Modules nativos), con caché,
   _timeout_, reintento y validación del contrato en runtime.
3. Monta el MFE con un **contrato agnóstico de framework**:

```ts
interface RemoteModule {
  name: string;
  version: string;
  mount(
    container: HTMLElement,
    props: MountProps,
  ): { update(p: MountProps): void; unmount(): void };
  widgets?: Record<string, MountFn>; // fragmentos incrustables (badge, userMenu)
}
```

Cada MFE implementa un **Adapter** que traduce ese contrato a su framework
(`createApp` en Vue, `mount` en Svelte, `customElements` en Lit).

### Comunicación entre dominios (sin acoplamiento directo)

| Evento          | Tipo                | Publica    | Consume            |
| --------------- | ------------------- | ---------- | ------------------ |
| `cart:add-item` | Comando             | Catálogo   | Carrito            |
| `cart:updated`  | Evento **retenido** | Carrito    | Shell / badge      |
| `auth:changed`  | Evento **retenido** | Cuenta     | Carrito, Shell     |
| `order:placed`  | Evento              | Carrito    | Cuenta (historial) |
| `nav:navigate`  | Comando             | Cualquiera | Shell              |
| `ui:notify`     | Comando             | Cualquiera | Shell (Toaster)    |

> **El dueño de un comando confirma su resultado:** Carrito publica `ui:notify` cuando procesa
> `cart:add-item`. Si Carrito no está disponible, Catálogo no muestra un "agregado" falso
> (lo verifica una prueba E2E).

Los eventos **retenidos** guardan su último valor para que un MFE que se monta después
(p. ej. el badge) reciba el estado actual (patrón similar a un _BehaviorSubject_).
Ver [`docs/CONTRACTS.md`](docs/CONTRACTS.md).

### Patrones aplicados

| Patrón                                      | Dónde                                                                |
| ------------------------------------------- | -------------------------------------------------------------------- |
| App Shell / composición en cliente          | `apps/shell`                                                         |
| Adapter (contrato ↔ framework)              | `remoteEntry.ts` de cada MFE, `RemoteMount.tsx`                      |
| Publish/Subscribe + eventos retenidos       | `packages/contracts/src/event-bus.ts`                                |
| Bulkhead + Error Boundary + Retry + Timeout | `RemoteErrorBoundary.tsx`, `remote-loader.ts`                        |
| Repository                                  | `mfe-catalog/src/data/product-repository.ts`                         |
| Ports & Adapters (hexagonal)                | `CartStorage`, `KeyValueStore`                                       |
| Strategy                                    | `AuthProvider` / `MockAuthProvider`                                  |
| Observer / Store                            | `CartStore`, `AccountService`                                        |
| Reactive Controller                         | `mfe-account/src/components/account-controller.ts`                   |
| Anti-Corruption Layer                       | `mfe-catalog/src/composables/useCart.ts`                             |
| Singleton perezoso / Composition Root       | `services.ts` de cada MFE, `platform.ts`                             |
| Dependency Injection                        | `createRemoteLoader({ importer, fetcher })`, `provide/inject` en Vue |
| Contract testing (kit de Plataforma)        | `@novamarket/contracts/testing`, `remoteEntry.contract.test.ts`      |
| Architectural fitness functions             | `scripts/fitness.mjs` (fronteras, tokens, presupuesto)               |

---

## 📁 Estructura

```
novamarket-mfe/
├── apps/
│   ├── shell/            # React 19 · host
│   ├── mfe-catalog/      # Vue 3
│   ├── mfe-cart/         # Svelte 5
│   └── mfe-account/      # Lit 3
├── packages/
│   ├── contracts/        # eventos tipados, bus, ciclo de vida (+ pruebas)
│   └── design-tokens/    # tokens.css
├── e2e/                  # Playwright
├── scripts/              # fitness functions, ensamblado de GitHub Pages y capturas
├── docs/                 # dominios, contratos, gobernanza, ADRs, diagramas y capturas
└── .github/workflows/    # CI global + pipeline independiente por MFE + demo en Pages
```

Cada MFE sigue la misma organización interna: `domain/` (reglas de negocio puras),
`data/` o `store/` (estado y persistencia), `components/` (UI), `services.ts`
(composition root), `remoteEntry.ts` (contrato público) y `standalone.ts` (modo aislado).

---

## 🏛️ Gobernanza

Documentación de arquitectura:

| Documento                                  | Contenido                                                          |
| ------------------------------------------ | ------------------------------------------------------------------ |
| [`docs/DOMAINS.md`](docs/DOMAINS.md)       | Método de delimitación, dominios, mapa de contexto y evolución     |
| [`docs/CONTRACTS.md`](docs/CONTRACTS.md)   | Ciclo de vida, catálogo de eventos y reglas de evolución           |
| [`docs/GOVERNANCE.md`](docs/GOVERNANCE.md) | Propiedad, RACI, reglas con su verificación, despliegue y rollback |
| [`docs/adr/`](docs/adr)                    | ADR-001 a ADR-004                                                  |

Resumen:

- **Propiedad:** un equipo por dominio; el equipo Plataforma es dueño del Shell y los contratos.
- **Contratos versionados con SemVer** (`CONTRACT_VERSION`), validados en runtime por el Shell.
- **Comunicación solo por eventos públicos**; prohibido importar código de otro MFE.
- **Consistencia visual** con `design-tokens`; CSS encapsulado (scoped, Shadow DOM) y clases del Shell con prefijo `shell-`.
- **Reglas automatizadas** como _fitness functions_ (`npm run fitness`): ningún import entre apps,
  0 colores fuera de tokens y presupuesto de 50 kB gzip por remoto.
- **Pruebas de contrato** por remoto con el kit de Plataforma, antes de desplegar.
- **Pipelines independientes** por MFE (`.github/workflows/remote-*.yml`), con _quality gates_ comunes.
- **Observabilidad:** página `/estado` con versión, framework, estado y latencia de cada remoto.

---

## 🌐 Despliegue

**Demo pública (GitHub Pages).** El workflow [`pages.yml`](.github/workflows/pages.yml) compila los
4 artefactos por separado y los ensambla con [`scripts/assemble-pages.mjs`](scripts/assemble-pages.mjs):
el Shell en la raíz y cada remoto en `/mfe/<dominio>/`, con un `mfe-manifest.json` propio del ambiente.
Única configuración: _Settings → Pages → Source: GitHub Actions_.

**Producción.** Cada carpeta `dist/` es estática y se publica por separado (S3 + CloudFront, Netlify, Vercel, Nginx…).
Solo hay que:

1. Publicar `apps/mfe-*/dist` en su propio origen o ruta (`/mfe/catalog/…`).
2. Publicar `apps/shell/dist` con un `mfe-manifest.json` que apunte a esas URLs
   (o definir `VITE_MFE_MANIFEST_URL`).
3. Habilitar CORS en los remotos y `Cache-Control: no-cache` para `remoteEntry.js`.

Promover o revertir un dominio = cambiar su URL en el manifiesto del ambiente (sin recompilar el Shell).

## 🎬 Evidencia reproducible

```bash
npm run docs:capture   # regenera las capturas de docs/img desde la app real (con npm start activo)
```

## 📄 Licencia

Uso académico.
