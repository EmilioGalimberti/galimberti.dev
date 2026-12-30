import type { ReactNode } from 'react'
import {
  TREE_BRANCH_PATHS,
  TREE_DIAGRAM_BAND_LABELS,
  TREE_ROOT_PATHS,
  TREE_STRATA_PATHS,
  TREE_TRUNK_PATHS,
  type TreePathSegment,
} from '../../data/tree-artwork'
import { getTree } from '../../lib/tree'
import type { ResolvedTree, TreeNode } from '../../lib/tree-schema'

/**
 * Ilustración SVG estática del árbol por capas (F016, D005).
 *
 * - Usa `viewBox` nativo (`0 0 1000 900`) y cero imágenes raster / hotspots.
 * - Separa explícitamente las 6 capas (`strata`, `raices`, `tronco`, `ramas`,
 *   `frutos`, `anclajes`) con atributos `data-tree-layer` y `data-tree-path`
 *   preparados para la secuencia GSAP de F019.
 * - Renderiza todos los frutos y anclajes directamente desde `ResolvedTree`
 *   (`src/lib/tree.ts`) sin hardcodear contenido editorial ni depender de GSAP.
 * - Expone `renderAnchor` opcional para que F017 envuelva cada anclaje con
 *   enlaces accesibles y previews sin modificar la geometría base.
 */

export type TreeSvgProps = {
  tree?: ResolvedTree
  titleId?: string
  descId?: string
  renderAnchor?: (node: TreeNode, defaultMarker: ReactNode) => ReactNode
}

function renderPathSegments(segments: readonly TreePathSegment[]) {
  return segments.map((segment) => (
    <path
      key={segment.id}
      id={`tree-path-${segment.id}`}
      data-tree-path={segment.kind}
      data-tree-path-id={segment.id}
      data-tree-node-id={segment.targetNodeId}
      className={`tree-path tree-path--${segment.kind}`}
      d={segment.d}
    />
  ))
}

function renderDefaultAnchorMarker(node: TreeNode): ReactNode {
  if (node.section === 'raiz') {
    return (
      <>
        <path className="tree-anchor-raiz-frame" d="M 0 -11 L 11 0 L 0 11 L -11 0 Z" />
        <circle className="tree-anchor-raiz-core" cx={0} cy={0} r={3.2} />
      </>
    )
  }

  if (node.section === 'tronco') {
    return (
      <>
        <circle className="tree-anchor-tronco-outer" cx={0} cy={0} r={11} />
        <circle className="tree-anchor-tronco-inner" cx={0} cy={0} r={6} />
        <circle className="tree-anchor-tronco-core" cx={0} cy={0} r={2.4} />
      </>
    )
  }

  return (
    <>
      <circle className="tree-anchor-fruto-outer" cx={0} cy={0} r={9.5} />
      <circle className="tree-anchor-fruto-core" cx={0} cy={0} r={4.2} />
    </>
  )
}

export function TreeSvg({
  tree = getTree(),
  titleId = 'tree-svg-title',
  descId = 'tree-svg-desc',
  renderAnchor,
}: TreeSvgProps) {
  const fruitNodes = tree.nodes.filter((node) => node.section === 'fruto')

  return (
    <svg
      data-tree-svg
      viewBox={tree.viewBoxAttr}
      preserveAspectRatio="xMidYMid meet"
      aria-labelledby={`${titleId} ${descId}`}
      className="tree-svg"
    >
      <title id={titleId}>Árbol narrativo de trayectoria: raíces, tronco y frutos</title>
      <desc id={descId}>
        Ilustración vectorial organizada en tres niveles: raíces en la base, hitos de formación a lo
        largo del tronco central y proyectos en la copa superior.
      </desc>

      <g id="tree-layer-strata" data-tree-layer="strata" aria-hidden="true">
        {renderPathSegments(TREE_STRATA_PATHS)}
        {TREE_DIAGRAM_BAND_LABELS.map((item) => (
          <text
            key={item.section}
            x={item.x}
            y={item.y}
            className={`tree-diagram-label tree-diagram-label--${item.section} hidden sm:block`}
          >
            {item.label}
          </text>
        ))}
      </g>

      <g id="tree-layer-raices" data-tree-layer="raices" aria-hidden="true">
        {renderPathSegments(TREE_ROOT_PATHS)}
      </g>

      <g id="tree-layer-tronco" data-tree-layer="tronco" aria-hidden="true">
        {renderPathSegments(TREE_TRUNK_PATHS)}
      </g>

      <g id="tree-layer-ramas" data-tree-layer="ramas" aria-hidden="true">
        {renderPathSegments(TREE_BRANCH_PATHS)}
      </g>

      <g id="tree-layer-frutos" data-tree-layer="frutos" aria-hidden="true">
        {fruitNodes.map((node) => (
          <g
            key={node.id}
            data-tree-fruit={node.id}
            transform={`translate(${node.position.x} ${node.position.y})`}
          >
            <circle className="tree-fruit-disc" cx={0} cy={0} r={24} />
            <circle className="tree-fruit-orbit" cx={0} cy={0} r={30} />
            <circle className="tree-fruit-ring" cx={0} cy={0} r={17} />
            <path className="tree-fruit-calyx" d="M 0 -17 V -24" />
          </g>
        ))}
      </g>

      <g id="tree-layer-anclajes" data-tree-layer="anclajes">
        {tree.sections.map((group) => (
          <g
            key={group.section}
            data-tree-anchor-group={group.section}
            role="group"
            aria-label={group.headline ? `${group.label}: ${group.headline}` : group.label}
          >
            {group.nodes.map((node) => {
              const defaultMarker = renderDefaultAnchorMarker(node)
              return (
                <g
                  key={node.id}
                  data-tree-anchor={node.id}
                  data-tree-section={node.section}
                  data-tree-slug={node.slug}
                  data-tree-x={node.position.x}
                  data-tree-y={node.position.y}
                  transform={`translate(${node.position.x} ${node.position.y})`}
                >
                  {renderAnchor ? renderAnchor(node, defaultMarker) : defaultMarker}
                </g>
              )
            })}
          </g>
        ))}
      </g>
    </svg>
  )
}
