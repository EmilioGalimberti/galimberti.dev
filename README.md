# galimberti.dev

Portfolio personal de Emilio Andrés Galimberti, construido de forma agentica con React + Vite + TypeScript y publicado como sitio estático en Cloudflare.

## Cómo se trabaja

Emilio no necesita estudiar frontend ni elegir detalles de implementación. El flujo es:

1. Elegir una feature en [`features_list.json`](./features_list.json).
2. Indicar, por ejemplo: **“Trabajemos F001”**.
3. El agente lee las decisiones, implementa, ejecuta y valida el resultado.
4. La feature queda en `review`, con evidencia.
5. Solo cuando Emilio confirma explícitamente, pasa a `done`.

No se avanza automáticamente a otra feature. El merge a `main` tampoco lo realiza el agente: ver [`docs/GIT_WORKFLOW.md`](./docs/GIT_WORKFLOW.md).

## Estado actual

- Repositorio, GitHub, CI inicial y workflow Git existentes.
- Harness de documentación y backlog disponible.
- Aplicación scaffoldada (F001) con tooling de calidad completo (F002): ESLint, Prettier, typecheck,
  Vitest y Playwright con el contrato de comandos documentado.
- Feature activa: `F002`. El estado de cada feature vive en [`features_list.json`](./features_list.json).

## Decisiones principales

- React + Vite + TypeScript + React Router.
- Tailwind + tokens/CSS específico.
- MDX y prerender estático.
- GSAP + IntersectionObserver; árbol SVG animado una sola vez.
- Cloudflare Workers Static Assets.
- Estética oscura carbón con acento azul, identidad propia inspirada en la sobriedad de Vercel y la claridad de Cloudflare.
- Geist como fuente principal; JetBrains Mono para código, etiquetas y datos.
- Header que no sigue el scroll.
- ESLint + Prettier + Vitest + Playwright; TypeScript fijado en 6.0 mientras 7 no exponga API de compilador.

## Documentación

- [`AGENTS.md`](./AGENTS.md): instrucciones obligatorias para agentes.
- [`docs/PROJECT_OVERVIEW.md`](./docs/PROJECT_OVERVIEW.md): visión y alcance.
- [`docs/FEATURE_WORKFLOW.md`](./docs/FEATURE_WORKFLOW.md): ciclo de vida del backlog.
- [`docs/PREREQUISITES.md`](./docs/PREREQUISITES.md): Node 22, npm, Git y fallback del validador.
- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md): stack y estructura.
- [`docs/VISUAL_DESIGN.md`](./docs/VISUAL_DESIGN.md): identidad visual vigente.
- [`docs/decisions/README.md`](./docs/decisions/README.md): decisiones y motivos.

## Comandos de la aplicación

Requieren Node.js 22 y npm (`docs/PREREQUISITES.md`). La versión queda fijada en `.node-version` para gestoras como fnm o nvm.

```bash
npm install                        # o npm ci, con package-lock.json
npm run dev -- --host 127.0.0.1    # servidor de desarrollo
npm run build                      # tsc -b && vite build → dist/
npm run preview -- --host 127.0.0.1

npm run check                      # agregado de validaciones: formato, lint, tipos, backlog, tests
npm run lint                       # ESLint con información de tipos
npm run format                     # Prettier sobre el código de la aplicación
npm run format:check               # verificación de formato
npm run typecheck                  # tsc -b --force
npm run validate:features          # node scripts/validate-features.mjs
npm run test                       # Vitest + Testing Library (tests/unit)
npm run test:watch
npm run test:e2e                   # build + Playwright sobre preview (tests/e2e)
npm run test:e2e:ui
```

`npm run test:e2e` necesita los navegadores de Playwright: `npx playwright install chromium`.
`validate:content` sigue pendiente de la feature de contenido (F011). El detalle está en
[`docs/TESTING.md`](./docs/TESTING.md) y la decisión de herramientas en
[`docs/decisions/D017-quality-tooling.md`](./docs/decisions/D017-quality-tooling.md).

## Comandos disponibles desde el harness

```bash
node scripts/validate-features.mjs
node -e "const f=require('./features_list.json'); console.table(f.features.map(({id,title,status})=>({id,title,status})))"
```

Si Node aún no está instalado y Bun sí está disponible, solo para el validador:

```bash
bun scripts/validate-features.mjs
```

Los comandos completos del contrato están en [`AGENTS.md`](./AGENTS.md); la única excepción hoy es
`validate:content` (F011).
