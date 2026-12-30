# Contenido y modelo de datos

## MDX

El frontmatter se valida en build. Ejemplo orientativo:

```yaml
---
title: "Nombre"
slug: "nombre"
summary: "Resumen breve."
section: "raiz" # raiz | tronco | fruto
date: "2026-12-08"
tags: ["aprendizaje"]
published: true
isPlaceholder: true
cover: "/images/articles/nombre/cover.webp"
visuals:
  - sectionId: "valores"
    image: "/images/articles/nombre/valores.webp"
    alt: "Descripción"
    caption: "Reflexión"
---
```

El esquema definitivo puede simplificarse, pero debe tener una única fuente y errores comprensibles.

### Implementado en F011

- **Esquema único (`src/lib/content-schema.ts`):** `articleFrontmatterSchema` y `articleVisualSchema` en Zod v4 (`zod`) validan `title`, `slug` (kebab-case ASCII), `summary` (40–220 caracteres, distinto del título), `section` (`raiz | tronco | fruto`), `date` (fecha calendario ISO válida), `tags` (sin duplicados), `published`, `isPlaceholder` (exige `placeholderNote` de al menos 20 caracteres cuando es `true`), `cover` opcional y `visuals` (al menos un ítem, `sectionId` único y `alt` obligatorio cuando hay `image`). `validateArticleCollection()` agrega unicidad global de `slug`, coincidencia archivo ↔ `slug`, correspondencia `visuals[].sectionId` ↔ encabezados `##`/`###` y verificación de assets locales en `public/`.
- **Compilación MDX en Vite 8 + React 19 (`vite.config.ts`, `vitest.config.ts`, `src/lib/rehype-heading-ids.ts`, `src/types/mdx.d.ts`):** `@mdx-js/rollup` (`enforce: 'pre'`) con `remark-frontmatter`, `remark-mdx-frontmatter` (`export const frontmatter`) y el plugin `rehypeAsciiHeadingIds` (asigna `id` ASCII idéntico a `slugifyHeading()`, sincronizando encabezados con tildes como `## Reflexión` → `#reflexion`). El plugin `contentValidationPlugin()` frena `npm run build` y recargas de dev ante cualquier error de contenido o slug duplicado.
- **Loader tipado (`src/lib/articles.ts`):** carga `src/content/articles/*.mdx` vía `import.meta.glob`, valida módulos con el mismo esquema único y expone `getAllArticles()`, `getPublishedArticles()`, `getPublishedArticleSlugs()`, `getArticleBySlug()` y `getArticlesBySection()`.
- **Validador CLI (`scripts/validate-content.mjs`):** expuesto como `npm run validate:content` e integrado en `npm run check`. Usa `yaml` y el mismo `src/lib/content-schema.ts` directamente sobre Node 22.

## Contenido editorial y seguimiento interno (`D024`)

`galimberti.dev` es el portafolio final de Emilio, no un prototipo ni un MVP ([D024](./decisions/D024-final-portfolio-no-prototype-ui.md)):

- La interfaz visible **nunca** muestra carteles, badges ni textos hablando de «prototipo», «MVP», «muestra» o «ejemplo ficticio».
- Todo texto editorial evita inventar clientes, métricas, empleos o logros no confirmados.
- Las fuentes editables viven separadas de los componentes visuales para actualizar cada artículo o sección sin tocar UI.
- El campo interno `isPlaceholder` (y `placeholderNote`) en frontmatter/datos se conserva únicamente para auditoría interna y validación de publicación (`npm run validate:content`), jamás renderizado al visitante.

### Implementado en F010 y actualizado por D024

Fuentes editables separadas de los componentes visuales:

- **Artículos MDX (`src/content/articles/*.mdx`):** 10 artículos publicados — 3 de `raiz`, 4 de `tronco` y 3 de `fruto` (alineados a la densidad inicial de `docs/TREE.md`), redactados sin menciones visibles a «prototipo» ni «proyecto demo» y con `isPlaceholder: true` + `placeholderNote` exclusivamente en frontmatter interno mientras esperan el material definitivo de Emilio. Cada `visuals[].sectionId` coincide con un encabezado `##` del artículo y omite `cover`/`image` hasta contar con assets verificados (evitando 404).
- **Textos de home y bandas del árbol (`src/data/prototype-home.ts`):** `prototypeHomeContent` centraliza las 3 descripciones de banda (`raiz`, `tronco`, `fruto`) y las 4 secciones de home (`trayectoria`, `proyectos`, `sobre-mi`, `contacto`) con redacción final para RR. HH., manteniendo `isPlaceholder` solo como metadato interno de auditoría.
- **Validación e inventario (`src/lib/prototype-content.ts` + `tests/unit/content-fixtures.test.ts`):** `parseArticleFixtureMdx()`, `validateArticleFixtures()`, `validatePrototypeHomeContent()` y `collectPlaceholders()` verifican metadatos internos, slugs únicos y alineados al nombre de archivo, `summary` distinto del título, correspondencia entre `visuals[].sectionId` y encabezados, ausencia de patrones de relleno/métricas/clientes ficticios, ausencia de lenguaje de prototipo visible y desacoplamiento respecto de `src/components/` y `src/pages/`.

La validación estructural de frontmatter y visuales delega desde F011 en `src/lib/content-schema.ts`.

## Nodos del árbol

```ts
type TreeNode = {
  id: string;
  title: string;
  summary: string;
  slug: string;
  section: "raiz" | "tronco" | "fruto";
  position: { x: number; y: number };
};
```

Validaciones:

