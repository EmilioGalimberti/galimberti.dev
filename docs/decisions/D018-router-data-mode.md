# D018 — Router en data mode y shell de páginas

**Fecha:** 2026-12-10 · **Estado:** vigente

## Contexto

F004 necesita home, ruta de artículo y fallback 404 navegables. El prerender que exige
`docs/ARCHITECTURE.md` corresponde a F012 y su librería está sin elegir (D006), así que la
elección del router no puede cerrar ese camino. En paralelo, F031 ya configuró Cloudflare Workers
Static Assets con `not_found_handling: "404-page"` sobre `dist/`.

React Router v8 ofrece tres modos: declarativo, data y framework.

## Decisión

- **React Router 8.5.4 en data mode**: `createBrowserRouter` en `src/app/router.ts` (una sola
  instancia, creada fuera del render) y `RouterProvider` importado de `react-router/dom`.
- La tabla de rutas vive en `src/app/routes.ts` como un **`RouteObject[]` exportado**: un layout sin
  path envuelve `index` (home), `articulos/:slug` y la splat `*`.
- Un único shell (`components/layout/RootLayout.tsx`) aporta el `banner` y un solo
  `<main id="contenido">`. Las páginas no declaran landmarks propios.
- El encabezado del shell es **solo la marca** apuntando a home. La navegación con anchors llega con
  F022; mientras esas secciones no existan no se promete nada (D012 y el criterio de anchors muertos).
- Comportamiento de navegación: `<ScrollRestoration />` para posición de scroll y
  `lib/use-route-focus.ts` para mover el foco al contenido al cambiar de `pathname`, sin robarlo en la
  carga inicial.
- Los destinos internos se construyen únicamente en `src/app/paths.ts`.

## Motivo

Data mode mantiene a Vite como único plugin de build y deja el array de rutas disponible para
prerenderizar con `createStaticHandler` + `StaticRouter` (los dos se exportan del paquete instalado),
que es lo que F012 necesita para cumplir "HTML prerenderizado, no un `index.html` vacío". El modo
framework ataría el pipeline a `@react-router/dev` antes de evaluar la librería de prerender. El modo
declarativo no ofrece ni loaders ni restauración de scroll del router, que son justamente lo que
consumirán F012, F017 y F025.

Versiones verificadas contra el registro y los tipos instalados, no desde memoria: v8 exige
Node ≥ 22.22.0 (`.node-version` es 22) y React ≥ 19.2.7 (el proyecto usa 19.3.1); elimina
`react-router-dom` y publica ESM-only.

## Consecuencias

- El refresh directo funciona donde hay SPA fallback, es decir **en dev y preview de Vite**. En
  `wrangler dev` sobre `dist/` una ruta client-side devuelve HTTP 404 vacío: todavía no hay HTML
  prerenderizado ni `404.html`. Eso lo cierra F012 (y la página real F023). No conviene publicar
  rutas client-side antes de eso.
- Sin loader de contenido, `/articulos/:slug` acepta cualquier slug: no existe aún una lista contra la
  cual devolver 404. F012 agrega el loader que responde 404 para slugs inexistentes.
- Cada ruta nueva se declara en `routes.ts` y se expone por `paths.ts`; `tests/unit` falla si un `href`
  del shell no resuelve a una ruta declarada.
- El título por ruta es mínimo (F004); la metadata, OG y canonical pertenecen a F025 y deberían
  aprovechar la API `meta` del propio router.
- `main` recibe foco programático sin anillo visible: no es un control. El foco visible de 2px sigue
  aplicando a enlaces y componentes reales.
