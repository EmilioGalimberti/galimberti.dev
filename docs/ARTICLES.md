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

## Desktop

```text
┌───────────────────────────────────────────────┐
│ Título, categoría y descripción               │
├──────────────────────────┬────────────────────┤
│ Artículo                 │ Visual sticky      │
│ 65–75 caracteres aprox.  │ Imagen y frase     │
└──────────────────────────┴────────────────────┘
```

- Lectura a la izquierda.
- Visual a la derecha.
- El cambio de visual puede responder a la sección visible.
- No saltar scroll ni interrumpir lectura.
- El artículo sigue siendo comprensible si el visual no cambia o JavaScript falla.

## Mobile

- Una sola columna.
- Sin sticky lateral.
- Visuales integrados cerca de su sección.
- Sin texto comprimido por una grilla de dos columnas.

### Implementado en F013

- **Metadatos de encabezados compilados (`src/lib/rehype-heading-ids.ts`, `src/lib/articles.ts`):** `rehypeAsciiHeadingIds` exporta `headings` (`{ id, text, depth }`) en build desde cada `.mdx` usando la misma función `slugifyHeading()` que asigna los `id` en el DOM, manteniendo sincronizados los encabezados y la correspondencia de visuales para deep-linking y F014 sin cargar Markdown crudo en el cliente.
- **Asset de valores (`assets/values/be_kind.jpg`, `public/images/values/be-kind.*`, `src/data/value-visuals.ts`):** el original permanece intacto en `assets/values/` y sus variantes optimizadas (`avif`, `webp`, `jpg`) se sirven con dimensiones declaradas (`736×1308`) como visual de valores por defecto cuando un artículo aún no declara una imagen propia por sección.
- **Layout responsive minimalista 50 / 50 (`src/components/article/ArticleLayout.tsx`, `ArticleMdxContent.tsx`, `ArticleVisualPanel.tsx`, `ArticleVisualCard.tsx`):**
  - Desde `lg` (`1024px`): grilla a pantalla completa dividida exactamente en dos mitades (`lg:grid-cols-2`). La mitad izquierda muestra únicamente el título `<h1>` y el cuerpo de lectura en Geist Variable (`--measure-prose: 34rem`, ~70 caracteres reales por línea a 16px), sin metadatos visibles (categoría, fecha, resumen, etiquetas, índice lateral ni avisos extra en el header). La mitad derecha muestra a sangre la imagen de valores en un contenedor `sticky` (`top: 0`, `h-dvh`) sin tarjetas, contadores ni etiquetas encima, preparado para recibir `activeSectionId` reactivo en F014.
  - Por debajo de `1024px` (tablet `768px`, zoom `200%`, mobile `390px` y `320px`): una sola columna sin sticky lateral, con el visual integrado de forma limpia junto a su sección sin JavaScript ni duplicación de la misma imagen.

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
