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

### Estado del hero y assets (F005 + F007 + F044 / D023)

El ladder actual se genera desde `assets/hero/led dot-matrix black and white.jpeg` (`2688×1512`, preservando intacto `assets/hero/hero-original.jpg`) con `npm run images:hero`: **7 variantes × 3 formatos = 21 archivos** en `public/images/hero/` hasta Full HD (`1920×1080`), normalizados en escala de grises pura (`AVIF q48`, `WebP q60`, `JPEG q82`) con orden estricto `AVIF < WebP < JPEG` en todas las variantes:

- Probable LCP en desktop `1440px`: `hero-desktop-1600.avif` = **118.2 kB** (`hero-desktop-1920.avif` = **179.2 kB**, `hero-mobile-470.avif` = **40.1 kB**; suma de los 7 AVIF = `627.3 kB`, cada visita descarga una sola imagen).
- Las dimensiones reales viven en `src/data/hero.ts`. El `<img>` declara `fetchpriority="high"`, `loading="eager"` y dimensiones del manifiesto, y `index.html` declara tres `<link rel="preload" as="image" type="image/avif">` (uno por bucket, solo en `dist/index.html`) espejando los `<source media>` del `<picture>`.
- Medido en Chromium sobre `dist/` (`tests/e2e/hero.spec.ts` y `tests/e2e/hero-assets.spec.ts`): en `1440`/`1024`/`768`/`390`/`320` se descarga **un solo** archivo de `/images/hero/`, del bucket esperado, y esa misma URL es la entrada de LCP (`size > 10 kB`), con CLS `< 0.001`.

Detalle de emulación: Chromium evalúa el `media` de un **preload contra `screen`**, no contra el viewport. Los proyectos móviles en `playwright.config.ts` declaran `screen` explícito para reflejar la red real de un teléfono.

Pendiente: medición y optimización integral bajo throttling en F030. Desde F012 el `<img>` del hero ya llega prerenderizado en `dist/index.html`, eliminando la dependencia del arranque de React.

### Trama LED nativa y cursor interactivo (F008 + F009 + F044 / D023)

- **Costo cero en reposo:** la retícula LED dot-matrix (`7.0 px`) forma parte nativa de la imagen, por lo que no se renderiza ninguna capa oscura estática adicional (evita moiré y composición extra). En reposo, touch y `prefers-reduced-motion`, `.hero-cursor-chroma` y `.hero-cursor-field` quedan en `display: none`.
- **Seguimiento eficiente con puntero fino:** `src/lib/halftone-cursor.ts` no agrega dependencias, no genera requests nuevos (la máscara SVG de protección del rostro va inline como `data:` URI sin requests de red) ni provoca renders de React (verificado con `Profiler`: 1 solo render tras 40 `pointermove` + click). Las variables `--hero-cursor-*`, `--hero-trail-*` y `--hero-ripple-*` se escriben solo sobre las capas interactivas del hero, el `requestAnimationFrame` se detiene solo al converger o al salir (`0` frames ociosos), y el CLS permanece `< 0.001`.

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
