# D022 — Estándar editorial de artículos (portada integrada + cuerpo de tres columnas)

**Fecha:** 2026-12-19 · **Estado:** vigente (implementado en F013)

## Contexto

Cada artículo de `/articulos/:slug` necesita combinar dos objetivos que entran en tensión si compiten de forma permanente durante la lectura:

1. Abrir el artículo con identidad propia mostrando los valores personales en gran formato junto al título y el resumen.
2. Ofrecer una lectura extensa cómoda sobre el eje central de la pantalla (65–75 caracteres por línea), sin piezas gráficas laterales fijas que distraigan o desplacen el texto.

## Decisión

Estructurar todos los artículos bajo `/articulos/:slug` en **dos bloques consecutivos dentro del flujo natural del documento** (sin morphing al scrollear, sin pinning y sin scrolljacking), debajo del header estático ([D012](./D012-static-header.md)):

1. **Bloque superior — Portada integrada de apertura (`ArticleHero`):**
   - **Desktop (`>= 1024px`):** lienzo unificado a ancho completo (`w-full`, alto controlado en `clamp(26rem, 68dvh, 40rem)`) sobre `--color-canvas` (`#080b10`), sin muro vertical divisorio y con **equilibrio visual ~50/50** entre tipografía y visual:
     - **Bloque editorial (izquierda):** título `<h1>` (`clamp(2rem, 1.45rem + 1.95vw, 3rem)`, `font-semibold`), resumen breve (`summary`) y enlace sutil `#cuerpo-articulo` («Leer el artículo»), alineados al eje centrado del sitio (`max-w-(--page-max)`, exactamente bajo `SiteHeader`). Sin badge de categoría arriba del título ni cuerpo largo en la portada.
     - **Visual de valores (derecha):** video animado panorámico 16:9 en bucle infinito sin corte (`public/media/values/be-kind.mp4`, H.264 `faststart` silencioso con crossfade de 2 s en extremos sobre `assets/values/be_kindanimated(1).mp4`) + póster del primer cuadro (`public/images/values/be-kind-poster.{avif,webp,jpg}`, `1280×720`). Se integra sobre `--color-canvas` con `mix-blend-mode: lighten`, máscaras difuminadas en los bordes y velo protector izquierdo + viñeta inferior-izquierda, de modo que el título y el resumen quedan completamente despejados y «BE KIND», su frase, la Tierra y el horizonte se ven 100 % nítidos.
     - **Exclusión mutua de capas (`<video>` vs. `<picture>`):** cuando el visual tiene video, `<picture>` usa `motion-safe:hidden` y `<video poster="...">` usa `hidden motion-safe:block`. En movimiento normal solo se pinta `<video>` contra `bg-canvas` (evitando sangrado de un póster estático a través de `mix-blend-mode: lighten`); bajo `prefers-reduced-motion: reduce` (con o sin JS), `<video>` se oculta y pausa y queda visible únicamente `<picture>`.
     - **Prevención de falso final (*false floor*):** la altura de la portada deja asomar en el primer viewport el separador y el arranque del cuerpo editorial inferior, diferenciándola del Hero de pantalla completa de la home.
   - **Tablet y mobile (`< 1024px`):** una sola columna apilada sin sticky lateral, con el visual panorámico 16:9 a ancho completo difuminado en sus bordes superior e inferior.

2. **Bloque inferior — Cuerpo editorial en tres columnas (`#cuerpo-articulo`):**
   - **Desktop (`>= 1024px`):** grilla simétrica a ancho completo (`minmax(11rem, 1fr) minmax(0, var(--measure-prose)) minmax(11rem, 1fr)`), dejando la columna de lectura **centrada** y empujando los carriles laterales hacia los bordes exteriores:
     - **Columna izquierda (`sticky`, pegada al borde izquierdo):** índice numerado (`01`, `02`, …) generado en build a partir de los `headings` del MDX, enlaces reales `#id` y contraste sobrio (`--color-ink-faint`, AA) que acompaña el scroll sin distraer.
     - **Columna central:** cuerpo completo del artículo en `--measure-prose` (`34rem`, ~68–72 caracteres por línea en Geist Variable a 16px) y enlace discreto «Volver a la home» al cierre.
     - **Columna derecha (estática, pegada al borde derecho):** ficha técnica de metadatos con separadores finos (`Publicado`, `Sección` y `Temas`) ubicada únicamente al principio del cuerpo del artículo, **sin acompañar el scroll**, manteniendo la lectura despejada al bajar.
   - **Tablet y mobile (`< 1024px`):** una sola columna con índice colapsable nativo (`<details>`) arriba del cuerpo, ficha de metadatos sobria al cierre y visuales propios de sección integrados inline solo cuando aportan una imagen distinta de la portada.

### Visual único por artículo (descarte de `F014`)

Cada artículo lleva **un único visual de valores** integrado en la portada (`ArticleHero`), no múltiples imágenes sincronizadas al scrollear por sección. La columna derecha de metadatos permanece **estática y limpia** al inicio del cuerpo del artículo para no competir con la lectura durante el scroll. En consecuencia, la antigua feature `F014` (*Visuales sticky sincronizados con secciones*) fue descartada y eliminada del backlog (sin reutilizar su ID) y el layout cerrado en `F013` queda como estándar definitivo de artículos.

## Motivo

- Separa el momento de **apertura/identidad** (portada atmosférica integrada con valores en gran formato) del momento de **lectura profunda** (texto centrado con amplio espacio negativo).
- Da igual protagonismo visual (~50/50) al título/resumen alineado al eje del sitio y al visual animado sin crear un muro divisorio ni obstruir la lectura.
- Garantiza fidelidad visual del video (sin nubes congeladas por superposición en `lighten` ni saltos en el loop) y respeto estricto de `prefers-reduced-motion` incluso sin JavaScript.
- Mantiene el índice numerado accesible a la izquierda mientras deja libre el costado derecho al avanzar en la lectura.
- Evita el falso final (*false floor*) y cumple con ergonomía de lectura (65–75 caracteres), tema oscuro ([D010](./D010-visual-identity.md)), tipografía ([D011](./D011-typography.md)), header estático ([D012](./D012-static-header.md)) y lectura sin JavaScript.

## Consecuencias

- `docs/ARTICLES.md` y esta decisión son la única referencia vigente para crear y maquetar nuevos artículos.
- Todo artículo nuevo en `src/content/articles/*.mdx` hereda automáticamente este layout de dos bloques y el visual de valores por defecto si sus `visuals` no declaran una `image` propia.
- Los tests unitarios y E2E de `F013` verifican: integración del visual animado 16:9 sin sangrado del póster bajo `mix-blend-mode: lighten`, fallback estático en `prefers-reduced-motion: reduce`, ausencia de falso final en desktop, centrado de lectura de 65–75 caracteres, índice `sticky` izquierdo, ficha estática derecha, reflow en `768px`/`390px`/`320px`/zoom `200%` y navegación sin JavaScript.
