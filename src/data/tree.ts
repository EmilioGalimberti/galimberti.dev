import type { TreeDataset, TreeViewBox } from '../lib/tree-schema.ts'

/**
 * Fuente única de estructura y coordenadas del árbol navegable (F015).
 *
 * Separación de responsabilidades (`docs/ARCHITECTURE.md`, `docs/TREE.md`,
 * `docs/decisions/D005-svg-tree.md`):
 * - Este módulo define únicamente el `viewBox`, los identificadores estables de
 *   cada nodo, su orden narrativo por sección y sus coordenadas `(x, y)`.
 * - El texto editorial (`title`, `summary`, `isPlaceholder`) se hereda por
 *   defecto desde el frontmatter del artículo MDX apuntado por `slug`, evitando
 *   duplicar contenido entre el árbol, los artículos y la lista mobile.
 * - Un nodo puede declarar `title` o `summary` propios solo si alguna vista
 *   necesita una síntesis distinta; ambos pasan por la misma validación.
 */

export const TREE_VIEWBOX: TreeViewBox = {
  minX: 0,
  minY: 0,
  width: 1000,
  height: 900,
}

export const treeDataset: TreeDataset = {
  viewBox: TREE_VIEWBOX,
  nodes: [
    // Raíces — base inferior del árbol (orden narrativo izquierda → centro → derecha)
    {
      id: 'raiz-curiosidad',
      slug: 'raiz-curiosidad-por-los-sistemas',
      section: 'raiz',
      position: { x: 250, y: 745 },
    },
    {
      id: 'raiz-orden',
      slug: 'raiz-orden-y-documentacion',
      section: 'raiz',
      position: { x: 500, y: 795 },
    },
    {
      id: 'raiz-equipo',
      slug: 'raiz-trabajo-en-equipo-inicial',
      section: 'raiz',
      position: { x: 750, y: 745 },
    },

    // Tronco — eje central ascendente (fundamentos → modelado → web/datos → calidad)
    {
      id: 'tronco-fundamentos',
      slug: 'tronco-fundamentos-y-legibilidad',
      section: 'tronco',
      position: { x: 430, y: 610 },
    },
    {
      id: 'tronco-modelado',
      slug: 'tronco-modelado-antes-de-programar',
      section: 'tronco',
      position: { x: 575, y: 530 },
    },
    {
      id: 'tronco-flujo-web',
      slug: 'tronco-flujo-web-y-datos',
      section: 'tronco',
      position: { x: 425, y: 445 },
    },
    {
      id: 'tronco-calidad',
      slug: 'tronco-pruebas-y-criterio-de-calidad',
      section: 'tronco',
      position: { x: 570, y: 365 },
    },

    // Frutos — copa superior distribuida sobre las ramas
    {
      id: 'fruto-organizador',
      slug: 'fruto-organizador-estudio-demo',
      section: 'fruto',
      position: { x: 240, y: 245 },
    },
    {
      id: 'fruto-agenda',
      slug: 'fruto-agenda-taller-demo',
      section: 'fruto',
      position: { x: 500, y: 150 },
    },
    {
      id: 'fruto-catalogo',
      slug: 'fruto-catalogo-biblioteca-demo',
      section: 'fruto',
      position: { x: 760, y: 245 },
    },
  ],
}
