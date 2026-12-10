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
- Aplicación scaffoldada: React + Vite + TypeScript con una home mínima (F001).
- Feature activa: `F001`. El estado de cada feature vive en [`features_list.json`](./features_list.json).

## Decisiones principales

- React + Vite + TypeScript + React Router.
- Tailwind + tokens/CSS específico.
- MDX y prerender estático.
- GSAP + IntersectionObserver; árbol SVG animado una sola vez.
- Cloudflare Workers Static Assets.
- Estética oscura carbón con acento azul, identidad propia inspirada en la sobriedad de Vercel y la claridad de Cloudflare.
- Geist como fuente principal; JetBrains Mono para código, etiquetas y datos.
- Header que no sigue el scroll.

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
npm install                        # o npm ci, ya existe package-lock.json
npm run dev -- --host 127.0.0.1    # servidor de desarrollo
npm run build                      # tsc -b && vite build → dist/
npm run preview -- --host 127.0.0.1
npm run lint                       # oxlint, provisorio: F002 define el conjunto de calidad
```

`format:check`, `typecheck`, `test`, `test:e2e` y `check` del contrato completo siguen pendientes de la feature de tooling (F002).

## Comandos disponibles desde el harness

```bash
node scripts/validate-features.mjs
node -e "const f=require('./features_list.json'); console.table(f.features.map(({id,title,status})=>({id,title,status})))"
```

Si Node aún no está instalado y Bun sí está disponible, solo para el validador:

```bash
bun scripts/validate-features.mjs
```

Los comandos de desarrollo, build, preview y lint ya existen con el scaffold. El resto del contrato —`format:check`, `typecheck`, `validate:content`, `test`, `test:e2e` y `check`— lo define la feature de tooling; está documentado en [`AGENTS.md`](./AGENTS.md).
