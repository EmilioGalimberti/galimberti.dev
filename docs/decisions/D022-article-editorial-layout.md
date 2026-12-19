# D022 — Layout editorial de artículos en dos bloques (portada split + cuerpo de tres columnas)

**Fecha:** 2026-12-19 · **Estado:** vigente (reemplaza a [D008](./D008-article-layout.md); implementado en F013)

## Contexto

La primera iteración basada en [D008](./D008-article-layout.md) colocaba el texto del artículo a la izquierda y la imagen de valores `sticky` ocupando la mitad derecha de forma permanente. Al probar la lectura real en desktop surgieron dos fricciones claras:

1. La lectura extensa quedaba desplazada hacia la mitad izquierda de la pantalla en lugar de reposar en el eje visual central.
2. Mantener una pieza gráfica grande fija al costado competía visualmente con los párrafos durante todo el recorrido.

Al mismo tiempo, se quiere conservar la identidad original de abrir cada artículo con los valores personales en gran formato y una portada editorial clara antes de empezar a leer.

## Decisión

Estructurar `/articulos/:slug` en **dos bloques consecutivos dentro del flujo natural del documento** (sin morphing al scrollear, sin pinning y sin scrolljacking), debajo del header estático ([D012](./D012-static-header.md)):

1. **Bloque superior — Portada split de apertura (`ArticleHero`):**
   - Desktop (`>= 1024px`): dos columnas alineadas con `--page-max` (`72rem`). A la izquierda: sección/categoría del artículo, título `<h1>`, resumen breve (`summary`) y un enlace sutil `#cuerpo-articulo` que invita a pasar a la lectura (sin cuerpo largo acá). A la derecha: el visual de valores en gran formato dentro de un marco vertical (`aspect-[7/10]`, alto controlado en `clamp(23rem, 62dvh, 38rem)`) que respeta la orientación vertical de la ilustración sin recortes agresivos.
   - **Prevención de falso final (*false floor*):** la altura de la portada se calibra para tener protagonismo visual pero dejar asomar en el primer viewport el separador y el inicio del cuerpo estructurado de abajo, diferenciándola del Hero de pantalla completa de la home.
   - Tablet y mobile (`< 1024px`): una sola columna apilada sin sticky lateral.

2. **Bloque inferior — Cuerpo editorial en tres columnas (`#cuerpo-articulo`):**
   - Desktop (`>= 1024px`): grilla simétrica de tres columnas (`minmax(10.5rem, 1fr) minmax(0, var(--measure-prose)) minmax(10.5rem, 1fr)`) alineada con `--page-max`, dejando la columna de lectura **centrada** en la pantalla.
     - **Columna izquierda (`sticky`):** índice numerado (`01`, `02`, …) construido con los `headings` extraídos del MDX en build, enlaces reales `#id` y contraste sobrio (`--color-ink-faint`, AA) para no distraer.
     - **Columna central:** todo el contenido del artículo en `--measure-prose` (`34rem`, ~68–72 caracteres por línea en Geist Variable a 16px) y enlace de regreso a la home al cierre.
     - **Columna derecha (`sticky`):** ficha técnica de metadatos con separadores finos (`Publicado`, `Sección` y `Temas`).
   - Tablet y mobile (`< 1024px`): una sola columna con índice colapsable nativo (`<details>`) compacto arriba del cuerpo, ficha de metadatos sobria al pie del artículo y visuales específicos de sección integrados sin duplicar el visual ya mostrado en la portada.

### Criterio para `F014` en la columna derecha

Se reserva un **espacio contextual sobrio debajo de la ficha de metadatos**, separado por una línea fina (`data-article-visual="context"`, con `activeSectionId` como prop en `ArticleLayout`, `ArticleToc` y `ArticleMetaRail`):

- Muestra la reflexión textual (`caption`) asociada a la sección activa en tipografía discreta (`text-xs text-ink-faint`, sin caja ni tarjeta ni imagen gigante) para no volver a competir con la lectura central.
- Deja hooks explícitos (`activeSectionId`, `aria-current="location"` en el índice y `data-visual-section` en la nota contextual) para que `F014` conecte el `IntersectionObserver` y transiciones suaves respetando `prefers-reduced-motion` sin rediseñar la retícula ni causar saltos de layout.
- Si en el futuro una sección concreta aporta una imagen contextual propia distinta de la portada, podrá sincronizarse discretamente dentro de este mismo carril lateral o en flujo sin volver al split 50/50 permanente.

## Motivo

- Separa el momento de **apertura/identidad** (portada con valores en gran formato) del momento de **lectura profunda** (texto centrado y sereno).
- Evita el falso final (*false floor*) mostrando de entrada que el artículo continúa estructurado debajo.
- Mantiene la ergonomía de lectura (65–75 caracteres centrados), el tema oscuro carbón + azul tecnológico ([D010](./D010-visual-identity.md)), la tipografía ([D011](./D011-typography.md)), el header estático ([D012](./D012-static-header.md)) y el funcionamiento completo sin JavaScript.

## Consecuencias

- [D008](./D008-article-layout.md) queda marcada como reemplazada por esta decisión.
- `docs/ARTICLES.md` adopta la arquitectura de dos bloques y el criterio de `F014`.
- Los tests unitarios y E2E de `F013` verifican explícitamente: visibilidad del inicio del bloque inferior en el primer viewport desktop (*no false floor*), proporción vertical del visual de valores, centrado de la columna de lectura con 65–75 caracteres, índice numerado sticky, ficha de metadatos sticky, reflow mobile/tablet/zoom 200% y lectura sin JavaScript.
