import type { ResolvedTree, TreeSection, TreeSectionGroup } from './tree-schema.ts'

/**
 * Helpers puros de estructura y geometría para la representación mobile
 * simplificada y la lista equivalente del árbol narrativo (F018).
 *
 * No importa APIs del DOM ni duplica contenido editorial: toda etiqueta,
 * resumen y destino proviene directamente de `ResolvedTree` (`src/lib/tree.ts`).
 */

export const MOBILE_TREE_VIEWBOX = {
  width: 160,
  height: 176,
} as const

export const MOBILE_TREE_VIEWBOX_ATTR = `0 0 ${MOBILE_TREE_VIEWBOX.width} ${MOBILE_TREE_VIEWBOX.height}`

export const MOBILE_TREE_HORIZON_Y = 126
export const MOBILE_TREE_SPINE_X = 80

export const TREE_MOBILE_SECTION_ANCHORS: Readonly<Record<TreeSection, string>> = {
  raiz: 'arbol-raiz',
  tronco: 'arbol-tronco',
  fruto: 'arbol-fruto',
}

/**
 * Orden visual de arriba hacia abajo en el esquema simplificado del árbol:
 * copa (`fruto`) → eje central (`tronco`) → base subterránea (`raiz`).
 * La lista equivalente mantiene el orden narrativo canónico de `tree.sections`
 * (`raiz` → `tronco` → `fruto`).
 */
export const MOBILE_DIAGRAM_SECTION_ORDER: readonly TreeSection[] = ['fruto', 'tronco', 'raiz']

export type MobileStratumMarker = {
  readonly nodeId: string
  readonly section: TreeSection
  readonly x: number
  readonly y: number
}

export type MobileTreeStratum = {
  readonly section: TreeSection
  readonly label: string
  readonly anchorId: string
  readonly count: number
  readonly markers: readonly MobileStratumMarker[]
}

export type MobileTreePath = {
  readonly id: string
  readonly kind: 'horizon' | 'spine' | 'raiz' | 'tronco' | 'fruto'
  readonly d: string
}

export function getMobileSectionAnchorId(section: TreeSection): string {
  return TREE_MOBILE_SECTION_ANCHORS[section]
}

export function formatArticleCountLabel(count: number): string {
  return `${count} ${count === 1 ? 'artículo' : 'artículos'}`
}

function roundCoord(value: number): number {
  return Math.round(value * 10) / 10
}

function computeStratumMarkers(group: TreeSectionGroup): readonly MobileStratumMarker[] {
  const count = group.nodes.length
  if (count === 0) return []

  if (group.section === 'fruto') {
    const leftX = 34
    const rightX = 126
    return group.nodes.map((node, index) => {
      const t = count === 1 ? 0.5 : index / (count - 1)
      const x = roundCoord(leftX + (rightX - leftX) * t)
      // Arco suave de copa: el fruto central se eleva levemente respecto a los laterales.
      const centerFactor = 1 - Math.abs(t - 0.5) * 2
      const y = roundCoord(38 - centerFactor * 14)
      return { nodeId: node.id, section: group.section, x, y }
    })
  }

  if (group.section === 'tronco') {
    const topY = 66
    const bottomY = 110
    return group.nodes.map((node, index) => {
      const t = count === 1 ? 0.5 : index / (count - 1)
      // El orden narrativo asciende de abajo hacia arriba a lo largo del tronco.
      const y = roundCoord(bottomY - (bottomY - topY) * t)
      const offset = count === 1 ? 0 : index % 2 === 0 ? -12 : 12
      const x = roundCoord(MOBILE_TREE_SPINE_X + offset)
      return { nodeId: node.id, section: group.section, x, y }
    })
  }

  // Raíces: base inferior bajo la línea de horizonte con raíz central más profunda.
  const leftX = 36
  const rightX = 124
  return group.nodes.map((node, index) => {
    const t = count === 1 ? 0.5 : index / (count - 1)
    const x = roundCoord(leftX + (rightX - leftX) * t)
    const centerFactor = 1 - Math.abs(t - 0.5) * 2
    const y = roundCoord(146 + centerFactor * 12)
    return { nodeId: node.id, section: group.section, x, y }
  })
}

/**
 * Deriva los tres estratos visuales del diagrama mobile directamente desde
 * `tree.sections` sin hardcodear cantidades ni etiquetas.
 */
export function getMobileDiagramStrata(tree: ResolvedTree): readonly MobileTreeStratum[] {
  const groupBySection = new Map<TreeSection, TreeSectionGroup>(
    tree.sections.map((group) => [group.section, group] as const),
  )

  return MOBILE_DIAGRAM_SECTION_ORDER.map((section) => {
    const group = groupBySection.get(section)
    const markers = group ? computeStratumMarkers(group) : []
    return {
      section,
      label: group?.label ?? section,
      anchorId: getMobileSectionAnchorId(section),
      count: group?.nodes.length ?? 0,
      markers,
    }
  })
}

/**
 * Genera los trazos vectoriales simplificados conectando cada marcador con el
 * eje central del árbol para el diagrama estático mobile.
 */
export function getMobileDiagramPaths(
  strata: readonly MobileTreeStratum[],
): readonly MobileTreePath[] {
  const paths: MobileTreePath[] = [
    {
      id: 'mobile-horizon',
      kind: 'horizon',
      d: `M 14 ${MOBILE_TREE_HORIZON_Y} H 146`,
    },
    {
      id: 'mobile-spine',
      kind: 'spine',
      d: `M ${MOBILE_TREE_SPINE_X} ${MOBILE_TREE_HORIZON_Y} V 54`,
    },
  ]

  for (const stratum of strata) {
    for (const marker of stratum.markers) {
      if (stratum.section === 'fruto') {
        paths.push({
          id: `mobile-branch-${marker.nodeId}`,
          kind: 'fruto',
          d: `M ${MOBILE_TREE_SPINE_X} 58 C ${MOBILE_TREE_SPINE_X} 45 ${marker.x} 46 ${marker.x} ${marker.y}`,
        })
      } else if (stratum.section === 'tronco') {
        const midX = roundCoord((MOBILE_TREE_SPINE_X + marker.x) / 2)
        paths.push({
          id: `mobile-spur-${marker.nodeId}`,
          kind: 'tronco',
          d: `M ${MOBILE_TREE_SPINE_X} ${roundCoord(marker.y + 4)} Q ${midX} ${marker.y} ${marker.x} ${marker.y}`,
        })
      } else {
        paths.push({
          id: `mobile-root-${marker.nodeId}`,
          kind: 'raiz',
          d: `M ${MOBILE_TREE_SPINE_X} ${MOBILE_TREE_HORIZON_Y} C ${MOBILE_TREE_SPINE_X} 138 ${marker.x} 136 ${marker.x} ${marker.y}`,
        })
      }
    }
  }

  return paths
}
