# Artículos

Guía estándar vigente para todos los artículos del sitio (ver [D022](./decisions/D022-article-editorial-layout.md)).

## Rutas y render

```text
/articulos/:slug
```

- Contenido MDX versionado en `src/content/articles/*.mdx` con frontmatter validado por Zod (`npm run validate:content`).
- HTML prerenderizado por artículo en build (`dist/articulos/<slug>/index.html`).
- Title, description, canonical y Open Graph propios.
- 404 real para slugs inexistentes.
- Borradores y placeholders no se publican como contenido real.

## Desktop (D022)

Dos bloques consecutivos en el flujo natural del documento (sin pinning ni scrolljacking), debajo del header estático ([D012](./decisions/D012-static-header.md)):

```text
┌──────────────────────────────────────────────────────────┐
│ Portada integrada 50/50 (deja asomar el bloque 2)        │
│ Título, summary, enlace         Visual animado 16:9      │
│ alineados a --page-max  ~~~~~~  difuminado sobre canvas  │
├─────────────┬─────────────────────────────┬──────────────┤
│ Índice      │ Artículo centrado           │ Ficha meta   │
│ numerado    │ 65–75 caracteres aprox.     │ (fecha, sec, │
│ (sticky,    │ (--measure-prose: 34rem)    │ temas — solo │
│ borde izq.) │                             │ arriba, der.)│
└─────────────┴─────────────────────────────┴──────────────┘
```

- **Portada integrada (`ArticleHero`):** lienzo unificado sobre `--color-canvas` (`#080b10`) sin muro vertical divisorio, con equilibrio ~50/50:
  - Izquierda: título `<h1>`, resumen (`summary`) e invitación sutil (`#cuerpo-articulo`) alineados al eje centrado `max-w-(--page-max)` (misma línea vertical que `SiteHeader`), sin badge de categoría arriba del título.
  - Derecha: video animado de valores 16:9 en bucle infinito sin corte (`public/media/values/be-kind.mp4`) integrado con `mix-blend-mode: lighten`, máscaras difuminadas en bordes y velo protector detrás de la tipografía, sin tapar título/resumen ni «BE KIND».
  - Exclusión mutua por CSS: `<video poster="...">` (`hidden motion-safe:block`) y `<picture>` (`motion-safe:hidden`) nunca se pintan al mismo tiempo, evitando sangrado del póster bajo `lighten` y garantizando fallback estático con `prefers-reduced-motion: reduce` incluso sin JavaScript.
  - Altura calibrada (`clamp(26rem, 68dvh, 40rem)`) para dejar visible el inicio del cuerpo inferior en el primer pantallazo y evitar un falso final (*false floor*).
- **Cuerpo en tres columnas a ancho completo (`#cuerpo-articulo`):** lectura centrada (`--measure-prose: 34rem`, ~68–72 caracteres por línea en Geist Variable a 16px), índice numerado discreto y `sticky` pegado al borde izquierdo (`ArticleToc`), y ficha técnica de metadatos estática pegada al borde derecho (`ArticleMetaRail`, queda arriba y no sigue el scroll).
- No saltar scroll ni interrumpir lectura.
- El artículo es completamente comprensible y navegable si JavaScript está desactivado.

## Mobile y tablet (`< 1024px`)

- Una sola columna limpia, sin sticky lateral.
- Portada apilada (título, resumen, enlace + visual panorámico 16:9 a ancho completo difuminado arriba y abajo), seguida de un índice colapsable nativo (`<details>`), el cuerpo de lectura, la ficha de metadatos sobria y «Volver a la home» al cierre.
- Visuales específicos de sección (cuando un artículo declara una `image` distinta a la portada) se integran junto a su encabezado sin duplicar el visual principal.
- Sin texto comprimido ni overflow horizontal en `768px`, `390px`, `320px` o zoom `200%`.

## Estándar para crear nuevos artículos

Todo archivo nuevo en `src/content/articles/<slug>.mdx` queda cubierto automáticamente por el layout de [D022](./decisions/D022-article-editorial-layout.md):

1. Definir frontmatter válido (`slug`, `title`, `summary`, `section`, `publishedAt`, `tags`, `visuals`, etc., según `docs/CONTENT.md`).
2. Escribir los encabezados `##` del cuerpo con los mismos IDs referenciados en `visuals[].sectionId`; `rehypeAsciiHeadingIds` (`src/lib/rehype-heading-ids.ts`) genera automáticamente los `id` del DOM y el índice numerado en build.
3. Si los `visuals` no declaran una `image` propia, el artículo hereda por defecto la escena animada de valores (`src/data/value-visuals.ts`); si se declara una `image` propia en frontmatter, esa imagen reemplaza el visual por defecto sin superponer el video.
4. Validar con `npm run validate:content` y `npm run build` (prerender automático de la nueva ruta).

### Referencia técnica implementada en F013

- **Encabezados compilados:** `src/lib/rehype-heading-ids.ts`, `src/lib/articles.ts`.
- **Asset por defecto de valores:** original `assets/values/be_kindanimated(1).mp4`; variantes web en `public/media/values/be-kind.mp4` (H.264 `faststart` silencioso, bucle infinito con crossfade de 2 s) y `public/images/values/be-kind-poster.{avif,webp,jpg}` (`1280×720`), declaradas en `src/data/value-visuals.ts`.
- **Componentes y estilos:** `src/components/article/ArticleLayout.tsx`, `ArticleHero.tsx`, `ArticleVisualCard.tsx`, `ArticleToc.tsx`, `ArticleMetaRail.tsx`, `ArticleMdxContent.tsx` y `src/styles/article.css`.

## Estructura editorial por tipo de artículo

### Proyectos (frutos): caso de estudio

1. Contexto y problema.
2. Rol de Emilio.
3. Tecnologías y razones relevantes.
4. Decisiones y trade-offs.
5. Dificultades y soluciones.
6. Resultado demostrable.
7. Capturas, demo y repositorio autorizados.

No inventar métricas. Para RR. HH., explicar el significado de decisiones técnicas sin convertir el artículo en documentación de librería.

### Raíces y tronco (formación)

- Contexto.
- Experiencia o aprendizaje.
- Influencia posterior.
- Proyectos relacionados.
- Reflexión personal clara.

No forzar estas historias al formato de caso de estudio ni transformar recuerdos en una lista de skills.

## Visuales y valores

- La portada de cada artículo presenta el visual de valores en gran formato integrado al lienzo oscuro. Incorporar estos visuales también en la home es una decisión posterior y una feature separada.
- Derechos y accesibilidad para cualquier imagen o video nuevo:
  - No asumir derechos de publicación; usar arte propio, encargado o con licencia verificada.
  - Mantener las frases importantes accesibles en texto HTML/alt descriptivo (o `alt=""` si una pieza es puramente decorativa).
  - Respetar siempre `prefers-reduced-motion: reduce` con una vista estática equivalente.
