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
