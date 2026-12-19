# Rendimiento y SEO

## Prerender y SEO

- HTML para home y cada artículo.
- Title y description propios.
- Canonical `https://galimberti.dev/...`.
- Open Graph y imagen social válida.
- `robots.txt` y sitemap con rutas publicables.
- 404 real y borradores excluidos.
- Enlaces descriptivos entre árbol y artículos.
- Sin contenido de demostración indexado como biografía real en el release.

Prerender es generación durante build, no SSR ni backend.

### Estado del prerender (F012)

Implementado en [D021](./decisions/D021-static-prerender.md): `npm run build` genera HTML estático real en `dist/index.html`, `dist/articulos/<slug>/index.html` (10 artículos publicados) y `dist/404.html`.

- El hero (`<picture>` + `<img>` + `<h1>`) y los artículos MDX llegan renderizados en el HTML inicial sin esperar JavaScript (verificado en `tests/e2e/prerender.spec.ts` con `javaScriptEnabled: false`).
- Los `<link rel="preload" as="image">` del hero se conservan únicamente en `dist/index.html` y se omiten en artículos y `404.html` para evitar descargas innecesarias y warnings de preload no usado.
- Verificado contra `npx wrangler dev` sobre `dist/`: HTTP 200 en `/` y `/articulos/<slug>`, y HTTP 404 real con `dist/404.html` en slugs y rutas inexistentes.
- Pendiente para F025: canonical, Open Graph, imagen social, `sitemap.xml` y `robots.txt`.

## Hero e imágenes

- AVIF/WebP y variantes responsive.
- Reservar dimensiones para evitar CLS.
- Priorizar la imagen hero por LCP.
- Lazy loading para imágenes no críticas.
- No cargar todas las imágenes laterales pesadas antes de necesitarlas.
- No ocultar contenido hasta cargar GSAP.

### Estado del hero (F005)
El ladder existe y está medido: seis variantes en `public/images/hero/` con AVIF, WebP y JPEG, cada
archivo por debajo de 126 kB y el probable LCP (`hero-desktop-1600`) en 69.7 kB de AVIF. Las
dimensiones reales viven en `src/data/hero.ts` para que F007 reserve el espacio del `<img>` (CLS) y
`<picture>` elija formato. Los pesos verificados por variante, incluyendo la regla de que AVIF pese
menos que WebP y WebP menos que JPEG, están en `tests/unit/hero-assets.test.ts`; el Content-Type y la
decodificación en el navegador, en `tests/e2e/hero-assets.spec.ts`.

Falta en su feature: `fetchpriority="high"` / `preload` y la medición de LCP real del hero (F007 y
F030), lazy loading de las imágenes laterales de artículos (F014, F024).

### Hero conectado (F007)

Hecho en F007: el `<img>` lleva `fetchpriority="high"` + `loading="eager"` + dimensiones del
manifiesto, y `index.html` declara tres `<link rel="preload" as="image">` —uno por bucket, con
`imagesrcset`/`imagesizes`— que espejan los `<source media>` del `<picture>`. Los strings los
genera `heroPreloadLinks()` y `tests/unit/hero.test.ts` compara el archivo contra el manifiesto,
así que el preload no puede quedarse atrás cuando cambia una variante.

Medido en Chromium sobre `dist/` (`tests/e2e/hero.spec.ts`): en 1440/1024/768/390/320 se descarga
**un solo** archivo de `/images/hero/`, del bucket esperado, y esa misma URL es la entrada de LCP
con `size > 10 kB`; CLS < 0.001 (el `<img>` va `absolute inset-0` dentro de una sección con alto
propio, así que la proporción declarada no mueve nada).

Detalle que costó encontrar: Chromium evalúa el `media` de un **preload contra el `screen`**, no
contra el viewport. Los proyectos móviles de Playwright heredaban `screen` de `Desktop Chrome`
(1280×720), así que la suite veía dos descargas donde un teléfono real ve una. Se corrigió
declarando `screen` explícito en `playwright.config.ts`; cualquier emulación móvil nueva tiene que
hacer lo mismo o mide red falsa.

Pendiente: número objetivo de LCP bajo throttling (F030). Desde F012 el `<img>` del hero ya llega prerenderizado en `dist/index.html`, eliminando la dependencia del arranque de React.

### Semitono (F008)

La capa de halftone no cuesta red ni layout: la máscara es un SVG generado inline (`data:` URI,
~1.5 kB en el HTML) y el patrón son dos `radial-gradient`. `tests/e2e/halftone.spec.ts` afirma que
la visita sigue pidiendo **una sola** imagen del hero, que ningún request resuelve a `data:`, y que
CLS sigue < 0.001 con el semitono puesto. El costo es pintura compuesta (`mix-blend-mode: multiply`
sobre una capa absoluta), sin animación ni trabajo por frame.

### Máscara de cursor (F009)

El seguimiento en `src/lib/halftone-cursor.ts` no agrega dependencias, no genera requests nuevos ni
provoca renders de React (verificado con `Profiler`: 1 solo render tras 40 `pointermove` + click).
Las variables `--hero-cursor-*`, `--hero-trail-*` y `--hero-ripple-*` se escriben únicamente sobre
las capas de semitono (sin cascada sobre el resto del documento). El `requestAnimationFrame` se
detiene solo al converger o al salir del hero (`0` frames ociosos), y en reposo, touch o
`prefers-reduced-motion` la capa interactiva queda en `display: none` y el semitono estático en su
máscara única de F008 sin composición extra. CLS medido < 0.001.

## SVG y animación

- Limpiar paths exportados.
- Evitar renders React por frame o `pointermove`.
- Animar transform/opacity y trazos previstos.
- Ejecutar timeline una vez y liberar recursos al desmontar.
- CSS/SVG antes que Canvas.
- No Three.js para una escena 2D.

## JavaScript

- GSAP solo donde aporta.
- Sin segunda librería general de animación.
- Revisar bundle al integrar MDX/prerender.
- Cargar diferido lo no crítico cuando sea útil y medible.
- Evitar dependencias para utilidades triviales.

## Medición

Cuando las features principales estén implementadas:

- Lighthouse o equivalente en home y artículo.
- Inspección de LCP/CLS y requests.
- Prueba mobile con throttling cuando sea posible.
- Consola sin errores y sin recursos 404.
- Comparar antes/después si se optimiza.

No prometer puntajes sin medirlos. Los problemas detectados se corrigen dentro de la feature de performance o se documentan con evidencia.
