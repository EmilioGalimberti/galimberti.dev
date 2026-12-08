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

## Hero e imágenes

- AVIF/WebP y variantes responsive.
- Reservar dimensiones para evitar CLS.
- Priorizar la imagen hero por LCP.
- Lazy loading para imágenes no críticas.
- No cargar todas las imágenes laterales pesadas antes de necesitarlas.
- No ocultar contenido hasta cargar GSAP.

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
