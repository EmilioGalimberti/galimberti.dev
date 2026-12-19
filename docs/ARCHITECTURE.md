# Arquitectura técnica

## Modelo

Frontend React compilado y prerenderizado a archivos estáticos. Sin backend ni base de datos.

```text
React + MDX + datos + SVG + imágenes
                ↓
       Build + validación + prerender
                ↓
               dist/
                ↓
Cloudflare Workers Static Assets
                ↓
           galimberti.dev
```

## Stack

| Área | Decisión |
|---|---|
| UI/build | React + Vite + TypeScript |
| Routing | React Router v8 en data mode ([D018](./decisions/D018-router-data-mode.md)) |
| Estilos | Tailwind + variables CSS + CSS para efectos |
| Contenido | MDX + frontmatter + Zod |
| Entrega HTML | Prerender en build con Vite SSR + React Router v8 ([D021](./decisions/D021-static-prerender.md)) |
| Animación | GSAP para timelines, CSS para microinteracciones |
| Activación | IntersectionObserver, una sola ejecución |
| Árbol | SVG por capas + datos tipados |
| Unit/integration | Vitest + Testing Library |
| E2E/visual | Playwright |
| Deploy | Cloudflare Workers Static Assets |

No fijar versiones desde memoria. En el scaffold, revisar compatibilidad y documentación oficial antes de instalar integraciones de Vite, MDX, prerender, Tailwind o Cloudflare.

## Rutas

```text
/                         Home
/articulos/:slug          Artículo
/*                        404
```

Implementado en F004 sobre React Router v8 en data mode ([D018](./decisions/D018-router-data-mode.md)):
la tabla es un `RouteObject[]` exportado en `src/app/routes.ts`, envuelto por un shell sin path que
aporta `banner` y el único `<main>`. Los destinos internos salen de `src/app/paths.ts`.

Home y cada artículo publicado deben generar HTML prerenderizado y metadatos. El fallback de hosting debe ser coherente con esa estrategia; una SPA con un `index.html` vacío no cumple el requisito.

Implementado en F012 ([D021](./decisions/D021-static-prerender.md)): `npm run build` ejecuta
`tsc -b && vite build && node scripts/prerender.mjs` y genera `dist/index.html`,
`dist/articulos/<slug>/index.html` por cada artículo publicado y `dist/404.html`. En `wrangler dev`
sobre `dist/`, `/` y cada artículo publicado responden HTTP 200 con HTML prerenderizado (refresh
directo funcional) y los slugs o rutas inexistentes responden HTTP 404 real con `dist/404.html`.
La página 404 con diseño final pertenece a F023 y los metadatos SEO completos (canonical/OG/sitemap)
a F025.

## Shell de páginas

```text
RootLayout
├── SiteHeader        marca → home; sin fixed ni sticky (D012)
├── main#contenido    foco al navegar, sin anillo (no es un control)
└── ScrollRestoration arriba en ruta nueva, posición guardada al volver
    └── Page          medidas: page-max, page-gutter, section-gap
```

El header definitivo con navegación por anchors es F022; el footer es F006.

## Estructura objetivo

```text
src/
├── app/                  # entrada y router
├── components/
│   ├── layout/
│   ├── hero/
│   ├── tree/
│   ├── article/
│   └── ui/
├── pages/
├── content/articles/     # MDX
├── data/                 # navegación y configuración
├── lib/                  # loaders, schemas, validación
├── styles/               # tokens, base y efectos
└── types/
public/
├── images/
├── og/
assets/                   # originales; no necesariamente públicos
scripts/
tests/
```

Ajustar nombres solo por una razón concreta. No crear toda la estructura vacía en el scaffold: crece con las features.

## Separación de responsabilidades

- **React:** composición, estado local y navegación.
- **SVG:** arte y paths; no contiene artículos hardcodeados.
- **Datos:** slugs, previews y posiciones de nodos.
- **GSAP:** presentación visual, nunca existencia o accesibilidad de enlaces.
- **MDX:** contenido versionado.
- **Build:** valida frontmatter, IDs, slugs y relaciones árbol ↔ artículos.
- **Tailwind:** layout y estilos repetitivos.
- **CSS propio:** halftone, máscaras y efectos que no conviene expresar con utilidades.

## Prerender

Resuelto en F012 mediante Vite SSR build (`src/app/entry-server.tsx`) + `react-dom/server`
(`renderToString`) + React Router v8 (`createStaticHandler` / `StaticRouterProvider`) +
`scripts/prerender.mjs`, sin agregar dependencias de terceros ([D021](./decisions/D021-static-prerender.md)):

- Rutas estáticas descubiertas automáticamente desde el loader MDX de F011 (`getPublishedArticleSlugs()`), excluyendo borradores (`published: false`).
- `<title>` y `<meta name="description">` propios por ruta (base para F025).
- Home (`dist/index.html`), artículos (`dist/articulos/<slug>/index.html`) y fallback (`dist/404.html`).
- Hidratación condicional en `src/app/main.tsx` (`hydrateRoot` en coincidencia de ruta, `createRoot` en fallback 404) sin warnings en React 19.
- Build reproducible en CI y salida estática 100% compatible con Cloudflare Workers Static Assets (`dist/`).

## Escalabilidad consciente

No agregar backend por anticipado. Reconsiderar arquitectura solo si surge SSR, personalización, APIs, CMS u otra necesidad real. Toda reconsideración se documenta como decisión nueva y requiere acuerdo del usuario.

Ver [decisiones](./decisions/README.md) y [Cloudflare](./CLOUDFLARE.md).
