# D021 — Prerender estático nativo con Vite SSR + React Router v8

**Fecha:** 2026-12-18 · **Estado:** vigente · **Completa:** [D006](./D006-mdx-prerender.md) y [D018](./D018-router-data-mode.md)

## Contexto

F012 exige generar HTML estático en `dist/` para la home, cada artículo MDX publicado y el fallback `404.html`, compatible con React 19 (`19.3.1`), Vite 8 (`8.4.2`), React Router 8 (`8.5.4` en data mode) y Cloudflare Workers Static Assets (`not_found_handling: "404-page"`). Antes de elegir una herramienta, `docs/ARCHITECTURE.md` pide evaluar mantenimiento, compatibilidad real y salida generada.

## Alternativas evaluadas (verificadas contra npm el 2026-12-18)

| Opción | Versión / último mantenimiento | Compatibilidad con el stack | Resultado |
|---|---|---|---|
| `vite-plugin-prerender` | `1.0.8` · última modificación `2022-09-05` | Abandonada, basada en Puppeteer; obsoleta frente a Vite 8/ESM | **Descartada** |
| `vite-react-ssg` | `0.9.3` · `2026-11-30` | Declara `peerDependencies: { "react-router-dom": "^6.14.1" }`; incompatible con React Router v8 (que eliminó `react-router-dom`) | **Descartada** |
| `vike` | `0.5.1` · `2026-12-10` | Compatible con Vite 8, pero introduce un meta-framework propio con routing por archivos que duplica/reemplaza React Router v8 data mode | **Descartada** |
| `@react-router/dev` | `8.5.5` · `2026-12-16` | Compatible con Vite 8 y RR 8, pero fuerza framework mode y toolchain RSC (`@vitejs/plugin-rsc`, `@react-router/serve`), descartado en D018 para un sitio 100% estático | **Descartada** |
| **Vite SSR build + `react-dom/server` + React Router v8 (`createStaticHandler` / `StaticRouterProvider`)** | Mantenimiento de primer partido por Vite (`8.4.2`), React (`19.3.1`) y React Router (`8.5.4`) | 100% compatible con el stack instalado, cero dependencias nuevas y comparte el mismo `routes.ts` y pipeline MDX | **Elegida** |

## Decisión

Implementar el prerender en tiempo de build con las APIs oficiales ya instaladas:

1. **`src/app/entry-server.tsx`**: exporta `getPrerenderRoutes()` (home + slugs publicados del loader MDX de F011, excluyendo `published: false`) y `renderRoute(url)` usando `createStaticHandler`, `createStaticRouter`, `StaticRouterProvider` (`hydrate={false}`) y `renderToString`.
2. **`scripts/prerender.mjs`**: ejecutado al final de `npm run build` (`tsc -b && vite build && node scripts/prerender.mjs`). Compila `entry-server.tsx` en `.prerender-tmp/` vía Vite SSR, inyecta `<title>`, `<meta name="description">`, `data-prerender-route`, `window.__staticRouterHydrationData` acotado por ruta y el HTML renderizado en:
   - `dist/index.html` (conservando los `<link rel="preload" as="image">` del hero).
   - `dist/articulos/<slug>/index.html` por cada artículo publicado (quitando los preloads del hero para no desperdiciar red ni generar warnings en artículos).
   - `dist/404.html` (con estado 404 y sin preloads del hero).
   Al terminar, elimina `.prerender-tmp/` en un bloque `finally`.
3. **`src/app/main.tsx`**: usa `hydrateRoot` únicamente cuando `data-prerender-route` coincide con el `pathname` normalizado actual; en `404.html` servido para URLs arbitrarias (o SPA fallback de preview) usa `createRoot`, evitando warnings de hidratación sin sacrificar HTML estático útil sin JavaScript.
4. **`vite.config.ts` (`configurePreviewServer`)**: resuelve URLs limpias (`/articulos/<slug>` → `dist/articulos/<slug>/index.html`) en `npm run preview` para espejar el comportamiento de hosting estático.

## Motivo

- **Cero dependencias adicionales** que puedan quedar desactualizadas con Vite 8 / React 19 / React Router 8.
- **Única fuente de verdad de rutas y contenido**: el cliente y el prerender comparten exactamente `src/app/routes.ts` y `src/lib/articles.ts` (incluyendo la validación de contenido en `buildStart`).
- **Salida verificable y reproducible en CI**: `dist/` contiene únicamente archivos estáticos listos para Cloudflare Workers Static Assets (`wrangler dev` entrega HTTP 200 en home y artículos publicados y HTTP 404 real con `dist/404.html` en slugs y rutas inexistentes).

## Consecuencias

- Todo cambio de contenido o ruta requiere `npm run build` para regenerar los HTML estáticos.
- Los loaders de rutas deben devolver datos JSON-serializables (por ejemplo `{ slug }`, nunca componentes React) y usar `data(..., { status: 404 })` para rutas inexistentes.
- F025 ampliará los metadatos por ruta (canonical, Open Graph, sitemap y robots) reutilizando el mismo punto de inyección en `entry-server.tsx` y `scripts/prerender.mjs`.
