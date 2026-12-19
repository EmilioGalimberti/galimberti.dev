# Artículos

## Rutas y render

```text
/articulos/:slug
```

- Contenido MDX versionado.
- HTML prerenderizado por artículo.
- Title, description, canonical y Open Graph propios.
- 404 para slugs inexistentes.
- Borradores y placeholders no se publican como contenido real.

## Desktop (D022)

Dos bloques consecutivos en el flujo natural del documento (sin pinning ni scrolljacking):

```text
┌──────────────────────────────────────────────────────────┐
│ Portada split de apertura (deja asomar el bloque 2)      │
│ Categoría, título, summary,       │ Visual de valores    │
│ invitación sutil a leer           │ (proporción vertical)│
├─────────────┬─────────────────────┴───────┬──────────────┤
│ Índice      │ Artículo centrado           │ Ficha meta   │
│ numerado    │ 65–75 caracteres aprox.     │ (fecha, sec, │
│ (sticky)    │                             │ temas) +     │
│             │                             │ nota F014    │
└─────────────┴─────────────────────────────┴──────────────┘
```

- **Portada split:** presenta categoría, título `<h1>`, resumen (`summary`) e invitación sutil (`#cuerpo-articulo`) a la izquierda, y la pieza de valores en gran formato respetando su orientación vertical a la derecha. Su altura deja visible el inicio del cuerpo inferior en el primer pantallazo para evitar un falso final (*false floor*).
- **Cuerpo en tres columnas:** lectura centrada (`--measure-prose: 34rem`, ~68–72 caracteres por línea), índice numerado discreto y `sticky` a la izquierda, y ficha técnica de metadatos `sticky` con separadores finos a la derecha (más espacio contextual sobrio preparado para `F014`).
- No saltar scroll ni interrumpir lectura.
- El artículo sigue siendo completamente comprensible y navegable si JavaScript falla.

## Mobile y tablet

- Una sola columna limpia, sin sticky lateral.
- Portada apilada (introducción editorial + visual de valores en proporción vertical) seguida de un índice colapsable nativo (`<details>`), el cuerpo de lectura y la ficha de metadatos sobria al cierre.
- Visuales específicos de sección (cuando aportan una imagen distinta a la portada) se integran junto a su encabezado sin duplicar el visual principal.
- Sin texto comprimido por grillas multicolumna ni overflow horizontal a 320px o zoom 200%.

### Implementado en F013

- **Metadatos de encabezados compilados (`src/lib/rehype-heading-ids.ts`, `src/lib/articles.ts`):** `rehypeAsciiHeadingIds` exporta `headings` (`{ id, text, depth }`) en build desde cada `.mdx` usando la misma función `slugifyHeading()` que asigna los `id` en el DOM, manteniendo sincronizados el índice numerado, las anclas `#id` y los visuales de `F014` sin cargar Markdown crudo en el cliente.
- **Asset de valores (`assets/values/be_kind.jpg`, `public/images/values/be-kind.*`, `src/data/value-visuals.ts`):** el original permanece intacto en `assets/values/` y sus variantes optimizadas (`avif`, `webp`, `jpg`) se sirven con dimensiones declaradas (`736×1308`) como visual de valores por defecto cuando un artículo aún no declara una imagen propia.
- **Layout editorial en dos bloques (`src/components/article/ArticleLayout.tsx`, `ArticleHero.tsx`, `ArticleToc.tsx`, `ArticleMetaRail.tsx`, `ArticleMdxContent.tsx`, `ArticleVisualCard.tsx`):**
  - **Bloque 1 (`ArticleHero`):** portada split alineada a `--page-max` (`72rem`) con categoría (`Raíces`/`Tronco`/`Frutos`), `<h1>`, `summary` y enlace `#cuerpo-articulo` a la izquierda; ilustración de valores vertical (`aspect-[7/10]`, alto `clamp(23rem, 62dvh, 38rem)`) a la derecha. Deja asomar el separador y el arranque del cuerpo editorial en el primer viewport desktop.
  - **Bloque 2 (`#cuerpo-articulo`):** desde `lg` (`1024px`), grilla simétrica de tres columnas (`minmax(10.5rem, 1fr) minmax(0, var(--measure-prose)) minmax(10.5rem, 1fr)`) con índice numerado `sticky` a la izquierda (`ArticleToc`), lectura centrada de ~70 caracteres por línea en Geist Variable al centro (`ArticleMdxContent`) y ficha técnica `sticky` con separadores finos + nota contextual discreta preparada para `F014` a la derecha (`ArticleMetaRail`).
  - Por debajo de `1024px` (tablet `768px`, zoom `200%`, mobile `390px` y `320px`): una sola columna sin sticky lateral, `<details>` nativo para el índice, cuerpo completo y ficha de metadatos sobria al final.

## Proyectos: caso de estudio

1. Contexto y problema.
2. Rol de Emilio.
3. Tecnologías y razones relevantes.
4. Decisiones y trade-offs.
5. Dificultades y soluciones.
6. Resultado demostrable.
7. Capturas, demo y repositorio autorizados.

No inventar métricas. Para RR. HH., explicar el significado de decisiones técnicas sin convertir el artículo en documentación de librería.

## Raíces y formación

- Contexto.
- Experiencia o aprendizaje.
- Influencia posterior.
- Proyectos relacionados.
- Reflexión personal clara.

No forzar estas historias al formato de caso de estudio ni transformar recuerdos en una lista de skills.

## Visuales y valores

La primera ubicación de imágenes/frases de valores es el panel del artículo. Incorporarlas también a la home es una decisión posterior y una feature separada.

Si se consideran imágenes de Frieren u otras obras:

- No asumir derechos de publicación.
- Confirmar licencia/autorización o usar arte propio, encargado o licenciado.
- Mantener frases importantes como texto HTML.
- Proveer alt útil o `alt=""` si son decorativas.
