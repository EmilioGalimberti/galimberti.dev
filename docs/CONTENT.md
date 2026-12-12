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

| Campo | Valor hoy | Criterio de validez | Quién lo completa |
|---|---|---|---|
| `github` | `https://github.com/EmilioGalimberti` | https, host `github.com`, un solo segmento de path (perfil, no repo), sin query ni hash | confirmado: remote de `origin` + cuenta `User` verificada en la API de GitHub (2026-12-12) |
| `email` | vacío | dirección sin dominio de plantilla; se normaliza un `mailto:` ya escrito | F034 (casilla del dominio) |
| `linkedin` | vacío | https, host `linkedin.com`/`www.linkedin.com`, path `/in/…` | F035 |
| `cv` | vacío | `.pdf` del sitio (`/cv/….pdf`) o https remoto | F035 decide si se publica |

Se descarta sin error visible: campo ausente o en blanco, marcadores de plantilla (`example.`,
`dominio.`, `tu-`, `TODO`, `pendiente`), `http://`, URLs con query o hash, y cualquier forma que no
calce el patrón. Un dato inválido **omite el enlace**; nunca produce `href=""`, `href="#"` ni un
perfil verosímil pero falso.

El footer muestra copyright + lo que la config aprueba. Con los datos de hoy eso es una línea de
copyright y un enlace a GitHub: es el estado correcto, no un footer incompleto.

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