- IDs y slugs únicos.
- Cada slug apunta a un artículo publicado válido.
- Cada nodo visible tiene destino.
- Coordenadas dentro del `viewBox`.
- Sin resúmenes que repitan solamente el título.
- Las posiciones iniciales pueden ser manuales; un layout automático no es requisito.

### Implementado en F015

- **Esquema e integridad (`src/lib/tree-schema.ts`):** `treeDatasetSchema`, `treeNodeDefinitionSchema`, `treeViewBoxSchema` y `validateTreeData()` / `resolveTreeData()` validan el contrato `TreeNode` (`id`, `title`, `summary`, `slug`, `section`, `position`, más `href` canónico vía `paths.article(slug)`, `order` e `isPlaceholder`), unicidad de `id`, `slug` y coordenadas exactas, pertenencia al `viewBox`, existencia y publicación (`published: true`) de cada artículo destino, coincidencia de sección nodo ↔ artículo, ausencia de artículos publicados huérfanos y resúmenes distintos del título.
- **Fuente única de estructura (`src/data/tree.ts`):** define `TREE_VIEWBOX` (`0 0 1000 900`) y los 10 nodos (`raiz=3`, `tronco=4`, `fruto=3`) sin duplicar el texto editorial de los MDX; `title`, `summary` e `isPlaceholder` se resuelven desde cada artículo y admiten overrides validados solo si se necesitan.
- **Loader compartido (`src/lib/tree.ts`):** `getTree()`, `getTreeNodes()`, `getTreeSections()`, `getTreeNodesBySection()`, `getTreeNodeById()` y `getTreeNodeBySlug()` exponen los mismos objetos `TreeNode` y grupos ordenados (`raiz` → `tronco` → `fruto`) con metadatos de `prototypeHomeContent.bands`, listos para ser consumidos tanto por el árbol SVG desktop (F016/F017) como por la lista mobile equivalente (F018).
- **Validación en CLI y build (`scripts/validate-content.mjs`, `vite.config.ts`):** `npm run validate:content` y `npm run build` validan conjuntamente artículos MDX y relaciones del árbol; el CLI acepta `--tree <ruta>` para validar fixtures alternativos en pruebas.

## Datos de contacto

Centralizar GitHub, LinkedIn, email y CV en configuración. Los valores desconocidos se omiten o quedan explícitamente pendientes; nunca se rellenan con URLs que parezcan reales.

GitHub puede confirmarse desde el remote del repositorio, pero otros datos requieren material del usuario.

### Implementado en F006

Fuente única: `src/data/contact.ts`. El pie (`components/layout/SiteFooter.tsx`) no lee strings
crudos: pasa por `resolveContact()` en `src/lib/contact.ts`, que devuelve solo entradas válidas con
`label`, `href` y `kind`.

| Campo | Valor hoy | Criterio de validez | Origen |
|---|---|---|---|
| `github` | `https://github.com/EmilioGalimberti` | https, host `github.com`, un solo segmento de path (perfil, no repo), sin query ni hash | confirmado: remote de `origin` + cuenta `User` verificada en la API de GitHub (2026-12-12) |
| `linkedin` | `https://www.linkedin.com/in/emiliogalimberti` | https, host `linkedin.com`/`www.linkedin.com`, path `/in/…` | aportado por Emilio. LinkedIn responde **999** a clientes anónimos, así que no es verificable desde un script |
| `cv` | `https://drive.google.com/file/d/1OTw8sWwfBJdGj1EnLqBwLSIAKwwvqLJ6/view` | `.pdf` del sitio (`/cv/….pdf`), `.pdf` remoto, o archivo de Google Drive (`/file/d/<id>/view`) | aportado por Emilio y **verificado público** el 2026-12-12 (HTTP 200, título `CVEmilioGalimbertiEspañol.pdf`) |
| `email` | vacío | dirección sin dominio de plantilla; se normaliza un `mailto:` ya escrito | pendiente: F034 define la casilla del dominio |

Se acepta el modo humano de escribir los datos y se normaliza: un host sin protocolo pasa a https, la
barra final de un perfil se quita y el `?usp=sharing` de Drive se descarta dejando el enlace canónico.
Lo que no tiene host válido (`../cv.pdf`, `localhost`, un nombre suelto) se rechaza, porque `URL`
normaliza esas formas a destinos engañosos.

**Nada se descarta en silencio.** `describeContactIssues()` devuelve, para cada campo escrito pero
inutilizable, la razón en texto claro (`se espera https://www.linkedin.com/in/<usuario>`, `parece una
plantilla`, …), y `tests/unit/contact.test.ts` afirma que la config real no tiene ningún problema: un
dato mal formado rompe `npm run check` en vez de dejar el footer mudo. Eso fue exactamente lo que
pasó la primera vez que se cargaron LinkedIn y el CV.

Un campo **vacío** no es un problema: significa "todavía no lo tenemos" y omite el enlace a propósito
(regla 6 de `AGENTS.md`).

## Contenido base actual

- Raíces: valores, hábitos de estudio y forma de colaborar, sin avisos visibles de prototipo.
- Tronco: aprendizajes centrales de Ingeniería en Sistemas, sin afirmar materias ni calificaciones no confirmadas.
- Frutos: casos de estudio redactados en torno al problema y criterio técnico, sin clientes ni métricas inventadas.

## Contenido real requerido antes del release

- Biografía y raíces confirmadas.
- Materias y proyectos académicos reales.
- Proyectos freelance/personales publicables.
- GitHub, LinkedIn, email y decisión sobre CV.
- Imágenes y frases con derechos claros.
