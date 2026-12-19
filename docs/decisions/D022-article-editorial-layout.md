# D022 — Layout editorial de artículos en dos bloques (portada split + cuerpo de tres columnas)

**Fecha:** 2026-12-19 · **Estado:** vigente (reemplaza a [D008](./D008-article-layout.md); implementado en F013)

## Contexto

La primera iteración basada en [D008](./D008-article-layout.md) colocaba el texto del artículo a la izquierda y la imagen de valores `sticky` ocupando la mitad derecha de forma permanente. Al probar la lectura real en desktop surgieron dos fricciones claras:

1. La lectura extensa quedaba desplazada hacia la mitad izquierda de la pantalla en lugar de reposar en el eje visual central.
2. Mantener una pieza gráfica grande fija al costado competía visualmente con los párrafos durante todo el recorrido.

Al mismo tiempo, se quiere conservar la identidad original de abrir cada artículo con los valores personales en gran formato y una portada editorial limpia antes de empezar a leer.

## Decisión

Estructurar `/articulos/:slug` en **dos bloques consecutivos dentro del flujo natural del documento** (sin morphing al scrollear, sin pinning y sin scrolljacking), debajo del header estático ([D012](./D012-static-header.md)):

1. **Bloque superior — Portada integrada de apertura (`ArticleHero`):**
   - Desktop (`>= 1024px`): lienzo unificado a ancho completo (`w-full`, alto controlado en `clamp(26rem, 68dvh, 40rem)`) sobre `--color-canvas` sin muro vertical divisorio, con protagonismo visual equilibrado (~50/50) entre tipografía y visual. El bloque editorial (título `<h1>`, resumen breve `summary` y enlace sutil `#cuerpo-articulo`, sin badge de categoría ni cuerpo largo) se alinea al eje centrado del sitio (`max-w-(--page-max)`, alineado con `SiteHeader`). Desde la derecha se integra el video animado de valores en formato panorámico 16:9 (`be-kind.mp4` H.264 `faststart` silencioso con bucle infinito sin corte + poster estático del primer cuadro para LCP inmediato, cero CLS y `prefers-reduced-motion: reduce`), fundido con el lienzo oscuro mediante `mix-blend-mode: lighten`, máscara difuminada en bordes y velo protector detrás de la tipografía que deja completamente nítidos tanto el título/resumen a la izquierda como el texto «BE KIND» y la escena planetaria a la derecha.
   - **Prevención de falso final (*false floor*):** la altura de la portada se calibra para tener protagonismo visual pero dejar asomar en el primer viewport el separador y el inicio del cuerpo estructurado de abajo, diferenciándola del Hero de pantalla completa de la home.
   - Tablet y mobile (`< 1024px`): una sola columna apilada sin sticky lateral, con el visual panorámico 16:9 integrado a ancho completo y difuminado en sus bordes superior e inferior.

2. **Bloque inferior — Cuerpo editorial en tres columnas (`#cuerpo-articulo`):**
   - Desktop (`>= 1024px`): grilla simétrica a ancho completo (`minmax(11rem, 1fr) minmax(0, var(--measure-prose)) minmax(11rem, 1fr)`), dejando la columna de lectura **centrada** en la pantalla y empujando los carriles laterales hacia los bordes exteriores con amplio aire editorial:
     - **Columna izquierda (`sticky`, pegada al borde izquierdo):** índice numerado (`01`, `02`, …) construido con los `headings` extraídos del MDX en build, enlaces reales `#id` y contraste sobrio (`--color-ink-faint`, AA) que acompaña la lectura sin distraer.
     - **Columna central:** todo el contenido del artículo en `--measure-prose` (`34rem`, ~68–72 caracteres por línea en Geist Variable a 16px) y enlace de regreso a la home al cierre.
     - **Columna derecha (estática, pegada al borde derecho):** ficha técnica de metadatos con separadores finos (`Publicado`, `Sección` y `Temas`) ubicada únicamente al inicio del cuerpo del artículo, **sin seguir el scroll**, para mantener la lectura completamente despejada al bajar.
   - Tablet y mobile (`< 1024px`): una sola columna con índice colapsable nativo (`<details>`) compacto arriba del cuerpo, ficha de metadatos sobria al pie del artículo y visuales específicos de sección integrados sin duplicar el visual ya mostrado en la portada.

### Criterio para `F014`

La columna derecha de metadatos permanece **estática y limpia** al principio del cuerpo del artículo para no competir con la lectura durante el scroll. `ArticleLayout` y `ArticleToc` exponen `activeSectionId` (y `aria-current="location"` en el índice numerado sticky) como hook estructural para `F014`, que sincronizará el seguimiento de secciones y el cambio visual/contextual de forma discreta y accesible sin volver a fijar la ficha de metadatos ni reintroducir una imagen lateral que compita con el texto.

## Motivo

- Separa el momento de **apertura/identidad** (portada a sangre con valores en gran formato) del momento de **lectura profunda** (texto centrado con máximo espacio negativo).
- Aprovecha todo el alto del bloque superior para la ilustración sin dejar márgenes vacíos que la hagan parecer una tarjeta o libro enmarcado.
- Mantiene el índice numerado siempre accesible en el borde izquierdo mientras deja libre el borde derecho al avanzar en la lectura.
- Evita el falso final (*false floor*) mostrando de entrada que el artículo continúa estructurado debajo.
- Mantiene la ergonomía de lectura (65–75 caracteres centrados), el tema oscuro carbón + azul tecnológico ([D010](./D010-visual-identity.md)), la tipografía ([D011](./D011-typography.md)), el header estático ([D012](./D012-static-header.md)) y el funcionamiento completo sin JavaScript.

## Consecuencias

- [D008](./D008-article-layout.md) queda marcada como reemplazada por esta decisión.
- `docs/ARTICLES.md` adopta la arquitectura de dos bloques y el comportamiento asimétrico de scroll entre índice izquierdo (`sticky`) y ficha derecha (estática).
- Los tests unitarios y E2E de `F013` verifican explícitamente: integración del visual animado 16:9 a sangre de borde superior a inferior con difuminado protector que no tapa título ni resumen, fallback estático bajo `prefers-reduced-motion: reduce`, visibilidad del inicio del bloque inferior en el primer viewport desktop (*no false floor*), centrado de la columna de lectura con 65–75 caracteres, índice numerado sticky pegado a la izquierda, ficha de metadatos estática pegada a la derecha, reflow mobile/tablet/zoom 200% y lectura sin JavaScript.
