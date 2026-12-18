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

## Fixtures de prototipo

El usuario autorizó texto inventado para mostrar la experiencia. Todo fixture:

- Usa `isPlaceholder: true` o equivalente.
- Evita clientes, métricas y logros ficticios verosímiles.
- Es claramente reemplazable desde datos/MDX.
- No se presenta como historia real en producción.
- Se detecta en la validación previa al release.

### Implementado en F010

Fuentes editables separadas de los componentes visuales:

- **Artículos MDX de prototipo (`src/content/articles/*.mdx`):** 10 fixtures publicados con `isPlaceholder: true`, `placeholderNote` y aviso explícito en el cuerpo — 3 de `raiz`, 4 de `tronco` y 3 de `fruto` (alineados a la densidad inicial de `docs/TREE.md`). Cada `visuals[].sectionId` coincide con un encabezado `##` del artículo y omite `cover`/`image` hasta contar con assets verificados (evitando 404).
- **Textos de home y bandas del árbol (`src/data/prototype-home.ts`):** `prototypeHomeContent` centraliza el aviso de prototipo, las 3 descripciones de banda (`raiz`, `tronco`, `fruto`) y las 4 secciones de home (`trayectoria`, `proyectos`, `sobre-mi`, `contacto`), todas con `isPlaceholder: true` y `placeholderNote`.
- **Validación e inventario (`src/lib/prototype-content.ts` + `tests/unit/content-fixtures.test.ts`):** `parseArticleFixtureMdx()`, `validateArticleFixtures()`, `validatePrototypeHomeContent()` y `collectPlaceholders()` verifican el marcado `isPlaceholder: true`, slugs únicos y alineados al nombre de archivo, `summary` distinto del título, correspondencia entre `visuals[].sectionId` y encabezados, ausencia de patrones de relleno/métricas/clientes ficticios y desacoplamiento respecto de `src/components/` y `src/pages/`.

El loader MDX en Vite, el esquema Zod y `npm run validate:content` llegan en F011 reutilizando estos mismos archivos.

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

## Contenido inicial para prototipo

- Raíces: valores, escuela y primeros intereses ficticios marcados como demo.
- Tronco: materias/aprendizajes de demostración, sin afirmar que Emilio las cursó si no se confirmó.
- Frutos: proyectos de muestra explícitamente ficticios, sin clientes ni resultados reales inventados.

## Contenido real requerido antes del release

- Biografía y raíces confirmadas.
- Materias y proyectos académicos reales.
- Proyectos freelance/personales publicables.
- GitHub, LinkedIn, email y decisión sobre CV.
- Imágenes y frases con derechos claros.
