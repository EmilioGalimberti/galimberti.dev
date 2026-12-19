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
│ Título, summary, invitación       │ Visual de valores    │
│ sutil a leer                      │ a sangre (arriba →   │
│                                   │ línea del artículo)  │
├─────────────┬─────────────────────┴───────┬──────────────┤
│ Índice      │ Artículo centrado           │ Ficha meta   │
│ numerado    │ 65–75 caracteres aprox.     │ (fecha, sec, │
│ (sticky,    │                             │ temas — solo │
│ borde izq.) │                             │ arriba, der.)│
└─────────────┴─────────────────────────────┴──────────────┘
```

- **Portada integrada:** presenta título `<h1>`, resumen (`summary`) e invitación sutil (`#cuerpo-articulo`) a la izquierda sobre el lienzo oscuro, integrando desde la derecha el video animado de valores 16:9 a sangre de arriba abajo con difuminación suave en sus bordes y velo protector detrás de la tipografía, sin tapar el título/resumen ni el texto «BE KIND». Bajo `prefers-reduced-motion: reduce`, el video se oculta y permanece visible únicamente el poster estático. Su altura deja visible el inicio del cuerpo inferior en el primer pantallazo para evitar un falso final (*false floor*).
- **Cuerpo en tres columnas a ancho completo:** lectura centrada (`--measure-prose: 34rem`, ~68–72 caracteres por línea), índice numerado discreto y `sticky` pegado al borde izquierdo, y ficha técnica de metadatos estática pegada al borde derecho (queda arriba, sin seguir el scroll).
- No saltar scroll ni interrumpir lectura.
- El artículo sigue siendo completamente comprensible y navegable si JavaScript falla.

## Mobile y tablet

- Una sola columna limpia, sin sticky lateral.
- Portada apilada (introducción editorial + visual animado panorámico 16:9 difuminado a ancho completo) seguida de un índice colapsable nativo (`<details>`), el cuerpo de lectura y la ficha de metadatos sobria al cierre.
- Visuales específicos de sección (cuando aportan una imagen distinta a la portada) se integran junto a su encabezado sin duplicar el visual principal.
- Sin texto comprimido por grillas multicolumna ni overflow horizontal a 320px o zoom 200%.

### Implementado en F013

- **Metadatos de encabezados compilados (`src/lib/rehype-heading-ids.ts`, `src/lib/articles.ts`):** `rehypeAsciiHeadingIds` exporta `headings` (`{ id, text, depth }`) en build desde cada `.mdx` usando la misma función `slugifyHeading()` que asigna los `id` en el DOM, manteniendo sincronizados el índice numerado, las anclas `#id` y los hooks de `F014` sin cargar Markdown crudo en el cliente.
- **Asset de valores (`assets/values/be_kindanimated(1).mp4`, `public/media/values/be-kind.mp4`, `public/images/values/be-kind-poster.*`, `src/data/value-visuals.ts`):** los originales permanecen intactos en `assets/values/` y se sirve un video H.264 `faststart` silencioso con bucle infinito sin cortes (crossfade de 2 s en extremos preservando la fluidez completa de nubes y estrellas) junto con un poster del primer cuadro (`1280×720` en `avif`, `webp` y `jpg`) para pintar sin CLS y servir de vista estática bajo `prefers-reduced-motion: reduce`.
- **Layout editorial en dos bloques (`src/components/article/ArticleLayout.tsx`, `ArticleHero.tsx`, `ArticleToc.tsx`, `ArticleMetaRail.tsx`, `ArticleMdxContent.tsx`, `ArticleVisualCard.tsx`, `src/styles/article.css`):**
  - **Bloque 1 (`ArticleHero`):** portada integrada a ancho completo (`lg:h-[clamp(26rem,68dvh,40rem)]`) sobre `--color-canvas` con equilibrio visual 50/50: `<h1>`, `summary` y enlace `#cuerpo-articulo` alineados al eje centrado `max-w-(--page-max)` (con `SiteHeader`); video animado en bucle infinito a sangre desde la derecha con `mix-blend-mode: lighten`, máscara difuminada en bordes y velo protector detrás de la tipografía que deja nítido «BE KIND» y el horizonte. Deja asomar el separador y el arranque del cuerpo editorial en el primer viewport desktop.
  - **Bloque 2 (`#cuerpo-articulo`):** desde `lg` (`1024px`), grilla simétrica a ancho completo (`minmax(11rem, 1fr) minmax(0, var(--measure-prose)) minmax(11rem, 1fr)`) con índice numerado `sticky` pegado al borde izquierdo (`ArticleToc`, con `activeSectionId` listo para `F014`), lectura centrada de ~70 caracteres por línea en Geist Variable al centro (`ArticleMdxContent`) y ficha técnica estática pegada al borde derecho (`ArticleMetaRail`, sin seguir el scroll).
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
