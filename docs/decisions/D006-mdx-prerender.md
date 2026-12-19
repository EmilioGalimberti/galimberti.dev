# D006 — MDX + prerender estático

**Fecha:** 2026-12-08 · **Estado:** vigente; implementación resuelta en [D021](./D021-static-prerender.md)

## Decisión

Artículos MDX con frontmatter validado y HTML generado durante build para home y rutas publicadas.

## Motivo

Mantiene contenido en Git y evita el SEO débil de una SPA vacía sin agregar SSR/backend.

## Consecuencias

- Nuevo contenido requiere build/deploy.
- Slugs, IDs y relaciones se validan.
- La implementación de prerender se resolvió en F012 mediante Vite SSR build + `react-dom/server` + React Router v8 (`createStaticHandler` / `StaticRouterProvider`), sin dependencias adicionales: ver [D021](./D021-static-prerender.md).
